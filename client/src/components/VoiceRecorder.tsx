import { useEffect, useRef, useState } from 'react';
import { AlertCircle, FileText, Mic, RotateCcw, Square } from 'lucide-react';
import {
  createSpeechProvider,
  getConfiguredSpeechProviderKey,
  SUPPORTED_SPEECH_LANGUAGES,
  type SpeechProvider,
  type SpeechProviderKey,
} from '../services/speech';
import type { SupportedLanguage } from '../types';
import { formatDurationSeconds } from '../utils/format';

interface VoiceRecorderProps {
  language: SupportedLanguage;
  transcript: string;
  onTranscriptChange: (value: string) => void;
  onRecordingChange?: (recording: boolean) => void;
}

export function VoiceRecorder({
  language,
  transcript,
  onTranscriptChange,
  onRecordingChange,
}: VoiceRecorderProps) {
  const [providerKey, setProviderKey] = useState<SpeechProviderKey>(
    getConfiguredSpeechProviderKey()
  );
  const providerRef = useRef<SpeechProvider>(createSpeechProvider(providerKey));
  const baseTranscriptRef = useRef<string>('');
  const [isStarting, setIsStarting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');

  useEffect(() => {
    providerRef.current = createSpeechProvider(providerKey);
    const status = providerRef.current.getProviderStatus();
    setStatusMessage(status.message);
    setErrorMsg(null);
  }, [providerKey]);

  useEffect(() => {
    onRecordingChange?.(isRecording);
  }, [isRecording, onRecordingChange]);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  const langMeta =
    SUPPORTED_SPEECH_LANGUAGES.find((l) => l.code === language) ??
    SUPPORTED_SPEECH_LANGUAGES[0];

  const combineWithBase = (spoken: string) => {
    const base = baseTranscriptRef.current.trim();
    const next = spoken.trim();
    if (!base) return next;
    if (!next) return base;
    return `${base} ${next}`.trim();
  };

  const handleStart = async () => {
    if (isRecording || isStarting) return;
    setErrorMsg(null);
    setSeconds(0);
    setIsStarting(true);
    baseTranscriptRef.current = transcript;

    try {
      setIsRecording(true);
      await providerRef.current.startRecording({
        language,
        onInterimResult: (text) => {
          onTranscriptChange(combineWithBase(text));
        },
        onFinalResult: (text) => {
          onTranscriptChange(combineWithBase(text));
        },
        onError: (msg) => {
          setErrorMsg(msg);
          setIsRecording(false);
        },
        onInterrupted: (msg) => {
          setErrorMsg(msg);
          setIsRecording(false);
        },
      });
    } catch (err) {
      setIsRecording(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to start microphone recording. Please type your complaint below.'
      );
    } finally {
      setIsStarting(false);
    }
  };

  const handleStop = async () => {
    if (!isRecording) return;
    try {
      const result = await providerRef.current.stopRecording();
      if (result.transcript.trim()) {
        onTranscriptChange(combineWithBase(result.transcript));
      } else if (!baseTranscriptRef.current.trim()) {
        setErrorMsg(
          'No speech was detected in your recording. Please try speaking again or type your complaint below.'
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to finalize recording. Please check the text below.'
      );
    } finally {
      setIsRecording(false);
    }
  };

  const handleRetry = () => {
    if (isRecording) {
      void handleStop();
    }
    setSeconds(0);
    setErrorMsg(null);
    baseTranscriptRef.current = '';
    onTranscriptChange('');
  };

  const handleInsertSample = () => {
    setErrorMsg(null);
    onTranscriptChange(langMeta.samplePrompt);
  };

  return (
    <div className="space-y-4">
      {/* Speech Input Status & Mode */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5">
        <div className="text-sm text-slate-700">
          <span className="font-semibold text-[#101B35]">Voice Status:</span>{' '}
          {isRecording ? 'Listening...' : statusMessage}
        </div>
        <div className="flex items-center gap-1.5">
          <label htmlFor="speech-provider-select" className="text-xs font-medium text-slate-500">
            Mode:
          </label>
          <select
            id="speech-provider-select"
            value={providerKey}
            onChange={(e) => setProviderKey(e.target.value as SpeechProviderKey)}
            disabled={isRecording || isStarting}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-[#101B35] focus:border-[#315EFB] focus:outline-none"
          >
            <option value="browser">Microphone</option>
            <option value="mock">Simulated Test Voice</option>
            <option value="wispr">Wispr Flow (Coming Soon)</option>
          </select>
        </div>
      </div>

      {/* Large Accessible Mic Control Card */}
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-8 text-center shadow-xs">
        <div className="relative flex items-center justify-center">
          {isRecording && (
            <span
              className="mic-pulse-ring absolute h-28 w-28 rounded-full bg-red-500/25"
              aria-hidden="true"
            />
          )}
          <button
            type="button"
            disabled={isStarting}
            onClick={isRecording ? handleStop : handleStart}
            aria-label={isRecording ? 'Stop voice recording' : 'Start voice recording'}
            className={`relative z-10 flex h-24 w-24 items-center justify-center rounded-full text-white shadow-md transition-transform active:scale-95 focus:outline-none focus:ring-4 disabled:opacity-60 ${
              isRecording
                ? 'bg-red-600 hover:bg-red-700 focus:ring-red-200'
                : 'bg-[#315EFB] hover:bg-[#254EE0] focus:ring-[#315EFB]/30'
            }`}
          >
            {isRecording ? (
              <Square className="h-8 w-8 fill-current" />
            ) : (
              <Mic className="h-9 w-9" />
            )}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-sm font-semibold ${
              isRecording
                ? 'bg-red-50 text-red-700'
                : isStarting
                  ? 'bg-blue-50 text-[#315EFB]'
                  : 'bg-slate-100 text-slate-800'
            }`}
          >
            {isRecording && (
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-600" />
            )}
            {isStarting
              ? 'Requesting microphone...'
              : isRecording
                ? `Listening... (${formatDurationSeconds(seconds)})`
                : `Tap microphone to speak (${formatDurationSeconds(seconds)})`}
          </span>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#315EFB]">
            {langMeta.label} ({langMeta.nativeLabel})
          </span>
        </div>

        <p className="mt-2.5 max-w-md text-sm text-slate-600">
          {isRecording
            ? 'Speak naturally about the problem. Tap the red stop button when you finish.'
            : 'Speak in your own words, or type and fix the text directly below.'}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear & Retry
          </button>
          <button
            type="button"
            onClick={handleInsertSample}
            disabled={isRecording}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-[#101B35] hover:bg-slate-100 disabled:opacity-50"
          >
            <FileText className="h-3.5 w-3.5 text-[#315EFB]" />
            Use {langMeta.label} Example
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Editable Transcript / Reliable Manual Text Fallback */}
      <div>
        <label
          htmlFor="complaint-transcript"
          className="mb-1.5 flex items-center justify-between text-base font-semibold text-[#101B35]"
        >
          <span>Your complaint text (you can edit or type here)</span>
          <span className="text-xs font-medium text-slate-500">
            {langMeta.label}
          </span>
        </label>
        <textarea
          id="complaint-transcript"
          rows={4}
          value={transcript}
          onChange={(e) => onTranscriptChange(e.target.value)}
          placeholder={`Example (${langMeta.label}): "${langMeta.samplePrompt}"`}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base leading-relaxed text-[#101B35] placeholder:text-slate-400 focus:border-[#315EFB] focus:outline-none focus:ring-2 focus:ring-[#315EFB]/20"
        />
      </div>
    </div>
  );
}
