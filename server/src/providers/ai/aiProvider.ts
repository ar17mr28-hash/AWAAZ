import type { ComplaintCategory, ComplaintPriority, SupportedLanguage } from '../../types/domain.js';

export interface AnalyzeComplaintInput {
  transcript: string;
  language: SupportedLanguage;
  city?: string;
  locality?: string;
  landmark?: string;
  affectedPeopleCount?: number;
}

export interface ExtractedLocation {
  city: string | null;
  locality: string | null;
  landmark: string | null;
}

export interface SupportingDetails {
  issue_duration: string | null;
  affected_people_count: number | null;
  suggested_department: string;
  suggested_action: string;
  priority_reason: string;
}

export interface StructuredComplaintAnalysis {
  title: string;
  category: ComplaintCategory;
  subcategory: string;
  description: string;
  location: ExtractedLocation;
  urgency: ComplaintPriority;
  supporting_details: SupportingDetails;
  missing_information: string[];
  // Compatibility aliases used across existing UI & persistence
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
