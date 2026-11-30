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
  location: z
    .object({
      city: z.string().nullable().optional().default(null),
      locality: z.string().nullable().optional().default(null),
      landmark: z.string().nullable().optional().default(null),
    })
    .optional(),
  department: z.string().optional(),
  priority: z.enum(COMPLAINT_PRIORITIES),
  severity: z.number().int().min(1).max(5),
  sentiment: z.string().default('CONCERNED'),
  issueDuration: z.string().nullable().optional().default(null),
  suggestedAction: z.string().default('Inspect reported site and assign field team.'),
  missingInformation: z.array(z.string()).default([]),
  confidence: z.number().min(0).max(1).default(0.88),
});

const LLM_TIMEOUT_MS = 10_000;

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
- Never invent or hallucinate missing location, dates, identity, or complaint facts not present in input.
- If location or essential details are missing, set them to null and list only necessary gaps in missingInformation.
- Never treat emotional sentiment alone as emergency severity.
- Allowed categories: ${COMPLAINT_CATEGORIES.join(', ')}.
- Allowed priorities: ${COMPLAINT_PRIORITIES.join(', ')}.
Return ONLY valid JSON with keys:
title, category, subcategory, description, location { city, locality, landmark }, department, priority, severity (1-5), sentiment, issueDuration (string or null), suggestedAction, missingInformation (string[]), confidence (0-1).`;

    const userPrompt = JSON.stringify({
      transcript: input.transcript,
      language: input.language,
      city: input.city ?? null,
      locality: input.locality ?? null,
      landmark: input.landmark ?? null,
      affectedPeopleCount: input.affectedPeopleCount ?? null,
    });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.AI_API_KEY}`,
        },
        signal: controller.signal,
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
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        logger.warn('Configured LLM request timed out; falling back');
        throw new Error('LLM request timed out');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }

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

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawContent);
    } catch {
      throw new Error('Malformed JSON returned by LLM');
    }

    const validated = llmResponseSchema.parse(parsedJson);

    const priorityEval = evaluatePriorityIntelligence({
      text: `${input.transcript} ${validated.description}`,
      category: validated.category,
      issueDuration: validated.issueDuration ?? null,
      affectedPeopleCount: input.affectedPeopleCount,
      baseSeverity: validated.severity,
    });

    const department =
      validated.department || CATEGORY_TO_DEPARTMENT_NAME[validated.category];
    const extractedLocation = {
      city: input.city?.trim() || validated.location?.city || null,
      locality: input.locality?.trim() || validated.location?.locality || null,
      landmark: input.landmark?.trim() || validated.location?.landmark || null,
    };

    return {
      title: validated.title,
      category: validated.category,
      subcategory: validated.subcategory,
      description: validated.description,
      location: extractedLocation,
      urgency: priorityEval.priority,
      supporting_details: {
        issue_duration: validated.issueDuration ?? null,
        affected_people_count: input.affectedPeopleCount ?? null,
        suggested_department: department,
        suggested_action: validated.suggestedAction,
        priority_reason: priorityEval.reason,
      },
      missing_information: validated.missingInformation,
      department,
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
