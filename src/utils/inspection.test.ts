import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRegionActivation,
  filterAndSortInspections,
  formatConfidence,
  gradcamColormap,
  normalizeConfidence,
  paginateItems,
  validateImageFile,
} from './inspection.ts';
import type { InspectionRecord } from '../../shared/types.ts';
import { getReferenceNutrition } from '../../shared/nutrition.ts';

function makeRecord(overrides: Partial<InspectionRecord> = {}): InspectionRecord {
  return {
    id: 'FV-1',
    userId: 'u1',
    produce_name: 'Honeycrisp Apple',
    produce_type: 'Apple',
    category: 'Fruit',
    freshness: 'Fresh',
    confidence: 95.5,
    original_image: '/api/images/a.jpg',
    gradcam_image: '/api/images/a.jpg',
    image_filename: 'a.jpg',
    source: 'upload',
    regions: [],
    visual_cues: [],
    explanation: 'Clear skin.',
    shelf_life_estimate: '14 days',
    storage_recommendation: 'Refrigerate.',
    nutrition: getReferenceNutrition('Apple', 'Fresh'),
    created_at: '2026-12-10T10:00:00.000Z',
    ...overrides,
  };
}

test('normalizeConfidence handles 0..1 decimals and 0..100 percentages', () => {
  assert.equal(normalizeConfidence(0.96), 96);
  assert.equal(normalizeConfidence(96.45), 96.5);
  assert.equal(formatConfidence(0.96), '96.0%');
  assert.equal(normalizeConfidence(140), 100);
  assert.equal(normalizeConfidence(-5), 0);
});

test('validateImageFile enforces format and size bounds', () => {
  const validPng = new Blob([new Uint8Array(64)], { type: 'image/png' });
  assert.equal(validateImageFile(validPng, 'apple.png').valid, true);

  const invalidType = new Blob([new Uint8Array(64)], { type: 'text/plain' });
  assert.equal(validateImageFile(invalidType, 'notes.txt').valid, false);

  const empty = new Blob([], { type: 'image/jpeg' });
  assert.equal(validateImageFile(empty, 'empty.jpg').valid, false);
});

test('filterAndSortInspections filters by search, freshness, produce and sorts accurately', () => {
  const data = [
    makeRecord({ id: 'FV-1', produce_name: 'Honeycrisp Apple', produce_type: 'Apple', freshness: 'Fresh', confidence: 91, created_at: '2026-12-10T10:00:00Z' }),
    makeRecord({ id: 'FV-2', produce_name: 'Cavendish Banana', produce_type: 'Banana', freshness: 'Rotten', confidence: 98, created_at: '2026-12-12T10:00:00Z' }),
    makeRecord({ id: 'FV-3', produce_name: 'Gala Apple', produce_type: 'Apple', freshness: 'Rotten', confidence: 88, created_at: '2026-12-11T10:00:00Z' }),
  ];

  assert.deepEqual(
    filterAndSortInspections(data, { freshness: 'Rotten', sort: 'conf_desc' }).map((r) => r.id),
    ['FV-2', 'FV-3'],
  );
  assert.deepEqual(
    filterAndSortInspections(data, { produce: 'Apple', sort: 'date_asc' }).map((r) => r.id),
    ['FV-1', 'FV-3'],
  );
  assert.deepEqual(
    filterAndSortInspections(data, { search: 'banana' }).map((r) => r.id),
    ['FV-2'],
  );
});

test('paginateItems clamps page numbers cleanly', () => {
  const items = [1, 2, 3, 4, 5];
  const p2 = paginateItems(items, 2, 2);
  assert.deepEqual(p2.slice, [3, 4]);
  assert.equal(p2.totalPages, 3);
  assert.equal(paginateItems(items, 99, 2).page, 3);
  assert.equal(paginateItems(items, -1, 2).page, 1);
});

test('gradcamColormap and region activation stay bounded in RGB and [0, 1]', () => {
  const [r, g, b] = gradcamColormap(0.95);
  assert.ok(r >= 200 && r <= 255);
  assert.ok(g >= 0 && g <= 255);
  assert.ok(b >= 0 && b <= 255);

  const act = computeRegionActivation(0.5, 0.5, [
    { x: 0.5, y: 0.5, radius: 0.2, intensity: 0.9, label: 'Center mold' },
  ]);
  assert.ok(act > 0.85 && act <= 1);
  const far = computeRegionActivation(0.05, 0.05, [
    { x: 0.5, y: 0.5, radius: 0.2, intensity: 0.9, label: 'Center mold' },
  ]);
  assert.ok(far < 0.05);
});
