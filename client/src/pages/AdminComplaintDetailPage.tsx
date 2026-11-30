import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, CheckCircle2, MessageSquarePlus } from 'lucide-react';
import { ComplaintTimelineView } from '../components/ComplaintTimelineView';
import { PriorityBadge } from '../components/PriorityBadge';
import { StatusBadge } from '../components/StatusBadge';
import { adminApi, complaintsApi } from '../services/api';
import type { ComplaintStatus } from '../types';
import { CATEGORY_LABELS, formatDateTime, STATUS_LABELS } from '../utils/format';

const STATUSES = Object.keys(STATUS_LABELS) as ComplaintStatus[];

export function AdminComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['complaint-detail', id],
    queryFn: () => complaintsApi.getById(id!),
    enabled: Boolean(id),
  });

  const { data: deptData } = useQuery({
    queryKey: ['admin-departments'],
    queryFn: adminApi.departments,
  });

  const [selectedDept, setSelectedDept] = useState('');
  const [assignComment, setAssignComment] = useState('');
  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('IN_PROGRESS');
  const [statusComment, setStatusComment] = useState('');
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteInternal, setNoteInternal] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['complaint-detail', id] });
    await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
  };

  const assignMutation = useMutation({
    mutationFn: () =>
      adminApi.assignDepartment(id!, {
        departmentId: selectedDept || data?.complaint.departmentId || '',
        comment: assignComment || undefined,
      }),
    onSuccess: async () => {
      setAssignComment('');
      setFeedbackMsg('Department assigned and timeline updated.');
      await refresh();
    },
  });

  const statusMutation = useMutation({
    mutationFn: () =>
      adminApi.updateStatus(id!, {
        status: nextStatus,
        comment: statusComment,
        resolutionSummary: nextStatus === 'RESOLVED' ? resolutionSummary : undefined,
      }),
    onSuccess: async () => {
      setStatusComment('');
      setFeedbackMsg('Status updated and logged in audit trail.');
      await refresh();
    },
  });

  const noteMutation = useMutation({
    mutationFn: () =>
      adminApi.addNote(id!, { note: noteText, isInternal: noteInternal }),
    onSuccess: async () => {
      setNoteText('');
      setFeedbackMsg('Administrative note added.');
      await refresh();
    },
  });

  if (isLoading || !data?.complaint) {
    return <div className="h-64 animate-pulse rounded-2xl bg-white" />;
  }

  const c = data.complaint;
  const departments = deptData?.departments ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/complaints"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#101B35]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Grievance Queue
        </Link>
        <span className="font-mono text-xs font-bold text-[#315EFB]">{c.complaintCode}</span>
      </div>

      {feedbackMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {feedbackMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Grievance Context & Timeline */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">
                {CATEGORY_LABELS[c.category]} · {c.subcategory}
              </span>
              <div className="flex gap-2">
                <PriorityBadge priority={c.priority} />
                <StatusBadge status={c.status} />
              </div>
            </div>
            <h1 className="mt-2 text-xl font-extrabold text-[#101B35]">{c.title}</h1>
            <p className="mt-2 text-sm text-slate-700">{c.description}</p>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
              <p className="font-bold text-[#101B35]">
                Original Citizen Transcript ({c.language.toUpperCase()})
              </p>
              <p className="mt-1 text-slate-700">“{c.originalTranscript}”</p>
            </div>

            <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-2">
              <div>
                <span className="font-semibold text-slate-500">Citizen:</span>{' '}
                <span className="font-semibold text-[#101B35]">
                  {c.citizen?.name} ({c.citizen?.email})
                </span>
              </div>
              <div>
                <span className="font-semibold text-slate-500">Location:</span>{' '}
                <span>
                  {c.address}, {c.locality}, {c.city}
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="font-semibold text-slate-500">Priority Reason:</span>{' '}
                <span>{c.priorityReason}</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="mb-4 text-base font-bold text-[#101B35]">Public Citizen Timeline</h2>
            <ComplaintTimelineView
              currentStatus={c.status}
              events={c.timeline ?? []}
            />
          </div>
        </div>

        {/* Right: Admin Actions */}
        <div className="space-y-6 lg:col-span-5">
          {/* Assign Department */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#101B35]">
              <Building2 className="h-4 w-4 text-[#315EFB]" />
              Assign Department
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              AI Suggested: <strong>{c.suggestedDepartment}</strong>
            </p>
            <div className="mt-3 space-y-3">
              <select
                value={selectedDept || c.departmentId || ''}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#315EFB] focus:outline-none"
              >
                <option value="">Select department...</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} (SLA: {d.slaHours}h)
                  </option>
                ))}
              </select>
              <input
                value={assignComment}
                onChange={(e) => setAssignComment(e.target.value)}
                placeholder="Optional assignment instruction..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#315EFB] focus:outline-none"
              />
              <button
                type="button"
                disabled={!(selectedDept || c.departmentId) || assignMutation.isPending}
                onClick={() => assignMutation.mutate()}
                className="w-full rounded-xl bg-[#101B35] py-2.5 text-xs font-bold text-white hover:bg-[#1a294d] disabled:opacity-50"
              >
                {assignMutation.isPending ? 'Assigning...' : 'Assign Department'}
              </button>
            </div>
          </div>

          {/* Update Status */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-[#101B35]">Update Complaint Status</h2>
            <p className="mt-1 text-xs text-slate-500">
              Manual administrative verification required. Complaints are never auto-resolved.
            </p>
            <div className="mt-3 space-y-3">
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#315EFB] focus:outline-none"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                value={statusComment}
                onChange={(e) => setStatusComment(e.target.value)}
                placeholder="Public status update message for citizen timeline..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#315EFB] focus:outline-none"
              />
              {nextStatus === 'RESOLVED' && (
                <textarea
                  rows={2}
                  value={resolutionSummary}
                  onChange={(e) => setResolutionSummary(e.target.value)}
                  placeholder="Resolution summary (work completed, verification notes)..."
                  className="w-full rounded-xl border border-emerald-300 bg-emerald-50/40 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              )}
              <button
                type="button"
                disabled={statusComment.trim().length < 3 || statusMutation.isPending}
                onClick={() => statusMutation.mutate()}
                className="w-full rounded-xl bg-[#315EFB] py-2.5 text-xs font-bold text-white hover:bg-[#254EE0] disabled:opacity-50"
              >
                {statusMutation.isPending ? 'Updating...' : 'Save Status Update'}
              </button>
            </div>
          </div>

          {/* Add Admin Note */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#101B35]">
              <MessageSquarePlus className="h-4 w-4 text-[#315EFB]" />
              Administrative Notes
            </h2>
            <div className="mt-3 space-y-3">
              <textarea
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Record field inspection or coordination note..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#315EFB] focus:outline-none"
              />
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={noteInternal}
                  onChange={(e) => setNoteInternal(e.target.checked)}
                />
                Internal only (hidden from citizen view)
              </label>
              <button
                type="button"
                disabled={noteText.trim().length < 2 || noteMutation.isPending}
                onClick={() => noteMutation.mutate()}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 text-xs font-bold text-[#101B35] hover:bg-slate-100 disabled:opacity-50"
              >
                Add Note
              </button>
            </div>

            {c.adminNotes && c.adminNotes.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                {c.adminNotes.map((n) => (
                  <div key={n.id} className="rounded-lg bg-slate-50 p-2.5 text-xs">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span className="font-semibold text-[#101B35]">{n.author.name}</span>
                      <span>{n.isInternal ? 'Internal' : 'Public'}</span>
                    </div>
                    <p className="mt-1 text-slate-700">{n.note}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      {formatDateTime(n.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
