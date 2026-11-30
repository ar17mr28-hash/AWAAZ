import type { SupportedLanguage } from '../../types';

export interface SpeechLanguageOption {
  code: SupportedLanguage;
  bcp47: string;
  label: string;
  nativeLabel: string;
  samplePrompt: string;
}

export interface SpeechProviderStatus {
  id: 'browser' | 'mock' | 'wispr';
  name: string;
  supported: boolean;
  configured: boolean;
  isRecording: boolean;
  message: string;
}

export interface SpeechTranscriptResult {
  transcript: string;
  interimTranscript?: string;
  language: string;
  provider: string;
  isDemoFallback: boolean;
}

export interface SpeechStartOptions {
  language: SupportedLanguage;
  onInterimResult?: (text: string) => void;
  onFinalResult?: (text: string) => void;
  onError?: (message: string) => void;
  onInterrupted?: (message: string) => void;
}

export interface SpeechProvider {
  startRecording(options: SpeechStartOptions): Promise<void>;
  stopRecording(): Promise<SpeechTranscriptResult>;
  transcribe(language: SupportedLanguage): Promise<SpeechTranscriptResult>;
  getSupportedLanguages(): SpeechLanguageOption[];
  getProviderStatus(): SpeechProviderStatus;
}

export const SUPPORTED_SPEECH_LANGUAGES: SpeechLanguageOption[] = [
  {
    code: 'en',
    bcp47: 'en-IN',
    label: 'English',
    nativeLabel: 'English',
    samplePrompt:
      'There has been garbage accumulating outside our society for five days. Nobody has collected it.',
  },
  {
    code: 'hi',
    bcp47: 'hi-IN',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    samplePrompt:
      'हमारी सोसायटी के बाहर पाँच दिनों से कचरा जमा है। किसी ने इसे साफ नहीं किया है।',
  },
  {
    code: 'mr',
    bcp47: 'mr-IN',
    label: 'Marathi',
    nativeLabel: 'मराठी',
    samplePrompt:
      'आमच्या सोसायटीबाहेर पाच दिवसांपासून कचरा साचला आहे. कोणीही उचललेला नाही.',
  },
];

export function toBcp47(lang: SupportedLanguage): string {
  return SUPPORTED_SPEECH_LANGUAGES.find((l) => l.code === lang)?.bcp47 ?? 'en-IN';
}
