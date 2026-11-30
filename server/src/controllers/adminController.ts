import type { NextFunction, Request, Response } from 'express';
import {
  addAdminNote,
  assignComplaintDepartment,
  getAdminAnalytics,
  getAdminDashboardData,
  listAdminComplaints,
  listDepartments,
  updateComplaintStatus,
} from '../services/adminService.js';
import {
  addAdminNoteSchema,
  adminFilterSchema,
  assignDepartmentSchema,
  updateStatusSchema,
} from '../validators/adminValidators.js';

export async function adminDashboardHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await getAdminDashboardData({
      role: req.user!.role,
      departmentId: req.user!.departmentId,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function adminComplaintsHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const filters = adminFilterSchema.parse(req.query);
    const result = await listAdminComplaints(filters, {
      role: req.user!.role,
      departmentId: req.user!.departmentId,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function adminUpdateStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const input = updateStatusSchema.parse(req.body);
    const updated = await updateComplaintStatus(
      String(req.params.id),
      {
        id: req.user!.id,
        name: req.user!.name,
        role: req.user!.role,
        departmentId: req.user!.departmentId,
      },
      input
    );
    res.json({ complaint: updated });
  } catch (err) {
    next(err);
  }
}

export async function adminAssignDepartmentHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const input = assignDepartmentSchema.parse(req.body);
    const updated = await assignComplaintDepartment(
      String(req.params.id),
      { id: req.user!.id, name: req.user!.name, role: req.user!.role },
      input
    );
    res.json({ complaint: updated });
  } catch (err) {
    next(err);
  }
}

export async function adminAddNoteHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const input = addAdminNoteSchema.parse(req.body);
    const note = await addAdminNote(
      String(req.params.id),
      { id: req.user!.id },
      input
    );
    res.status(201).json({ note });
  } catch (err) {
    next(err);
  }
}

export async function adminAnalyticsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const analytics = await getAdminAnalytics();
    res.json(analytics);
  } catch (err) {
    next(err);
  }
}

export async function adminDepartmentsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const departments = await listDepartments();
    res.json({ departments });
  } catch (err) {
    next(err);
  }
}
