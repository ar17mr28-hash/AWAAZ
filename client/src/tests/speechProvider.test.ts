import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BrowserSpeechProvider,
  createSpeechProvider,
  MockSpeechProvider,
  WisprFlowProvider,
} from '../services/speech';

describe('AWAAZ Modular Speech Provider Architecture & Error States', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('creates BrowserSpeechProvider by default and reports unsupported in Node test env', () => {
    const provider = createSpeechProvider('browser');
    expect(provider).toBeInstanceOf(BrowserSpeechProvider);
    const status = provider.getProviderStatus();
    expect(status.id).toBe('browser');
    expect(status.supported).toBe(false);
    expect(provider.getSupportedLanguages().map((l) => l.code)).toEqual(['en', 'hi', 'mr']);
  });

  it('requests mic permission, prevents duplicate starts, and flushes trailing chunk on stopRecording', async () => {
    const stopTrack = vi.fn();
    const getUserMedia = vi.fn().mockResolvedValue({
      getTracks: () => [{ stop: stopTrack }],
    });
    const startSpy = vi.fn();

    class FakeSpeechRecognition {
      continuous = false;
      interimResults = false;
      lang = '';
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        startSpy();
        this.onresult?.({
          resultIndex: 0,
          results: [{ isFinal: false, 0: { transcript: 'Garbage outside' } }],
        });
      }
      stop() {
        setTimeout(() => {
          this.onresult?.({
            resultIndex: 0,
            results: [{ isFinal: true, 0: { transcript: 'Garbage outside society for 5 days' } }],
          });
          this.onend?.();
        }, 20);
      }
    }

    vi.stubGlobal('window', { SpeechRecognition: FakeSpeechRecognition });
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });

    const provider = new BrowserSpeechProvider();
    expect(provider.getProviderStatus().supported).toBe(true);

    const interimSpy = vi.fn();
    await provider.startRecording({ language: 'en', onInterimResult: interimSpy });
    // Duplicate start call while active should be ignored cleanly
    await provider.startRecording({ language: 'en', onInterimResult: interimSpy });
    expect(startSpy).toHaveBeenCalledTimes(1);
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(stopTrack).toHaveBeenCalled();
    expect(interimSpy).toHaveBeenCalledWith('Garbage outside');

    const result = await provider.stopRecording();
    expect(result.transcript).toBe('Garbage outside society for 5 days');
  });

  it('TC7: handles no-speech / empty audio without generating fake transcripts', async () => {
    const getUserMedia = vi.fn().mockResolvedValue({
      getTracks: () => [{ stop: vi.fn() }],
    });

    class SilentSpeechRecognition {
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        this.onerror?.({ error: 'no-speech' });
      }
      stop() {
        this.onend?.();
      }
    }

    vi.stubGlobal('window', { SpeechRecognition: SilentSpeechRecognition });
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });

    const provider = new BrowserSpeechProvider();
    const errorSpy = vi.fn();
    await provider.startRecording({ language: 'en', onError: errorSpy });
    expect(errorSpy).toHaveBeenCalledWith(expect.stringMatching(/No speech was detected/i));

    const result = await provider.stopRecording();
    expect(result.transcript).toBe('');
  });

  it('TC9 & Interrupted: handles network speech errors and unexpected interruption gracefully', async () => {
    const getUserMedia = vi.fn().mockResolvedValue({
      getTracks: () => [{ stop: vi.fn() }],
    });
    class InterruptibleSpeechRecognition {
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        instanceRef.current = this;
      }
      stop() {
        this.onend?.();
      }
    }

    const instanceRef: { current: InterruptibleSpeechRecognition | null } = { current: null };

    vi.stubGlobal('window', { SpeechRecognition: InterruptibleSpeechRecognition });
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });

    const provider = new BrowserSpeechProvider();
    const interruptedSpy = vi.fn();
    const errorSpy = vi.fn();

    await provider.startRecording({
      language: 'en',
      onInterrupted: interruptedSpy,
      onError: errorSpy,
    });
    instanceRef.current?.onend?.();
    expect(interruptedSpy).toHaveBeenCalledWith(expect.stringMatching(/paused or interrupted/i));

    await provider.startRecording({ language: 'en', onError: errorSpy });
    instanceRef.current?.onerror?.({ error: 'network' });
    expect(errorSpy).toHaveBeenCalledWith(expect.stringMatching(/internet connection/i));
  });

  it('TC10: surfaces friendly message when microphone permission is denied', async () => {
    const deniedErr = new Error('Permission denied');
    deniedErr.name = 'NotAllowedError';
    vi.stubGlobal('window', {
      SpeechRecognition: class {},
    });
    vi.stubGlobal('navigator', {
      mediaDevices: {
        getUserMedia: vi.fn().mockRejectedValue(deniedErr),
      },
    });

    const provider = new BrowserSpeechProvider();
    const errorSpy = vi.fn();
    await expect(
      provider.startRecording({ language: 'en', onError: errorSpy })
    ).rejects.toThrow(/Microphone access was blocked/i);
    expect(errorSpy).toHaveBeenCalled();
  });

  it('provides multilingual demo fallback transcripts via MockSpeechProvider', async () => {
    const mock = createSpeechProvider('mock');
    expect(mock).toBeInstanceOf(MockSpeechProvider);
    const mr = await mock.transcribe('mr');
    expect(mr.isDemoFallback).toBe(true);
    expect(mr.language).toBe('mr-IN');
    expect(mr.transcript.length).toBeGreaterThan(10);
  });

  it('exposes WisprFlowProvider as an unconfigured future adapter scaffold without client secrets', async () => {
    const wispr = createSpeechProvider('wispr');
    expect(wispr).toBeInstanceOf(WisprFlowProvider);
    const status = wispr.getProviderStatus();
    expect(status.id).toBe('wispr');
    expect(status.configured).toBe(false);
    await expect(
      wispr.startRecording({ language: 'en' })
    ).rejects.toThrow(/future adapter scaffold/i);
  });
});
