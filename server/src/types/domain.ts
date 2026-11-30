export const USER_ROLES = ['CITIZEN', 'ADMIN', 'DEPARTMENT_OFFICER'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const COMPLAINT_CATEGORIES = [
  'ROADS',
  'WATER',
  'ELECTRICITY',
  'SANITATION',
  'DRAINAGE',
  'PUBLIC_SAFETY',
  'STREET_LIGHTING',
  'TRAFFIC',
  'ENVIRONMENT',
  'OTHER',
] as const;
export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

export const COMPLAINT_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export type ComplaintPriority = (typeof COMPLAINT_PRIORITIES)[number];

export const COMPLAINT_STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'REJECTED',
] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const SUPPORTED_LANGUAGES = ['en', 'hi', 'mr'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const CATEGORY_TO_DEPARTMENT_CODE: Record<ComplaintCategory, string> = {
  SANITATION: 'DEPT-SAN',
  WATER: 'DEPT-WAT',
  ROADS: 'DEPT-RDS',
  ELECTRICITY: 'DEPT-ELC',
  DRAINAGE: 'DEPT-DRN',
  STREET_LIGHTING: 'DEPT-STL',
  TRAFFIC: 'DEPT-TRF',
  PUBLIC_SAFETY: 'DEPT-TRF',
  ENVIRONMENT: 'DEPT-ENV',
  OTHER: 'DEPT-SAN',
};

export const CATEGORY_TO_DEPARTMENT_NAME: Record<ComplaintCategory, string> = {
  SANITATION: 'Municipal Sanitation Department',
  WATER: 'Water Supply & Pipeline Board',
  ROADS: 'Roads & Public Works Department',
  ELECTRICITY: 'Urban Electricity Distribution',
  DRAINAGE: 'Stormwater & Drainage Engineering',
  STREET_LIGHTING: 'Street Lighting Cell',
  TRAFFIC: 'Traffic & Public Safety Coordination',
  PUBLIC_SAFETY: 'Traffic & Public Safety Coordination',
  ENVIRONMENT: 'Environment & Parks Authority',
  OTHER: 'Municipal Citizen Facilitation Cell',
};
