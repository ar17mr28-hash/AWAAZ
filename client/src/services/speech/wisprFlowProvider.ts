import type { SupportedLanguage } from '../../types';
import {
  SUPPORTED_SPEECH_LANGUAGES,
  toBcp47,
  type SpeechLanguageOption,
  type SpeechProvider,
  type SpeechProviderStatus,
  type SpeechStartOptions,
  type SpeechTranscriptResult,
} from './speechProvider';

/**
 * WisprFlowProvider — Future Integration Adapter Scaffold ONLY.
 *
 * Architectural contract:
 * - Never exposes WISPR_FLOW_API_KEY in client-side code or VITE_* variables.
 * - Any future audio transcription calls MUST go through AWAAZ backend (/api/speech/transcribe),
 *   which holds credentials securely on the server.
 * - No undocumented Wispr Flow endpoints are invented or invoked here.
 */
export class WisprFlowProvider implements SpeechProvider {
  private isRecording = false;

  getSupportedLanguages(): SpeechLanguageOption[] {
    return SUPPORTED_SPEECH_LANGUAGES;
  }

  getProviderStatus(): SpeechProviderStatus {
    return {
      id: 'wispr',
      name: 'Wispr Flow (Future Adapter Scaffold)',
      supported: false,
      configured: false,
      isRecording: this.isRecording,
      message:
        'Wispr Flow integration scaffold is prepared for future API availability. Please use Browser Speech or manual text input.',
    };
  }

  async startRecording(options: SpeechStartOptions): Promise<void> {
    // TODO(wispr-flow-api-verification): Confirm official Wispr Flow developer API availability,
    // supported audio codecs (e.g., PCM/WebM/Opus), and multilingual Indian language support (hi-IN, mr-IN, en-IN).
    // TODO(wispr-flow-authentication): Exchange user session with AWAAZ backend; never store or read API keys in client code.
    // TODO(wispr-flow-audio-streaming): Capture microphone MediaRecorder chunks / WebSocket stream to AWAAZ backend relay.

    const message =
      'Wispr Flow is configured as a future adapter scaffold only and is not yet active. Switch to Browser Speech or enter text manually.';
    options.onError?.(message);
    throw new Error(message);
  }

  async stopRecording(): Promise<SpeechTranscriptResult> {
    // TODO(wispr-flow-audio-streaming): Finalize audio stream / upload buffer to backend /api/speech/transcribe.
    this.isRecording = false;
    throw new Error('Wispr Flow recording is not active.');
  }

  async transcribe(language: SupportedLanguage): Promise<SpeechTranscriptResult> {
    // TODO(wispr-flow-transcription-response): Call backend POST /api/speech/transcribe and parse structured transcript + confidence.
    // TODO(wispr-flow-error-handling): Handle network timeouts, unsupported mime types, and fall back to BrowserSpeechProvider.
    // TODO(wispr-flow-rate-limits): Respect backend rate-limit headers (429 Retry-After) and surface user-friendly guidance.

    const apiBase = import.meta.env.VITE_API_URL || '/api';
    const response = await fetch(`${apiBase}/speech/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: 'wispr',
        language: toBcp47(language),
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      throw new Error(
        payload.error ||
          'Wispr Flow adapter is not yet connected. Please use Browser Speech or manual text entry.'
      );
    }

    return (await response.json()) as SpeechTranscriptResult;
  }
}
