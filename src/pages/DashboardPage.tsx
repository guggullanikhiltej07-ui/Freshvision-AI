import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, ArrowRight, Camera, CheckCircle2, ScanLine } from 'lucide-react';
import type { AnalyticsSummary } from '../../shared/types.ts';
import { extractApiError, fetchAnalytics } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { formatConfidence, formatInspectionDate } from '../utils/inspection.ts';

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchAnalytics()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Could not load dashboard overview.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-[#E2E8E0] bg-white" />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="h-72 animate-pulse rounded-xl border border-[#E2E8E0] bg-white lg:col-span-5" />
          <div className="h-72 animate-pulse rounded-xl border border-[#E2E8E0] bg-white lg:col-span-7" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {error || 'Unable to load workspace data.'}
      </div>
    );
  }

  const pieData = [
    { name: 'Fresh', value: data.fresh_count, color: '#22C55E' },
    { name: 'Rotten', value: data.rotten_count, color: '#DC2626' },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Action */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#526058]">
            Welcome back, {user?.name || 'Inspector'}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#1F2937]">
            Quality Inspection Overview
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/inspect?mode=camera"
            className="inline-flex w-fit items-center gap-2 whitespace-nowrap rounded-lg border border-[#166534]/35 bg-white px-4 py-2.5 text-xs font-semibold text-[#166534] transition-colors hover:bg-green-50"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Open Camera</span>
          </Link>
          <Link
            to="/inspect"
            className="inline-flex w-fit items-center gap-2 whitespace-nowrap rounded-lg bg-[#166534] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#14532D]"
          >
            <ScanLine className="h-4 w-4" aria-hidden="true" />
            <span>Start New Inspection</span>
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
          <p className="text-xs font-medium text-[#526058]">Total Inspections</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#1F2937] tabular-nums">
            {data.total_inspections}
          </p>
          <p className="mt-1 text-xs text-[#526058]">
            Top item: {data.most_inspected_produce}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
          <p className="text-xs font-medium text-[#526058]">Fresh Produce</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#15803D] tabular-nums">
            {data.fresh_count}
          </p>
          <p className="mt-1 font-mono text-xs text-[#526058] tabular-nums">
            {data.fresh_percentage.toFixed(1)}% pass rate
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
          <p className="text-xs font-medium text-[#526058]">Rotten Produce</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#DC2626] tabular-nums">
            {data.rotten_count}
          </p>
          <p className="mt-1 font-mono text-xs text-[#526058] tabular-nums">
            {data.rotten_percentage.toFixed(1)}% flagged
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
          <p className="text-xs font-medium text-[#526058]">Average Confidence</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#1F2937] tabular-nums">
            {data.average_confidence.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-[#526058]">Across all recorded scans</p>
        </div>
      </div>

      {/* Graphical Quality Pass Rate Bar */}
      {data.total_inspections > 0 && (
        <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#1F2937]">
                Batch Quality Meter
              </h3>
              <p className="text-xs text-[#526058]">
                Visual pass-vs-reject proportion across all {data.total_inspections} inspected items
              </p>
            </div>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-[#166534] hover:underline"
            >
              <span>Full Quality Graphs</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-3.5 flex h-4 w-full overflow-hidden rounded-full bg-[#EDF2EA]" role="img" aria-label={`Fresh ${data.fresh_percentage.toFixed(1)}%, Rotten ${data.rotten_percentage.toFixed(1)}%`}>
            {data.fresh_percentage > 0 && (
              <div
                className="h-full bg-[#22C55E] transition-all duration-500"
                style={{ width: `${data.fresh_percentage}%` }}
                title={`Fresh: ${data.fresh_percentage.toFixed(1)}%`}
              />
            )}
            {data.rotten_percentage > 0 && (
              <div
                className="h-full bg-[#DC2626] transition-all duration-500"
                style={{ width: `${data.rotten_percentage}%` }}
                title={`Rotten: ${data.rotten_percentage.toFixed(1)}%`}
              />
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-[#15803D] tabular-nums">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#22C55E]" aria-hidden="true" />
              Fresh · {data.fresh_percentage.toFixed(1)}% ({data.fresh_count})
            </span>
            <span className="inline-flex items-center gap-2 font-medium text-[#DC2626] tabular-nums">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#DC2626]" aria-hidden="true" />
              Rotten · {data.rotten_percentage.toFixed(1)}% ({data.rotten_count})
            </span>
          </div>
        </div>
      )}

      {/* Compact Nutrition Overview Strip */}
      {data.nutrition_summary && data.total_inspections > 0 && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E2E8E0] bg-white px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <div>
              <span className="text-xs text-[#526058]">Avg Calories </span>
              <span className="font-mono font-semibold text-[#1F2937] tabular-nums">
                {data.nutrition_summary.avg_calories_kcal} kcal
              </span>
            </div>
            <div>
              <span className="text-xs text-[#526058]">Avg Protein </span>
              <span className="font-mono font-semibold text-[#166534] tabular-nums">
                {data.nutrition_summary.avg_protein_g.toFixed(1)} g
              </span>
            </div>
            <div>
              <span className="text-xs text-[#526058]">Avg Fiber </span>
              <span className="font-mono font-semibold text-[#1F2937] tabular-nums">
                {data.nutrition_summary.avg_fiber_g.toFixed(1)} g
              </span>
            </div>
            <div>
              <span className="text-xs text-[#526058]">Top Vitamin </span>
              <span className="font-semibold text-[#166534]">
                {data.nutrition_summary.top_vitamin}
              </span>
            </div>
          </div>
          <Link
            to="/nutrition"
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-[#166534] hover:underline"
          >
            <span>Open Nutrition Analyzer</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {data.total_inspections === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#E2E8E0] bg-white px-6 py-16 text-center">
          <ScanLine className="h-10 w-10 text-[#166534]" aria-hidden="true" />
          <h3 className="mt-4 font-display text-lg font-semibold text-[#1F2937]">
            No inspections yet
          </h3>
          <p className="mt-1 max-w-md text-sm text-[#526058]">
            Upload a fruit or vegetable image or scan one using your camera to populate charts and inspection history.
          </p>
          <Link
            to="/inspect"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#166534] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#14532D]"
          >
            Run First Inspection
          </Link>
        </div>
      ) : (
        <>
          {/* Charts Row 1 */}
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Fresh vs Rotten Pie */}
            <div className="rounded-xl border border-[#E2E8E0] bg-white p-5 lg:col-span-5">
              <h3 className="font-display text-base font-semibold text-[#1F2937]">
                Fresh vs Rotten Share
              </h3>
              <p className="text-xs text-[#526058]">Classification breakdown across inspected units</p>
              <div className="mt-4 h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={86}
                      paddingAngle={3}
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E2E8E0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex items-center justify-center gap-6 text-xs">
                <span className="inline-flex items-center gap-2 text-[#1F2937]">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#22C55E]" aria-hidden="true" />
                  Fresh ({data.fresh_count})
                </span>
                <span className="inline-flex items-center gap-2 text-[#1F2937]">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#DC2626]" aria-hidden="true" />
                  Rotten ({data.rotten_count})
                </span>
              </div>
            </div>

            {/* Weekly Activity Stacked Bar */}
            <div className="rounded-xl border border-[#E2E8E0] bg-white p-5 lg:col-span-7">
              <h3 className="font-display text-base font-semibold text-[#1F2937]">
                Weekly Inspection Activity
              </h3>
              <p className="text-xs text-[#526058]">Past 7 days volume split by freshness result</p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.weekly_activity} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDF2EA" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E2E8E0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="fresh" name="Fresh" stackId="a" fill="#22C55E" radius={[0, 0, 4, 4]} />
                    <Bar dataKey="rotten" name="Rotten" stackId="a" fill="#DC2626" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Confidence Distribution & Recent Table */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-[#E2E8E0] bg-white p-5 lg:col-span-5">
              <h3 className="font-display text-base font-semibold text-[#1F2937]">
                Confidence Distribution
              </h3>
              <p className="text-xs text-[#526058]">Number of predictions by certainty band</p>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.confidence_buckets} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDF2EA" vertical={false} />
                    <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#526058' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E2E8E0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" name="Inspections" fill="#166534" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#E2E8E0] bg-white lg:col-span-7">
              <div className="flex items-center justify-between border-b border-[#E2E8E0] px-5 py-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#1F2937]">
                    Recent Inspections
                  </h3>
                  <p className="text-xs text-[#526058]">Latest recorded quality checks</p>
                </div>
                <Link
                  to="/history"
                  className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-[#166534] hover:underline"
                >
                  <span>View all</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="fv-scroll overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F8FAF7] text-xs font-medium text-[#526058]">
                    <tr>
                      <th className="px-5 py-2.5">Produce</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-right">Confidence</th>
                      <th className="px-5 py-2.5 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF2EA]">
                    {data.recent_inspections.map((item) => {
                      const isFresh = item.freshness === 'Fresh';
                      return (
                        <tr key={item.id} className="transition-colors hover:bg-[#F8FAF7]">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={item.original_image}
                                alt={item.produce_name}
                                referrerPolicy="no-referrer"
                                className="h-9 w-9 shrink-0 rounded-md border border-[#E2E8E0] object-cover"
                              />
                              <div className="min-w-0">
                                <p className="truncate font-medium text-[#1F2937]">{item.produce_name}</p>
                                <p className="font-mono text-[11px] text-[#526058] tabular-nums">{item.id}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                                isFresh ? 'text-[#15803D]' : 'text-[#DC2626]'
                              }`}
                            >
                              {isFresh ? (
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {item.freshness}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-xs font-medium text-[#1F2937] tabular-nums">
                            {formatConfidence(item.confidence)}
                          </td>
                          <td className="px-5 py-3 text-right text-xs text-[#526058] whitespace-nowrap">
                            {formatInspectionDate(item.created_at)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
