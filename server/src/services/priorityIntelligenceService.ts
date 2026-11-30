import type { ComplaintCategory, ComplaintPriority } from '../types/domain.js';

export interface PriorityEvaluationInput {
  text: string;
  category: ComplaintCategory;
  issueDuration: string | null;
  affectedPeopleCount?: number;
  baseSeverity: number;
}

export interface PriorityEvaluationResult {
  priority: ComplaintPriority;
  severity: number;
  reason: string;
}

const CRITICAL_SAFETY_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /(?<!\p{L})(live wire|exposed wire|electrocution|sparking|short circuit|transformer fire|करंट|बिजली का तार|बिजली के तार|खुले तार|स्पार्किंग|शॉर्ट सर्किट|विजेची तार|उघडी तार)(?!\p{L})/iu, label: 'Electrical / live wire hazard' },
  { pattern: /(?<!\p{L})(open manhole|missing manhole|collapsed|sinkhole|road cave|ब्रिज|मैनहोल खुला|मॅनहोल उघडे)(?!\p{L})/iu, label: 'Open manhole or structural collapse risk' },
  { pattern: /(?<!\p{L})(contaminated|sewage in water|muddy water|poison|toxic|गंदा पानी|दूषित पाणी|नाले का पानी)(?!\p{L})/iu, label: 'Potable water contamination health risk' },
  { pattern: /(?<!\p{L})(gas leak|fire|flooding|submerged|burst|फट गई|बाढ़|पाइप फुटली)(?!\p{L})/iu, label: 'Active utility burst / flooding / fire hazard' },
  { pattern: /(?<!\p{L})(accident|skid|injured|crash|collision|दुर्घटना|अपघात|घसरले)(?!\p{L})/iu, label: 'Active accident or injury reports' },
];

const HIGH_URGENCY_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /(?<!\p{L})(no water|water cut|no electricity|power cut|blackout|overflowing|blocked drain|dark|no streetlight|पाणी नाही|पानी नहीं|अंधेरा|अंधार|बंद है|बंद आहे)(?!\p{L})/iu, label: 'Disruption of essential civic service' },
  { pattern: /(?<!\p{L})(hospital|school|clinic|bus stand|metro|अस्पताल|शाळा|स्कूल)(?!\p{L})/iu, label: 'Proximity to sensitive public facility (school/hospital/transit)' },
];

const WORD_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  एक: 1, दो: 2, दोन: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, पाच: 5, छह: 6, सहा: 6, सात: 7, आठ: 8, नौ: 9, नऊ: 9, दस: 10, दहा: 10,
};

function parseNumToken(token: string): number {
  const numeric = Number(token);
  if (!Number.isNaN(numeric)) return numeric;
  return WORD_NUMBERS[token.toLowerCase()] ?? 0;
}

function extractDurationDays(duration: string | null, text: string): number {
  const source = `${duration ?? ''} ${text}`;
  const dayMatch = source.match(
    /(\d+|one|two|three|four|five|six|seven|eight|nine|ten|एक|दो|दोन|तीन|चार|पांच|पाँच|पाच|छह|सहा|सात|आठ|नौ|नऊ|दस|दहा)\s*(day|days|din|dino|दिन|दिनों|दिवस|दिवसांपासून)/iu
  );
  if (dayMatch) return parseNumToken(dayMatch[1]);

  const weekMatch = source.match(
    /(\d+|one|two|three|four|एक|दो|दोन|तीन|चार)\s*(week|weeks|hafte|सप्ताह|आठवडे)/iu
  );
  if (weekMatch) return parseNumToken(weekMatch[1]) * 7;

  const monthMatch = source.match(
    /(\d+|one|two|three|एक|दो|दोन|तीन)\s*(month|months|mahine|महीने|महिने)/iu
  );
  if (monthMatch) return parseNumToken(monthMatch[1]) * 30;
  return 0;
}

/**
 * Transparent rule-based Priority Intelligence.
 * Explicitly evaluates safety risks, essential service disruption, duration, and affected scale —
 * never treating emotional sentiment alone as emergency severity.
 */
export function evaluatePriorityIntelligence(
  input: PriorityEvaluationInput
): PriorityEvaluationResult {
  const reasons: string[] = [];
  let score = Math.max(1, Math.min(5, input.baseSeverity));

  for (const rule of CRITICAL_SAFETY_PATTERNS) {
    if (rule.pattern.test(input.text)) {
      score = 5;
      reasons.push(rule.label);
    }
  }

  for (const rule of HIGH_URGENCY_PATTERNS) {
    if (rule.pattern.test(input.text)) {
      score = Math.max(score, 4);
      reasons.push(rule.label);
    }
  }

  const days = extractDurationDays(input.issueDuration, input.text);
  if (days >= 5) {
    score = Math.max(score, 4);
    reasons.push(`Prolonged duration (${days}+ days unresolved)`);
  } else if (days >= 2) {
    score = Math.max(score, 3);
    reasons.push(`Multi-day persistence (${days} days)`);
  }

  if (input.affectedPeopleCount && input.affectedPeopleCount >= 50) {
    score = Math.max(score, 4);
    reasons.push(`Large affected population (~${input.affectedPeopleCount} citizens)`);
  }

  if (input.category === 'PUBLIC_SAFETY' || input.category === 'ELECTRICITY') {
    score = Math.max(score, 4);
    reasons.push(`${input.category.replace('_', ' ')} category baseline safety elevation`);
  }

  let priority: ComplaintPriority = 'MEDIUM';
  if (score >= 5) priority = 'CRITICAL';
  else if (score === 4) priority = 'HIGH';
  else if (score === 3) priority = 'MEDIUM';
  else priority = 'LOW';

  if (reasons.length === 0) {
    reasons.push('Standard civic service request with no acute public safety risk detected');
  }

  return {
    priority,
    severity: score,
    reason: `Rule-based assessment (${priority}, severity ${score}/5): ${reasons.join('; ')}.`,
  };
}
