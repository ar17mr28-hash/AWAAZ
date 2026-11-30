import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';
import type { AnalyzeComplaintInput, StructuredComplaintAnalysis } from './aiProvider.js';
import { LocalDemoAIProvider } from './localDemoAiProvider.js';
import { OpenAICompatibleAIProvider } from './openaiCompatibleProvider.js';

const localProvider = new LocalDemoAIProvider();
const llmProvider = new OpenAICompatibleAIProvider();

export async function analyzeComplaintWithProvider(
  input: AnalyzeComplaintInput
): Promise<StructuredComplaintAnalysis> {
  const shouldUseLlm =
    env.AI_PROVIDER !== 'local' && llmProvider.isConfigured();

  if (shouldUseLlm) {
    try {
      return await llmProvider.analyzeComplaint(input);
    } catch (error) {
      logger.warn('LLM analysis failed; falling back to LocalDemoAIProvider', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  return localProvider.analyzeComplaint(input);
}

export function getAIProviderStatus() {
  const llmActive = env.AI_PROVIDER !== 'local' && llmProvider.isConfigured();
  return {
    configuredMode: env.AI_PROVIDER,
    activeProvider: llmActive ? llmProvider.name : localProvider.name,
    model: llmActive ? env.AI_MODEL : 'deterministic-local-rules-v1',
    isDemoFallback: !llmActive,
  };
}
