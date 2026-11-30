import { Router } from 'express';
import {
  getSpeechProvidersHandler,
  transcribeSpeechHandler,
} from '../controllers/speechController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/providers', getSpeechProvidersHandler);
router.post('/transcribe', requireAuth, transcribeSpeechHandler);

export default router;
