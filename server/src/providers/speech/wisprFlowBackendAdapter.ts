import { env } from '../../config/env.js';
import type {
  BackendSpeechProvider,
  BackendSpeechProviderStatus,
  BackendTranscribeRequest,
  BackendTranscribeResponse,
} from './speechProvider.js';

/**
 * Future Wispr Flow Backend Adapter Scaffold.
 *
 * IMPORTANT:
 * - Credentials (WISPR_FLOW_API_KEY, WISPR_FLOW_API_URL) are strictly server-side only.
 * - No undocumented Wispr Flow endpoints are invented or called here.
 * - Future integration requires completing the documented TODOs below once an
 *   official Wispr Flow developer API specification is available.
 */
export class WisprFlowBackendAdapter implements BackendSpeechProvider {
  private isConfigured(): boolean {
    return Boolean(env.WISPR_FLOW_API_KEY && env.WISPR_FLOW_API_URL);
  }

  getProviderStatus(): BackendSpeechProviderStatus {
    return {
      id: 'wispr',
      name: 'Wispr Flow (Future Adapter Scaffold)',
      available: false,
      configured: this.isConfigured(),
      mode: 'server-adapter-scaffold',
      notes:
        'Scaffold ready for future server-side Wispr Flow API integration. Not active; use Browser Web Speech API or manual text fallback.',
    };
  }

  async transcribe(_req: BackendTranscribeRequest): Promise<BackendTranscribeResponse> {
    // TODO(wispr-flow-1): Verify official Wispr Flow developer API endpoint, protocol, and supported audio formats.
    // TODO(wispr-flow-2): Implement server-side authentication using env.WISPR_FLOW_API_KEY (never expose to client).
    // TODO(wispr-flow-3): Implement secure audio upload or WebSocket streaming from client -> AWAAZ backend -> Wispr Flow.
    // TODO(wispr-flow-4): Map Wispr Flow transcription payload (text, detected language, confidence) to BackendTranscribeResponse.
    // TODO(wispr-flow-5): Add structured error handling and automatic fallback to BrowserSpeechProvider / manual text.
    // TODO(wispr-flow-6): Enforce rate limiting, payload size caps, and retry-with-backoff policies.

    throw new Error(
      'Wispr Flow provider is a future integration scaffold and is not yet connected to an external API. Please select Browser Speech or manual text entry.'
    );
  }
}
