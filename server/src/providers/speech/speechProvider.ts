export type SpeechLanguageCode = 'en-IN' | 'hi-IN' | 'mr-IN';

export interface BackendSpeechProviderStatus {
  id: 'browser' | 'mock' | 'wispr';
  name: string;
  available: boolean;
  configured: boolean;
  mode: 'client-side' | 'server-mock' | 'server-adapter-scaffold';
  notes: string;
}

export interface BackendTranscribeRequest {
  language: SpeechLanguageCode;
  sampleText?: string;
  hasAudioBuffer?: boolean;
}

export interface BackendTranscribeResponse {
  transcript: string;
  language: SpeechLanguageCode;
  provider: string;
  isDemoFallback: boolean;
  notice: string;
}

export interface BackendSpeechProvider {
  getProviderStatus(): BackendSpeechProviderStatus;
  transcribe(req: BackendTranscribeRequest): Promise<BackendTranscribeResponse>;
}
