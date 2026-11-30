import { prisma } from '../lib/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { findDuplicateCandidates } from './duplicateDetectionService.js';
import { evaluatePriorityIntelligence } from './priorityIntelligenceService.js';
import type { ComplaintCategory, ComplaintPriority } from '../types/domain.js';

async function generateUniqueComplaintCode(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.complaint.count();
  let seq = 101 + count;

  for (let attempt = 0; attempt < 15; attempt++) {
    const code = `AWZ-${year}-${String(seq + attempt).padStart(6, '0')}`;
    const exists = await prisma.complaint.findUnique({
      where: { complaintCode: code },
      select: { id: true },
    });
    if (!exists) return code;
  }
  return `AWZ-${year}-${Date.now().toString().slice(-6)}`;
}

export async function createComplaint(
  citizenId: string,
  citizenName: string,
  input: {
    title: string;
    description: string;
    originalTranscript: string;
    language: string;
    category: ComplaintCategory;
    subcategory: string;
    suggestedDepartment: string;
    priority: ComplaintPriority;
    priorityReason?: string;
    severity: number;
    sentiment: string;
    issueDuration?: string | null;
    suggestedAction?: string | null;
    missingInformation: string[];
    aiConfidence: number;
    aiSource: string;
    address: string;
    city: string;
    locality: string;
    landmark?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    linkedParentId?: string | null;
  },
  uploadedFiles: Express.Multer.File[] = []
) {
  // Prevent accidental duplicate double-submissions from the same user within 2 minutes
  const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
  const recentDuplicate = await prisma.complaint.findFirst({
    where: {
      citizenId,
      category: input.category,
      locality: input.locality,
      title: input.title,
      createdAt: { gte: twoMinutesAgo },
    },
    select: { complaintCode: true },
  });
  if (recentDuplicate) {
    throw new AppError(
      409,
      `A matching complaint (${recentDuplicate.complaintCode}) was just submitted. Please track that reference ID instead of submitting twice.`
    );
  }

  const complaintCode = await generateUniqueComplaintCode();

  if (input.linkedParentId) {
    const parent = await prisma.complaint.findUnique({
      where: { id: input.linkedParentId },
      select: { id: true },
    });
    if (!parent) {
      throw new AppError(400, 'Referenced parent complaint for linking was not found');
    }
  }

  const priorityEval = evaluatePriorityIntelligence({
    text: `${input.originalTranscript} ${input.description}`,
    category: input.category,
    issueDuration: input.issueDuration ?? null,
    baseSeverity: input.severity,
  });

  const finalPriority = input.priority || priorityEval.priority;
  const finalReason = input.priorityReason || priorityEval.reason;

  const complaint = await prisma.complaint.create({
    data: {
      complaintCode,
      citizenId,
      title: input.title,
      description: input.description,
      originalTranscript: input.originalTranscript,
      language: input.language,
      category: input.category,
      subcategory: input.subcategory,
      suggestedDepartment: input.suggestedDepartment,
      priority: finalPriority,
      priorityReason: finalReason,
      severity: input.severity,
      sentiment: input.sentiment,
      issueDuration: input.issueDuration ?? null,
      suggestedAction: input.suggestedAction ?? null,
      missingInformation: JSON.stringify(input.missingInformation ?? []),
      aiConfidence: input.aiConfidence,
      aiSource: input.aiSource,
      aiAnalysisJson: JSON.stringify({
        title: input.title,
        category: input.category,
        subcategory: input.subcategory,
        description: input.description,
        department: input.suggestedDepartment,
        priority: finalPriority,
        severity: input.severity,
        sentiment: input.sentiment,
        issueDuration: input.issueDuration ?? null,
        suggestedAction: input.suggestedAction ?? null,
        missingInformation: input.missingInformation ?? [],
        confidence: input.aiConfidence,
      }),
      address: input.address,
      city: input.city,
      locality: input.locality,
      landmark: input.landmark ?? null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      status: 'SUBMITTED',
      submissionMode: 'DEMO_SYSTEM',
      isDemoData: false,
      linkedParentId: input.linkedParentId ?? null,
    },
  });

  if (uploadedFiles.length > 0) {
    await prisma.complaintAttachment.createMany({
      data: uploadedFiles.map((file) => ({
        complaintId: complaint.id,
        filename: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        url: `/uploads/${file.filename}`,
      })),
    });
  }

  await prisma.complaintTimeline.create({
    data: {
      complaintId: complaint.id,
      status: 'SUBMITTED',
      title: 'Submitted to AWAAZ Demo System',
      message: `Complaint ${complaintCode} recorded in ${input.language.toUpperCase()}. Note: Submitted to AWAAZ Demo System — not an official government submission.`,
      actorId: citizenId,
      actorName: citizenName,
      actorRole: 'CITIZEN',
      isPublic: true,
    },
  });

  // Detect potential duplicates and store candidates without merging
  const duplicateMatches = await findDuplicateCandidates({
    category: input.category,
    city: input.city,
    locality: input.locality,
    description: `${input.title} ${input.description}`,
    latitude: input.latitude,
    longitude: input.longitude,
    excludeComplaintId: complaint.id,
  });

  for (const match of duplicateMatches) {
    await prisma.duplicateCandidate.create({
      data: {
        sourceComplaintId: complaint.id,
        candidateComplaintId: match.complaintId,
        similarityScore: match.similarityScore,
        distanceKm: match.distanceKm,
        reason: match.reason,
        status: input.linkedParentId === match.complaintId ? 'LINKED' : 'DETECTED',
      },
    });
  }

  return getComplaintDetail(complaint.id, citizenId, 'CITIZEN');
}

export async function listCitizenComplaints(citizenId: string) {
  const complaints = await prisma.complaint.findMany({
    where: { citizenId },
    include: {
      department: { select: { id: true, name: true, code: true } },
      attachments: true,
      _count: { select: { timeline: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Also summarize demo counts for citizen's own complaints
  const summary = {
    total: complaints.length,
    pending: complaints.filter((c) => ['SUBMITTED', 'UNDER_REVIEW'].includes(c.status)).length,
    inProgress: complaints.filter((c) => ['ASSIGNED', 'IN_PROGRESS'].includes(c.status)).length,
    resolved: complaints.filter((c) => c.status === 'RESOLVED').length,
  };

  return { complaints, summary };
}

export async function getComplaintDetail(
  idOrCode: string,
  requesterId: string,
  requesterRole: string
) {
  const complaint = await prisma.complaint.findFirst({
    where: {
      OR: [{ id: idOrCode }, { complaintCode: idOrCode }],
    },
    include: {
      citizen: { select: { id: true, name: true, email: true, city: true } },
      department: { select: { id: true, name: true, code: true, slaHours: true } },
      attachments: true,
      timeline: { orderBy: { createdAt: 'asc' } },
      adminNotes: {
        where: requesterRole === 'CITIZEN' ? { isInternal: false } : {},
        include: { author: { select: { id: true, name: true, role: true } } },
        orderBy: { createdAt: 'desc' },
      },
      duplicateMatches: {
        include: {
          candidateComplaint: {
            select: {
              id: true,
              complaintCode: true,
              title: true,
              status: true,
              locality: true,
              city: true,
              createdAt: true,
            },
          },
        },
      },
      linkedParent: {
        select: { id: true, complaintCode: true, title: true, status: true },
      },
    },
  });

  if (!complaint) {
    throw new AppError(404, 'Complaint not found');
  }

  // Citizens can view their own complaints or seeded demo complaints for tracking demonstration
  if (
    requesterRole === 'CITIZEN' &&
    complaint.citizenId !== requesterId &&
    !complaint.isDemoData
  ) {
    throw new AppError(403, 'You do not have permission to view this complaint');
  }

  // Mask reporter email when viewing another citizen's seeded demo record
  if (
    requesterRole === 'CITIZEN' &&
    complaint.citizenId !== requesterId &&
    complaint.citizen
  ) {
    return {
      ...complaint,
      citizen: {
        ...complaint.citizen,
        email: 'demo-citizen@awaaz.demo',
      },
    };
  }

  return complaint;
}

export async function updateCitizenComplaint(
  idOrCode: string,
  citizenId: string,
  input: {
    title?: string;
    description?: string;
    address?: string;
    landmark?: string | null;
    linkedParentId?: string | null;
  }
) {
  const existing = await prisma.complaint.findFirst({
    where: { OR: [{ id: idOrCode }, { complaintCode: idOrCode }] },
  });

  if (!existing) {
    throw new AppError(404, 'Complaint not found');
  }
  if (existing.citizenId !== citizenId) {
    throw new AppError(403, 'You can only edit your own complaints');
  }
  if (['RESOLVED', 'REJECTED'].includes(existing.status)) {
    throw new AppError(400, 'Closed complaints cannot be modified');
  }

  const updated = await prisma.complaint.update({
    where: { id: existing.id },
    data: {
      ...(input.title ? { title: input.title } : {}),
      ...(input.description ? { description: input.description } : {}),
      ...(input.address ? { address: input.address } : {}),
      ...(input.landmark !== undefined ? { landmark: input.landmark } : {}),
      ...(input.linkedParentId !== undefined ? { linkedParentId: input.linkedParentId } : {}),
    },
  });

  return getComplaintDetail(updated.id, citizenId, 'CITIZEN');
}

export async function getComplaintTimeline(
  idOrCode: string,
  requesterId: string,
  requesterRole: string
) {
  const complaint = await getComplaintDetail(idOrCode, requesterId, requesterRole);
  return {
    complaintCode: complaint.complaintCode,
    status: complaint.status,
    submissionMode: complaint.submissionMode,
    timeline: complaint.timeline,
  };
}
