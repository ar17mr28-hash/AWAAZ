import type { ComplaintCategory, ComplaintPriority, ComplaintStatus } from '../types';

export const CATEGORY_LABELS: Record<ComplaintCategory, string> = {
  ROADS: 'Roads & Footpaths',
  WATER: 'Water Supply',
  ELECTRICITY: 'Electricity',
  SANITATION: 'Sanitation & Waste',
  DRAINAGE: 'Stormwater & Drainage',
  PUBLIC_SAFETY: 'Public Safety',
  STREET_LIGHTING: 'Street Lighting',
  TRAFFIC: 'Traffic & Signals',
  ENVIRONMENT: 'Environment & Parks',
  OTHER: 'Other Civic Issue',
};

export const STATUS_LABELS: Record<ComplaintStatus, string> = {
  SUBMITTED: 'Submitted (Demo)',
  UNDER_REVIEW: 'Under Review',
  ASSIGNED: 'Assigned to Dept',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  REJECTED: 'Closed / Rejected',
};

export const PRIORITY_LABELS: Record<ComplaintPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDurationSeconds(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
