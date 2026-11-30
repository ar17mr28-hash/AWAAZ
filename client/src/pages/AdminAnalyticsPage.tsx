import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi } from '../services/api';
import { CATEGORY_LABELS } from '../utils/format';
import type { ComplaintCategory } from '../types';

const PRIORITY_COLORS: Record<string, string> = {
  LOW: '#64748B',
  MEDIUM: '#315EFB',
  HIGH: '#D97706',
  CRITICAL: '#DC2626',
};

export function AdminAnalyticsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: adminApi.analytics,
  });

  if (isLoading || !data) {
    return <div className="h-80 animate-pulse rounded-2xl bg-white" />;
  }

  const categoryData = data.categoryDistribution.map((d) => ({
    name: CATEGORY_LABELS[d.name as ComplaintCategory] || d.name,
    value: d.value,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#101B35]">
          Civic Analytics & Issue Clustering
        </h1>
        <p className="text-sm text-slate-600">
          Computed directly from AWAAZ demonstration database records.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Category Distribution */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-base font-bold text-[#101B35]">
            Category Distribution
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ left: 30, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={130}
                  tick={{ fontSize: 11, fill: '#101B35' }}
                />
                <Tooltip />
                <Bar dataKey="value" fill="#315EFB" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Priority Distribution */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-base font-bold text-[#101B35]">
            Priority Distribution
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.priorityDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={56}>
                  {data.priorityDistribution.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={PRIORITY_COLORS[entry.name] || '#315EFB'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Trends */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-4 text-base font-bold text-[#101B35]">
          Submission & Resolution Trend
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="submitted"
                name="Submitted"
                stroke="#315EFB"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#059669"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Department Performance */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-4 text-base font-bold text-[#101B35]">
          Department Performance (Demo SLA & Resolution)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-2 pr-4">Department</th>
                <th className="py-2 pr-4">Target SLA</th>
                <th className="py-2 pr-4">Assigned</th>
                <th className="py-2 pr-4">Open</th>
                <th className="py-2 pr-4">Resolved</th>
                <th className="py-2">Resolution Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.departmentPerformance.map((dept) => (
                <tr key={dept.id}>
                  <td className="py-3 pr-4 font-semibold text-[#101B35]">{dept.name}</td>
                  <td className="py-3 pr-4 text-xs text-slate-600">{dept.slaHours} hrs</td>
                  <td className="py-3 pr-4">{dept.totalAssigned}</td>
                  <td className="py-3 pr-4 text-amber-700">{dept.open}</td>
                  <td className="py-3 pr-4 text-emerald-700">{dept.resolved}</td>
                  <td className="py-3 font-semibold">{dept.resolutionRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
