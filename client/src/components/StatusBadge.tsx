import type { ComplaintStatus } from '../types';
import { STATUS_LABELS } from '../utils/format';

const STYLES: Record<ComplaintStatus, string> = {
  SUBMITTED: 'bg-amber-50 text-amber-800 border-amber-200',
  UNDER_REVIEW: 'bg-amber-50 text-amber-800 border-amber-200',
  ASSIGNED: 'bg-blue-50 text-blue-800 border-blue-200',
  IN_PROGRESS: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  RESOLVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STYLES[status]}`}
    >
      {STATUS_LABELS[status] || status}
    </span>
  );
}
