import { prisma } from '../lib/prisma.js';

export interface IssueCluster {
  clusterKey: string;
  city: string;
  locality: string;
  category: string;
  totalComplaints: number;
  openComplaints: number;
  criticalCount: number;
  latestReportedAt: Date;
  sampleCodes: string[];
}

export async function getRecurringIssueClusters(minCount = 2): Promise<IssueCluster[]> {
  const complaints = await prisma.complaint.findMany({
    select: {
      complaintCode: true,
      city: true,
      locality: true,
      category: true,
      status: true,
      priority: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const map = new Map<string, IssueCluster>();

  for (const c of complaints) {
    const key = `${c.city.trim().toLowerCase()}::${c.locality.trim().toLowerCase()}::${c.category}`;
    const existing = map.get(key);
    const isOpen = c.status !== 'RESOLVED' && c.status !== 'REJECTED';
    const isCritical = c.priority === 'CRITICAL';

    if (!existing) {
      map.set(key, {
        clusterKey: key,
        city: c.city,
        locality: c.locality,
        category: c.category,
        totalComplaints: 1,
        openComplaints: isOpen ? 1 : 0,
        criticalCount: isCritical ? 1 : 0,
        latestReportedAt: c.createdAt,
        sampleCodes: [c.complaintCode],
      });
    } else {
      existing.totalComplaints += 1;
      if (isOpen) existing.openComplaints += 1;
      if (isCritical) existing.criticalCount += 1;
      if (c.createdAt > existing.latestReportedAt) {
        existing.latestReportedAt = c.createdAt;
      }
      if (existing.sampleCodes.length < 4) {
        existing.sampleCodes.push(c.complaintCode);
      }
    }
  }

  return Array.from(map.values())
    .filter((cluster) => cluster.totalComplaints >= minCount)
    .sort((a, b) => b.totalComplaints - a.totalComplaints);
}
