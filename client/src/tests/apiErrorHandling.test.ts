import { afterEach, describe, expect, it, vi } from 'vitest';
import { complaintsApi } from '../services/api';

describe('AWAAZ Client API Network, Timeout & Error Handling', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('TC9: detects disconnected internet before making request', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    });

    await expect(
      complaintsApi.analyze({ transcript: 'Garbage outside our gate', language: 'en' })
    ).rejects.toThrow(/offline/i);
  });

  it('TC8: surfaces clear errors for API timeout, invalid response JSON, and 503 unavailable', async () => {
    vi.stubGlobal('navigator', { onLine: true });
    vi.stubGlobal('localStorage', {
      getItem: () => 'fake-token',
      setItem: () => {},
      removeItem: () => {},
    });

    // Timeout
    const abortErr = new DOMException('Timed out', 'AbortError');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortErr));
    await expect(
      complaintsApi.analyze({ transcript: 'Water leak on road', language: 'en' })
    ).rejects.toThrow(/timed out/i);

    // Malformed JSON response
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => {
          throw new SyntaxError('Unexpected token');
        },
      })
    );
    await expect(
      complaintsApi.analyze({ transcript: 'Water leak on road', language: 'en' })
    ).rejects.toThrow(/invalid response/i);

    // Backend 503 unavailable
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ error: 'Service temporarily unavailable' }),
      })
    );
    await expect(
      complaintsApi.analyze({ transcript: 'Water leak on road', language: 'en' })
    ).rejects.toThrow(/Service temporarily unavailable/i);
  });
});
