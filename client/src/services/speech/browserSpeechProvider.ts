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

async function ensureMicrophonePermission(): Promise<void> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return;
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  // Release stream immediately so SpeechRecognition can capture cleanly
  stream.getTracks().forEach((track) => track.stop());
}

export class BrowserSpeechProvider implements SpeechProvider {
  private recognition: BrowserSpeechRecognition | null = null;
  private isRecording = false;
  private isStarting = false;
  private stopRequested = false;
  private errorReported = false;
  private activeLanguage: SupportedLanguage = 'en';
  private finalTranscript = '';
  private interimTranscript = '';
  private endWaiters: Array<() => void> = [];

  getSupportedLanguages(): SpeechLanguageOption[] {
    return SUPPORTED_SPEECH_LANGUAGES;
  }

  getProviderStatus(): SpeechProviderStatus {
    const supported = getSpeechRecognitionCtor() !== null;
    return {
      id: 'browser',
      name: 'Microphone Voice Input',
      supported,
      configured: true,
      isRecording: this.isRecording,
      message: supported
        ? 'Microphone voice input is ready. You can also type or edit your message below.'
        : 'Voice recording is not available in this browser. Please type your problem below.',
    };
  }

  private resolveEndWaiters() {
    const waiters = this.endWaiters;
    this.endWaiters = [];
    waiters.forEach((resolve) => resolve());
  }

  async startRecording(options: SpeechStartOptions): Promise<void> {
    // Prevent duplicate recording requests while already starting or listening
    if (this.isRecording || this.isStarting) {
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      const msg =
        'Voice recording is not supported in this browser. Please type what is happening below.';
      options.onError?.(msg);
      throw new Error(msg);
    }

    this.isStarting = true;
    try {
      await ensureMicrophonePermission();
    } catch (err) {
      this.isStarting = false;
      const errName = err instanceof Error ? err.name : '';
      const msg =
        errName === 'NotAllowedError' || errName === 'PermissionDeniedError'
          ? 'Microphone access was blocked. Please allow microphone permission in your browser or type your complaint below.'
          : errName === 'NotFoundError' || errName === 'DevicesNotFoundError'
            ? 'No microphone was found on this device. Please type your complaint below.'
            : 'Could not access your microphone. Please check permissions or type your complaint below.';
      options.onError?.(msg);
      throw new Error(msg);
    }

    this.activeLanguage = options.language;
    this.finalTranscript = '';
    this.interimTranscript = '';
    this.stopRequested = false;
    this.errorReported = false;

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
      this.isStarting = false;
      this.errorReported = true;
      this.resolveEndWaiters();
      if (event.error === 'aborted') return;
      const friendly =
        event.error === 'not-allowed' || event.error === 'service-not-allowed'
          ? 'Microphone permission was denied. Please allow microphone access or type your complaint below.'
          : event.error === 'no-speech'
            ? 'No speech was detected. Please try speaking again or type your complaint below.'
            : event.error === 'network'
              ? 'Speech recognition needs an internet connection in this browser. Please type your complaint below.'
              : 'Recording stopped due to a microphone error. You can try again or type your complaint below.';
      options.onError?.(friendly);
    };

    recognition.onend = () => {
      const wasInterrupted = this.isRecording && !this.stopRequested && !this.errorReported;
      this.isRecording = false;
      this.isStarting = false;
      this.resolveEndWaiters();
      if (wasInterrupted) {
        options.onInterrupted?.(
          'Recording paused or interrupted. You can review the text below or tap the microphone to record again.'
        );
      }
    };

    this.recognition = recognition;
    try {
      this.isRecording = true;
      recognition.start();
    } catch (err) {
      this.isRecording = false;
      const msg = 'Could not start recording. Please refresh or type your complaint below.';
      options.onError?.(msg);
      throw err instanceof Error ? err : new Error(msg);
    } finally {
      this.isStarting = false;
    }
  }

  async stopRecording(): Promise<SpeechTranscriptResult> {
    this.stopRequested = true;
    if (this.recognition && this.isRecording) {
      await new Promise<void>((resolve) => {
        const timeout = setTimeout(() => {
          this.resolveEndWaiters();
          resolve();
        }, 700);
        this.endWaiters.push(() => {
          clearTimeout(timeout);
          resolve();
        });
        try {
          this.recognition?.stop();
        } catch {
          clearTimeout(timeout);
          this.resolveEndWaiters();
          resolve();
        }
      });
    }
    this.isRecording = false;
    this.isStarting = false;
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
