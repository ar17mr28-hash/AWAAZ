export type UserRole = 'CITIZEN' | 'ADMIN' | 'DEPARTMENT_OFFICER';

export type SupportedLanguage = 'en' | 'hi' | 'mr';

export type ComplaintCategory =
  | 'ROADS'
  | 'WATER'
  | 'ELECTRICITY'
  | 'SANITATION'
  | 'DRAINAGE'
  | 'PUBLIC_SAFETY'
  | 'STREET_LIGHTING'
  | 'TRAFFIC'
  | 'ENVIRONMENT'
  | 'OTHER';

export type ComplaintPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ComplaintStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'REJECTED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  city?: string | null;
  preferredLang: SupportedLanguage;
  isGuest?: boolean;
  departmentId?: string | null;
  department?: {
    id: string;
    name: string;
    code: string;
  } | null;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  description: string;
  slaHours: number;
  contactEmail?: string | null;
  isActive: boolean;
  _count?: {
    complaints: number;
    officers?: number;
  };
}

export interface StructuredComplaintAnalysis {
  title: string;
  category: ComplaintCategory;
  subcategory: string;
  description: string;
  location?: {
    city: string | null;
    locality: string | null;
    landmark: string | null;
  };
  urgency?: ComplaintPriority;
  supporting_details?: {
    issue_duration: string | null;
    affected_people_count: number | null;
    suggested_department: string;
    suggested_action: string;
    priority_reason: string;
  };
  missing_information?: string[];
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

export interface ComplaintAttachment {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
}

export interface ComplaintTimelineEvent {
  id: string;
  status: ComplaintStatus;
  title: string;
  message: string;
  actorName: string;
  actorRole: string;
  isPublic: boolean;
  createdAt: string;
}

export interface AdminNoteItem {
  id: string;
  note: string;
  isInternal: boolean;
  createdAt: string;
  author: {
    id: string;
    name: string;
    role: string;
  };
}

export interface DuplicateMatch {
  complaintId: string;
  complaintCode: string;
  title: string;
  status: ComplaintStatus;
  locality: string;
  city: string;
  createdAt: string;
  similarityScore: number;
  distanceKm: number | null;
  reason: string;
}

export interface Complaint {
  id: string;
  complaintCode: string;
  citizenId: string;
  citizen?: {
    id: string;
    name: string;
    email: string;
    city?: string | null;
  };
  title: string;
  description: string;
  originalTranscript: string;
  language: SupportedLanguage;
  category: ComplaintCategory;
  subcategory: string;
  departmentId?: string | null;
  department?: {
    id: string;
    name: string;
    code: string;
    slaHours?: number;
  } | null;
  suggestedDepartment: string;
  priority: ComplaintPriority;
  priorityReason: string;
  severity: number;
  sentiment: string;
  issueDuration?: string | null;
  suggestedAction?: string | null;
  missingInformation: string;
  aiConfidence: number;
  aiSource: string;
  address: string;
  city: string;
  locality: string;
  landmark?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status: ComplaintStatus;
  submissionMode: string;
  isDemoData: boolean;
  resolutionSummary?: string | null;
  linkedParentId?: string | null;
  linkedParent?: {
    id: string;
    complaintCode: string;
    title: string;
    status: ComplaintStatus;
  } | null;
  attachments?: ComplaintAttachment[];
  timeline?: ComplaintTimelineEvent[];
  adminNotes?: AdminNoteItem[];
  duplicateMatches?: Array<{
    id: string;
    similarityScore: number;
    distanceKm: number | null;
    reason: string;
    status: string;
    candidateComplaint: {
      id: string;
      complaintCode: string;
      title: string;
      status: ComplaintStatus;
      locality: string;
      city: string;
      createdAt: string;
    };
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface IssueCluster {
  clusterKey: string;
  city: string;
  locality: string;
  category: ComplaintCategory;
  totalComplaints: number;
  openComplaints: number;
  criticalCount: number;
  latestReportedAt: string;
  sampleCodes: string[];
}
