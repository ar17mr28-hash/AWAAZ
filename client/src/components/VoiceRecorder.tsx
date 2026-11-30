import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Mic, RotateCcw, Sparkles, Square } from 'lucide-react';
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
}

export function VoiceRecorder({
  language,
  transcript,
  onTranscriptChange,
}: VoiceRecorderProps) {
  const [providerKey, setProviderKey] = useState<SpeechProviderKey>(
    getConfiguredSpeechProviderKey()
  );
  const providerRef = useRef<SpeechProvider>(createSpeechProvider(providerKey));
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
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  const langMeta =
    SUPPORTED_SPEECH_LANGUAGES.find((l) => l.code === language) ??
    SUPPORTED_SPEECH_LANGUAGES[0];

  const handleStart = async () => {
    setErrorMsg(null);
    setSeconds(0);
    try {
      setIsRecording(true);
      await providerRef.current.startRecording({
        language,
        onInterimResult: (text) => {
          onTranscriptChange(text);
        },
        onFinalResult: (text) => {
          onTranscriptChange(text);
        },
        onError: (msg) => {
          setErrorMsg(msg);
          setIsRecording(false);
        },
      });
    } catch (err) {
      setIsRecording(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to start voice recording. Please use manual text input below.'
      );
    }
  };

  const handleStop = async () => {
    try {
      const result = await providerRef.current.stopRecording();
      if (result.transcript) {
        onTranscriptChange(result.transcript);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to finalize voice transcript.'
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
    onTranscriptChange('');
  };

  const handleInsertSample = () => {
    setErrorMsg(null);
    onTranscriptChange(langMeta.samplePrompt);
  };

  return (
    <div className="space-y-4">
      {/* Speech Provider Selector & Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
        <div className="text-xs text-slate-600">
          <span className="font-semibold text-[#101B35]">Speech Input Engine:</span>{' '}
          {statusMessage}
        </div>
        <div className="flex items-center gap-1.5">
          <label htmlFor="speech-provider-select" className="sr-only">
            Speech provider
          </label>
          <select
            id="speech-provider-select"
            value={providerKey}
            onChange={(e) => setProviderKey(e.target.value as SpeechProviderKey)}
            disabled={isRecording}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-[#101B35] focus:border-[#315EFB] focus:outline-none"
          >
            <option value="browser">Browser Web Speech API</option>
            <option value="mock">Demo Mock Voice</option>
            <option value="wispr">Wispr Flow (Future Scaffold)</option>
          </select>
        </div>
      </div>

      {/* Large Accessible Mic Control Card */}
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-8 text-center shadow-xs">
        <div className="relative flex items-center justify-center">
          {isRecording && (
            <span
              className="mic-pulse-ring absolute h-24 w-24 rounded-full bg-red-500/25"
              aria-hidden="true"
            />
          )}
          <button
            type="button"
            onClick={isRecording ? handleStop : handleStart}
            aria-label={isRecording ? 'Stop voice recording' : 'Start voice recording'}
            className={`relative z-10 flex h-20 w-20 items-center justify-center rounded-full text-white shadow-md transition-transform active:scale-95 focus:outline-none focus:ring-4 ${
              isRecording
                ? 'bg-red-600 hover:bg-red-700 focus:ring-red-200'
                : 'bg-[#315EFB] hover:bg-[#254EE0] focus:ring-[#315EFB]/30'
            }`}
          >
            {isRecording ? (
              <Square className="h-7 w-7 fill-current" />
            ) : (
              <Mic className="h-8 w-8" />
            )}
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              isRecording
                ? 'bg-red-50 text-red-700'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {isRecording && (
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" />
            )}
            {isRecording ? 'Recording' : 'Ready'} · {formatDurationSeconds(seconds)}
          </span>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#315EFB]">
            {langMeta.label} ({langMeta.nativeLabel})
          </span>
        </div>

        <p className="mt-2.5 max-w-md text-xs text-slate-500">
          {isRecording
            ? 'Speak clearly in your chosen language. Tap the red stop button when finished.'
            : 'Tap the microphone to speak your grievance, use a sample transcript, or type manually below.'}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear / Retry
          </button>
          <button
            type="button"
            onClick={handleInsertSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-medium text-[#315EFB] hover:bg-blue-100/70"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Try {langMeta.label} Sample
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Editable Transcript / Reliable Manual Text Fallback */}
      <div>
        <label
          htmlFor="complaint-transcript"
          className="mb-1.5 flex items-center justify-between text-sm font-semibold text-[#101B35]"
        >
          <span>Complaint Transcript / Manual Text Entry</span>
          <span className="text-xs font-normal text-slate-500">
            Editable in {langMeta.label}
          </span>
        </label>
        <textarea
          id="complaint-transcript"
          rows={4}
          value={transcript}
          onChange={(e) => onTranscriptChange(e.target.value)}
          placeholder={`Example (${langMeta.label}): "${langMeta.samplePrompt}"`}
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#101B35] placeholder:text-slate-400 focus:border-[#315EFB] focus:outline-none focus:ring-2 focus:ring-[#315EFB]/20"
        />
      </div>
    </div>
  );
}
