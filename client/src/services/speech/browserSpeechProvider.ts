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

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  0: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export class BrowserSpeechProvider implements SpeechProvider {
  private recognition: BrowserSpeechRecognition | null = null;
  private isRecording = false;
  private activeLanguage: SupportedLanguage = 'en';
  private finalTranscript = '';
  private interimTranscript = '';

  getSupportedLanguages(): SpeechLanguageOption[] {
    return SUPPORTED_SPEECH_LANGUAGES;
  }

  getProviderStatus(): SpeechProviderStatus {
    const supported = getSpeechRecognitionCtor() !== null;
    return {
      id: 'browser',
      name: 'Browser Web Speech API',
      supported,
      configured: true,
      isRecording: this.isRecording,
      message: supported
        ? 'Live browser voice recognition ready (manual text entry also available).'
        : 'Web Speech API is not supported in this browser. Use manual text entry or Demo Voice Sample.',
    };
  }

  async startRecording(options: SpeechStartOptions): Promise<void> {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      const msg =
        'Voice recognition is not supported in this browser. Please type your complaint below or use a demo voice sample.';
      options.onError?.(msg);
      throw new Error(msg);
    }

    this.activeLanguage = options.language;
    this.finalTranscript = '';
    this.interimTranscript = '';

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = toBcp47(options.language);

    recognition.onresult = (event: BrowserSpeechRecognitionEvent) => {
      let interim = '';
      let finalChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? '';
        if (result.isFinal) {
          finalChunk += text + ' ';
        } else {
          interim += text;
        }
      }
      if (finalChunk) {
        this.finalTranscript = `${this.finalTranscript} ${finalChunk}`.trim();
        options.onFinalResult?.(this.finalTranscript);
      }
      this.interimTranscript = interim.trim();
      options.onInterimResult?.(
        [this.finalTranscript, this.interimTranscript].filter(Boolean).join(' ').trim()
      );
    };

    recognition.onerror = (event: BrowserSpeechRecognitionErrorEvent) => {
      this.isRecording = false;
      const friendly =
        event.error === 'not-allowed' || event.error === 'service-not-allowed'
          ? 'Microphone permission was denied. Please allow microphone access in your browser settings or type your complaint manually.'
          : event.error === 'no-speech'
            ? 'No speech was detected. Please try speaking closer to the microphone or enter text manually.'
            : `Speech recognition error (${event.error}). You can continue with manual text entry.`;
      options.onError?.(friendly);
    };

    recognition.onend = () => {
      this.isRecording = false;
    };

    this.recognition = recognition;
    this.isRecording = true;
    recognition.start();
  }

  async stopRecording(): Promise<SpeechTranscriptResult> {
    if (this.recognition && this.isRecording) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore stop error if already ended
      }
    }
    this.isRecording = false;
    return this.transcribe(this.activeLanguage);
  }

  async transcribe(language: SupportedLanguage): Promise<SpeechTranscriptResult> {
    const combined = [this.finalTranscript, this.interimTranscript]
      .filter(Boolean)
      .join(' ')
      .trim();

    return {
      transcript: combined,
      interimTranscript: this.interimTranscript,
      language: toBcp47(language),
      provider: 'BrowserSpeechProvider',
      isDemoFallback: false,
    };
  }
}
