import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  CheckCircle2,
  ClipboardList,
  Clock,
  Flame,
  History,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { PriorityBadge } from '../components/PriorityBadge';
import { StatusBadge } from '../components/StatusBadge';
import { adminApi } from '../services/api';
import { CATEGORY_LABELS, formatDateTime, formatShortDate } from '../utils/format';

export function AdminDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminApi.dashboard,
  });

  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
        ))}
      </div>
    );
  }

  const { kpis, recentComplaints, clusters, recentAudit, demoDataNotice } = data;

  const cards = [
    { label: 'Total', value: kpis.total, icon: ClipboardList, color: 'text-[#101B35]' },
    { label: 'New', value: kpis.newComplaints, icon: Sparkles, color: 'text-[#315EFB]' },
    { label: 'Pending', value: kpis.pending, icon: Clock, color: 'text-amber-700' },
    { label: 'Critical Open', value: kpis.critical, icon: AlertOctagon, color: 'text-red-700' },
    { label: 'In Progress', value: kpis.inProgress, icon: Wrench, color: 'text-indigo-700' },
    { label: 'Resolved', value: kpis.resolved, icon: CheckCircle2, color: 'text-emerald-700' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#101B35]">
            Civic Operations Command Center
          </h1>
          <p className="text-xs text-slate-500">{demoDataNotice}</p>
        </div>
        <Link
          to="/admin/complaints"
          className="rounded-xl bg-[#315EFB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#254EE0]"
        >
          Manage All Grievances
        </Link>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>{card.label}</span>
                <Icon className={`h-4 w-4 ${card.color}`} />
              </div>
              <p className={`mt-2 text-2xl font-extrabold ${card.color}`}>{card.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Issue Clustering Panel */}
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <Flame className="h-4 w-4 shrink-0 text-amber-600" />
              <h2 className="truncate text-base font-bold text-[#101B35]">
                Recurring Issue Clusters
              </h2>
            </div>
            <Link
              to="/admin/analytics"
              className="shrink-0 whitespace-nowrap text-xs font-semibold text-[#315EFB] hover:underline"
            >
              Full Analytics
            </Link>
          </div>
          <div className="space-y-3">
            {clusters.map((cl) => (
              <div
                key={cl.clusterKey}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#101B35]">
                    {cl.locality}, {cl.city}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                    {cl.totalComplaints} complaints
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-[#315EFB]">
                  {CATEGORY_LABELS[cl.category]} · {cl.openComplaints} open
                  {cl.criticalCount > 0 ? ` · ${cl.criticalCount} critical` : ''}
                </p>
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  IDs: {cl.sampleCodes.join(', ')}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Grievances */}
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="truncate text-base font-bold text-[#101B35]">Latest Incoming Grievances</h2>
            <Link
              to="/admin/complaints"
              className="shrink-0 whitespace-nowrap text-xs font-semibold text-[#315EFB] hover:underline"
            >
              View Queue
            </Link>
          </div>
          <div className="space-y-2.5">
            {recentComplaints.map((c) => (
              <Link
                key={c.id}
                to={`/admin/complaints/${c.complaintCode}`}
                className="flex flex-col gap-2.5 rounded-xl border border-slate-200/80 p-3 transition hover:border-[#315EFB]/50 hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-mono text-xs font-bold text-[#315EFB]">
                      {c.complaintCode}
                    </span>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs text-slate-500">
                      {c.locality}, {c.city}
                    </span>
                  </div>
                  <p className="truncate text-sm font-semibold text-[#101B35]">{c.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {CATEGORY_LABELS[c.category]} · {formatShortDate(c.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <PriorityBadge priority={c.priority} />
                  <StatusBadge status={c.status} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Trail */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-2">
          <History className="h-4 w-4 text-[#315EFB]" />
          <h2 className="text-base font-bold text-[#101B35]">Recent Administrative Audit Log</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4">Time</th>
                <th className="py-2 pr-4">Actor</th>
                <th className="py-2 pr-4">Action</th>
                <th className="py-2 pr-4">Complaint</th>
                <th className="py-2">Transition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentAudit.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-4 text-slate-500">
                    {formatDateTime(log.createdAt)}
                  </td>
                  <td className="py-2.5 pr-4 font-semibold text-[#101B35]">
                    {log.actor.name}
                  </td>
                  <td className="py-2.5 pr-4">{log.action}</td>
                  <td className="py-2.5 pr-4 font-mono text-[#315EFB]">
                    {log.complaint?.complaintCode ?? '-'}
                  </td>
                  <td className="py-2.5 text-slate-600">
                    {log.previousVal ? `${log.previousVal} → ` : ''}
                    {log.newVal}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
