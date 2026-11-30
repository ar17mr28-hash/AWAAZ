import type { ComplaintPriority } from '../types';
import { PRIORITY_LABELS } from '../utils/format';

const STYLES: Record<ComplaintPriority, string> = {
  LOW: 'bg-slate-100 text-slate-700 border-slate-200',
  MEDIUM: 'bg-blue-50 text-blue-700 border-blue-200',
  HIGH: 'bg-amber-50 text-amber-800 border-amber-300',
  CRITICAL: 'bg-red-50 text-red-700 border-red-200',
};

export function PriorityBadge({ priority }: { priority: ComplaintPriority }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STYLES[priority]}`}
    >
      {priority === 'CRITICAL' && (
        <span className="h-1.5 w-1.5 rounded-full bg-red-600" aria-hidden="true" />
      )}
      {PRIORITY_LABELS[priority] || priority}
    </span>
  );
}
