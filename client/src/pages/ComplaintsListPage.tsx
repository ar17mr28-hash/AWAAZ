import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { PlusCircle, Search } from 'lucide-react';
import { PriorityBadge } from '../components/PriorityBadge';
import { StatusBadge } from '../components/StatusBadge';
import { complaintsApi } from '../services/api';
import { CATEGORY_LABELS, formatShortDate } from '../utils/format';

export function ComplaintsListPage() {
  const navigate = useNavigate();
  const [lookupId, setLookupId] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['citizen-complaints'],
    queryFn: complaintsApi.listMine,
  });

  const complaints = data?.complaints ?? [];

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupId.trim();
    if (cleaned) {
      navigate(`/complaints/${encodeURIComponent(cleaned)}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101B35]">My Complaints & Tracking</h1>
          <p className="text-sm text-slate-600">
            Track your submitted complaints or look up any demo ID (e.g., AWZ-2026-000101).
          </p>
        </div>
        <Link
          to="/report"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#315EFB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#254EE0]"
        >
          <PlusCircle className="h-4 w-4" />
          New Complaint
        </Link>
      </div>

      {/* Quick Track by ID */}
      <form
        onSubmit={handleLookup}
        className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
            placeholder="Track by Complaint ID (e.g. AWZ-2026-000101)"
            className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-[#315EFB] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-[#101B35] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a294d]"
        >
          Track ID
        </button>
      </form>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : complaints.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-bold text-[#101B35]">No personal complaints yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Submit a new complaint or search a seeded demo ID like{' '}
            <code className="font-mono text-[#315EFB]">AWZ-2026-000101</code> above.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => (
            <Link
              key={c.id}
              to={`/complaints/${c.complaintCode}`}
              className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#315EFB]/50"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-bold text-[#315EFB]">
                    {c.complaintCode}
                  </span>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs font-medium text-slate-600">
                    {CATEGORY_LABELS[c.category]}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={c.priority} />
                  <StatusBadge status={c.status} />
                </div>
              </div>
              <h2 className="mt-2 text-base font-bold text-[#101B35]">{c.title}</h2>
              <p className="mt-1 line-clamp-2 text-sm text-slate-600">{c.description}</p>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                <span>
                  {c.address}, {c.locality}, {c.city}
                </span>
                <span>•</span>
                <span>Submitted {formatShortDate(c.createdAt)}</span>
                <span>•</span>
                <span>Dept: {c.department?.name || c.suggestedDepartment}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
