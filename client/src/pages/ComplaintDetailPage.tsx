import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, FileImage, Link2, MapPin, MessageSquare } from 'lucide-react';
import { ComplaintTimelineView } from '../components/ComplaintTimelineView';
import { PriorityBadge } from '../components/PriorityBadge';
import { StatusBadge } from '../components/StatusBadge';
import { complaintsApi } from '../services/api';
import { CATEGORY_LABELS, formatDateTime } from '../utils/format';

export function ComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, error } = useQuery({
    queryKey: ['complaint-detail', id],
    queryFn: () => complaintsApi.getById(id!),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-white" />;
  }

  if (error || !data?.complaint) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
        <p className="text-base font-bold text-red-700">
          {error instanceof Error ? error.message : 'Complaint not found'}
        </p>
        <Link
          to="/complaints"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#315EFB]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Complaints
        </Link>
      </div>
    );
  }

  const c = data.complaint;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/complaints"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#101B35]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Complaints
        </Link>
        <span className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-[#315EFB]">
          Submitted to AWAAZ Demo System (Not an official govt submission)
        </span>
      </div>

      {/* Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-sm font-bold text-[#315EFB]">
              {c.complaintCode}
            </span>
            {c.isDemoData && (
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                Seeded Demo Record
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <PriorityBadge priority={c.priority} />
            <StatusBadge status={c.status} />
          </div>
        </div>

        <h1 className="mt-3 text-xl font-extrabold text-[#101B35] sm:text-2xl">
          {c.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">{c.description}</p>

        {/* Preserved Original Multilingual Transcript */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <p className="text-xs font-bold text-[#101B35]">
            Original Citizen Transcript ({c.language.toUpperCase()})
          </p>
          <p className="mt-1 text-sm text-slate-700">“{c.originalTranscript}”</p>
        </div>

        {/* Metadata Grid */}
        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 text-xs sm:grid-cols-3">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#315EFB]" />
            <div>
              <p className="font-semibold text-[#101B35]">Location</p>
              <p className="text-slate-600">
                {c.address}, {c.locality}, {c.city}
              </p>
              {c.landmark && <p className="text-slate-500">Landmark: {c.landmark}</p>}
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#315EFB]" />
            <div>
              <p className="font-semibold text-[#101B35]">Department Routing</p>
              <p className="text-slate-600">
                {c.department ? `Assigned: ${c.department.name}` : `Suggested: ${c.suggestedDepartment}`}
              </p>
              <p className="text-slate-500">
                Category: {CATEGORY_LABELS[c.category]} ({c.subcategory})
              </p>
            </div>
          </div>

          <div>
            <p className="font-semibold text-[#101B35]">Priority Intelligence</p>
            <p className="mt-0.5 text-slate-600">{c.priorityReason}</p>
            <p className="mt-1 text-slate-400">Created {formatDateTime(c.createdAt)}</p>
          </div>
        </div>

        {c.linkedParent && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/60 px-3.5 py-2.5 text-xs">
            <Link2 className="h-4 w-4 text-[#315EFB]" />
            <span>
              Linked to related area complaint:{' '}
              <Link
                to={`/complaints/${c.linkedParent.complaintCode}`}
                className="font-mono font-bold text-[#315EFB] underline"
              >
                {c.linkedParent.complaintCode}
              </Link>{' '}
              ({c.linkedParent.title})
            </span>
          </div>
        )}

        {c.resolutionSummary && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="font-bold">Resolution Summary</p>
            <p className="mt-1">{c.resolutionSummary}</p>
          </div>
        )}
      </div>

      {/* Attachments */}
      {c.attachments && c.attachments.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#101B35]">
            <FileImage className="h-4 w-4 text-[#315EFB]" />
            Photo Evidence ({c.attachments.length})
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {c.attachments.map((att) => (
              <a
                key={att.id}
                href={att.url}
                target="_blank"
                rel="noreferrer"
                className="overflow-hidden rounded-xl border border-slate-200"
              >
                <img
                  src={att.url}
                  alt={att.originalName}
                  className="h-32 w-full object-cover"
                />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Tracking Timeline */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="mb-4 text-base font-bold text-[#101B35]">
          Complaint Progress Timeline
        </h2>
        <ComplaintTimelineView
          currentStatus={c.status}
          events={c.timeline ?? []}
        />
      </div>

      {/* Public Admin Comments */}
      {c.adminNotes && c.adminNotes.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#101B35]">
            <MessageSquare className="h-4 w-4 text-[#315EFB]" />
            Administrator Comments
          </h2>
          <div className="space-y-3">
            {c.adminNotes.map((n) => (
              <div key={n.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm">
                <p className="text-slate-700">{n.note}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {n.author.name} · {formatDateTime(n.createdAt)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
