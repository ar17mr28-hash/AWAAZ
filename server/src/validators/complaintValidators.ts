import { z } from 'zod';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  SUPPORTED_LANGUAGES,
} from '../types/domain.js';

export const analyzeComplaintSchema = z.object({
  transcript: z
    .string()
    .trim()
    .min(8, 'Please describe the problem in at least 8 characters')
    .max(4000),
  language: z.enum(SUPPORTED_LANGUAGES).default('en'),
  city: z.string().trim().max(80).optional(),
  locality: z.string().trim().max(120).optional(),
  landmark: z.string().trim().max(160).optional(),
  affectedPeopleCount: z.coerce.number().int().positive().max(100000).optional(),
});

export const createComplaintSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(180),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(4000),
  originalTranscript: z.string().trim().min(5).max(4000),
  language: z.enum(SUPPORTED_LANGUAGES).default('en'),
  category: z.enum(COMPLAINT_CATEGORIES),
  subcategory: z.string().trim().min(2).max(100).default('General'),
  suggestedDepartment: z.string().trim().min(2).max(120),
  priority: z.enum(COMPLAINT_PRIORITIES),
  priorityReason: z.string().trim().max(500).optional(),
  severity: z.coerce.number().int().min(1).max(5).default(3),
  sentiment: z.string().trim().max(40).default('CONCERNED'),
  issueDuration: z.string().trim().max(100).optional().nullable(),
  suggestedAction: z.string().trim().max(500).optional().nullable(),
  missingInformation: z.array(z.string().trim().max(200)).optional().default([]),
  aiConfidence: z.coerce.number().min(0).max(1).default(0.85),
  aiSource: z.string().trim().max(60).default('LOCAL_DEMO_ENGINE'),
  address: z.string().trim().min(3, 'Address is required').max(300),
  city: z.string().trim().min(2, 'City is required').max(80),
  locality: z.string().trim().min(2, 'Locality is required').max(120),
  landmark: z.string().trim().max(160).optional().nullable(),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  linkedParentId: z.string().trim().optional().nullable(),
});

export const updateComplaintSchema = z.object({
  title: z.string().trim().min(5).max(180).optional(),
  description: z.string().trim().min(10).max(4000).optional(),
  address: z.string().trim().min(3).max(300).optional(),
  landmark: z.string().trim().max(160).optional().nullable(),
  linkedParentId: z.string().trim().optional().nullable(),
});

export const checkDuplicatesSchema = z.object({
  category: z.enum(COMPLAINT_CATEGORIES),
  city: z.string().trim().min(2),
  locality: z.string().trim().min(2),
  description: z.string().trim().min(5),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
});
