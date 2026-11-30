import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { LocalDemoAIProvider } from '../providers/ai/localDemoAiProvider.js';
import { OpenAICompatibleAIProvider } from '../providers/ai/openaiCompatibleProvider.js';
import { env } from '../config/env.js';

const app = createApp();

describe('Voice-to-Complaint AI Pipeline — Required Test Cases', () => {
  const localAi = new LocalDemoAIProvider();

  afterEach(() => {
    vi.restoreAllMocks();
    env.AI_API_KEY = '';
  });

  it('TC1: Clear English complaint extracts structured JSON without hallucinating missing location', async () => {
    const result = await localAi.analyzeComplaint({
      transcript: 'There is garbage piling up outside our gate for 5 days.',
      language: 'en',
    });

    expect(result.category).toBe('SANITATION');
    expect(result.urgency).toBe('HIGH');
    expect(result.location).toEqual({ city: null, locality: null, landmark: null });
    expect(result.supporting_details.issue_duration).toBe('5 days');
    expect(result.missing_information.length).toBeGreaterThan(0);
  });

  it('TC2: Noisy audio transcript with filler tokens still classifies reliably', async () => {
    const result = await localAi.analyzeComplaint({
      transcript: 'uh umm ... noise ... streetlight is uh completely dark near Baner road for 4 days ~~',
      language: 'en',
      city: 'Pune',
      locality: 'Baner',
    });

    expect(result.category).toBe('STREET_LIGHTING');
    expect(result.location.city).toBe('Pune');
    expect(result.location.locality).toBe('Baner');
    expect(result.description).not.toMatch(/\bumm\b/i);
  });

  it('TC3: Short voice input (valid vs too-short rejection)', async () => {
    const validShort = await localAi.analyzeComplaint({
      transcript: 'Water pipe burst',
      language: 'en',
    });
    expect(validShort.category).toBe('WATER');
    expect(validShort.urgency).toBe('CRITICAL');

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'citizen@awaaz.demo', password: 'Citizen@123' });
    const tooShortRes = await request(app)
      .post('/api/complaints/analyze')
      .set('Authorization', `Bearer ${loginRes.body.token}`)
      .send({ transcript: 'Help', language: 'en' });
    expect(tooShortRes.status).toBe(400);
  });

  it('TC4: Long voice input preserves multi-sentence details and affected scale', async () => {
    const longTranscript =
      'Since last week, the main stormwater drain outside our residential lane in Hadapsar has been completely clogged. Every evening dirty sewage overflows onto the road where school children walk. Around 120 families are affected and an open manhole has no cover near the corner shop.';
    const result = await localAi.analyzeComplaint({
      transcript: longTranscript,
      language: 'en',
      city: 'Pune',
      locality: 'Hadapsar',
      affectedPeopleCount: 120,
    });

    expect(result.category).toBe('DRAINAGE');
    expect(result.urgency).toBe('CRITICAL');
    expect(result.supporting_details.affected_people_count).toBe(120);
    expect(result.missing_information).toEqual([]);
  });

  it('TC5: Supported Indian-language inputs (Hindi and Marathi)', async () => {
    const hi = await localAi.analyzeComplaint({
      transcript: 'हमारी कॉलोनी में चार दिन से पानी नहीं आ रहा है।',
      language: 'hi',
    });
    expect(hi.category).toBe('WATER');

    const mr = await localAi.analyzeComplaint({
      transcript: 'आमच्या सोसायटीबाहेर पाच दिवसांपासून कचरा साचला आहे.',
      language: 'mr',
    });
    expect(mr.category).toBe('SANITATION');
    expect(mr.urgency).toBe('HIGH');
  });

  it('TC6: Mixed-language (Hinglish) input extracts category, duration, and locality', async () => {
    const mixed = await localAi.analyzeComplaint({
      transcript: 'Andheri West mein water pipeline 3 days se leak ho raha hai',
      language: 'hi',
      locality: 'Andheri West',
      city: 'Mumbai',
    });

    expect(mixed.category).toBe('WATER');
    expect(mixed.supporting_details.issue_duration).toBe('3 days');
    expect(mixed.location).toEqual({ city: 'Mumbai', locality: 'Andheri West', landmark: null });
  });

  it('TC8: OpenAICompatibleAIProvider rejects malformed JSON, invalid schema, and handles timeout / 503', async () => {
    env.AI_API_KEY = 'test-fake-key-for-unit-mock';
    const llm = new OpenAICompatibleAIProvider();

    // Malformed JSON from LLM
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ choices: [{ message: { content: '{not-valid-json' } }] }),
      })
    );
    await expect(
      llm.analyzeComplaint({ transcript: 'Pothole on main road', language: 'en' })
    ).rejects.toThrow(/Malformed JSON/i);

    // Invalid schema (unknown category)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  title: 'Test',
                  category: 'INVALID_CATEGORY',
                  description: 'Valid length description',
                  priority: 'HIGH',
                  severity: 4,
                }),
              },
            },
          ],
        }),
      })
    );
    await expect(
      llm.analyzeComplaint({ transcript: 'Pothole on main road', language: 'en' })
    ).rejects.toThrow();

    // API unavailable (HTTP 503)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        text: async () => 'Service unavailable',
      })
    );
    await expect(
      llm.analyzeComplaint({ transcript: 'Pothole on main road', language: 'en' })
    ).rejects.toThrow(/LLM HTTP 503/);

    // Timeout (AbortError)
    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortErr));
    await expect(
      llm.analyzeComplaint({ transcript: 'Pothole on main road', language: 'en' })
    ).rejects.toThrow(/timed out/i);
  });
});
