import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getReferenceNutrition } from '../../shared/nutrition.ts';
import {
  computeQualityAssessment,
  computeQualityGradeBuckets,
  summarizeQualityByProduce,
} from '../../shared/quality.ts';
import type { InspectionRecord } from '../../shared/types.ts';

function makeRecord(overrides: Partial<InspectionRecord> = {}): InspectionRecord {
  const freshness = overrides.freshness ?? 'Fresh';
  const produceType = overrides.produce_type ?? 'Apple';
  return {
    id: 'FV-9001',
    userId: 'u1',
    produce_name: 'Honeycrisp Apple',
    produce_type: produceType,
    category: 'Fruit',
    freshness,
    confidence: 96,
    original_image: '/api/images/a.jpg',
    gradcam_image: '/api/images/a.jpg',
    image_filename: 'a.jpg',
    source: 'upload',
    regions: [{ x: 0.5, y: 0.5, radius: 0.2, intensity: 0.9, label: 'Glossy skin' }],
    visual_cues: ['Vibrant crisp skin', 'Firm intact stem'],
    explanation: 'Fresh glossy skin with no bruising.',
    shelf_life_estimate: '1 to 3 weeks if refrigerated',
    storage_recommendation: 'Refrigerate at 4°C.',
    nutrition: getReferenceNutrition(produceType, freshness),
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

test('computeQualityAssessment grades fresh produce highly with 5 factors', () => {
  const res = computeQualityAssessment(makeRecord());
  assert.ok(res.overall_score >= 82, `expected >=82, got ${res.overall_score}`);
  assert.ok(res.grade === 'A+' || res.grade === 'A');
  assert.equal(res.factors.length, 5);
});

test('computeQualityAssessment flags rotten produce as Reject with low score', () => {
  const res = computeQualityAssessment(
    makeRecord({
      freshness: 'Rotten',
      confidence: 94,
      visual_cues: ['Dark mold growth', 'Soft rot and bruising'],
      explanation: 'Extensive spoilage and fungal decay visible.',
      shelf_life_estimate: 'Discard immediately',
    }),
  );
  assert.ok(res.overall_score <= 44, `expected <=44, got ${res.overall_score}`);
  assert.equal(res.grade, 'Reject');
  assert.equal(res.color, '#DC2626');
});

test('summarizeQualityByProduce averages scores and sorts descending', () => {
  const rows = summarizeQualityByProduce([
    makeRecord({ id: '1', produce_type: 'Apple', freshness: 'Fresh' }),
    makeRecord({ id: '2', produce_type: 'Banana', freshness: 'Rotten', shelf_life_estimate: 'Discard' }),
  ]);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].produce, 'Apple');
  assert.ok(rows[0].avg_score > rows[1].avg_score);
});

test('computeQualityGradeBuckets totals match input count', () => {
  const buckets = computeQualityGradeBuckets([
    makeRecord({ id: '1', freshness: 'Fresh' }),
    makeRecord({ id: '2', freshness: 'Rotten' }),
  ]);
  const total = buckets.reduce((s, b) => s + b.count, 0);
  assert.equal(total, 2);
  assert.equal(buckets.find((b) => b.grade === 'Reject')?.count, 1);
});
