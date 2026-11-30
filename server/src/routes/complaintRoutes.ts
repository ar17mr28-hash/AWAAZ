import { Router } from 'express';
import {
  analyzeComplaintHandler,
  checkDuplicatesHandler,
  createComplaintHandler,
  getComplaintHandler,
  getTimelineHandler,
  listMyComplaintsHandler,
  updateComplaintHandler,
} from '../controllers/complaintController.js';
import { requireAuth } from '../middleware/auth.js';
import { aiAnalyzeLimiter } from '../middleware/rateLimiter.js';
import { uploadEvidenceMiddleware } from '../middleware/upload.js';

const router = Router();

router.use(requireAuth);

router.post('/analyze', aiAnalyzeLimiter, analyzeComplaintHandler);
router.post('/duplicates', checkDuplicatesHandler);
router.post(
  '/',
  uploadEvidenceMiddleware.array('attachments', 4),
  createComplaintHandler
);
router.get('/', listMyComplaintsHandler);
router.get('/:id', getComplaintHandler);
router.patch('/:id', updateComplaintHandler);
router.get('/:id/timeline', getTimelineHandler);

export default router;
