import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import type { AuthUser } from '../middleware/auth.js';
import type { SupportedLanguage, UserRole } from '../types/domain.js';

function signToken(user: AuthUser): string {
  return jwt.sign(user, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

function sanitizeUser(user: {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  city: string | null;
  preferredLang: string;
  isGuest: boolean;
  departmentId: string | null;
  createdAt: Date;
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as UserRole,
    phone: user.phone,
    city: user.city,
    preferredLang: user.preferredLang as SupportedLanguage,
    isGuest: user.isGuest,
    departmentId: user.departmentId,
    createdAt: user.createdAt,
  };
}

export async function registerCitizen(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  city?: string;
  preferredLang?: SupportedLanguage;
}) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AppError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'CITIZEN',
      phone: input.phone ?? null,
      city: input.city ?? null,
      preferredLang: input.preferredLang ?? 'en',
      isGuest: false,
    },
  });

  const token = signToken({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as UserRole,
    departmentId: user.departmentId,
    isGuest: user.isGuest,
  });

  return { user: sanitizeUser(user), token };
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    throw new AppError(401, 'Invalid email or password');
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, 'Invalid email or password');
  }

  const token = signToken({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as UserRole,
    departmentId: user.departmentId,
    isGuest: user.isGuest,
  });

  return { user: sanitizeUser(user), token };
}

export async function createGuestDemoSession(input: {
  name: string;
  preferredLang: SupportedLanguage;
  city: string;
}) {
  const guestSuffix = crypto.randomBytes(4).toString('hex');
  const guestEmail = `guest-${guestSuffix}@demo.awaaz.local`;
  const passwordHash = await bcrypt.hash(crypto.randomUUID(), 8);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: guestEmail,
      passwordHash,
      role: 'CITIZEN',
      city: input.city,
      preferredLang: input.preferredLang,
      isGuest: true,
    },
  });

  const token = signToken({
    id: user.id,
    email: user.email,
    name: user.name,
    role: 'CITIZEN',
    departmentId: null,
    isGuest: true,
  });

  return { user: sanitizeUser(user), token };
}

export async function getUserById(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { department: { select: { id: true, name: true, code: true } } },
  });
  if (!user) {
    throw new AppError(404, 'User not found');
  }
  return {
    ...sanitizeUser(user),
    department: user.department,
  };
}
