import { Info } from 'lucide-react';

export function DemoNoticeBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div
      role="status"
      className={`flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 text-[#101B35] ${
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-sm'
      }`}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#315EFB]" aria-hidden="true" />
      <div>
        <span className="font-semibold">AWAAZ Demonstration System:</span>{' '}
        Complaints submitted here are stored in the AWAAZ demo database for workflow
        demonstration. This prototype is <strong>not</strong> connected to an official
        government grievance portal.
      </div>
    </div>
  );
}
