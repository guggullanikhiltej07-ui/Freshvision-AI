import { useMemo, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { AlertTriangle, CheckCircle2, Droplets, Flame, HeartPulse, ShieldCheck } from 'lucide-react';
import type { FreshnessStatus, NutritionProfile } from '../../shared/types.ts';
import { calculateMacroCalorieSplit, scaleNutrition } from '../../shared/nutrition.ts';

interface NutritionPanelProps {
  produceName: string;
  nutrition: NutritionProfile;
  freshness?: FreshnessStatus;
  allowServingScale?: boolean;
  compact?: boolean;
}

export function NutritionPanel({
  produceName,
  nutrition,
  freshness = 'Fresh',
  allowServingScale = true,
  compact = false,
}: NutritionPanelProps) {
  const [scaleMode, setScaleMode] = useState<'serving' | '100g' | 'custom'>('serving');
  const [customGrams, setCustomGrams] = useState<number>(nutrition.serving_size_g || 100);

  const displayed = useMemo(() => {
    if (scaleMode === '100g') return scaleNutrition(nutrition, 100);
    if (scaleMode === 'custom') return scaleNutrition(nutrition, customGrams);
    return nutrition;
  }, [nutrition, scaleMode, customGrams]);

  const macroSplit = useMemo(() => calculateMacroCalorieSplit(displayed), [displayed]);
  const chartData = macroSplit.filter((m) => m.calories > 0);
  const isRotten = freshness === 'Rotten';

  return (
    <section
      aria-label={`Nutritional analysis for ${produceName}`}
      className="rounded-xl border border-[#E2E8E0] bg-white p-6"
    >
      {/* Header + Serving Mode Switch */}
      <div className="flex flex-col gap-4 border-b border-[#E2E8E0] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#1F2937]">
            Nutritional Analysis
          </h3>
          <p className="mt-0.5 text-sm text-[#526058]">
            Calories, protein, carbohydrates, fiber, vitamins, and minerals
            <span className="mx-2 text-[#CBD5CB]" aria-hidden="true">·</span>
            <span className="font-medium text-[#1F2937]">{displayed.serving_label}</span>
          </p>
        </div>

        {allowServingScale && (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 rounded-lg bg-[#EDF2EA] p-1" role="group" aria-label="Serving size basis">
              <button
                type="button"
                onClick={() => setScaleMode('serving')}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  scaleMode === 'serving'
                    ? 'bg-white text-[#1F2937] shadow-sm'
                    : 'text-[#526058] hover:text-[#1F2937]'
                }`}
              >
                Per Serving
              </button>
              <button
                type="button"
                onClick={() => setScaleMode('100g')}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  scaleMode === '100g'
                    ? 'bg-white text-[#1F2937] shadow-sm'
                    : 'text-[#526058] hover:text-[#1F2937]'
                }`}
              >
                Per 100 g
              </button>
              <button
                type="button"
                onClick={() => setScaleMode('custom')}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  scaleMode === 'custom'
                    ? 'bg-white text-[#1F2937] shadow-sm'
                    : 'text-[#526058] hover:text-[#1F2937]'
                }`}
              >
                Custom
              </button>
            </div>

            {scaleMode === 'custom' && (
              <label className="flex items-center gap-1.5 text-xs text-[#526058]">
                <input
                  type="number"
                  min={10}
                  max={2000}
                  step={10}
                  value={customGrams}
                  onChange={(e) => setCustomGrams(Math.max(10, Math.min(2000, Number(e.target.value) || 100)))}
                  aria-label="Custom serving weight in grams"
                  className="w-20 rounded-lg border border-[#D4DDD1] bg-[#F8FAF7] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#1F2937] tabular-nums outline-none focus:border-[#166534] focus:bg-white"
                />
                <span>g</span>
              </label>
            )}
          </div>
        )}
      </div>

      {/* Freshness / Consumption Safety Note */}
      <div
        className={`mt-5 flex items-start gap-2.5 rounded-lg border px-4 py-3 text-xs leading-relaxed ${
          isRotten
            ? 'border-red-200 bg-red-50 text-red-800'
            : 'border-[#D9E7D5] bg-[#F4F8F2] text-[#2F4536]'
        }`}
      >
        {isRotten ? (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
        ) : (
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" aria-hidden="true" />
        )}
        <span>{displayed.nutrient_status_note}</span>
      </div>

      {/* Primary Macro KPI Strip */}
      <div
        className={`mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 ${
          compact ? '' : 'lg:grid-cols-6'
        }`}
      >
        <div className="rounded-lg bg-[#F8FAF7] px-4 py-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#526058]">
            <Flame className="h-3.5 w-3.5 text-[#166534]" aria-hidden="true" />
            <span>Calories</span>
          </div>
          <p className="mt-1.5 font-mono text-xl font-bold text-[#1F2937] tabular-nums">
            {displayed.calories_kcal}
            <span className="ml-1 text-xs font-normal text-[#526058]">kcal</span>
          </p>
        </div>

        <div className="rounded-lg bg-[#F8FAF7] px-4 py-3">
          <p className="text-xs font-medium text-[#526058]">Protein</p>
          <p className="mt-1.5 font-mono text-xl font-bold text-[#166534] tabular-nums">
            {displayed.protein_g.toFixed(1)}
            <span className="ml-0.5 text-xs font-normal text-[#526058]">g</span>
          </p>
        </div>

        <div className="rounded-lg bg-[#F8FAF7] px-4 py-3">
          <p className="text-xs font-medium text-[#526058]">Carbs</p>
          <p className="mt-1.5 font-mono text-xl font-bold text-[#1F2937] tabular-nums">
            {displayed.carbs_g.toFixed(1)}
            <span className="ml-0.5 text-xs font-normal text-[#526058]">g</span>
          </p>
        </div>

        <div className="rounded-lg bg-[#F8FAF7] px-4 py-3">
          <p className="text-xs font-medium text-[#526058]">Fiber</p>
          <p className="mt-1.5 font-mono text-xl font-bold text-[#1F2937] tabular-nums">
            {displayed.fiber_g.toFixed(1)}
            <span className="ml-0.5 text-xs font-normal text-[#526058]">g</span>
          </p>
        </div>

        <div className="rounded-lg bg-[#F8FAF7] px-4 py-3">
          <p className="text-xs font-medium text-[#526058]">Sugar</p>
          <p className="mt-1.5 font-mono text-xl font-bold text-[#1F2937] tabular-nums">
            {displayed.sugar_g.toFixed(1)}
            <span className="ml-0.5 text-xs font-normal text-[#526058]">g</span>
          </p>
        </div>

        <div className="rounded-lg bg-[#F8FAF7] px-4 py-3">
          <p className="text-xs font-medium text-[#526058]">Fat</p>
          <p className="mt-1.5 font-mono text-xl font-bold text-[#1F2937] tabular-nums">
            {displayed.fat_g.toFixed(1)}
            <span className="ml-0.5 text-xs font-normal text-[#526058]">g</span>
          </p>
        </div>
      </div>

      {/* Middle Row: Macro Energy Split + Hydration / GI + Vitamins */}
      <div className="mt-6 grid gap-6 border-t border-[#E2E8E0] pt-6 lg:grid-cols-12">
        {/* Macro Energy Donut */}
        <div className="lg:col-span-4">
          <h4 className="font-display text-sm font-semibold text-[#1F2937]">
            Macro Energy Distribution
          </h4>
          <p className="text-xs text-[#526058]">Share of calories from carbs, protein, and fat</p>

          <div className="mt-3 h-44 w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="calories"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={68}
                    paddingAngle={3}
                  >
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name) => [`${val} kcal`, String(name)]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8E0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#526058]">
                No calorie data available
              </div>
            )}
          </div>

          <ul className="mt-2 space-y-2 text-xs">
            {macroSplit.map((m) => (
              <li key={m.name} className="flex items-center justify-between gap-2">
                <span className="inline-flex min-w-0 items-center gap-2 text-[#1F2937]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: m.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{m.name}</span>
                </span>
                <span className="shrink-0 whitespace-nowrap font-mono text-[#526058] tabular-nums">
                  {m.grams.toFixed(1)} g · {m.percentage}%
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#EDF2EA] pt-4 text-xs">
            <div>
              <span className="inline-flex items-center gap-1 text-[#526058]">
                <Droplets className="h-3.5 w-3.5 text-[#166534]" aria-hidden="true" />
                Water Content
              </span>
              <p className="mt-0.5 font-mono text-sm font-semibold text-[#1F2937] tabular-nums">
                {displayed.water_pct.toFixed(1)}%
              </p>
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-[#526058]">
                <HeartPulse className="h-3.5 w-3.5 text-[#166534]" aria-hidden="true" />
                Glycemic Index
              </span>
              <p className="mt-0.5 font-mono text-sm font-semibold text-[#1F2937] tabular-nums">
                {displayed.glycemic_index}{' '}
                <span className="font-sans text-[11px] font-normal text-[#526058]">
                  ({displayed.glycemic_index <= 55 ? 'Low' : displayed.glycemic_index <= 69 ? 'Med' : 'High'})
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Vitamins & Minerals Bars */}
        <div className="grid gap-6 sm:grid-cols-2 lg:col-span-8">
          <div>
            <h4 className="font-display text-sm font-semibold text-[#1F2937]">
              Vitamins
            </h4>
            <p className="text-xs text-[#526058]">% Adult Daily Value (DV)</p>
            <div className="mt-4 space-y-3.5">
              {displayed.vitamins.map((vit) => (
                <div key={vit.name}>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="min-w-0 truncate font-medium text-[#1F2937]">{vit.name}</span>
                    <span className="shrink-0 whitespace-nowrap font-mono text-[#526058] tabular-nums">
                      {vit.amount} {vit.unit} · <strong className="text-[#166534]">{vit.daily_value_pct}% DV</strong>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EDF2EA]">
                    <div
                      className="h-full rounded-full bg-[#22C55E] transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(2, vit.daily_value_pct))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-[#1F2937]">
              Minerals
            </h4>
            <p className="text-xs text-[#526058]">Essential electrolytes & trace elements</p>
            <div className="mt-4 space-y-3.5">
              {displayed.minerals.map((min) => (
                <div key={min.name}>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="min-w-0 truncate font-medium text-[#1F2937]">{min.name}</span>
                    <span className="shrink-0 whitespace-nowrap font-mono text-[#526058] tabular-nums">
                      {min.amount} {min.unit} · <strong className="text-[#166534]">{min.daily_value_pct}% DV</strong>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EDF2EA]">
                    <div
                      className="h-full rounded-full bg-[#166534] transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(2, min.daily_value_pct))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Health Benefits */}
          {displayed.health_benefits.length > 0 && (
            <div className="border-t border-[#EDF2EA] pt-4 sm:col-span-2">
              <h4 className="font-display text-sm font-semibold text-[#1F2937]">
                Key Nutritional Highlights
              </h4>
              <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {displayed.health_benefits.map((benefit, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-[#4B5A50]">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22C55E]" aria-hidden="true" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
