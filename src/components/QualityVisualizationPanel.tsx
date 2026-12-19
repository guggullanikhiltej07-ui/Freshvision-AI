import { useMemo } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Award, ShieldAlert } from 'lucide-react';
import type { InspectionRecord } from '../../shared/types.ts';
import { computeQualityAssessment } from '../../shared/quality.ts';

interface QualityVisualizationPanelProps {
  record: InspectionRecord;
}

export function QualityVisualizationPanel({ record }: QualityVisualizationPanelProps) {
  const assessment = useMemo(() => computeQualityAssessment(record), [record]);
  const isRotten = record.freshness === 'Rotten';

  const radarData = useMemo(
    () =>
      assessment.factors.map((f) => ({
        subject: f.shortLabel,
        score: f.score,
        fullMark: 100,
      })),
    [assessment],
  );

  // SVG semi-full circle gauge math
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (assessment.overall_score / 100) * circumference;

  return (
    <section
      aria-label={`Graphical quality assessment for ${record.produce_name}`}
      className="rounded-xl border border-[#E2E8E0] bg-white p-6"
    >
      <div className="flex flex-col gap-3 border-b border-[#E2E8E0] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#1F2937]">
            Graphical Quality Assessment
          </h3>
          <p className="mt-0.5 text-sm text-[#526058]">
            Visual breakdown of surface integrity, color &amp; turgor, confidence, nutrient retention, and shelf-life readiness.
          </p>
        </div>

        <div
          className={`inline-flex w-fit shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-1.5 text-xs font-semibold ${
            isRotten
              ? 'border-red-200 bg-red-50 text-[#DC2626]'
              : 'border-green-200 bg-green-50 text-[#166534]'
          }`}
        >
          {isRotten ? (
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>
            Grade {assessment.grade} · {assessment.tier_label}
          </span>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-center">
        {/* Radial Quality Score Gauge */}
        <div className="flex flex-col items-center justify-center lg:col-span-3">
          <div className="relative h-40 w-40">
            <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#EDF2EA"
                strokeWidth="12"
              />
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={assessment.color}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span
                className="font-mono text-3xl font-bold text-[#1F2937] tabular-nums"
                data-testid="quality-overall-score"
              >
                {assessment.overall_score}
              </span>
              <span className="text-[11px] font-medium text-[#526058]">out of 100</span>
            </div>
          </div>
          <p className="mt-2 font-display text-sm font-semibold text-[#1F2937]">
            Quality Index
          </p>
          <p className="text-xs text-[#526058]">Composite visual score</p>
        </div>

        {/* Multi-Factor Radar Chart */}
        <div className="lg:col-span-4">
          <h4 className="text-center font-display text-sm font-semibold text-[#1F2937] lg:text-left">
            5-Axis Quality Profile
          </h4>
          <div className="mt-2 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart
                cx="50%"
                cy="50%"
                outerRadius="58%"
                margin={{ top: 12, right: 28, bottom: 12, left: 28 }}
                data={radarData}
              >
                <PolarGrid stroke="#DDE5DB" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fontSize: 11, fill: '#4B5A50', fontWeight: 500 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={false}
                  axisLine={false}
                />
                <Radar
                  name="Quality Score"
                  dataKey="score"
                  stroke={assessment.color}
                  fill={assessment.color}
                  fillOpacity={0.22}
                  strokeWidth={2}
                  isAnimationActive={false}
                />
                <Tooltip
                  formatter={(value) => [`${value} / 100`, 'Score']}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8E0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Factor Breakdown Horizontal Bars */}
        <div className="space-y-3.5 lg:col-span-5">
          <h4 className="font-display text-sm font-semibold text-[#1F2937]">
            Quality Factor Breakdown
          </h4>
          {assessment.factors.map((factor) => {
            const barColor =
              factor.score >= 80
                ? '#22C55E'
                : factor.score >= 60
                  ? '#84CC16'
                  : factor.score >= 45
                    ? '#CA8A04'
                    : '#DC2626';
            return (
              <div key={factor.key}>
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[#1F2937]">{factor.label}</span>
                  <span className="shrink-0 whitespace-nowrap font-mono font-semibold text-[#1F2937] tabular-nums">
                    {factor.score}/100
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#EDF2EA]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${factor.score}%`, backgroundColor: barColor }}
                  />
                </div>
                <p className="mt-0.5 text-[11px] text-[#526058]">{factor.note}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
