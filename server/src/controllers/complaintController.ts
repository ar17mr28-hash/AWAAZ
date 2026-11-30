import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import {
  analyzeComplaintWithProvider,
  getAIProviderStatus,
} from '../providers/ai/index.js';
import {
  createComplaint,
  getComplaintDetail,
  getComplaintTimeline,
  listCitizenComplaints,
  updateCitizenComplaint,
} from '../services/complaintService.js';
import { findDuplicateCandidates } from '../services/duplicateDetectionService.js';
import {
  analyzeComplaintSchema,
  checkDuplicatesSchema,
  createComplaintSchema,
  updateComplaintSchema,
} from '../validators/complaintValidators.js';

export async function analyzeComplaintHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const input = analyzeComplaintSchema.parse(req.body);
    const analysis = await analyzeComplaintWithProvider(input);
    res.json({
      analysis,
      providerStatus: getAIProviderStatus(),
    });
  } catch (err) {
    next(err);
  }
}

export async function checkDuplicatesHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const input = checkDuplicatesSchema.parse(req.body);
    const matches = await findDuplicateCandidates(input);
    res.json({
      hasPotentialDuplicates: matches.length > 0,
      warning:
        matches.length > 0
          ? 'Similar complaints may already exist in this area.'
          : null,
      matches,
    });
  } catch (err) {
    next(err);
  }
}

export async function createComplaintHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // Support both JSON and multipart/form-data (payload field or flat fields)
    let rawBody: unknown = req.body;
    if (typeof req.body?.payload === 'string') {
      try {
        rawBody = JSON.parse(req.body.payload);
      } catch {
        throw new AppError(400, 'Invalid JSON payload in complaint submission');
      }
    }
    const input = createComplaintSchema.parse(rawBody);
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];

    const complaint = await createComplaint(
      req.user!.id,
      req.user!.name,
      input,
      files
    );

    res.status(201).json({
      complaint,
      notice: 'Submitted to AWAAZ Demo System — Not an official government submission.',
    });
  } catch (err) {
    next(err);
  }
}

export async function listMyComplaintsHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await listCitizenComplaints(req.user!.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getComplaintHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const complaint = await getComplaintDetail(
      String(req.params.id),
      req.user!.id,
      req.user!.role
    );
    res.json({ complaint });
  } catch (err) {
    next(err);
  }
}

export async function updateComplaintHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const input = updateComplaintSchema.parse(req.body);
    const complaint = await updateCitizenComplaint(
      String(req.params.id),
      req.user!.id,
      input
    );
    res.json({ complaint });
  } catch (err) {
    next(err);
  }
}

export async function getTimelineHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const timeline = await getComplaintTimeline(
      String(req.params.id),
      req.user!.id,
      req.user!.role
    );
    res.json(timeline);
  } catch (err) {
    next(err);
  }
}
