import type { InspectionRecord } from './types.ts';

export interface QualityFactor {
  key: 'surface_integrity' | 'color_turgor' | 'certainty' | 'nutrient_retention' | 'shelf_life';
  label: string;
  shortLabel: string;
  score: number; // 0..100
  note: string;
}

export interface QualityAssessment {
  overall_score: number; // 0..100
  grade: 'A+' | 'A' | 'B' | 'C' | 'Reject';
  tier_label: string;
  color: string;
  factors: QualityFactor[];
}

export interface ProduceQualityMetric {
  produce: string;
  avg_score: number;
  fresh_count: number;
  rotten_count: number;
  total: number;
}

export interface QualityGradeBucket {
  grade: string;
  count: number;
  color: string;
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(Math.min(100, Math.max(0, value)));
}

function estimateShelfLifeScore(record: InspectionRecord): number {
  const isFresh = record.freshness === 'Fresh';
  if (!isFresh) return 10;

  const text = (record.shelf_life_estimate || '').toLowerCase();
  if (text.includes('week') || text.includes('month')) return 95;
  const dayMatch = text.match(/(\d+)\s*(?:to|-|–)?\s*(\d+)?\s*day/);
  if (dayMatch) {
    const high = Number(dayMatch[2] || dayMatch[1]);
    if (high >= 10) return 92;
    if (high >= 7) return 86;
    if (high >= 5) return 78;
    if (high >= 3) return 68;
    return 54;
  }
  if (text.includes('discard') || text.includes('do not consume') || text.includes('expired')) return 8;
  return 80;
}

function estimateRegionImpactScore(record: InspectionRecord): number {
  const isFresh = record.freshness === 'Fresh';
  const regions = Array.isArray(record.regions) ? record.regions : [];
  if (regions.length === 0) return isFresh ? 88 : 28;
  const avgIntensity =
    regions.reduce((sum, r) => sum + (Number.isFinite(r.intensity) ? r.intensity : 0.7), 0) /
    regions.length;
  // For fresh produce, high activation reflects strong healthy features; for rotten produce, high activation reflects severe spoilage markers.
  if (isFresh) {
    return clampScore(72 + avgIntensity * 26);
  }
  return clampScore(52 - avgIntensity * 40);
}

function estimateColorTurgorScore(record: InspectionRecord): number {
  const isFresh = record.freshness === 'Fresh';
  const text = `${record.explanation || ''} ${(record.visual_cues || []).join(' ')}`.toLowerCase();
  let score = isFresh ? 86 : 32;

  const positiveWords = ['glossy', 'vibrant', 'firm', 'crisp', 'intact', 'smooth', 'bright', 'tight', 'fresh', 'turgor', 'healthy'];
  const negativeWords = ['mold', 'rot', 'bruis', 'soft', 'shriv', 'wrinkl', 'decay', 'spot', 'dark', 'spoil', 'fungal', 'wilt'];

  for (const w of positiveWords) {
    if (text.includes(w)) score += 2.5;
  }
  for (const w of negativeWords) {
    if (text.includes(w)) score -= isFresh ? 2 : 3.5;
  }
  return clampScore(score);
}

function estimateNutrientRetentionScore(record: InspectionRecord): number {
  const isFresh = record.freshness === 'Fresh';
  const water = record.nutrition?.water_pct ?? 85;
  const vitCount = record.nutrition?.vitamins?.length ?? 3;
  if (isFresh) {
    return clampScore(76 + Math.min(14, (water - 60) * 0.35) + Math.min(10, vitCount * 2));
  }
  return clampScore(26 + Math.min(12, vitCount * 2));
}

export function getQualityGrade(score: number, freshness: InspectionRecord['freshness']): {
  grade: QualityAssessment['grade'];
  tier_label: string;
  color: string;
} {
  if (freshness === 'Rotten' || score < 50) {
    return { grade: 'Reject', tier_label: 'Spoiled · Do Not Consume', color: '#DC2626' };
  }
  if (score >= 92) {
    return { grade: 'A+', tier_label: 'Prime Market Quality', color: '#166534' };
  }
  if (score >= 82) {
    return { grade: 'A', tier_label: 'High Freshness Grade', color: '#22C55E' };
  }
  if (score >= 68) {
    return { grade: 'B', tier_label: 'Good · Consume Soon', color: '#84CC16' };
  }
  return { grade: 'C', tier_label: 'Fair Quality', color: '#CA8A04' };
}

export function computeQualityAssessment(record: InspectionRecord): QualityAssessment {
  const surfaceIntegrity = estimateRegionImpactScore(record);
  const colorTurgor = estimateColorTurgorScore(record);
  const certainty = clampScore(record.confidence);
  const nutrientRetention = estimateNutrientRetentionScore(record);
  const shelfLife = estimateShelfLifeScore(record);

  const isFresh = record.freshness === 'Fresh';
  // Weighted score anchored to classification status so rotten produce never scores as acceptable quality.
  const rawWeighted =
    surfaceIntegrity * 0.3 +
    colorTurgor * 0.25 +
    nutrientRetention * 0.2 +
    shelfLife * 0.2 +
    certainty * 0.05;

  const overallScore = isFresh
    ? clampScore(Math.max(55, rawWeighted))
    : clampScore(Math.min(44, rawWeighted));

  const { grade, tier_label, color } = getQualityGrade(overallScore, record.freshness);

  return {
    overall_score: overallScore,
    grade,
    tier_label,
    color,
    factors: [
      {
        key: 'surface_integrity',
        label: 'Surface Integrity',
        shortLabel: 'Surface',
        score: surfaceIntegrity,
        note: isFresh ? 'Clean exterior with minimal blemish activation' : 'High spoilage activation detected on surface',
      },
      {
        key: 'color_turgor',
        label: 'Color & Turgor',
        shortLabel: 'Color',
        score: colorTurgor,
        note: isFresh ? 'Healthy pigment vibrancy and firmness cues' : 'Discoloration, softening, or decay indicators',
      },
      {
        key: 'certainty',
        label: 'Model Certainty',
        shortLabel: 'Certainty',
        score: certainty,
        note: `AI prediction confidence (${record.confidence.toFixed(1)}%)`,
      },
      {
        key: 'nutrient_retention',
        label: 'Nutrient Retention',
        shortLabel: 'Nutrition',
        score: nutrientRetention,
        note: isFresh ? 'Optimal vitamin and hydration retention' : 'Degraded quality — unsafe for consumption',
      },
      {
        key: 'shelf_life',
        label: 'Shelf-Life Readiness',
        shortLabel: 'Shelf Life',
        score: shelfLife,
        note: record.shelf_life_estimate || (isFresh ? 'Suitable for storage' : 'Discard recommended'),
      },
    ],
  };
}

export function summarizeQualityByProduce(records: InspectionRecord[]): ProduceQualityMetric[] {
  const map = new Map<string, { sum: number; fresh: number; rotten: number }>();

  for (const rec of records) {
    const key = rec.produce_type || rec.produce_name || 'Produce';
    const current = map.get(key) ?? { sum: 0, fresh: 0, rotten: 0 };
    const assessment = computeQualityAssessment(rec);
    current.sum += assessment.overall_score;
    if (rec.freshness === 'Fresh') current.fresh += 1;
    else current.rotten += 1;
    map.set(key, current);
  }

  return Array.from(map.entries())
    .map(([produce, stats]) => {
      const total = stats.fresh + stats.rotten;
      return {
        produce,
        avg_score: Math.round(stats.sum / total),
        fresh_count: stats.fresh,
        rotten_count: stats.rotten,
        total,
      };
    })
    .sort((a, b) => b.avg_score - a.avg_score);
}

export function computeQualityGradeBuckets(records: InspectionRecord[]): QualityGradeBucket[] {
  const counts = new Map<string, number>([
    ['A+', 0],
    ['A', 0],
    ['B', 0],
    ['C', 0],
    ['Reject', 0],
  ]);

  for (const rec of records) {
    const { grade } = computeQualityAssessment(rec);
    counts.set(grade, (counts.get(grade) ?? 0) + 1);
  }

  return [
    { grade: 'A+', count: counts.get('A+') ?? 0, color: '#166534' },
    { grade: 'A', count: counts.get('A') ?? 0, color: '#22C55E' },
    { grade: 'B', count: counts.get('B') ?? 0, color: '#84CC16' },
    { grade: 'C', count: counts.get('C') ?? 0, color: '#CA8A04' },
    { grade: 'Reject', count: counts.get('Reject') ?? 0, color: '#DC2626' },
  ];
}
