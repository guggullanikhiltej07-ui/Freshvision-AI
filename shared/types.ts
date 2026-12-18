export type FreshnessStatus = 'Fresh' | 'Rotten';

export interface AttentionRegion {
  /** Normalized horizontal center (0..1) */
  x: number;
  /** Normalized vertical center (0..1) */
  y: number;
  /** Normalized Gaussian radius (0.08..0.42) */
  radius: number;
  /** Activation strength (0.25..1.0) */
  intensity: number;
  /** Short human-readable label for the region */
  label: string;
}

export interface NutrientEntry {
  name: string;
  amount: number;
  unit: string;
  daily_value_pct: number;
}

export interface NutritionProfile {
  serving_size_g: number;
  serving_label: string;
  calories_kcal: number;
  protein_g: number;
  carbs_g: number;
  fiber_g: number;
  sugar_g: number;
  fat_g: number;
  water_pct: number;
  glycemic_index: number;
  vitamins: NutrientEntry[];
  minerals: NutrientEntry[];
  health_benefits: string[];
  nutrient_status_note: string;
}

export interface InspectionRecord {
  id: string;
  userId: string;
  produce_name: string;
  produce_type: string;
  category: 'Fruit' | 'Vegetable' | 'Leafy Green' | 'Citrus' | 'Berry' | 'Other';
  freshness: FreshnessStatus;
  confidence: number; // 0 to 100
  original_image: string;
  gradcam_image: string;
  image_filename: string;
  source: 'upload' | 'camera' | 'sample';
  regions: AttentionRegion[];
  visual_cues: string[];
  explanation: string;
  shelf_life_estimate: string;
  storage_recommendation: string;
  nutrition: NutritionProfile;
  created_at: string; // ISO string
}

export interface PredictionResponse {
  success: boolean;
  inspection_id: string;
  produce_name: string;
  produce_type: string;
  category: InspectionRecord['category'];
  freshness: FreshnessStatus;
  confidence: number;
  original_image: string;
  gradcam_image: string;
  regions: AttentionRegion[];
  visual_cues: string[];
  explanation: string;
  shelf_life_estimate: string;
  storage_recommendation: string;
  nutrition: NutritionProfile;
  created_at: string;
  message: string;
  record: InspectionRecord;
}

export interface NutritionSummary {
  avg_calories_kcal: number;
  avg_protein_g: number;
  avg_carbs_g: number;
  avg_fiber_g: number;
  avg_vitamin_c_dv_pct: number;
  total_calories_kcal: number;
  total_protein_g: number;
  top_vitamin: string;
  produce_nutrition: Array<{
    produce: string;
    calories: number;
    protein: number;
    carbs: number;
    fiber: number;
    vitaminC: number;
    count: number;
  }>;
}

export interface AnalyticsSummary {
  total_inspections: number;
  fresh_count: number;
  rotten_count: number;
  fresh_percentage: number;
  rotten_percentage: number;
  average_confidence: number;
  most_inspected_produce: string;
  most_inspected_count: number;
  weekly_activity: Array<{
    day: string;
    date: string;
    fresh: number;
    rotten: number;
    total: number;
  }>;
  produce_breakdown: Array<{
    produce: string;
    fresh: number;
    rotten: number;
    total: number;
    freshRate: number;
  }>;
  confidence_buckets: Array<{
    range: string;
    count: number;
  }>;
  nutrition_summary: NutritionSummary;
  recent_inspections: InspectionRecord[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  isDemo?: boolean;
  notifications: {
    spoilageAlerts: boolean;
    weeklyDigest: boolean;
    reportReady: boolean;
  };
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}
