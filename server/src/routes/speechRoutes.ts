import { Router } from 'express';
import {
  getSpeechProvidersHandler,
  transcribeSpeechHandler,
} from '../controllers/speechController.js';

const router = Router();

router.get('/providers', getSpeechProvidersHandler);
router.post('/transcribe', transcribeSpeechHandler);

export default router;
