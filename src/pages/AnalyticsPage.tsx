import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AnalyticsSummary, InspectionRecord } from '../../shared/types.ts';
import {
  computeQualityAssessment,
  computeQualityGradeBuckets,
  summarizeQualityByProduce,
} from '../../shared/quality.ts';
import { extractApiError, fetchAnalytics, fetchHistory } from '../services/api.ts';

export function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [records, setRecords] = useState<InspectionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([fetchAnalytics(), fetchHistory({ limit: 100 })])
      .then(([res, historyRes]) => {
        if (active) {
          setData(res);
          setRecords(historyRes.items);
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Could not load analytics.'));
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
            <div key={i} className="h-24 animate-pulse rounded-xl border border-[#E2E8E0] bg-white" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-xl border border-[#E2E8E0] bg-white" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {error || 'Unable to load analytics data.'}
      </div>
    );
  }

  const pieData = [
    { name: 'Fresh', value: data.fresh_count, color: '#22C55E' },
    { name: 'Rotten', value: data.rotten_count, color: '#DC2626' },
  ].filter((d) => d.value > 0);

  const produceQuality = summarizeQualityByProduce(records);
  const gradeBuckets = computeQualityGradeBuckets(records);
  const avgQualityScore =
    records.length > 0
      ? Math.round(
          records.reduce((sum, r) => sum + computeQualityAssessment(r).overall_score, 0) /
            records.length,
        )
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#1F2937]">
          Freshness Analytics
        </h2>
        <p className="mt-1 text-sm text-[#526058]">
          Monitor spoilage ratios, inspection volume trends, and produce-level quality breakdown.
        </p>
      </div>

      {/* Summary metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
          <p className="text-xs font-medium text-[#526058]">Total Produce Inspected</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#1F2937] tabular-nums">
            {data.total_inspections}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
          <p className="text-xs font-medium text-[#526058]">Freshness Percentage</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#15803D] tabular-nums">
            {data.fresh_percentage.toFixed(1)}%
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
          <p className="text-xs font-medium text-[#526058]">Rotten Percentage</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#DC2626] tabular-nums">
            {data.rotten_percentage.toFixed(1)}%
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
          <p className="text-xs font-medium text-[#526058]">Most Inspected Produce</p>
          <p className="mt-2 font-display text-2xl font-bold text-[#1F2937]">
            {data.most_inspected_produce}
          </p>
          <p className="text-xs text-[#526058] tabular-nums">
            {data.most_inspected_count} {data.most_inspected_count === 1 ? 'scan' : 'scans'}
          </p>
        </div>
      </div>

      {data.total_inspections === 0 ? (
        <div className="rounded-xl border border-[#E2E8E0] bg-white p-12 text-center text-sm text-[#526058]">
          Run produce inspections to generate live charts and category trends.
        </div>
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Daily Trend Area Chart */}
            <div className="rounded-xl border border-[#E2E8E0] bg-white p-6 lg:col-span-8">
              <h3 className="font-display text-base font-semibold text-[#1F2937]">
                7-Day Inspection Trend
              </h3>
              <p className="text-xs text-[#526058]">Daily Fresh vs Rotten volume</p>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.weekly_activity} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="fvFreshGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22C55E" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#22C55E" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="fvRottenGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#DC2626" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#DC2626" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDF2EA" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E2E8E0', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Area type="monotone" dataKey="fresh" name="Fresh" stroke="#166534" strokeWidth={2} fill="url(#fvFreshGrad)" />
                    <Area type="monotone" dataKey="rotten" name="Rotten" stroke="#DC2626" strokeWidth={2} fill="url(#fvRottenGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Fresh vs Rotten Distribution */}
            <div className="rounded-xl border border-[#E2E8E0] bg-white p-6 lg:col-span-4">
              <h3 className="font-display text-base font-semibold text-[#1F2937]">
                Fresh vs Rotten Ratio
              </h3>
              <p className="text-xs text-[#526058]">Overall quality distribution</p>
              <div className="mt-4 h-64 w-full">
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
                      contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E2E8E0', borderRadius: '8px', fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-6 text-xs">
                <span className="font-medium text-[#15803D] tabular-nums">Fresh {data.fresh_percentage.toFixed(1)}%</span>
                <span className="font-medium text-[#DC2626] tabular-nums">Rotten {data.rotten_percentage.toFixed(1)}%</span>
              </div>
            </div>
          </div>

          {/* Produce-wise Analysis */}
          <div className="rounded-xl border border-[#E2E8E0] bg-white p-6">
            <h3 className="font-display text-base font-semibold text-[#1F2937]">
              Produce-Wise Freshness Analysis
            </h3>
            <p className="text-xs text-[#526058]">Stacked count of fresh and rotten items by produce type</p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.produce_breakdown} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EDF2EA" vertical={false} />
                  <XAxis dataKey="produce" tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E2E8E0', borderRadius: '8px', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="fresh" name="Fresh" stackId="a" fill="#22C55E" radius={[0, 0, 4, 4]} />
                  <Bar dataKey="rotten" name="Rotten" stackId="a" fill="#DC2626" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Graphical Quality Overview */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-[#E2E8E0] bg-white p-6 lg:col-span-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#1F2937]">
                    Average Quality Index by Produce
                  </h3>
                  <p className="text-xs text-[#526058]">
                    Composite quality score (0–100) per produce type
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#166534] tabular-nums">
                  Batch avg: {avgQualityScore}/100
                </span>
              </div>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={produceQuality}
                    margin={{ top: 8, right: 14, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDF2EA" vertical={false} />
                    <XAxis dataKey="produce" tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(val) => [`${val} / 100`, 'Avg Quality Score']}
                      contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E2E8E0', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Bar dataKey="avg_score" name="Quality Score" radius={[4, 4, 0, 0]}>
                      {produceQuality.map((entry) => (
                        <Cell
                          key={entry.produce}
                          fill={
                            entry.avg_score >= 82
                              ? '#22C55E'
                              : entry.avg_score >= 65
                                ? '#84CC16'
                                : entry.avg_score >= 50
                                  ? '#CA8A04'
                                  : '#DC2626'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8E0] bg-white p-6 lg:col-span-5">
              <h3 className="font-display text-base font-semibold text-[#1F2937]">
                Quality Grade Distribution
              </h3>
              <p className="text-xs text-[#526058]">
                Number of inspected items by freshness grade
              </p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={gradeBuckets}
                    margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDF2EA" vertical={false} />
                    <XAxis dataKey="grade" tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(val) => [val, 'Inspections']}
                      contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E2E8E0', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Bar dataKey="count" name="Items" radius={[4, 4, 0, 0]}>
                      {gradeBuckets.map((bucket) => (
                        <Cell key={bucket.grade} fill={bucket.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Nutritional Analytics Section */}
          {data.nutrition_summary && (
            <div className="space-y-5 pt-2">
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-[#1F2937]">
                  Nutritional Insights
                </h2>
                <p className="mt-0.5 text-sm text-[#526058]">
                  Average calories, protein, dietary fiber, and leading vitamins across your inspected produce.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
                  <p className="text-xs font-medium text-[#526058]">Avg Calories / Serving</p>
                  <p className="mt-2 font-mono text-3xl font-semibold text-[#1F2937] tabular-nums">
                    {data.nutrition_summary.avg_calories_kcal}
                    <span className="ml-1 text-xs font-normal text-[#526058]">kcal</span>
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
                  <p className="text-xs font-medium text-[#526058]">Avg Protein / Serving</p>
                  <p className="mt-2 font-mono text-3xl font-semibold text-[#166534] tabular-nums">
                    {data.nutrition_summary.avg_protein_g.toFixed(1)}
                    <span className="ml-1 text-xs font-normal text-[#526058]">g</span>
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
                  <p className="text-xs font-medium text-[#526058]">Avg Fiber / Serving</p>
                  <p className="mt-2 font-mono text-3xl font-semibold text-[#1F2937] tabular-nums">
                    {data.nutrition_summary.avg_fiber_g.toFixed(1)}
                    <span className="ml-1 text-xs font-normal text-[#526058]">g</span>
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8E0] bg-white p-5">
                  <p className="text-xs font-medium text-[#526058]">Leading Vitamin</p>
                  <p className="mt-2 font-display text-2xl font-bold text-[#166534]">
                    {data.nutrition_summary.top_vitamin}
                  </p>
                  <p className="text-xs text-[#526058] tabular-nums">
                    Avg Vit C: {data.nutrition_summary.avg_vitamin_c_dv_pct}% DV
                  </p>
                </div>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <div className="rounded-xl border border-[#E2E8E0] bg-white p-6">
                  <h3 className="font-display text-base font-semibold text-[#1F2937]">
                    Average Calories by Produce
                  </h3>
                  <p className="text-xs text-[#526058]">Kilocalories per standard edible serving</p>
                  <div className="mt-4 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.nutrition_summary.produce_nutrition} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#EDF2EA" vertical={false} />
                        <XAxis dataKey="produce" tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E2E8E0', borderRadius: '8px', fontSize: '12px' }} />
                        <Bar dataKey="calories" name="Calories (kcal)" fill="#166534" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E2E8E0] bg-white p-6">
                  <h3 className="font-display text-base font-semibold text-[#1F2937]">
                    Protein & Fiber Comparison
                  </h3>
                  <p className="text-xs text-[#526058]">Average grams per standard serving</p>
                  <div className="mt-4 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.nutrition_summary.produce_nutrition} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#EDF2EA" vertical={false} />
                        <XAxis dataKey="produce" tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E2E8E0', borderRadius: '8px', fontSize: '12px' }} />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar dataKey="protein" name="Protein (g)" fill="#166534" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="fiber" name="Fiber (g)" fill="#22C55E" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
