import { Router } from 'express';
import {
  adminAddNoteHandler,
  adminAnalyticsHandler,
  adminAssignDepartmentHandler,
  adminComplaintsHandler,
  adminDashboardHandler,
  adminDepartmentsHandler,
  adminUpdateStatusHandler,
} from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('ADMIN', 'DEPARTMENT_OFFICER'));

router.get('/dashboard', adminDashboardHandler);
router.get('/complaints', adminComplaintsHandler);
router.patch('/complaints/:id/status', adminUpdateStatusHandler);
router.patch('/complaints/:id/assign', adminAssignDepartmentHandler);
router.post('/complaints/:id/notes', adminAddNoteHandler);
router.get('/analytics', adminAnalyticsHandler);
router.get('/departments', adminDepartmentsHandler);

export default router;
