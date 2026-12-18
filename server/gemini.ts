import { GoogleGenAI } from '@google/genai';
import type { AttentionRegion, FreshnessStatus, InspectionRecord, NutritionProfile } from '../shared/types.ts';
import { normalizeNutritionProfile } from '../shared/nutrition.ts';

let sharedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('AI prediction service is not configured. Missing GEMINI_API_KEY in server environment.');
  }
  if (!sharedClient) {
    sharedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedClient;
}

export interface ProduceAnalysisResult {
  is_produce: boolean;
  produce_name: string;
  produce_type: string;
  category: InspectionRecord['category'];
  freshness: FreshnessStatus;
  confidence: number;
  regions: AttentionRegion[];
  visual_cues: string[];
  explanation: string;
  shelf_life_estimate: string;
  storage_recommendation: string;
  nutrition: NutritionProfile;
  rejection_reason?: string;
}

const NUTRIENT_ITEM_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Nutrient name such as Vitamin C, Vitamin A, Potassium, Iron.' },
    amount: { type: 'number', description: 'Numeric quantity per serving.' },
    unit: { type: 'string', description: 'Unit such as mg or mcg.' },
    daily_value_pct: { type: 'number', description: 'Percentage of adult daily value (0 to 400).' },
  },
  required: ['name', 'amount', 'unit', 'daily_value_pct'],
};

const ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    is_produce: {
      type: 'boolean',
      description: 'True only if the image clearly shows a fruit, vegetable, citrus, berry, or leafy green produce item.',
    },
    rejection_reason: {
      type: 'string',
      description: 'Short explanation if is_produce is false.',
    },
    produce_name: {
      type: 'string',
      description: 'Specific produce name such as Honeycrisp Apple, Cavendish Banana, Vine Tomato, Navel Orange, Potato.',
    },
    produce_type: {
      type: 'string',
      description: 'Short canonical type such as Apple, Banana, Tomato, Orange, Potato, Strawberry, Broccoli, Carrot.',
    },
    category: {
      type: 'string',
      enum: ['Fruit', 'Vegetable', 'Leafy Green', 'Citrus', 'Berry', 'Other'],
    },
    freshness: {
      type: 'string',
      enum: ['Fresh', 'Rotten'],
      description: 'Binary freshness classification. Mark Rotten if significant bruising, mold, dark decay spots, rot, wrinkling, or spoilage is visible.',
    },
    confidence: {
      type: 'number',
      description: 'Confidence percentage from 50 to 99.9 reflecting visual clarity and certainty.',
    },
    regions: {
      type: 'array',
      description: '2 to 5 normalized attention regions (like Grad-CAM peaks) explaining what influenced the prediction.',
      items: {
        type: 'object',
        properties: {
          x: { type: 'number', description: 'Horizontal center normalized from 0.0 (left) to 1.0 (right).' },
          y: { type: 'number', description: 'Vertical center normalized from 0.0 (top) to 1.0 (bottom).' },
          radius: { type: 'number', description: 'Normalized radius between 0.08 and 0.30.' },
          intensity: { type: 'number', description: 'Activation weight between 0.35 and 1.0.' },
          label: { type: 'string', description: 'Concise visual descriptor of this region.' },
        },
        required: ['x', 'y', 'radius', 'intensity', 'label'],
      },
    },
    visual_cues: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 concrete visual observations seen directly in the image.',
    },
    explanation: {
      type: 'string',
      description: 'Concise 2-sentence explanation of which visual regions drove the Fresh or Rotten classification.',
    },
    shelf_life_estimate: {
      type: 'string',
      description: 'Estimated remaining shelf life or discard recommendation.',
    },
    storage_recommendation: {
      type: 'string',
      description: 'Practical storage or handling guidance for this produce.',
    },
    nutrition: {
      type: 'object',
      description: 'Estimated nutritional composition for one typical visible serving based on USDA FoodData Central values.',
      properties: {
        serving_size_g: { type: 'number', description: 'Estimated edible weight in grams for a typical serving.' },
        serving_label: { type: 'string', description: 'Human-readable serving size such as "1 medium apple (182 g)".' },
        calories_kcal: { type: 'number' },
        protein_g: { type: 'number' },
        carbs_g: { type: 'number' },
        fiber_g: { type: 'number' },
        sugar_g: { type: 'number' },
        fat_g: { type: 'number' },
        water_pct: { type: 'number' },
        glycemic_index: { type: 'number' },
        vitamins: { type: 'array', items: NUTRIENT_ITEM_SCHEMA },
        minerals: { type: 'array', items: NUTRIENT_ITEM_SCHEMA },
        health_benefits: { type: 'array', items: { type: 'string' } },
        nutrient_status_note: { type: 'string', description: 'How the observed freshness affects vitamin retention or consumption safety.' },
      },
      required: [
        'serving_size_g',
        'serving_label',
        'calories_kcal',
        'protein_g',
        'carbs_g',
        'fiber_g',
        'sugar_g',
        'fat_g',
        'water_pct',
        'glycemic_index',
        'vitamins',
        'minerals',
        'health_benefits',
        'nutrient_status_note',
      ],
    },
  },
  required: [
    'is_produce',
    'produce_name',
    'produce_type',
    'category',
    'freshness',
    'confidence',
    'regions',
    'visual_cues',
    'explanation',
    'shelf_life_estimate',
    'storage_recommendation',
    'nutrition',
  ],
};

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return (min + max) / 2;
  return Math.min(max, Math.max(min, value));
}

const VISION_MODELS = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'] as const;

function isRetryableModelError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  const status = (error as { status?: number })?.status;
  if (status === 429 || status === 500 || status === 503 || status === 504) return true;
  return (
    msg.includes('429') ||
    msg.includes('rate limit') ||
    msg.includes('quota') ||
    msg.includes('resource_exhausted') ||
    msg.includes('overloaded') ||
    msg.includes('unavailable') ||
    msg.includes('timeout')
  );
}

function stripJsonCodeFences(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
  }
  return trimmed;
}

export async function analyzeProduceImage(
  imageBuffer: Buffer,
  mimeType: 'image/jpeg' | 'image/png',
): Promise<ProduceAnalysisResult> {
  const ai = getGeminiClient();
  const base64Data = imageBuffer.toString('base64');

  let rawText = '';
  let lastError: unknown = null;

  for (let i = 0; i < VISION_MODELS.length; i += 1) {
    const model = VISION_MODELS[i];
    try {
      const interaction = await ai.interactions.create({
        model,
        system_instruction:
          'You are FreshVision AI, a rigorous food quality, post-harvest agricultural inspection, and nutritional analysis model. Inspect the submitted image strictly for visible produce type and physical freshness markers (mold, fungal sporulation, soft rot, dark necrotic bruising, shriveling, stem decay, skin turgor, glossy healthy coloration). Never guess produce if none is visible—set is_produce to false. For valid produce, provide accurate normalized Grad-CAM attention region coordinates (0..1) centered directly on the decisive visual features you observe, AND provide accurate USDA-aligned nutritional analysis for one typical edible serving (calories, protein, carbohydrates, fiber, sugar, fat, water percentage, glycemic index, 3 to 5 key vitamins, 3 to 5 key minerals, 2 health benefits, and a freshness-nutrient impact note). If the produce is Rotten, clearly note in nutrient_status_note that it should not be consumed.',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: 'text',
            text: 'Classify the produce item in this image as Fresh or Rotten. Identify the specific produce name and canonical type, assign a realistic confidence percentage from 50 to 99.9, list concrete visual observations, output normalized attention coordinates (x, y, radius, intensity, label), and include the full nutritional breakdown (calories, protein, carbs, fiber, sugar, fat, water %, glycemic index, vitamins, minerals, health benefits).',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ANALYSIS_SCHEMA,
        },
        store: false,
      });

      rawText = interaction.output_text?.trim() ?? '';
      if (rawText) break;
      lastError = new Error('The AI model returned an empty response. Please try another clear photo.');
    } catch (error) {
      lastError = error;
      if (i < VISION_MODELS.length - 1 && isRetryableModelError(error)) {
        continue;
      }
      throw error;
    }
  }

  if (!rawText) {
    throw lastError instanceof Error
      ? lastError
      : new Error('The AI model returned an empty response. Please try another clear photo.');
  }

  let parsed: ProduceAnalysisResult;
  try {
    parsed = JSON.parse(stripJsonCodeFences(rawText)) as ProduceAnalysisResult;
  } catch {
    throw new Error('Could not parse the AI inspection response. Please retry the scan.');
  }

  if (!parsed.is_produce) {
    throw new Error(
      parsed.rejection_reason?.trim() ||
        'No recognizable fruit or vegetable was detected. Please upload a clear photo centered on produce.',
    );
  }

  const produceType = String(parsed.produce_type || parsed.produce_name || 'Produce').trim();
  const freshness: FreshnessStatus = parsed.freshness === 'Rotten' ? 'Rotten' : 'Fresh';
  const rawConf = Number(parsed.confidence);
  const scaledConf = Number.isFinite(rawConf) && rawConf > 0 && rawConf <= 1 ? rawConf * 100 : rawConf;

  const normalizedRegions: AttentionRegion[] = Array.isArray(parsed.regions)
    ? parsed.regions.slice(0, 5).map((r) => ({
        x: clamp(Number(r.x), 0.05, 0.95),
        y: clamp(Number(r.y), 0.05, 0.95),
        radius: clamp(Number(r.radius), 0.09, 0.30),
        intensity: clamp(Number(r.intensity), 0.35, 1.0),
        label: String(r.label || 'Inspected surface region').slice(0, 72),
      }))
    : [];

  return {
    ...parsed,
    produce_name: String(parsed.produce_name || parsed.produce_type || 'Unknown Produce').trim(),
    produce_type: produceType,
    freshness,
    confidence: Number(clamp(scaledConf, 50, 99.9).toFixed(1)),
    regions:
      normalizedRegions.length > 0
        ? normalizedRegions
        : [{ x: 0.5, y: 0.5, radius: 0.24, intensity: 0.85, label: 'Primary produce surface' }],
    visual_cues: Array.isArray(parsed.visual_cues) ? parsed.visual_cues.slice(0, 5).map(String) : [],
    explanation: String(parsed.explanation || 'Visual classification completed based on surface texture and color integrity.'),
    shelf_life_estimate: String(parsed.shelf_life_estimate || 'Depends on storage conditions'),
    storage_recommendation: String(parsed.storage_recommendation || 'Store in a cool, dry place.'),
    nutrition: normalizeNutritionProfile(parsed.nutrition, produceType, freshness),
  };
}
