import type { ComplaintCategory, ComplaintPriority, SupportedLanguage } from '../../types/domain.js';

export interface AnalyzeComplaintInput {
  transcript: string;
  language: SupportedLanguage;
  city?: string;
  locality?: string;
  landmark?: string;
  affectedPeopleCount?: number;
}

export interface StructuredComplaintAnalysis {
  title: string;
  category: ComplaintCategory;
  subcategory: string;
  description: string;
  department: string;
  priority: ComplaintPriority;
  priorityReason: string;
  severity: number;
  sentiment: string;
  issueDuration: string | null;
  suggestedAction: string;
  missingInformation: string[];
  confidence: number;
  analysisSource: 'CONFIGURED_LLM' | 'LOCAL_DEMO_ENGINE';
  disclaimer: string;
}

export interface AIProvider {
  readonly name: string;
  isConfigured(): boolean;
  analyzeComplaint(input: AnalyzeComplaintInput): Promise<StructuredComplaintAnalysis>;
}
