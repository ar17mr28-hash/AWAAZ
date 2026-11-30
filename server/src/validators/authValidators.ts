import { z } from 'zod';
import { SUPPORTED_LANGUAGES } from '../types/domain.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(100),
  phone: z.string().trim().max(20).optional(),
  city: z.string().trim().max(60).optional(),
  preferredLang: z.enum(SUPPORTED_LANGUAGES).optional().default('en'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const guestDemoSchema = z.object({
  name: z.string().trim().min(2).max(60).optional().default('Demo Citizen'),
  preferredLang: z.enum(SUPPORTED_LANGUAGES).optional().default('en'),
  city: z.string().trim().max(60).optional().default('Pune'),
});
