import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { MockBackendSpeechProvider } from '../providers/speech/mockBackendSpeechProvider.js';
import { WisprFlowBackendAdapter } from '../providers/speech/wisprFlowBackendAdapter.js';
import { AppError } from '../middleware/errorHandler.js';

const mockSpeechProvider = new MockBackendSpeechProvider();
const wisprFlowAdapter = new WisprFlowBackendAdapter();

const transcribeRequestSchema = z.object({
  provider: z.enum(['mock', 'wispr']).default('mock'),
  language: z.enum(['en-IN', 'hi-IN', 'mr-IN']).default('en-IN'),
  sampleText: z.string().trim().max(2000).optional(),
});

export function getSpeechProvidersHandler(_req: Request, res: Response) {
  res.json({
    providers: [
      {
        id: 'browser',
        name: 'Browser Web Speech API',
        available: true,
        configured: true,
        mode: 'client-side',
        notes: 'Uses native browser SpeechRecognition where supported, with manual text fallback.',
      },
      mockSpeechProvider.getProviderStatus(),
      wisprFlowAdapter.getProviderStatus(),
    ],
    supportedLanguages: [
      { code: 'en', bcp47: 'en-IN', label: 'English (India)', nativeLabel: 'English' },
      { code: 'hi', bcp47: 'hi-IN', label: 'Hindi', nativeLabel: 'हिन्दी' },
      { code: 'mr', bcp47: 'mr-IN', label: 'Marathi', nativeLabel: 'मराठी' },
    ],
  });
}

export async function transcribeSpeechHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const input = transcribeRequestSchema.parse(req.body ?? {});

    if (input.provider === 'wispr') {
      try {
        const result = await wisprFlowAdapter.transcribe({
          language: input.language,
          sampleText: input.sampleText,
        });
        res.json(result);
        return;
      } catch (err) {
        throw new AppError(
          501,
          err instanceof Error ? err.message : 'Wispr Flow adapter is not configured'
        );
      }
    }

    const result = await mockSpeechProvider.transcribe({
      language: input.language,
      sampleText: input.sampleText,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}
