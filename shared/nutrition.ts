import type { FreshnessStatus, NutrientEntry, NutritionProfile } from './types.ts';

export interface ProduceReferenceItem {
  id: string;
  name: string;
  type: string;
  category: 'Fruit' | 'Vegetable' | 'Leafy Green' | 'Citrus' | 'Berry';
  /** Nutrition values per 100g edible portion (USDA FoodData Central baseline) */
  per100g: NutritionProfile;
  typicalServingGrams: number;
}

function round1(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Number(Math.max(0, value).toFixed(1));
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export const PRODUCE_NUTRITION_DATABASE: ProduceReferenceItem[] = [
  {
    id: 'apple',
    name: 'Apple (Fresh, with skin)',
    type: 'Apple',
    category: 'Fruit',
    typicalServingGrams: 182,
    per100g: {
      serving_size_g: 100,
      serving_label: '100 g edible portion',
      calories_kcal: 52,
      protein_g: 0.3,
      carbs_g: 13.8,
      fiber_g: 2.4,
      sugar_g: 10.4,
      fat_g: 0.2,
      water_pct: 85.6,
      glycemic_index: 36,
      vitamins: [
        { name: 'Vitamin C', amount: 4.6, unit: 'mg', daily_value_pct: 5 },
        { name: 'Vitamin K', amount: 2.2, unit: 'mcg', daily_value_pct: 2 },
        { name: 'Vitamin B6', amount: 0.04, unit: 'mg', daily_value_pct: 2 },
        { name: 'Vitamin A', amount: 3, unit: 'mcg', daily_value_pct: 1 },
        { name: 'Vitamin E', amount: 0.18, unit: 'mg', daily_value_pct: 1 },
      ],
      minerals: [
        { name: 'Potassium', amount: 107, unit: 'mg', daily_value_pct: 2 },
        { name: 'Magnesium', amount: 5, unit: 'mg', daily_value_pct: 1 },
        { name: 'Calcium', amount: 6, unit: 'mg', daily_value_pct: 1 },
        { name: 'Iron', amount: 0.12, unit: 'mg', daily_value_pct: 1 },
      ],
      health_benefits: [
        'Rich in soluble pectin fiber supporting gut health and steady blood sugar',
        'Contains quercetin and polyphenol antioxidants concentrated in the peel',
      ],
      nutrient_status_note: 'Peak vitamin C and polyphenol retention when peel is crisp and unbruised.',
    },
  },
  {
    id: 'banana',
    name: 'Banana (Cavendish)',
    type: 'Banana',
    category: 'Fruit',
    typicalServingGrams: 118,
    per100g: {
      serving_size_g: 100,
      serving_label: '100 g peeled',
      calories_kcal: 89,
      protein_g: 1.1,
      carbs_g: 22.8,
      fiber_g: 2.6,
      sugar_g: 12.2,
      fat_g: 0.3,
      water_pct: 74.9,
      glycemic_index: 51,
      vitamins: [
        { name: 'Vitamin B6', amount: 0.37, unit: 'mg', daily_value_pct: 22 },
        { name: 'Vitamin C', amount: 8.7, unit: 'mg', daily_value_pct: 10 },
        { name: 'Folate (B9)', amount: 20, unit: 'mcg', daily_value_pct: 5 },
        { name: 'Vitamin A', amount: 3, unit: 'mcg', daily_value_pct: 1 },
      ],
      minerals: [
        { name: 'Potassium', amount: 358, unit: 'mg', daily_value_pct: 8 },
        { name: 'Magnesium', amount: 27, unit: 'mg', daily_value_pct: 6 },
        { name: 'Manganese', amount: 0.27, unit: 'mg', daily_value_pct: 12 },
        { name: 'Iron', amount: 0.26, unit: 'mg', daily_value_pct: 1 },
      ],
      health_benefits: [
        'Excellent source of vitamin B6 and electrolytes for energy metabolism',
        'High potassium supports healthy blood pressure and muscle recovery',
      ],
      nutrient_status_note: 'Natural sugars increase as peel spots develop; discard if fermented or bruised through.',
    },
  },
  {
    id: 'tomato',
    name: 'Tomato (Vine-Ripened)',
    type: 'Tomato',
    category: 'Vegetable',
    typicalServingGrams: 123,
    per100g: {
      serving_size_g: 100,
      serving_label: '100 g raw',
      calories_kcal: 18,
      protein_g: 0.9,
      carbs_g: 3.9,
      fiber_g: 1.2,
      sugar_g: 2.6,
      fat_g: 0.2,
      water_pct: 94.5,
      glycemic_index: 15,
      vitamins: [
        { name: 'Vitamin C', amount: 13.7, unit: 'mg', daily_value_pct: 15 },
        { name: 'Vitamin K', amount: 7.9, unit: 'mcg', daily_value_pct: 7 },
        { name: 'Vitamin A', amount: 42, unit: 'mcg', daily_value_pct: 5 },
        { name: 'Folate (B9)', amount: 15, unit: 'mcg', daily_value_pct: 4 },
        { name: 'Vitamin E', amount: 0.54, unit: 'mg', daily_value_pct: 4 },
      ],
      minerals: [
        { name: 'Potassium', amount: 237, unit: 'mg', daily_value_pct: 5 },
        { name: 'Magnesium', amount: 11, unit: 'mg', daily_value_pct: 3 },
        { name: 'Phosphorus', amount: 24, unit: 'mg', daily_value_pct: 2 },
        { name: 'Iron', amount: 0.27, unit: 'mg', daily_value_pct: 2 },
      ],
      health_benefits: [
        'Low-calorie hydrating fruit-vegetable rich in lycopene antioxidant',
        'Supports cardiovascular wellness and immune defense via vitamin C',
      ],
      nutrient_status_note: 'Bright uniform redness signals peak lycopene and vitamin C density.',
    },
  },
  {
    id: 'orange',
    name: 'Orange (Navel / Citrus)',
    type: 'Orange',
    category: 'Citrus',
    typicalServingGrams: 140,
    per100g: {
      serving_size_g: 100,
      serving_label: '100 g peeled segments',
      calories_kcal: 47,
      protein_g: 0.9,
      carbs_g: 11.8,
      fiber_g: 2.4,
      sugar_g: 9.4,
      fat_g: 0.1,
      water_pct: 86.8,
      glycemic_index: 43,
      vitamins: [
        { name: 'Vitamin C', amount: 53.2, unit: 'mg', daily_value_pct: 59 },
        { name: 'Folate (B9)', amount: 30, unit: 'mcg', daily_value_pct: 8 },
        { name: 'Vitamin B1 (Thiamin)', amount: 0.09, unit: 'mg', daily_value_pct: 7 },
        { name: 'Vitamin A', amount: 11, unit: 'mcg', daily_value_pct: 1 },
      ],
      minerals: [
        { name: 'Potassium', amount: 181, unit: 'mg', daily_value_pct: 4 },
        { name: 'Calcium', amount: 40, unit: 'mg', daily_value_pct: 3 },
        { name: 'Magnesium', amount: 10, unit: 'mg', daily_value_pct: 2 },
        { name: 'Iron', amount: 0.1, unit: 'mg', daily_value_pct: 1 },
      ],
      health_benefits: [
        'Delivers high vitamin C concentration for immune function and collagen synthesis',
        'Provides hesperidin flavonoids and dietary fiber in whole segments',
      ],
      nutrient_status_note: 'Rind mold contamination renders the entire fruit unsafe to consume.',
    },
  },
  {
    id: 'broccoli',
    name: 'Broccoli (Raw Florets)',
    type: 'Broccoli',
    category: 'Vegetable',
    typicalServingGrams: 91,
    per100g: {
      serving_size_g: 100,
      serving_label: '100 g raw florets',
      calories_kcal: 34,
      protein_g: 2.8,
      carbs_g: 6.6,
      fiber_g: 2.6,
      sugar_g: 1.7,
      fat_g: 0.4,
      water_pct: 89.3,
      glycemic_index: 15,
      vitamins: [
        { name: 'Vitamin C', amount: 89.2, unit: 'mg', daily_value_pct: 99 },
        { name: 'Vitamin K', amount: 101.6, unit: 'mcg', daily_value_pct: 85 },
        { name: 'Folate (B9)', amount: 63, unit: 'mcg', daily_value_pct: 16 },
        { name: 'Vitamin B6', amount: 0.18, unit: 'mg', daily_value_pct: 10 },
        { name: 'Vitamin A', amount: 31, unit: 'mcg', daily_value_pct: 3 },
      ],
      minerals: [
        { name: 'Potassium', amount: 316, unit: 'mg', daily_value_pct: 7 },
        { name: 'Calcium', amount: 47, unit: 'mg', daily_value_pct: 4 },
        { name: 'Magnesium', amount: 21, unit: 'mg', daily_value_pct: 5 },
        { name: 'Iron', amount: 0.73, unit: 'mg', daily_value_pct: 4 },
      ],
      health_benefits: [
        'High vegetable protein-to-calorie ratio with dense vitamin K and C',
        'Source of sulforaphane precursors supporting cellular antioxidant defenses',
      ],
      nutrient_status_note: 'Tight deep-green crowns preserve maximum vitamin C and folate.',
    },
  },
  {
    id: 'spinach',
    name: 'Spinach (Fresh Leaves)',
    type: 'Spinach',
    category: 'Leafy Green',
    typicalServingGrams: 60,
    per100g: {
      serving_size_g: 100,
      serving_label: '100 g fresh leaves',
      calories_kcal: 23,
      protein_g: 2.9,
      carbs_g: 3.6,
      fiber_g: 2.2,
      sugar_g: 0.4,
      fat_g: 0.4,
      water_pct: 91.4,
      glycemic_index: 15,
      vitamins: [
        { name: 'Vitamin K', amount: 482.9, unit: 'mcg', daily_value_pct: 402 },
        { name: 'Vitamin A', amount: 469, unit: 'mcg', daily_value_pct: 52 },
        { name: 'Folate (B9)', amount: 194, unit: 'mcg', daily_value_pct: 49 },
        { name: 'Vitamin C', amount: 28.1, unit: 'mg', daily_value_pct: 31 },
        { name: 'Vitamin E', amount: 2.0, unit: 'mg', daily_value_pct: 13 },
      ],
      minerals: [
        { name: 'Magnesium', amount: 79, unit: 'mg', daily_value_pct: 19 },
        { name: 'Iron', amount: 2.71, unit: 'mg', daily_value_pct: 15 },
        { name: 'Potassium', amount: 558, unit: 'mg', daily_value_pct: 12 },
        { name: 'Calcium', amount: 99, unit: 'mg', daily_value_pct: 8 },
      ],
      health_benefits: [
        'One of the highest plant protein densities per calorie among leafy greens',
        'Powerhouse of iron, magnesium, folate, and vision-supporting lutein',
      ],
      nutrient_status_note: 'Wilting accelerates vitamin C and folate loss; refrigerate crisply.',
    },
  },
  {
    id: 'avocado',
    name: 'Avocado (Hass)',
    type: 'Avocado',
    category: 'Fruit',
    typicalServingGrams: 100,
    per100g: {
      serving_size_g: 100,
      serving_label: '100 g edible flesh',
      calories_kcal: 160,
      protein_g: 2.0,
      carbs_g: 8.5,
      fiber_g: 6.7,
      sugar_g: 0.7,
      fat_g: 14.7,
      water_pct: 73.2,
      glycemic_index: 15,
      vitamins: [
        { name: 'Vitamin K', amount: 21, unit: 'mcg', daily_value_pct: 18 },
        { name: 'Folate (B9)', amount: 81, unit: 'mcg', daily_value_pct: 20 },
        { name: 'Vitamin B6', amount: 0.26, unit: 'mg', daily_value_pct: 15 },
        { name: 'Vitamin C', amount: 10, unit: 'mg', daily_value_pct: 11 },
        { name: 'Vitamin E', amount: 2.07, unit: 'mg', daily_value_pct: 14 },
      ],
      minerals: [
        { name: 'Potassium', amount: 485, unit: 'mg', daily_value_pct: 10 },
        { name: 'Magnesium', amount: 29, unit: 'mg', daily_value_pct: 7 },
        { name: 'Iron', amount: 0.55, unit: 'mg', daily_value_pct: 3 },
        { name: 'Calcium', amount: 12, unit: 'mg', daily_value_pct: 1 },
      ],
      health_benefits: [
        'Heart-healthy monounsaturated fats improve fat-soluble vitamin absorption',
        'Very high dietary fiber supports sustained satiety and digestive health',
      ],
      nutrient_status_note: 'Optimal nutrient balance when skin yields slightly to gentle pressure.',
    },
  },
  {
    id: 'carrot',
    name: 'Carrot (Fresh Root)',
    type: 'Carrot',
    category: 'Vegetable',
    typicalServingGrams: 78,
    per100g: {
      serving_size_g: 100,
      serving_label: '100 g raw',
      calories_kcal: 41,
      protein_g: 0.9,
      carbs_g: 9.6,
      fiber_g: 2.8,
      sugar_g: 4.7,
      fat_g: 0.2,
      water_pct: 88.3,
      glycemic_index: 39,
      vitamins: [
        { name: 'Vitamin A', amount: 835, unit: 'mcg', daily_value_pct: 93 },
        { name: 'Vitamin K', amount: 13.2, unit: 'mcg', daily_value_pct: 11 },
        { name: 'Vitamin B6', amount: 0.14, unit: 'mg', daily_value_pct: 8 },
        { name: 'Vitamin C', amount: 5.9, unit: 'mg', daily_value_pct: 7 },
      ],
      minerals: [
        { name: 'Potassium', amount: 320, unit: 'mg', daily_value_pct: 7 },
        { name: 'Calcium', amount: 33, unit: 'mg', daily_value_pct: 3 },
        { name: 'Magnesium', amount: 12, unit: 'mg', daily_value_pct: 3 },
        { name: 'Iron', amount: 0.3, unit: 'mg', daily_value_pct: 2 },
      ],
      health_benefits: [
        'Exceptional beta-carotene (vitamin A) supporting eye and skin health',
        'Crunchy low-calorie fiber helps maintain steady digestion',
      ],
      nutrient_status_note: 'Firm snap and bright orange core reflect retained carotenoids.',
    },
  },
  {
    id: 'strawberry',
    name: 'Strawberries (Fresh)',
    type: 'Strawberry',
    category: 'Berry',
    typicalServingGrams: 152,
    per100g: {
      serving_size_g: 100,
      serving_label: '100 g whole berries',
      calories_kcal: 32,
      protein_g: 0.7,
      carbs_g: 7.7,
      fiber_g: 2.0,
      sugar_g: 4.9,
      fat_g: 0.3,
      water_pct: 91.0,
      glycemic_index: 41,
      vitamins: [
        { name: 'Vitamin C', amount: 58.8, unit: 'mg', daily_value_pct: 65 },
        { name: 'Folate (B9)', amount: 24, unit: 'mcg', daily_value_pct: 6 },
        { name: 'Vitamin K', amount: 2.2, unit: 'mcg', daily_value_pct: 2 },
        { name: 'Vitamin E', amount: 0.29, unit: 'mg', daily_value_pct: 2 },
      ],
      minerals: [
        { name: 'Manganese', amount: 0.39, unit: 'mg', daily_value_pct: 17 },
        { name: 'Potassium', amount: 153, unit: 'mg', daily_value_pct: 3 },
        { name: 'Magnesium', amount: 13, unit: 'mg', daily_value_pct: 3 },
        { name: 'Iron', amount: 0.41, unit: 'mg', daily_value_pct: 2 },
      ],
      health_benefits: [
        'Higher vitamin C per 100 g than most citrus fruits with low sugar load',
        'Packed with anthocyanins linked to cognitive and vascular support',
      ],
      nutrient_status_note: 'Highly perishable; consume quickly when bright red with dry green caps.',
    },
  },
  {
    id: 'bell_pepper',
    name: 'Red Bell Pepper',
    type: 'Bell Pepper',
    category: 'Vegetable',
    typicalServingGrams: 119,
    per100g: {
      serving_size_g: 100,
      serving_label: '100 g raw',
      calories_kcal: 31,
      protein_g: 1.0,
      carbs_g: 6.0,
      fiber_g: 2.1,
      sugar_g: 4.2,
      fat_g: 0.3,
      water_pct: 92.2,
      glycemic_index: 15,
      vitamins: [
        { name: 'Vitamin C', amount: 127.7, unit: 'mg', daily_value_pct: 142 },
        { name: 'Vitamin B6', amount: 0.29, unit: 'mg', daily_value_pct: 17 },
        { name: 'Vitamin A', amount: 157, unit: 'mcg', daily_value_pct: 17 },
        { name: 'Vitamin E', amount: 1.58, unit: 'mg', daily_value_pct: 11 },
        { name: 'Folate (B9)', amount: 46, unit: 'mcg', daily_value_pct: 12 },
      ],
      minerals: [
        { name: 'Potassium', amount: 211, unit: 'mg', daily_value_pct: 4 },
        { name: 'Magnesium', amount: 12, unit: 'mg', daily_value_pct: 3 },
        { name: 'Iron', amount: 0.43, unit: 'mg', daily_value_pct: 2 },
        { name: 'Calcium', amount: 7, unit: 'mg', daily_value_pct: 1 },
      ],
      health_benefits: [
        'Outstanding vitamin C density—over 140% daily value in just 100 g',
        'Crisp antioxidant source combining beta-carotene, vitamin E, and vitamin B6',
      ],
      nutrient_status_note: 'Glossy taut walls confirm optimal hydration and ascorbic acid levels.',
    },
  },
  {
    id: 'potato',
    name: 'Potato (Russet, Raw)',
    type: 'Potato',
    category: 'Vegetable',
    typicalServingGrams: 173,
    per100g: {
      serving_size_g: 100,
      serving_label: '100 g with skin',
      calories_kcal: 79,
      protein_g: 2.1,
      carbs_g: 18.1,
      fiber_g: 2.2,
      sugar_g: 0.8,
      fat_g: 0.1,
      water_pct: 78.6,
      glycemic_index: 78,
      vitamins: [
        { name: 'Vitamin C', amount: 19.7, unit: 'mg', daily_value_pct: 22 },
        { name: 'Vitamin B6', amount: 0.30, unit: 'mg', daily_value_pct: 18 },
        { name: 'Folate (B9)', amount: 16, unit: 'mcg', daily_value_pct: 4 },
        { name: 'Vitamin K', amount: 2.0, unit: 'mcg', daily_value_pct: 2 },
      ],
      minerals: [
        { name: 'Potassium', amount: 421, unit: 'mg', daily_value_pct: 9 },
        { name: 'Magnesium', amount: 23, unit: 'mg', daily_value_pct: 5 },
        { name: 'Iron', amount: 0.78, unit: 'mg', daily_value_pct: 4 },
        { name: 'Phosphorus', amount: 57, unit: 'mg', daily_value_pct: 5 },
      ],
      health_benefits: [
        'Solid complex carbohydrate and potassium fuel with moderate plant protein',
        'Skin retains most of the dietary fiber, iron, and B vitamins',
      ],
      nutrient_status_note: 'Avoid green-tinged skin or deep sprouts due to glycoalkaloid buildup.',
    },
  },
  {
    id: 'sweet_potato',
    name: 'Sweet Potato (Orange)',
    type: 'Sweet Potato',
    category: 'Vegetable',
    typicalServingGrams: 130,
    per100g: {
      serving_size_g: 100,
      serving_label: '100 g raw',
      calories_kcal: 86,
      protein_g: 1.6,
      carbs_g: 20.1,
      fiber_g: 3.0,
      sugar_g: 4.2,
      fat_g: 0.1,
      water_pct: 77.3,
      glycemic_index: 63,
      vitamins: [
        { name: 'Vitamin A', amount: 709, unit: 'mcg', daily_value_pct: 79 },
        { name: 'Vitamin B6', amount: 0.21, unit: 'mg', daily_value_pct: 12 },
        { name: 'Vitamin C', amount: 2.4, unit: 'mg', daily_value_pct: 3 },
        { name: 'Vitamin E', amount: 0.26, unit: 'mg', daily_value_pct: 2 },
      ],
      minerals: [
        { name: 'Potassium', amount: 337, unit: 'mg', daily_value_pct: 7 },
        { name: 'Magnesium', amount: 25, unit: 'mg', daily_value_pct: 6 },
        { name: 'Calcium', amount: 30, unit: 'mg', daily_value_pct: 2 },
        { name: 'Iron', amount: 0.61, unit: 'mg', daily_value_pct: 3 },
      ],
      health_benefits: [
        'Sustained-release carbohydrate energy with rich beta-carotene and fiber',
        'Balanced potassium and magnesium profile ideal for active recovery meals',
      ],
      nutrient_status_note: 'Store cool and dark (not refrigerated) to keep starch balance optimal.',
    },
  },
  {
    id: 'mango',
    name: 'Mango (Ripe)',
    type: 'Mango',
    category: 'Fruit',
    typicalServingGrams: 165,
    per100g: {
      serving_size_g: 100,
      serving_label: '100 g fresh cubes',
      calories_kcal: 60,
      protein_g: 0.8,
      carbs_g: 15.0,
      fiber_g: 1.6,
      sugar_g: 13.7,
      fat_g: 0.4,
      water_pct: 83.5,
      glycemic_index: 51,
      vitamins: [
        { name: 'Vitamin C', amount: 36.4, unit: 'mg', daily_value_pct: 40 },
        { name: 'Folate (B9)', amount: 43, unit: 'mcg', daily_value_pct: 11 },
        { name: 'Vitamin A', amount: 54, unit: 'mcg', daily_value_pct: 6 },
        { name: 'Vitamin B6', amount: 0.12, unit: 'mg', daily_value_pct: 7 },
        { name: 'Vitamin E', amount: 0.9, unit: 'mg', daily_value_pct: 6 },
      ],
      minerals: [
        { name: 'Potassium', amount: 168, unit: 'mg', daily_value_pct: 4 },
        { name: 'Magnesium', amount: 10, unit: 'mg', daily_value_pct: 2 },
        { name: 'Calcium', amount: 11, unit: 'mg', daily_value_pct: 1 },
        { name: 'Iron', amount: 0.16, unit: 'mg', daily_value_pct: 1 },
      ],
      health_benefits: [
        'Tropical vitamin C and folate powerhouse supporting immune and skin vitality',
        'Supplies mangiferin antioxidants and gentle digestive enzymes',
      ],
      nutrient_status_note: 'Fragrant stem end and golden yield mark ideal ripeness without fermentation.',
    },
  },
  {
    id: 'blueberry',
    name: 'Blueberries (Fresh)',
    type: 'Blueberry',
    category: 'Berry',
    typicalServingGrams: 148,
    per100g: {
      serving_size_g: 100,
      serving_label: '100 g fresh berries',
      calories_kcal: 57,
      protein_g: 0.7,
      carbs_g: 14.5,
      fiber_g: 2.4,
      sugar_g: 10.0,
      fat_g: 0.3,
      water_pct: 84.2,
      glycemic_index: 53,
      vitamins: [
        { name: 'Vitamin K', amount: 19.3, unit: 'mcg', daily_value_pct: 16 },
        { name: 'Vitamin C', amount: 9.7, unit: 'mg', daily_value_pct: 11 },
        { name: 'Vitamin E', amount: 0.57, unit: 'mg', daily_value_pct: 4 },
        { name: 'Vitamin B6', amount: 0.05, unit: 'mg', daily_value_pct: 3 },
      ],
      minerals: [
        { name: 'Manganese', amount: 0.34, unit: 'mg', daily_value_pct: 15 },
        { name: 'Potassium', amount: 77, unit: 'mg', daily_value_pct: 2 },
        { name: 'Iron', amount: 0.28, unit: 'mg', daily_value_pct: 2 },
        { name: 'Magnesium', amount: 6, unit: 'mg', daily_value_pct: 1 },
      ],
      health_benefits: [
        'Exceptionally rich in anthocyanin antioxidants for brain and vascular health',
        'Balanced low-calorie snack with solid vitamin K and fiber',
      ],
      nutrient_status_note: 'Natural dusty silver bloom on berries indicates fresh unwashed integrity.',
    },
  },
  {
    id: 'cucumber',
    name: 'Cucumber (Unpeeled)',
    type: 'Cucumber',
    category: 'Vegetable',
    typicalServingGrams: 142,
    per100g: {
      serving_size_g: 100,
      serving_label: '100 g raw slices',
      calories_kcal: 15,
      protein_g: 0.7,
      carbs_g: 3.6,
      fiber_g: 0.5,
      sugar_g: 1.7,
      fat_g: 0.1,
      water_pct: 95.2,
      glycemic_index: 15,
      vitamins: [
        { name: 'Vitamin K', amount: 16.4, unit: 'mcg', daily_value_pct: 14 },
        { name: 'Vitamin C', amount: 2.8, unit: 'mg', daily_value_pct: 3 },
        { name: 'Folate (B9)', amount: 7, unit: 'mcg', daily_value_pct: 2 },
      ],
      minerals: [
        { name: 'Potassium', amount: 147, unit: 'mg', daily_value_pct: 3 },
        { name: 'Magnesium', amount: 13, unit: 'mg', daily_value_pct: 3 },
        { name: 'Calcium', amount: 16, unit: 'mg', daily_value_pct: 1 },
        { name: 'Iron', amount: 0.28, unit: 'mg', daily_value_pct: 2 },
      ],
      health_benefits: [
        'Over 95% water content for crisp, ultra-low-calorie hydration',
        'Unpeeled skin provides vitamin K and trace silica minerals',
      ],
      nutrient_status_note: 'Firm turgid skin signals peak cellular water content and freshness.',
    },
  },
];

export function scaleNutrition(profile: NutritionProfile, targetGrams: number): NutritionProfile {
  const baseGrams = profile.serving_size_g > 0 ? profile.serving_size_g : 100;
  const safeTarget = clamp(targetGrams, 1, 5000);
  const ratio = safeTarget / baseGrams;

  const scaleEntry = (entry: NutrientEntry): NutrientEntry => ({
    ...entry,
    amount: Number(Math.max(0, entry.amount * ratio).toFixed(entry.amount * ratio >= 10 ? 1 : 2)),
    daily_value_pct: Math.max(0, Math.round(entry.daily_value_pct * ratio)),
  });

  return {
    ...profile,
    serving_size_g: Math.round(safeTarget),
    serving_label: `${Math.round(safeTarget)} g portion`,
    calories_kcal: Math.round(profile.calories_kcal * ratio),
    protein_g: round1(profile.protein_g * ratio),
    carbs_g: round1(profile.carbs_g * ratio),
    fiber_g: round1(profile.fiber_g * ratio),
    sugar_g: round1(profile.sugar_g * ratio),
    fat_g: round1(profile.fat_g * ratio),
    water_pct: round1(clamp(profile.water_pct, 0, 100)),
    glycemic_index: Math.round(clamp(profile.glycemic_index, 0, 100)),
    vitamins: profile.vitamins.map(scaleEntry),
    minerals: profile.minerals.map(scaleEntry),
  };
}

export function sumNutritionProfiles(profiles: NutritionProfile[]): NutritionProfile {
  if (profiles.length === 0) {
    return {
      serving_size_g: 0,
      serving_label: '0 g total',
      calories_kcal: 0,
      protein_g: 0,
      carbs_g: 0,
      fiber_g: 0,
      sugar_g: 0,
      fat_g: 0,
      water_pct: 0,
      glycemic_index: 0,
      vitamins: [],
      minerals: [],
      health_benefits: [],
      nutrient_status_note: 'Add produce items to calculate combined macros, vitamins, and minerals.',
    };
  }

  const totalGrams = profiles.reduce((s, p) => s + (p.serving_size_g || 0), 0);
  const vitMap = new Map<string, NutrientEntry>();
  const minMap = new Map<string, NutrientEntry>();

  const accumulate = (map: Map<string, NutrientEntry>, entries: NutrientEntry[]) => {
    for (const entry of entries) {
      const existing = map.get(entry.name);
      if (existing) {
        existing.amount = Number((existing.amount + entry.amount).toFixed(2));
        existing.daily_value_pct = Math.round(existing.daily_value_pct + entry.daily_value_pct);
      } else {
        map.set(entry.name, { ...entry });
      }
    }
  };

  let weightedWater = 0;
  let weightedGi = 0;
  for (const p of profiles) {
    const w = p.serving_size_g || 100;
    weightedWater += (p.water_pct || 0) * w;
    weightedGi += (p.glycemic_index || 0) * w;
    accumulate(vitMap, p.vitamins || []);
    accumulate(minMap, p.minerals || []);
  }

  const denom = totalGrams > 0 ? totalGrams : profiles.length * 100;

  return {
    serving_size_g: Math.round(totalGrams),
    serving_label: `${profiles.length} ${profiles.length === 1 ? 'item' : 'items'} · ${Math.round(totalGrams)} g total`,
    calories_kcal: Math.round(profiles.reduce((s, p) => s + p.calories_kcal, 0)),
    protein_g: round1(profiles.reduce((s, p) => s + p.protein_g, 0)),
    carbs_g: round1(profiles.reduce((s, p) => s + p.carbs_g, 0)),
    fiber_g: round1(profiles.reduce((s, p) => s + p.fiber_g, 0)),
    sugar_g: round1(profiles.reduce((s, p) => s + p.sugar_g, 0)),
    fat_g: round1(profiles.reduce((s, p) => s + p.fat_g, 0)),
    water_pct: round1(weightedWater / denom),
    glycemic_index: Math.round(weightedGi / denom),
    vitamins: Array.from(vitMap.values()).sort((a, b) => b.daily_value_pct - a.daily_value_pct),
    minerals: Array.from(minMap.values()).sort((a, b) => b.daily_value_pct - a.daily_value_pct),
    health_benefits: [],
    nutrient_status_note: 'Combined nutritional profile calculated across all selected produce servings.',
  };
}

export interface MacroSplitItem {
  name: string;
  grams: number;
  calories: number;
  percentage: number;
  color: string;
}

export function calculateMacroCalorieSplit(profile: NutritionProfile): MacroSplitItem[] {
  const proteinCals = Math.max(0, profile.protein_g * 4);
  const carbsCals = Math.max(0, profile.carbs_g * 4);
  const fatCals = Math.max(0, profile.fat_g * 9);
  const total = proteinCals + carbsCals + fatCals;

  const pct = (c: number) => (total > 0 ? Math.round((c / total) * 100) : 0);

  return [
    { name: 'Carbohydrates', grams: round1(profile.carbs_g), calories: Math.round(carbsCals), percentage: pct(carbsCals), color: '#22C55E' },
    { name: 'Protein', grams: round1(profile.protein_g), calories: Math.round(proteinCals), percentage: pct(proteinCals), color: '#166534' },
    { name: 'Fat', grams: round1(profile.fat_g), calories: Math.round(fatCals), percentage: pct(fatCals), color: '#A3E635' },
  ];
}

export function findVitaminDailyValue(profile: NutritionProfile | undefined, keyword: string): number {
  if (!profile || !Array.isArray(profile.vitamins)) return 0;
  const q = keyword.toLowerCase();
  const match = profile.vitamins.find((v) => v.name.toLowerCase().includes(q));
  return match ? Math.max(0, Math.round(match.daily_value_pct)) : 0;
}

export function getReferenceNutrition(
  produceType: string,
  freshness: FreshnessStatus = 'Fresh',
): NutritionProfile {
  const normalized = (produceType || '').trim().toLowerCase();
  const found =
    PRODUCE_NUTRITION_DATABASE.find((p) => p.type.toLowerCase() === normalized) ??
    PRODUCE_NUTRITION_DATABASE.find((p) => normalized.includes(p.type.toLowerCase())) ??
    PRODUCE_NUTRITION_DATABASE[0];

  const scaled = scaleNutrition(found.per100g, found.typicalServingGrams);
  const labelMap: Record<string, string> = {
    Apple: '1 medium apple (182 g)',
    Banana: '1 medium banana (118 g)',
    Tomato: '1 medium tomato (123 g)',
    Orange: '1 medium orange (140 g)',
    Broccoli: '1 cup florets (91 g)',
    Spinach: '2 cups raw (60 g)',
    Avocado: 'Half medium avocado (100 g)',
    Carrot: '1 medium carrot (78 g)',
    Strawberry: '1 cup whole berries (152 g)',
    'Bell Pepper': '1 medium pepper (119 g)',
    Potato: '1 medium potato (173 g)',
    'Sweet Potato': '1 medium sweet potato (130 g)',
    Mango: '1 cup diced (165 g)',
    Blueberry: '1 cup berries (148 g)',
    Cucumber: 'Half medium cucumber (142 g)',
  };

  return {
    ...scaled,
    serving_label: labelMap[found.type] ?? scaled.serving_label,
    nutrient_status_note:
      freshness === 'Rotten'
        ? 'Baseline nutritional values shown for reference only. Spoiled produce degrades vitamins and carries food safety risks — do not consume.'
        : scaled.nutrient_status_note,
  };
}

export function normalizeNutritionProfile(
  raw: unknown,
  fallbackProduceType: string,
  freshness: FreshnessStatus = 'Fresh',
): NutritionProfile {
  const fallback = getReferenceNutrition(fallbackProduceType, freshness);
  if (!raw || typeof raw !== 'object') return fallback;

  const obj = raw as Record<string, unknown>;
  const sanitizeEntries = (list: unknown, def: NutrientEntry[]): NutrientEntry[] => {
    if (!Array.isArray(list) || list.length === 0) return def;
    return list
      .slice(0, 8)
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const entry = item as Record<string, unknown>;
        const name = String(entry.name || '').trim();
        if (!name) return null;
        const amount = Number(entry.amount);
        const dv = Number(entry.daily_value_pct);
        return {
          name: name.slice(0, 48),
          amount: Number.isFinite(amount) && amount >= 0 ? Number(amount.toFixed(amount >= 10 ? 1 : 2)) : 0,
          unit: String(entry.unit || 'mg').slice(0, 12),
          daily_value_pct: Number.isFinite(dv) ? Math.round(clamp(dv, 0, 1000)) : 0,
        };
      })
      .filter((x): x is NutrientEntry => x !== null);
  };

  const num = (v: unknown, def: number, min = 0, max = 5000) => {
    const n = Number(v);
    return Number.isFinite(n) ? clamp(n, min, max) : def;
  };

  const vitamins = sanitizeEntries(obj.vitamins, fallback.vitamins);
  const minerals = sanitizeEntries(obj.minerals, fallback.minerals);
  const benefits =
    Array.isArray(obj.health_benefits) && obj.health_benefits.length > 0
      ? obj.health_benefits.slice(0, 4).map((b) => String(b).trim()).filter(Boolean)
      : fallback.health_benefits;

  return {
    serving_size_g: Math.round(num(obj.serving_size_g, fallback.serving_size_g, 10, 2000)),
    serving_label: String(obj.serving_label || fallback.serving_label).slice(0, 80),
    calories_kcal: Math.round(num(obj.calories_kcal, fallback.calories_kcal, 0, 2000)),
    protein_g: round1(num(obj.protein_g, fallback.protein_g, 0, 100)),
    carbs_g: round1(num(obj.carbs_g, fallback.carbs_g, 0, 300)),
    fiber_g: round1(num(obj.fiber_g, fallback.fiber_g, 0, 100)),
    sugar_g: round1(num(obj.sugar_g, fallback.sugar_g, 0, 200)),
    fat_g: round1(num(obj.fat_g, fallback.fat_g, 0, 150)),
    water_pct: round1(num(obj.water_pct, fallback.water_pct, 0, 100)),
    glycemic_index: Math.round(num(obj.glycemic_index, fallback.glycemic_index, 0, 100)),
    vitamins: vitamins.length > 0 ? vitamins : fallback.vitamins,
    minerals: minerals.length > 0 ? minerals : fallback.minerals,
    health_benefits: benefits,
    nutrient_status_note: String(obj.nutrient_status_note || fallback.nutrient_status_note).slice(0, 240),
  };
}
