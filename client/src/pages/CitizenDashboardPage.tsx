import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  PlusCircle,
  Wrench,
} from 'lucide-react';
import { PriorityBadge } from '../components/PriorityBadge';
import { StatusBadge } from '../components/StatusBadge';
import { StatusDistributionChart } from '../components/StatusDistributionChart';
import { useAuth } from '../contexts/AuthContext';
import { complaintsApi } from '../services/api';
import { CATEGORY_LABELS, formatShortDate } from '../utils/format';

export function CitizenDashboardPage() {
  const { user } = useAuth();

  const { data, isLoading, error } = useQuery({
    queryKey: ['citizen-complaints'],
    queryFn: complaintsApi.listMine,
  });

  const summary = data?.summary ?? { total: 0, pending: 0, inProgress: 0, resolved: 0 };
  const complaints = data?.complaints ?? [];

  const chartData = [
    { name: 'Pending', count: summary.pending, color: '#D97706' },
    { name: 'In Progress', count: summary.inProgress, color: '#315EFB' },
    { name: 'Resolved', count: summary.resolved, color: '#059669' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101B35]">
            Welcome back, {user?.name}
          </h1>
          <p className="text-sm text-slate-600">
            Report civic issues in your language and track demonstration progress.
          </p>
        </div>
        <Link
          to="/report"
          className="inline-flex items-center gap-2 rounded-xl bg-[#315EFB] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#254EE0]"
        >
          <PlusCircle className="h-4 w-4" />
          Report New Problem
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Complaints</span>
            <ClipboardList className="h-4 w-4 text-[#315EFB]" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-[#101B35]">{summary.total}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Pending Review</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-amber-700">{summary.pending}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>In Progress</span>
            <Wrench className="h-4 w-4 text-[#315EFB]" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-[#315EFB]">{summary.inProgress}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Resolved</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">{summary.resolved}</p>
        </div>
      </div>

      {/* Chart + Recent Complaints */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="text-base font-bold text-[#101B35]">Status Distribution</h2>
          <p className="mb-4 text-xs text-slate-500">
            Live counts from your AWAAZ demo database records.
          </p>
          <StatusDistributionChart data={chartData} />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#101B35]">Recent Complaints</h2>
              <p className="text-xs text-slate-500">Click any ID to view its full timeline.</p>
            </div>
            <Link
              to="/complaints"
              className="text-xs font-semibold text-[#315EFB] hover:underline"
            >
              View All
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Unable to load complaints.
            </div>
          ) : complaints.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
              <p className="text-sm font-semibold text-[#101B35]">No complaints yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Report your first civic grievance using voice or text in under a minute.
              </p>
              <Link
                to="/report"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#315EFB] px-4 py-2 text-xs font-semibold text-white"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Report a Problem
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {complaints.slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  to={`/complaints/${c.complaintCode}`}
                  className="block rounded-xl border border-slate-200/80 p-3.5 transition hover:border-[#315EFB]/50 hover:bg-slate-50/70"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#315EFB]">
                      {c.complaintCode}
                    </span>
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={c.priority} />
                      <StatusBadge status={c.status} />
                    </div>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[#101B35]">{c.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span>{CATEGORY_LABELS[c.category]}</span>
                    <span>•</span>
                    <span>
                      {c.locality}, {c.city}
                    </span>
                    <span>•</span>
                    <span>{formatShortDate(c.createdAt)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
