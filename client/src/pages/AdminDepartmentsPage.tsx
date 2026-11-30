import { useQuery } from '@tanstack/react-query';
import { Building2, Clock, Mail } from 'lucide-react';
import { adminApi } from '../services/api';

export function AdminDepartmentsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-departments'],
    queryFn: adminApi.departments,
  });

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-white" />;
  }

  const departments = data?.departments ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#101B35]">
          Municipal Departments Registry (Demo)
        </h1>
        <p className="text-sm text-slate-600">
          Configured civic departments used by AWAAZ AI routing and administrator assignment.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {departments.map((dept) => (
          <div
            key={dept.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-mono text-xs font-bold text-[#315EFB]">
                  {dept.code}
                </span>
                <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  SLA: {dept.slaHours}h
                </span>
              </div>
              <h2 className="mt-3 flex items-center gap-2 text-base font-bold text-[#101B35]">
                <Building2 className="h-4 w-4 text-[#315EFB]" />
                {dept.name}
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">{dept.description}</p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span>{dept._count?.complaints ?? 0} assigned cases</span>
              {dept.contactEmail && (
                <span className="flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" />
                  {dept.contactEmail}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
