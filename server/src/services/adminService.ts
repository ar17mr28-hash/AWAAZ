import { prisma } from '../lib/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { getRecurringIssueClusters } from './clusteringService.js';
import type { ComplaintStatus } from '../types/domain.js';

export async function getAdminDashboardData(scope?: {
  role: string;
  departmentId?: string | null;
}) {
  const deptWhere =
    scope?.role === 'DEPARTMENT_OFFICER' && scope.departmentId
      ? { departmentId: scope.departmentId }
      : {};

  const [complaints, departments, clusters, recentAudit] = await Promise.all([
    prisma.complaint.findMany({
      where: deptWhere,
      include: {
        department: { select: { id: true, name: true, code: true } },
        citizen: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.department.findMany({
      include: {
        _count: { select: { complaints: true } },
      },
    }),
    getRecurringIssueClusters(2),
    prisma.auditLog.findMany({
      include: {
        actor: { select: { name: true, role: true } },
        complaint: { select: { complaintCode: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ]);

  const kpis = {
    total: complaints.length,
    newComplaints: complaints.filter((c) => c.status === 'SUBMITTED').length,
    pending: complaints.filter((c) => ['SUBMITTED', 'UNDER_REVIEW'].includes(c.status)).length,
    critical: complaints.filter((c) => c.priority === 'CRITICAL' && c.status !== 'RESOLVED').length,
    inProgress: complaints.filter((c) => ['ASSIGNED', 'IN_PROGRESS'].includes(c.status)).length,
    resolved: complaints.filter((c) => c.status === 'RESOLVED').length,
  };

  return {
    kpis,
    recentComplaints: complaints.slice(0, 8),
    clusters: clusters.slice(0, 8),
    departments,
    recentAudit,
    demoDataNotice:
      'Metrics combine live demonstration submissions and realistic seeded sample records.',
  };
}

export async function listAdminComplaints(
  filters: {
    search?: string;
    category?: string;
    priority?: string;
    status?: string;
    departmentId?: string;
    locality?: string;
    page: number;
    limit: number;
  },
  scope?: { role: string; departmentId?: string | null }
) {
  const where: Record<string, unknown> = {};
  if (filters.category) where.category = filters.category;
  if (filters.priority) where.priority = filters.priority;
  if (filters.status) where.status = filters.status;
  if (scope?.role === 'DEPARTMENT_OFFICER' && scope.departmentId) {
    where.departmentId = scope.departmentId;
  } else if (filters.departmentId) {
    where.departmentId = filters.departmentId;
  }
  if (filters.locality) where.locality = { contains: filters.locality };

  if (filters.search) {
    where.OR = [
      { complaintCode: { contains: filters.search } },
      { title: { contains: filters.search } },
      { locality: { contains: filters.search } },
      { city: { contains: filters.search } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.complaint.count({ where }),
    prisma.complaint.findMany({
      where,
      include: {
        citizen: { select: { id: true, name: true, email: true } },
        department: { select: { id: true, name: true, code: true } },
        _count: { select: { attachments: true, adminNotes: true } },
      },
      orderBy: [{ createdAt: 'desc' }],
      skip: (filters.page - 1) * filters.limit,
      take: filters.limit,
    }),
  ]);

  return {
    items,
    pagination: {
      total,
      page: filters.page,
      limit: filters.limit,
      totalPages: Math.ceil(total / filters.limit) || 1,
    },
  };
}

export async function updateComplaintStatus(
  idOrCode: string,
  actor: { id: string; name: string; role: string; departmentId?: string | null },
  input: {
    status: ComplaintStatus;
    comment: string;
    resolutionSummary?: string;
  }
) {
  const existing = await prisma.complaint.findFirst({
    where: { OR: [{ id: idOrCode }, { complaintCode: idOrCode }] },
  });

  if (!existing) {
    throw new AppError(404, 'Complaint not found');
  }
  if (
    actor.role === 'DEPARTMENT_OFFICER' &&
    actor.departmentId &&
    existing.departmentId !== actor.departmentId
  ) {
    throw new AppError(403, 'You can only update complaints assigned to your department');
  }

  const updated = await prisma.complaint.update({
    where: { id: existing.id },
    data: {
      status: input.status,
      ...(input.status === 'RESOLVED' && input.resolutionSummary
        ? { resolutionSummary: input.resolutionSummary }
        : {}),
    },
  });

  const statusLabels: Record<ComplaintStatus, string> = {
    SUBMITTED: 'Submitted',
    UNDER_REVIEW: 'Moved to Under Review',
    ASSIGNED: 'Assigned to Department',
    IN_PROGRESS: 'Field Work In Progress',
    RESOLVED: 'Marked Resolved',
    REJECTED: 'Closed / Rejected',
  };

  await prisma.complaintTimeline.create({
    data: {
      complaintId: existing.id,
      status: input.status,
      title: statusLabels[input.status] || input.status,
      message: input.comment,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      isPublic: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      complaintId: existing.id,
      actorId: actor.id,
      action: 'STATUS_UPDATED',
      entityType: 'Complaint',
      entityId: existing.id,
      previousVal: existing.status,
      newVal: input.status,
      metadata: JSON.stringify({ comment: input.comment }),
    },
  });

  return updated;
}

export async function assignComplaintDepartment(
  idOrCode: string,
  actor: { id: string; name: string; role: string },
  input: { departmentId: string; comment?: string }
) {
  const [existing, department] = await Promise.all([
    prisma.complaint.findFirst({
      where: { OR: [{ id: idOrCode }, { complaintCode: idOrCode }] },
    }),
    prisma.department.findUnique({ where: { id: input.departmentId } }),
  ]);

  if (!existing) {
    throw new AppError(404, 'Complaint not found');
  }
  if (!department) {
    throw new AppError(404, 'Department not found');
  }

  const nextStatus = existing.status === 'SUBMITTED' || existing.status === 'UNDER_REVIEW'
    ? 'ASSIGNED'
    : existing.status;

  const updated = await prisma.complaint.update({
    where: { id: existing.id },
    data: {
      departmentId: department.id,
      status: nextStatus,
    },
    include: { department: true },
  });

  await prisma.complaintTimeline.create({
    data: {
      complaintId: existing.id,
      status: nextStatus,
      title: `Assigned to ${department.name}`,
      message:
        input.comment?.trim() ||
        `Routed to ${department.name} (Demo SLA: ${department.slaHours}h).`,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      isPublic: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      complaintId: existing.id,
      actorId: actor.id,
      action: 'DEPARTMENT_ASSIGNED',
      entityType: 'Complaint',
      entityId: existing.id,
      previousVal: existing.departmentId ?? 'UNASSIGNED',
      newVal: department.id,
      metadata: JSON.stringify({ departmentName: department.name }),
    },
  });

  return updated;
}

export async function addAdminNote(
  idOrCode: string,
  actor: { id: string },
  input: { note: string; isInternal: boolean }
) {
  const existing = await prisma.complaint.findFirst({
    where: { OR: [{ id: idOrCode }, { complaintCode: idOrCode }] },
  });
  if (!existing) {
    throw new AppError(404, 'Complaint not found');
  }

  const created = await prisma.adminNote.create({
    data: {
      complaintId: existing.id,
      authorId: actor.id,
      note: input.note,
      isInternal: input.isInternal,
    },
    include: {
      author: { select: { id: true, name: true, role: true } },
    },
  });

  await prisma.auditLog.create({
    data: {
      complaintId: existing.id,
      actorId: actor.id,
      action: 'ADMIN_NOTE_ADDED',
      entityType: 'AdminNote',
      entityId: created.id,
      newVal: input.isInternal ? 'INTERNAL' : 'PUBLIC',
    },
  });

  return created;
}

export async function getAdminAnalytics() {
  const [complaints, departments, clusters] = await Promise.all([
    prisma.complaint.findMany({
      include: { department: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.department.findMany(),
    getRecurringIssueClusters(2),
  ]);

  const byCategory: Record<string, number> = {};
  const byPriority: Record<string, number> = {};
  const byStatus: Record<string, number> = {};
  const byDay: Record<string, { date: string; submitted: number; resolved: number }> = {};

  for (const c of complaints) {
    byCategory[c.category] = (byCategory[c.category] ?? 0) + 1;
    byPriority[c.priority] = (byPriority[c.priority] ?? 0) + 1;
    byStatus[c.status] = (byStatus[c.status] ?? 0) + 1;

    const dayKey = c.createdAt.toISOString().slice(0, 10);
    if (!byDay[dayKey]) {
      byDay[dayKey] = { date: dayKey, submitted: 0, resolved: 0 };
    }
    byDay[dayKey].submitted += 1;
    if (c.status === 'RESOLVED') {
      byDay[dayKey].resolved += 1;
    }
  }

  const departmentPerformance = departments.map((dept) => {
    const deptComplaints = complaints.filter((c) => c.departmentId === dept.id);
    const resolved = deptComplaints.filter((c) => c.status === 'RESOLVED').length;
    const open = deptComplaints.filter(
      (c) => c.status !== 'RESOLVED' && c.status !== 'REJECTED'
    ).length;
    return {
      id: dept.id,
      code: dept.code,
      name: dept.name,
      slaHours: dept.slaHours,
      totalAssigned: deptComplaints.length,
      resolved,
      open,
      resolutionRate:
        deptComplaints.length > 0
          ? Math.round((resolved / deptComplaints.length) * 100)
          : 0,
    };
  });

  return {
    categoryDistribution: Object.entries(byCategory).map(([name, value]) => ({ name, value })),
    priorityDistribution: Object.entries(byPriority).map(([name, value]) => ({ name, value })),
    statusDistribution: Object.entries(byStatus).map(([name, value]) => ({ name, value })),
    trends: Object.values(byDay).slice(-14),
    departmentPerformance,
    clusters,
  };
}

export async function listDepartments() {
  return prisma.department.findMany({
    include: {
      _count: { select: { complaints: true, officers: true } },
    },
    orderBy: { name: 'asc' },
  });
}
