import { BrowserSpeechProvider } from './browserSpeechProvider';
import { MockSpeechProvider } from './mockSpeechProvider';
import type { SpeechProvider } from './speechProvider';
import { WisprFlowProvider } from './wisprFlowProvider';

export type SpeechProviderKey = 'browser' | 'mock' | 'wispr';

export function getConfiguredSpeechProviderKey(): SpeechProviderKey {
  const configured = (import.meta.env.VITE_SPEECH_PROVIDER || 'browser').toLowerCase();
  if (configured === 'mock' || configured === 'wispr' || configured === 'browser') {
    return configured;
  }
  return 'browser';
}

export function createSpeechProvider(key?: SpeechProviderKey): SpeechProvider {
  const target = key ?? getConfiguredSpeechProviderKey();
  switch (target) {
    case 'mock':
      return new MockSpeechProvider();
    case 'wispr':
      return new WisprFlowProvider();
    case 'browser':
    default:
      return new BrowserSpeechProvider();
  }
}

export * from './speechProvider';
export { BrowserSpeechProvider } from './browserSpeechProvider';
export { MockSpeechProvider } from './mockSpeechProvider';
export { WisprFlowProvider } from './wisprFlowProvider';
