import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMacroCalorieSplit,
  findVitaminDailyValue,
  getReferenceNutrition,
  normalizeNutritionProfile,
  PRODUCE_NUTRITION_DATABASE,
  scaleNutrition,
  sumNutritionProfiles,
} from '../../shared/nutrition.ts';

test('scaleNutrition scales calories, macros, vitamins and minerals accurately', () => {
  const apple100 = PRODUCE_NUTRITION_DATABASE.find((p) => p.id === 'apple')!.per100g;
  const doubled = scaleNutrition(apple100, 200);

  assert.equal(doubled.serving_size_g, 200);
  assert.equal(doubled.calories_kcal, 104);
  assert.equal(doubled.protein_g, 0.6);
  assert.equal(doubled.fiber_g, 4.8);
  assert.equal(doubled.water_pct, 85.6); // Percentage does not double
  assert.equal(findVitaminDailyValue(doubled, 'Vitamin C'), 10);
});

test('sumNutritionProfiles combines multiple produce items accurately', () => {
  const apple = PRODUCE_NUTRITION_DATABASE.find((p) => p.id === 'apple')!.per100g;
  const broccoli = PRODUCE_NUTRITION_DATABASE.find((p) => p.id === 'broccoli')!.per100g;

  const total = sumNutritionProfiles([apple, broccoli]);
  assert.equal(total.serving_size_g, 200);
  assert.equal(total.calories_kcal, 86);
  assert.equal(total.protein_g, 3.1);
  assert.equal(total.fiber_g, 5.0);
  assert.equal(findVitaminDailyValue(total, 'Vitamin C'), 104);

  const empty = sumNutritionProfiles([]);
  assert.equal(empty.calories_kcal, 0);
  assert.equal(empty.vitamins.length, 0);
});

test('calculateMacroCalorieSplit applies 4/4/9 energy factors and sums cleanly', () => {
  const avocado = PRODUCE_NUTRITION_DATABASE.find((p) => p.id === 'avocado')!.per100g;
  const split = calculateMacroCalorieSplit(avocado);
  const carbs = split.find((s) => s.name === 'Carbohydrates')!;
  const protein = split.find((s) => s.name === 'Protein')!;
  const fat = split.find((s) => s.name === 'Fat')!;

  assert.equal(protein.calories, 8);
  assert.equal(carbs.calories, 34);
  assert.equal(fat.calories, 132);
  assert.ok(fat.percentage > carbs.percentage);
});

test('normalizeNutritionProfile safely handles missing or partial AI payloads', () => {
  const fromEmpty = normalizeNutritionProfile(undefined, 'Orange', 'Rotten');
  assert.equal(fromEmpty.calories_kcal > 0, true);
  assert.match(fromEmpty.nutrient_status_note, /Spoiled produce/i);

  const fromPartial = normalizeNutritionProfile(
    {
      calories_kcal: 95,
      protein_g: 0.5,
      vitamins: [{ name: 'Vitamin C', amount: 8.4, unit: 'mg', daily_value_pct: 9 }],
    },
    'Apple',
    'Fresh',
  );
  assert.equal(fromPartial.calories_kcal, 95);
  assert.equal(fromPartial.protein_g, 0.5);
  assert.equal(fromPartial.vitamins[0].name, 'Vitamin C');
  assert.ok(fromPartial.minerals.length > 0);
});

test('getReferenceNutrition returns valid positive metrics for known produce', () => {
  const spinach = getReferenceNutrition('Spinach', 'Fresh');
  assert.ok(spinach.protein_g > 1);
  assert.ok(findVitaminDailyValue(spinach, 'Vitamin K') > 100);
});
