import { prisma } from '../lib/prisma.js';
import type { ComplaintCategory } from '../types/domain.js';

export interface DuplicateMatch {
  complaintId: string;
  complaintCode: string;
  title: string;
  status: string;
  locality: string;
  city: string;
  createdAt: Date;
  similarityScore: number;
  distanceKm: number | null;
  reason: string;
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'in', 'on', 'at', 'for', 'to', 'of', 'is', 'are', 'was',
  'has', 'have', 'been', 'our', 'near', 'outside', 'and', 'or', 'this', 'that',
  'from', 'with', 'days', 'day', 'issue', 'problem', 'complaint', 'reported',
]);

function tokenize(text: string): Set<string> {
  const tokens = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
  return new Set(tokens);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Smart Duplicate Detection:
 * Evaluates category, locality/geo proximity, description token similarity, and recency.
 * Never silently merges complaints — surfaces candidates for citizen linking or admin review.
 */
export async function findDuplicateCandidates(input: {
  category: ComplaintCategory;
  city: string;
  locality: string;
  description: string;
  latitude?: number | null;
  longitude?: number | null;
  excludeComplaintId?: string;
}): Promise<DuplicateMatch[]> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 3600 * 1000);

  const candidates = await prisma.complaint.findMany({
    where: {
      category: input.category,
      status: { not: 'REJECTED' },
      createdAt: { gte: thirtyDaysAgo },
      ...(input.excludeComplaintId ? { id: { not: input.excludeComplaintId } } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const inputTokens = tokenize(input.description);
  const normLocality = input.locality.trim().toLowerCase();
  const normCity = input.city.trim().toLowerCase();

  const matches: DuplicateMatch[] = [];

  for (const c of candidates) {
    const candidateTokens = tokenize(`${c.title} ${c.description}`);
    const textSim = jaccardSimilarity(inputTokens, candidateTokens);

    const sameCity = c.city.trim().toLowerCase() === normCity;
    const sameLocality =
      c.locality.trim().toLowerCase() === normLocality ||
      c.locality.toLowerCase().includes(normLocality) ||
      normLocality.includes(c.locality.toLowerCase());

    let distanceKm: number | null = null;
    if (
      input.latitude != null &&
      input.longitude != null &&
      c.latitude != null &&
      c.longitude != null
    ) {
      distanceKm = Number(
        haversineDistanceKm(input.latitude, input.longitude, c.latitude, c.longitude).toFixed(2)
      );
    }

    const geoClose = distanceKm !== null && distanceKm <= 1.5;
    if (!sameLocality && !geoClose) continue;

    const locationBoost = geoClose ? 0.35 : sameLocality && sameCity ? 0.3 : 0.15;
    const score = Number(Math.min(0.99, 0.25 + locationBoost + textSim * 0.5).toFixed(2));

    if (score >= 0.55) {
      const reasons: string[] = [`Same category (${input.category})`];
      if (distanceKm !== null) reasons.push(`~${distanceKm} km away`);
      else if (sameLocality) reasons.push(`Same locality (${c.locality})`);
      if (textSim >= 0.15) reasons.push('Similar issue keywords');

      matches.push({
        complaintId: c.id,
        complaintCode: c.complaintCode,
        title: c.title,
        status: c.status,
        locality: c.locality,
        city: c.city,
        createdAt: c.createdAt,
        similarityScore: score,
        distanceKm,
        reason: reasons.join(' · '),
      });
    }
  }

  return matches.sort((a, b) => b.similarityScore - a.similarityScore).slice(0, 5);
}
