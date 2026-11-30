import { CheckCircle2, Clock, FileCheck2, Send, Wrench, XCircle } from 'lucide-react';
import type { ComplaintStatus, ComplaintTimelineEvent } from '../types';
import { formatDateTime } from '../utils/format';

const STANDARD_STEPS: Array<{ status: ComplaintStatus; label: string }> = [
  { status: 'SUBMITTED', label: 'Submitted to AWAAZ Demo' },
  { status: 'UNDER_REVIEW', label: 'Under Review' },
  { status: 'ASSIGNED', label: 'Assigned to Department' },
  { status: 'IN_PROGRESS', label: 'Work in Progress' },
  { status: 'RESOLVED', label: 'Resolved' },
];

function getStepIndex(status: ComplaintStatus): number {
  const idx = STANDARD_STEPS.findIndex((s) => s.status === status);
  return idx;
}

function EventIcon({ status }: { status: ComplaintStatus }) {
  switch (status) {
    case 'SUBMITTED':
      return <Send className="h-4 w-4 text-[#315EFB]" />;
    case 'UNDER_REVIEW':
      return <Clock className="h-4 w-4 text-amber-600" />;
    case 'ASSIGNED':
      return <FileCheck2 className="h-4 w-4 text-blue-600" />;
    case 'IN_PROGRESS':
      return <Wrench className="h-4 w-4 text-indigo-600" />;
    case 'RESOLVED':
      return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
    case 'REJECTED':
      return <XCircle className="h-4 w-4 text-slate-600" />;
  }
}

export function ComplaintTimelineView({
  currentStatus,
  events,
}: {
  currentStatus: ComplaintStatus;
  events: ComplaintTimelineEvent[];
}) {
  const activeIndex = getStepIndex(currentStatus);

  return (
    <div className="space-y-6">
      {/* Visual 5-Stage Progress Stepper */}
      {currentStatus !== 'REJECTED' ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {STANDARD_STEPS.map((step, index) => {
              const completed = activeIndex >= index;
              const isCurrent = activeIndex === index;
              return (
                <div key={step.status} className="flex items-center gap-2 sm:flex-col sm:text-center">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                      completed
                        ? step.status === 'RESOLVED'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#315EFB] text-white'
                        : 'border border-slate-300 bg-white text-slate-400'
                    } ${isCurrent ? 'ring-4 ring-[#315EFB]/20' : ''}`}
                  >
                    {index + 1}
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      completed ? 'text-[#101B35]' : 'text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          This complaint was marked as <strong>Closed / Rejected</strong> after administrative review.
        </div>
      )}

      {/* Chronological Audit Events */}
      <ol className="relative space-y-5 border-l-2 border-slate-200 pl-6">
        {events.map((event) => (
          <li key={event.id} className="relative">
            <span className="absolute -left-[33px] flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white shadow-xs">
              <EventIcon status={event.status} />
            </span>
            <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#101B35]">{event.title}</p>
                <time className="text-xs text-slate-500">
                  {formatDateTime(event.createdAt)}
                </time>
              </div>
              <p className="mt-1 text-sm text-slate-600">{event.message}</p>
              <p className="mt-2 text-xs text-slate-400">
                Updated by {event.actorName} ({event.actorRole.replace('_', ' ')})
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
