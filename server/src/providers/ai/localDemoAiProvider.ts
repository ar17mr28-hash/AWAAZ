import { CATEGORY_TO_DEPARTMENT_NAME, type ComplaintCategory } from '../../types/domain.js';
import { evaluatePriorityIntelligence } from '../../services/priorityIntelligenceService.js';
import type {
  AIProvider,
  AnalyzeComplaintInput,
  StructuredComplaintAnalysis,
} from './aiProvider.js';

interface CategoryRule {
  category: ComplaintCategory;
  subcategory: string;
  terms: string[];
  suggestedAction: string;
  baseSeverity: number;
  titlePrefix: string;
}

const CATEGORY_RULES: CategoryRule[] = [
  {
    category: 'SANITATION',
    subcategory: 'Garbage collection & waste disposal',
    terms: [
      'garbage', 'trash', 'waste', 'rubbish', 'dustbin', 'bin', 'litter', 'stench',
      'smell', 'sweeping', 'kachra', 'kuda', 'safai',
      'कचरा', 'कूड़ा', 'गंदगी', 'सफाई', 'दुर्गंध', 'दुर्गंधी', 'कचराकुंडी',
    ],
    suggestedAction: 'Arrange garbage collection vehicle dispatch and sanitize the affected site.',
    baseSeverity: 3,
    titlePrefix: 'Uncollected garbage / sanitation issue',
  },
  {
    category: 'WATER',
    subcategory: 'Water supply & pipeline leakage',
    terms: [
      'water', 'pipeline', 'pipe', 'tap', 'drinking', 'supply', 'leakage', 'leak',
      'pressure', 'contaminated', 'pani', 'paani', 'nal',
      'पानी', 'पाणी', 'पाइप', 'पाइपलाइन', 'नल', 'नळ', 'जल', 'गळती',
    ],
    suggestedAction: 'Inspect distribution valve and pipeline integrity; restore clean water supply.',
    baseSeverity: 3,
    titlePrefix: 'Water supply / pipeline issue',
  },
  {
    category: 'ELECTRICITY',
    subcategory: 'Power outage & electrical hazard',
    terms: [
      'electricity', 'power', 'transformer', 'wire', 'wiring', 'short circuit',
      'sparking', 'voltage', 'current', 'bijli', 'vij',
      'बिजली', 'विज', 'वीज', 'करंट', 'ट्रांसफार्मर', 'तार', 'खांब', 'स्पार्किंग', 'शॉर्ट',
    ],
    suggestedAction: 'Dispatch electrical maintenance crew to inspect feeder lines and secure hazards.',
    baseSeverity: 4,
    titlePrefix: 'Electricity supply / wiring hazard',
  },
  {
    category: 'DRAINAGE',
    subcategory: 'Blocked drain & sewage overflow',
    terms: [
      'drain', 'drainage', 'sewer', 'sewage', 'manhole', 'gutter', 'waterlogging',
      'clogged', 'overflow', 'naali', 'gatar',
      'नाली', 'नाला', 'गटर', 'सीवर', 'मैनहोल', 'मॅनहोल', 'सांडपाणी',
    ],
    suggestedAction: 'Desilt blocked stormwater/sewage drain and verify manhole covers.',
    baseSeverity: 4,
    titlePrefix: 'Drainage blockage / sewage overflow',
  },
  {
    category: 'STREET_LIGHTING',
    subcategory: 'Streetlight outage & pole damage',
    terms: [
      'streetlight', 'street light', 'lamp', 'pole', 'dark', 'flickering', 'batti',
      'स्ट्रीट लाइट', 'पथदिवे', 'पथदिवा', 'दिवा', 'अंधेरा', 'अंधार',
    ],
    suggestedAction: 'Inspect streetlight feeder timer and replace non-functional luminaire.',
    baseSeverity: 3,
    titlePrefix: 'Non-functional streetlight issue',
  },
  {
    category: 'ROADS',
    subcategory: 'Potholes & road surface damage',
    terms: [
      'road', 'pothole', 'potholes', 'footpath', 'sidewalk', 'asphalt', 'pavement',
      'bridge', 'sadak', 'rasta', 'khadda',
      'सड़क', 'रस्ता', 'खड्डा', 'गड्ढा', 'फुटपाथ', 'पुल',
    ],
    suggestedAction: 'Inspect damaged road stretch and schedule patching / resurfacing.',
    baseSeverity: 3,
    titlePrefix: 'Road surface / pothole damage',
  },
  {
    category: 'TRAFFIC',
    subcategory: 'Traffic signal & intersection management',
    terms: [
      'traffic', 'signal', 'congestion', 'gridlock', 'jam', 'crossing', 'zebra',
      'ट्रैफिक', 'सिग्नल', 'वाहतुक', 'वाहतूक', 'चौक',
    ],
    suggestedAction: 'Inspect traffic signal controller and deploy intersection coordination.',
    baseSeverity: 3,
    titlePrefix: 'Traffic signal / congestion issue',
  },
  {
    category: 'PUBLIC_SAFETY',
    subcategory: 'Public hazard & safety obstruction',
    terms: [
      'safety', 'hazard', 'danger', 'unsafe', 'stray', 'encroachment',
      'broken fence', 'hanging cable', 'khatra', 'dhoka',
      'खतरा', 'धोका', 'असुरक्षित', 'सुरक्षा',
    ],
    suggestedAction: 'Dispatch safety inspection unit to barricade and mitigate hazard.',
    baseSeverity: 4,
    titlePrefix: 'Public safety hazard reported',
  },
  {
    category: 'ENVIRONMENT',
    subcategory: 'Pollution, open burning & green cover',
    terms: [
      'smoke', 'burning', 'pollution', 'tree', 'park', 'noise', 'air', 'dust', 'dhuan',
      'धुआं', 'धूर', 'प्रदूषण', 'झाड', 'पेड़', 'उद्यान', 'पर्यावरण',
    ],
    suggestedAction: 'Inspect environmental violation and enforce anti-burning / green-zone norms.',
    baseSeverity: 3,
    titlePrefix: 'Environmental / pollution concern',
  },
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function countRuleMatches(text: string, terms: string[]): number {
  let hits = 0;
  for (const term of terms) {
    // Match whole word/token across Latin and Devanagari scripts (avoids substring false matches)
    const regex = new RegExp(`(?<!\\p{L})${escapeRegExp(term)}(?!\\p{L})`, 'iu');
    if (regex.test(text)) {
      hits += 1;
    }
  }
  return hits;
}

function extractDuration(text: string): string | null {
  const patterns = [
    /(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(days|day|weeks|week|months|month|hours|hour)/i,
    /(\d+|एक|दो|तीन|चार|पांच|पाँच|छह|सात|आठ|दस)\s*(दिनों|दिन|हफ्ते|सप्ताह|महीने|घंटे)/i,
    /(\d+|एक|दोन|तीन|चार|पाच|सहा|सात|आठ|दहा)\s*(दिवसांपासून|दिवस|आठवडे|महिने|तास)/i,
  ];
  for (const p of patterns) {
    const match = text.match(p);
    if (match) return match[0].trim();
  }
  if (/\b(since yesterday|kal se|कालपासून)\b/i.test(text)) return 'Since yesterday';
  if (/\b(today|aaj|आज)\b/i.test(text)) return 'Reported today';
  return null;
}

function detectSentiment(text: string): string {
  if (/\b(urgent|emergency|dangerous|accident|immediately|critical|तुरंत|तातडीने|खतरनाक|धोकादायक)\b/i.test(text)) {
    return 'URGENT';
  }
  if (/\b(nobody|ignored|frustrated|terrible|worst|days|weeks|कोणीही|कोई नहीं|परेशान)\b/i.test(text)) {
    return 'FRUSTRATED';
  }
  if (/\b(please|request|kindly|कृपया)\b/i.test(text)) {
    return 'CONCERNED';
  }
  return 'CONCERNED';
}

function buildMissingInfo(input: AnalyzeComplaintInput, duration: string | null): string[] {
  const missing: string[] = [];
  if (!input.locality && !/\b(road|street|lane|nagar|colony|society|sector|chowk|रोड|सोसायटी|कॉलोनी|नगर)\b/i.test(input.transcript)) {
    missing.push('Exact locality or street name');
  }
  if (!input.landmark && !/\b(near|opposite|outside|behind|beside|जवळ|पास|बाहेर|बाहर)\b/i.test(input.transcript)) {
    missing.push('Nearby landmark for faster field team navigation');
  }
  if (!duration) {
    missing.push('Approximate duration of the issue (how long it has persisted)');
  }
  return missing;
}

function buildStructuredDescription(
  input: AnalyzeComplaintInput,
  rule: CategoryRule,
  duration: string | null
): string {
  const locationParts = [input.locality, input.city].filter(Boolean).join(', ');
  const locationClause = locationParts ? ` in ${locationParts}` : '';
  const landmarkClause = input.landmark ? ` (near ${input.landmark})` : '';
  const durationClause = duration ? ` Reported duration: ${duration}.` : '';

  if (input.language === 'en') {
    const clean = input.transcript.trim().replace(/\s+/g, ' ');
    return `${clean}${locationClause ? ` Location: ${locationParts}${landmarkClause}.` : ''}${durationClause}`;
  }

  const langLabel = input.language === 'hi' ? 'Hindi' : 'Marathi';
  return `Citizen reported a ${rule.subcategory.toLowerCase()} issue${locationClause}${landmarkClause} in ${langLabel}.${durationClause} Original ${langLabel} statement preserved below for verification: "${input.transcript.trim()}"`;
}

export class LocalDemoAIProvider implements AIProvider {
  readonly name = 'LocalDemoAIProvider';

  isConfigured(): boolean {
    return true;
  }

  async analyzeComplaint(input: AnalyzeComplaintInput): Promise<StructuredComplaintAnalysis> {
    const text = `${input.transcript} ${input.locality ?? ''} ${input.landmark ?? ''}`.trim();

    let bestRule: CategoryRule | null = null;
    let bestHits = 0;

    for (const rule of CATEGORY_RULES) {
      const hits = countRuleMatches(text, rule.terms);
      if (hits > bestHits) {
        bestHits = hits;
        bestRule = rule;
      }
    }

    const matchedRule: CategoryRule = bestRule ?? {
      category: 'OTHER',
      subcategory: 'General civic grievance',
      terms: [],
      suggestedAction: 'Route to municipal citizen facilitation desk for triage and verification.',
      baseSeverity: 2,
      titlePrefix: 'Civic grievance reported',
    };

    const issueDuration = extractDuration(input.transcript);
    const sentiment = detectSentiment(input.transcript);
    const missingInformation = buildMissingInfo(input, issueDuration);

    const priorityEval = evaluatePriorityIntelligence({
      text,
      category: matchedRule.category,
      issueDuration,
      affectedPeopleCount: input.affectedPeopleCount,
      baseSeverity: matchedRule.baseSeverity,
    });

    const locationTag = input.locality || input.city ? ` near ${input.locality || input.city}` : '';
    const durationTag = issueDuration ? ` (${issueDuration})` : '';
    const title = `${matchedRule.titlePrefix}${locationTag}${durationTag}`.slice(0, 140);

    const department = CATEGORY_TO_DEPARTMENT_NAME[matchedRule.category];
    const confidence = bestHits > 0 ? Math.min(0.94, 0.78 + bestHits * 0.06) : 0.65;

    return {
      title,
      category: matchedRule.category,
      subcategory: matchedRule.subcategory,
      description: buildStructuredDescription(input, matchedRule, issueDuration),
      department,
      priority: priorityEval.priority,
      priorityReason: priorityEval.reason,
      severity: priorityEval.severity,
      sentiment,
      issueDuration,
      suggestedAction: matchedRule.suggestedAction,
      missingInformation,
      confidence: Number(confidence.toFixed(2)),
      analysisSource: 'LOCAL_DEMO_ENGINE',
      disclaimer:
        'Demo-generated structured analysis using deterministic local rules. Review and edit before submitting to the AWAAZ demo system.',
    };
  }
}
