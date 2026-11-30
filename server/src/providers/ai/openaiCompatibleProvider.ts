import { z } from 'zod';
import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';
import {
  CATEGORY_TO_DEPARTMENT_NAME,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
} from '../../types/domain.js';
import { evaluatePriorityIntelligence } from '../../services/priorityIntelligenceService.js';
import type {
  AIProvider,
  AnalyzeComplaintInput,
  StructuredComplaintAnalysis,
} from './aiProvider.js';

const llmResponseSchema = z.object({
  title: z.string().min(3),
  category: z.enum(COMPLAINT_CATEGORIES),
  subcategory: z.string().default('General'),
  description: z.string().min(8),
  department: z.string().optional(),
  priority: z.enum(COMPLAINT_PRIORITIES),
  severity: z.number().int().min(1).max(5),
  sentiment: z.string().default('CONCERNED'),
  issueDuration: z.string().nullable().optional().default(null),
  suggestedAction: z.string().default('Inspect reported site and assign field team.'),
  missingInformation: z.array(z.string()).default([]),
  confidence: z.number().min(0).max(1).default(0.88),
});

export class OpenAICompatibleAIProvider implements AIProvider {
  readonly name = 'OpenAICompatibleAIProvider';

  isConfigured(): boolean {
    return Boolean(env.AI_API_KEY && env.AI_API_KEY.trim().length > 0);
  }

  async analyzeComplaint(input: AnalyzeComplaintInput): Promise<StructuredComplaintAnalysis> {
    if (!this.isConfigured()) {
      throw new Error('AI_API_KEY is not configured');
    }

    const endpoint = `${env.AI_BASE_URL.replace(/\/$/, '')}/chat/completions`;
    const systemPrompt = `You are the civic grievance structuring engine for AWAAZ.
Convert a citizen's complaint (in English, Hindi, or Marathi) into strict JSON.
Rules:
- Never invent missing facts, addresses, or durations not present in input.
- If location details or duration are missing, list them in missingInformation.
- Never treat emotional sentiment alone as emergency severity.
- Allowed categories: ${COMPLAINT_CATEGORIES.join(', ')}.
- Allowed priorities: ${COMPLAINT_PRIORITIES.join(', ')}.
Return ONLY valid JSON with keys:
title, category, subcategory, description, department, priority, severity (1-5), sentiment, issueDuration (string or null), suggestedAction, missingInformation (string[]), confidence (0-1).`;

    const userPrompt = JSON.stringify({
      transcript: input.transcript,
      language: input.language,
      city: input.city ?? null,
      locality: input.locality ?? null,
      landmark: input.landmark ?? null,
      affectedPeopleCount: input.affectedPeopleCount ?? null,
    });

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.AI_MODEL,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      logger.warn('Configured LLM request failed, caller will fall back', {
        status: response.status,
        bodyLength: errText.length,
      });
      throw new Error(`LLM HTTP ${response.status}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = data.choices?.[0]?.message?.content;
    if (!rawContent) {
      throw new Error('Empty response from LLM');
    }

    const parsedJson = JSON.parse(rawContent);
    const validated = llmResponseSchema.parse(parsedJson);

    const priorityEval = evaluatePriorityIntelligence({
      text: `${input.transcript} ${validated.description}`,
      category: validated.category,
      issueDuration: validated.issueDuration ?? null,
      affectedPeopleCount: input.affectedPeopleCount,
      baseSeverity: validated.severity,
    });

    return {
      title: validated.title,
      category: validated.category,
      subcategory: validated.subcategory,
      description: validated.description,
      department: validated.department || CATEGORY_TO_DEPARTMENT_NAME[validated.category],
      priority: priorityEval.priority,
      priorityReason: priorityEval.reason,
      severity: priorityEval.severity,
      sentiment: validated.sentiment,
      issueDuration: validated.issueDuration ?? null,
      suggestedAction: validated.suggestedAction,
      missingInformation: validated.missingInformation,
      confidence: validated.confidence,
      analysisSource: 'CONFIGURED_LLM',
      disclaimer:
        'AI-assisted structured draft. Please verify accuracy before submitting to the AWAAZ demo system.',
    };
  }
}
