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

export class MockSpeechProvider implements SpeechProvider {
  private isRecording = false;
  private activeLanguage: SupportedLanguage = 'en';

  getSupportedLanguages(): SpeechLanguageOption[] {
    return SUPPORTED_SPEECH_LANGUAGES;
  }

  getProviderStatus(): SpeechProviderStatus {
    return {
      id: 'mock',
      name: 'Demo Mock Speech Provider',
      supported: true,
      configured: true,
      isRecording: this.isRecording,
      message: 'Simulates voice transcription for environments without microphone access.',
    };
  }

  async startRecording(options: SpeechStartOptions): Promise<void> {
    this.activeLanguage = options.language;
    this.isRecording = true;
    const sample =
      SUPPORTED_SPEECH_LANGUAGES.find((l) => l.code === options.language)?.samplePrompt ??
      SUPPORTED_SPEECH_LANGUAGES[0].samplePrompt;
    options.onInterimResult?.(sample.slice(0, Math.ceil(sample.length / 2)) + '...');
  }

  async stopRecording(): Promise<SpeechTranscriptResult> {
    this.isRecording = false;
    return this.transcribe(this.activeLanguage);
  }

  async transcribe(language: SupportedLanguage): Promise<SpeechTranscriptResult> {
    const sample =
      SUPPORTED_SPEECH_LANGUAGES.find((l) => l.code === language)?.samplePrompt ??
      SUPPORTED_SPEECH_LANGUAGES[0].samplePrompt;

    return {
      transcript: sample,
      language: toBcp47(language),
      provider: 'MockSpeechProvider',
      isDemoFallback: true,
    };
  }
}
