import { describe, expect, it } from 'vitest';
import {
  BrowserSpeechProvider,
  createSpeechProvider,
  MockSpeechProvider,
  WisprFlowProvider,
} from '../services/speech';

describe('AWAAZ Modular Speech Provider Architecture', () => {
  it('creates BrowserSpeechProvider by default and reports unsupported in Node test env', () => {
    const provider = createSpeechProvider('browser');
    expect(provider).toBeInstanceOf(BrowserSpeechProvider);
    const status = provider.getProviderStatus();
    expect(status.id).toBe('browser');
    expect(status.supported).toBe(false);
    expect(provider.getSupportedLanguages().map((l) => l.code)).toEqual(['en', 'hi', 'mr']);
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
