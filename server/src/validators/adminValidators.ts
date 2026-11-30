import { z } from 'zod';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../types/domain.js';

export const updateStatusSchema = z.object({
  status: z.enum(COMPLAINT_STATUSES),
  comment: z.string().trim().min(3, 'Please provide a status update message').max(1000),
  resolutionSummary: z.string().trim().max(1500).optional(),
});

export const assignDepartmentSchema = z.object({
  departmentId: z.string().trim().min(1, 'Department ID is required'),
  comment: z.string().trim().max(500).optional(),
});

export const addAdminNoteSchema = z.object({
  note: z.string().trim().min(2, 'Note cannot be empty').max(1500),
  isInternal: z.boolean().default(true),
});

export const adminFilterSchema = z.object({
  search: z.string().trim().optional(),
  category: z.enum(COMPLAINT_CATEGORIES).optional(),
  priority: z.enum(COMPLAINT_PRIORITIES).optional(),
  status: z.enum(COMPLAINT_STATUSES).optional(),
  departmentId: z.string().trim().optional(),
  locality: z.string().trim().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(25),
});
