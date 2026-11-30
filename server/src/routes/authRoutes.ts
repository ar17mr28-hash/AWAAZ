import { Router } from 'express';
import {
  guestDemoHandler,
  loginHandler,
  logoutHandler,
  meHandler,
  registerHandler,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/register', authLimiter, registerHandler);
router.post('/login', authLimiter, loginHandler);
router.post('/guest', authLimiter, guestDemoHandler);
router.post('/logout', logoutHandler);
router.get('/me', requireAuth, meHandler);

export default router;
