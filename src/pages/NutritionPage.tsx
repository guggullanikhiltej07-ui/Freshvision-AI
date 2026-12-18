import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Download,
  Minus,
  Plus,
  ScanLine,
  Search,
  Trash2,
} from 'lucide-react';
import {
  findVitaminDailyValue,
  PRODUCE_NUTRITION_DATABASE,
  scaleNutrition,
  sumNutritionProfiles,
  type ProduceReferenceItem,
} from '../../shared/nutrition.ts';
import { NutritionPanel } from '../components/NutritionPanel.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { triggerBlobDownload } from '../utils/inspection.ts';

interface BasketEntry {
  itemId: string;
  grams: number;
}

const CATEGORIES = ['All', 'Fruit', 'Vegetable', 'Leafy Green', 'Citrus', 'Berry'] as const;
type SortKey = 'name' | 'protein_desc' | 'calories_asc' | 'fiber_desc' | 'vitc_desc';

export function NutritionPage() {
  const { notify } = useToast();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [sortBy, setSortBy] = useState<SortKey>('protein_desc');
  const [selectedId, setSelectedId] = useState<string>('broccoli');

  // Pre-seed a clean balanced daily produce basket so users see combined totals immediately
  const [basket, setBasket] = useState<BasketEntry[]>([
    { itemId: 'apple', grams: 182 },
    { itemId: 'banana', grams: 118 },
    { itemId: 'spinach', grams: 60 },
  ]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PRODUCE_NUTRITION_DATABASE.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (q && !`${item.name} ${item.type} ${item.category}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => {
      if (sortBy === 'protein_desc') return b.per100g.protein_g - a.per100g.protein_g;
      if (sortBy === 'calories_asc') return a.per100g.calories_kcal - b.per100g.calories_kcal;
      if (sortBy === 'fiber_desc') return b.per100g.fiber_g - a.per100g.fiber_g;
      if (sortBy === 'vitc_desc') return findVitaminDailyValue(b.per100g, 'Vitamin C') - findVitaminDailyValue(a.per100g, 'Vitamin C');
      return a.name.localeCompare(b.name);
    });
  }, [search, category, sortBy]);

  const selectedItem: ProduceReferenceItem =
    PRODUCE_NUTRITION_DATABASE.find((p) => p.id === selectedId) ?? PRODUCE_NUTRITION_DATABASE[0];

  const selectedScaled = useMemo(
    () => ({
      ...scaleNutrition(selectedItem.per100g, selectedItem.typicalServingGrams),
      serving_label: `1 standard serving (${selectedItem.typicalServingGrams} g)`,
    }),
    [selectedItem],
  );

  const basketDetails = useMemo(() => {
    return basket
      .map((entry) => {
        const ref = PRODUCE_NUTRITION_DATABASE.find((p) => p.id === entry.itemId);
        if (!ref) return null;
        return {
          ...entry,
          ref,
          profile: scaleNutrition(ref.per100g, entry.grams),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [basket]);

  const basketTotal = useMemo(
    () => sumNutritionProfiles(basketDetails.map((d) => d.profile)),
    [basketDetails],
  );

  const comparisonData = useMemo(
    () =>
      basketDetails.map((d) => ({
        name: d.ref.type,
        calories: d.profile.calories_kcal,
        protein: d.profile.protein_g,
        fiber: d.profile.fiber_g,
        carbs: d.profile.carbs_g,
      })),
    [basketDetails],
  );

  const handleAddToBasket = (item: ProduceReferenceItem) => {
    setBasket((prev) => {
      const existing = prev.find((e) => e.itemId === item.id);
      if (existing) {
        return prev.map((e) =>
          e.itemId === item.id ? { ...e, grams: Math.min(2000, e.grams + item.typicalServingGrams) } : e,
        );
      }
      return [...prev, { itemId: item.id, grams: item.typicalServingGrams }];
    });
    notify(`Added ${item.type} (${item.typicalServingGrams} g) to your nutrition basket.`, 'success');
  };

  const handleUpdateGrams = (itemId: string, delta: number) => {
    setBasket((prev) =>
      prev
        .map((e) => (e.itemId === itemId ? { ...e, grams: Math.max(0, Math.min(2000, e.grams + delta)) } : e))
        .filter((e) => e.grams > 0),
    );
  };

  const handleRemoveFromBasket = (itemId: string) => {
    setBasket((prev) => prev.filter((e) => e.itemId !== itemId));
  };

  const handleExportBasketCsv = () => {
    const header = ['Produce', 'Category', 'Serving (g)', 'Calories (kcal)', 'Protein (g)', 'Carbs (g)', 'Fiber (g)', 'Sugar (g)', 'Fat (g)', 'Top Vitamins'];
    const rows = basketDetails.map((d) => [
      d.ref.name,
      d.ref.category,
      d.grams,
      d.profile.calories_kcal,
      d.profile.protein_g,
      d.profile.carbs_g,
      d.profile.fiber_g,
      d.profile.sugar_g,
      d.profile.fat_g,
      d.profile.vitamins.slice(0, 3).map((v) => `${v.name} ${v.daily_value_pct}% DV`).join('; '),
    ]);
    rows.push([
      'TOTAL',
      '',
      basketTotal.serving_size_g,
      basketTotal.calories_kcal,
      basketTotal.protein_g,
      basketTotal.carbs_g,
      basketTotal.fiber_g,
      basketTotal.sugar_g,
      basketTotal.fat_g,
      basketTotal.vitamins.slice(0, 3).map((v) => `${v.name} ${v.daily_value_pct}% DV`).join('; '),
    ]);

    const escape = (v: string | number) => {
      const s = String(v);
      const safe = /^[=+\-@\t\r]/.test(s.trimStart()) ? `'${s}` : s;
      return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
    };

    const csv = [header.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    triggerBlobDownload(blob, `FreshVision_Nutrition_Basket_${new Date().toISOString().slice(0, 10)}.csv`);
    notify('Nutrition basket exported to CSV.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#1F2937]">
            Nutrition Analyzer
          </h2>
          <p className="mt-1 text-sm text-[#526058]">
            Compare proteins, vitamins, calories, carbs, fiber, and minerals across produce, or build a combined daily basket.
          </p>
        </div>

        <Link
          to="/inspect"
          className="inline-flex w-fit items-center gap-2 whitespace-nowrap rounded-lg bg-[#166534] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#14532D]"
        >
          <ScanLine className="h-4 w-4" aria-hidden="true" />
          <span>Scan Produce Photo</span>
        </Link>
      </div>

      {/* Combined Daily Nutrition Basket Summary */}
      <section className="rounded-xl border border-[#E2E8E0] bg-white p-6" aria-label="Daily nutrition basket">
        <div className="flex flex-col gap-3 border-b border-[#E2E8E0] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#1F2937]">
              Daily Produce Basket Calculator
            </h3>
            <p className="text-xs text-[#526058]">
              {basketTotal.serving_label} · Live summed macros and % Daily Value micronutrients
            </p>
          </div>
          <div className="flex items-center gap-2">
            {basketDetails.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleExportBasketCsv}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D4DDD1] bg-[#F8FAF7] px-3.5 py-2 text-xs font-semibold text-[#166534] hover:bg-[#EDF2EA]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBasket([])}
                  className="whitespace-nowrap rounded-lg border border-[#E2E8E0] bg-white px-3 py-2 text-xs font-medium text-[#526058] hover:bg-red-50 hover:text-red-700"
                >
                  Clear All
                </button>
              </>
            )}
          </div>
        </div>

        {/* Basket KPIs */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-lg bg-[#F8FAF7] px-4 py-3">
            <p className="text-xs text-[#526058]">Total Calories</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#1F2937] tabular-nums" data-testid="basket-calories">
              {basketTotal.calories_kcal}
              <span className="ml-1 text-xs font-normal text-[#526058]">kcal</span>
            </p>
          </div>
          <div className="rounded-lg bg-[#F8FAF7] px-4 py-3">
            <p className="text-xs text-[#526058]">Total Protein</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#166534] tabular-nums" data-testid="basket-protein">
              {basketTotal.protein_g.toFixed(1)}
              <span className="ml-0.5 text-xs font-normal text-[#526058]">g</span>
            </p>
          </div>
          <div className="rounded-lg bg-[#F8FAF7] px-4 py-3">
            <p className="text-xs text-[#526058]">Total Carbs</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#1F2937] tabular-nums">
              {basketTotal.carbs_g.toFixed(1)}
              <span className="ml-0.5 text-xs font-normal text-[#526058]">g</span>
            </p>
          </div>
          <div className="rounded-lg bg-[#F8FAF7] px-4 py-3">
            <p className="text-xs text-[#526058]">Total Fiber</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#1F2937] tabular-nums">
              {basketTotal.fiber_g.toFixed(1)}
              <span className="ml-0.5 text-xs font-normal text-[#526058]">g</span>
            </p>
          </div>
          <div className="rounded-lg bg-[#F8FAF7] px-4 py-3">
            <p className="text-xs text-[#526058]">Vitamin C</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#15803D] tabular-nums">
              {findVitaminDailyValue(basketTotal, 'Vitamin C')}%
              <span className="ml-1 text-xs font-normal text-[#526058]">DV</span>
            </p>
          </div>
          <div className="rounded-lg bg-[#F8FAF7] px-4 py-3">
            <p className="text-xs text-[#526058]">Avg Water</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#1F2937] tabular-nums">
              {basketTotal.water_pct.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Basket Items & Comparison Chart */}
        {basketDetails.length === 0 ? (
          <div className="mt-5 rounded-lg border border-dashed border-[#CBD5CB] px-4 py-8 text-center text-sm text-[#526058]">
            Your basket is empty. Click <strong>Add</strong> on any produce item below to calculate combined calories, protein, and vitamins.
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="divide-y divide-[#EDF2EA] border-y border-[#EDF2EA] lg:col-span-6">
              {basketDetails.map((entry) => (
                <div key={entry.itemId} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#1F2937]">{entry.ref.type}</p>
                    <p className="font-mono text-xs text-[#526058] tabular-nums">
                      {entry.profile.calories_kcal} kcal · {entry.profile.protein_g.toFixed(1)} g protein · Vit C {findVitaminDailyValue(entry.profile, 'Vitamin C')}% DV
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleUpdateGrams(entry.itemId, -25)}
                      aria-label={`Decrease ${entry.ref.type} portion`}
                      className="rounded-md border border-[#E2E8E0] bg-white p-1 text-[#4B5A50] hover:bg-[#EDF2EA]"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-12 text-center font-mono text-xs font-semibold text-[#1F2937] tabular-nums">
                      {entry.grams}g
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateGrams(entry.itemId, 25)}
                      aria-label={`Increase ${entry.ref.type} portion`}
                      className="rounded-md border border-[#E2E8E0] bg-white p-1 text-[#4B5A50] hover:bg-[#EDF2EA]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveFromBasket(entry.itemId)}
                      aria-label={`Remove ${entry.ref.type}`}
                      className="ml-1 rounded-md p-1.5 text-[#526058] hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-6">
              <p className="text-xs font-semibold text-[#526058]">Energy &amp; Macros by Basket Item</p>
              <div className="mt-2 h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDF2EA" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: '#526058' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E2E8E0', borderRadius: '8px', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="calories" name="Calories (kcal)" fill="#166534" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="carbs" name="Carbs (g)" fill="#22C55E" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="protein" name="Protein (g)" fill="#A3E635" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Reference Catalog + Selected Item Inspector */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left Catalog */}
        <div className="flex flex-col gap-4 xl:col-span-5">
          <div className="rounded-xl border border-[#E2E8E0] bg-white p-4 space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search produce (e.g. spinach, apple, broccoli)..."
                aria-label="Search produce nutrition database"
                className="w-full rounded-lg border border-[#D4DDD1] bg-[#F8FAF7] py-2 pl-9 pr-3 text-sm text-[#1F2937] outline-none focus:border-[#166534] focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EDF2EA] p-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      category === cat
                        ? 'bg-white text-[#1F2937] shadow-sm'
                        : 'text-[#526058] hover:text-[#1F2937]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <select
                aria-label="Sort produce by nutrient"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="rounded-lg border border-[#D4DDD1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1F2937] outline-none focus:border-[#166534]"
              >
                <option value="protein_desc">Highest Protein</option>
                <option value="vitc_desc">Highest Vitamin C</option>
                <option value="fiber_desc">Highest Fiber</option>
                <option value="calories_asc">Lowest Calories</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E2E8E0] bg-white">
            <div className="border-b border-[#E2E8E0] bg-[#F8FAF7] px-4 py-2.5 text-xs font-medium text-[#526058]">
              Showing {filteredItems.length} produce profiles (values per 100 g)
            </div>
            <div className="max-h-[600px] divide-y divide-[#EDF2EA] overflow-y-auto">
              {filteredItems.map((item) => {
                const isSelected = item.id === selectedItem.id;
                const vitC = findVitaminDailyValue(item.per100g, 'Vitamin C');
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
                      isSelected ? 'bg-[#F0F7EE]' : 'hover:bg-[#F8FAF7]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-sm font-semibold text-[#1F2937]">{item.name}</p>
                      <p className="mt-0.5 font-mono text-xs text-[#526058] tabular-nums">
                        {item.per100g.calories_kcal} kcal · {item.per100g.protein_g.toFixed(1)} g protein · {item.per100g.fiber_g.toFixed(1)} g fiber · Vit C {vitC}% DV
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddToBasket(item)}
                      aria-label={`Add ${item.type} to nutrition basket`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#D4DDD1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#166534] transition-colors hover:bg-[#166534] hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Full Detail Panel */}
        <div className="xl:col-span-7">
          <NutritionPanel
            produceName={selectedItem.name}
            nutrition={selectedScaled}
            freshness="Fresh"
            allowServingScale
            compact
          />
        </div>
      </div>
    </div>
  );
}
