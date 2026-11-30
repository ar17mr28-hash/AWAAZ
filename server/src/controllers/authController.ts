import type { NextFunction, Request, Response } from 'express';
import {
  createGuestDemoSession,
  getUserById,
  loginUser,
  registerCitizen,
} from '../services/authService.js';
import {
  guestDemoSchema,
  loginSchema,
  registerSchema,
} from '../validators/authValidators.js';

const COOKIE_NAME = 'awaaz_token';

function setAuthCookie(res: Response, token: string) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export async function registerHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = registerSchema.parse(req.body);
    const result = await registerCitizen(input);
    setAuthCookie(res, result.token);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function loginHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = loginSchema.parse(req.body);
    const result = await loginUser(input);
    setAuthCookie(res, result.token);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function guestDemoHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = guestDemoSchema.parse(req.body ?? {});
    const result = await createGuestDemoSession(input);
    setAuthCookie(res, result.token);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function logoutHandler(_req: Request, res: Response) {
  res.clearCookie(COOKIE_NAME);
  res.json({ message: 'Logged out successfully' });
}

export async function meHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await getUserById(req.user!.id);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}
