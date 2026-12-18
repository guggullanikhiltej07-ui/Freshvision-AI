import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { AnalyticsSummary, InspectionRecord, NutritionSummary, UserProfile } from '../shared/types.ts';
import { findVitaminDailyValue, getReferenceNutrition, normalizeNutritionProfile } from '../shared/nutrition.ts';
import { generateSessionToken } from './validation.ts';

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
export const GRADCAM_DIR = path.join(DATA_DIR, 'gradcam');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: string;
  passwordHash: string;
  passwordSalt: string;
  isDemo?: boolean;
  notifications: {
    spoilageAlerts: boolean;
    weeklyDigest: boolean;
    reportReady: boolean;
  };
  createdAt: string;
}

export interface StoredSession {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

interface StoreData {
  users: StoredUser[];
  sessions: StoredSession[];
  inspections: InspectionRecord[];
  nextSeq: number;
}

export const DEMO_USER_ID = 'usr_demo_freshvision';

function ensureDirectories(): void {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  fs.mkdirSync(GRADCAM_DIR, { recursive: true });
}

function daysAgoIso(days: number, hourOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(9 + (hourOffset % 10), (hourOffset * 17) % 60, 0, 0);
  return date.toISOString();
}

function buildSeedInspections(): InspectionRecord[] {
  return [
    {
      id: 'FV-1010',
      userId: DEMO_USER_ID,
      produce_name: 'Honeycrisp Apple',
      produce_type: 'Apple',
      category: 'Fruit',
      freshness: 'Fresh',
      confidence: 97.4,
      original_image: '/src/assets/images/sample_fresh_apple_1797615100327.jpg',
      gradcam_image: '/src/assets/images/sample_fresh_apple_1797615100327.jpg',
      image_filename: 'sample_fresh_apple_1797615100327.jpg',
      source: 'sample',
      regions: [
        { x: 0.49, y: 0.56, radius: 0.24, intensity: 0.92, label: 'Firm skin & uniform red pigmentation' },
        { x: 0.68, y: 0.29, radius: 0.14, intensity: 0.72, label: 'Healthy green leaf tissue' },
        { x: 0.51, y: 0.36, radius: 0.11, intensity: 0.58, label: 'Intact stem cavity' },
      ],
      visual_cues: [
        'Taut, glossy epidermis with zero bruising or skin wrinkling',
        'Crisp green foliage attached to a woody, non-shriveled stem',
        'Consistent red-to-gold varietal coloration with surface moisture',
      ],
      explanation:
        'Model attention concentrates across the primary fruit surface and attached leaf. No necrotic lesions, fungal bloom, or cell-wall collapse markers were detected.',
      shelf_life_estimate: '14–21 days refrigerated',
      storage_recommendation: 'Store in crisper drawer at 1–4 °C and 90% relative humidity.',
      nutrition: getReferenceNutrition('Apple', 'Fresh'),
      created_at: daysAgoIso(0, 1),
    },
    {
      id: 'FV-1009',
      userId: DEMO_USER_ID,
      produce_name: 'Cavendish Banana',
      produce_type: 'Banana',
      category: 'Fruit',
      freshness: 'Rotten',
      confidence: 95.8,
      original_image: '/src/assets/images/sample_rotten_banana_1797615099958.jpg',
      gradcam_image: '/src/assets/images/sample_rotten_banana_1797615099958.jpg',
      image_filename: 'sample_rotten_banana_1797615099958.jpg',
      source: 'sample',
      regions: [
        { x: 0.56, y: 0.53, radius: 0.18, intensity: 0.98, label: 'Severe bruising & tissue breakdown' },
        { x: 0.72, y: 0.49, radius: 0.14, intensity: 0.88, label: 'Dark necrotic decay patch' },
        { x: 0.87, y: 0.33, radius: 0.12, intensity: 0.79, label: 'Shriveled blackened crown' },
        { x: 0.33, y: 0.52, radius: 0.15, intensity: 0.68, label: 'Dense senescent spotting' },
      ],
      visual_cues: [
        'Widespread coalescing dark brown lesions across central peel',
        'Structural split and soft bruising indicative of internal fermentation',
        'Desiccated blackened pedicel with advanced senescence',
      ],
      explanation:
        'Peak Grad-CAM activation anchors on the central darkened bruise and cracked peel, supported by secondary weight on the crown decay and dense spotting.',
      shelf_life_estimate: 'Past optimal quality (discard or compost)',
      storage_recommendation: 'Quarantine from ethylene-sensitive produce to prevent cross-ripening.',
      nutrition: getReferenceNutrition('Banana', 'Rotten'),
      created_at: daysAgoIso(0, 3),
    },
    {
      id: 'FV-1008',
      userId: DEMO_USER_ID,
      produce_name: 'Vine Tomato',
      produce_type: 'Tomato',
      category: 'Vegetable',
      freshness: 'Fresh',
      confidence: 96.2,
      original_image: '/src/assets/images/sample_fresh_tomato_1797615101894.jpg',
      gradcam_image: '/src/assets/images/sample_fresh_tomato_1797615101894.jpg',
      image_filename: 'sample_fresh_tomato_1797615101894.jpg',
      source: 'sample',
      regions: [
        { x: 0.49, y: 0.55, radius: 0.23, intensity: 0.91, label: 'Smooth high-gloss pericarp' },
        { x: 0.49, y: 0.31, radius: 0.15, intensity: 0.76, label: 'Turgid green calyx leaves' },
      ],
      visual_cues: [
        'Uniform bright crimson skin with high specular firmness',
        'Vibrant upright calyx with no wilting or black mold',
        'Symmetrical silhouette free of soft depressions or cracks',
      ],
      explanation:
        'Activation maps evenly across the tomato skin and calyx base, confirming intact cuticle integrity and freshly harvested green stem tissue.',
      shelf_life_estimate: '5–7 days at room temperature',
      storage_recommendation: 'Store stem-side up away from direct sunlight at 12–16 °C.',
      nutrition: getReferenceNutrition('Tomato', 'Fresh'),
      created_at: daysAgoIso(1, 2),
    },
    {
      id: 'FV-1007',
      userId: DEMO_USER_ID,
      produce_name: 'Navel Orange',
      produce_type: 'Orange',
      category: 'Citrus',
      freshness: 'Rotten',
      confidence: 98.9,
      original_image: '/src/assets/images/sample_rotten_orange_1797615099328.jpg',
      gradcam_image: '/src/assets/images/sample_rotten_orange_1797615099328.jpg',
      image_filename: 'sample_rotten_orange_1797615099328.jpg',
      source: 'sample',
      regions: [
        { x: 0.45, y: 0.56, radius: 0.21, intensity: 1.0, label: 'Active green-white mold colony' },
        { x: 0.65, y: 0.45, radius: 0.16, intensity: 0.87, label: 'Water-soaked brown peel rot' },
        { x: 0.67, y: 0.63, radius: 0.12, intensity: 0.78, label: 'Blackened soft depression' },
      ],
      visual_cues: [
        'Large circular green-white Penicillium mold sporulation zone',
        'Secondary dark brown softening along adjacent peel quadrant',
        'Loss of turgor and surface sheen across rind oil glands',
      ],
      explanation:
        'Strongest activation tightly encloses the circular sporulating mold colony and spills into the softened brown necrotic tissue on the right hemisphere.',
      shelf_life_estimate: 'Spoiled — do not consume',
      storage_recommendation: 'Remove immediately and sanitize surrounding crate to prevent spore spread.',
      nutrition: getReferenceNutrition('Orange', 'Rotten'),
      created_at: daysAgoIso(1, 5),
    },
    {
      id: 'FV-1006',
      userId: DEMO_USER_ID,
      produce_name: 'Gala Apple',
      produce_type: 'Apple',
      category: 'Fruit',
      freshness: 'Fresh',
      confidence: 94.6,
      original_image: '/src/assets/images/sample_fresh_apple_1797615100327.jpg',
      gradcam_image: '/src/assets/images/sample_fresh_apple_1797615100327.jpg',
      image_filename: 'sample_fresh_apple_1797615100327.jpg',
      source: 'sample',
      regions: [
        { x: 0.48, y: 0.58, radius: 0.24, intensity: 0.89, label: 'Healthy peel surface' },
        { x: 0.66, y: 0.30, radius: 0.13, intensity: 0.66, label: 'Fresh leaf turgor' },
      ],
      visual_cues: [
        'Smooth waxy surface with no puncture marks',
        'Firm rounded crown with healthy chlorophyll leaf color',
      ],
      explanation:
        'High-response regions align with the unblemished skin curvature, indicating crisp texture and sound cold-chain storage quality.',
      shelf_life_estimate: '12–18 days refrigerated',
      storage_recommendation: 'Keep sealed in ventilated produce bag at 2 °C.',
      nutrition: getReferenceNutrition('Apple', 'Fresh'),
      created_at: daysAgoIso(2, 4),
    },
    {
      id: 'FV-1005',
      userId: DEMO_USER_ID,
      produce_name: 'Roma Tomato',
      produce_type: 'Tomato',
      category: 'Vegetable',
      freshness: 'Fresh',
      confidence: 93.1,
      original_image: '/src/assets/images/sample_fresh_tomato_1797615101894.jpg',
      gradcam_image: '/src/assets/images/sample_fresh_tomato_1797615101894.jpg',
      image_filename: 'sample_fresh_tomato_1797615101894.jpg',
      source: 'sample',
      regions: [
        { x: 0.50, y: 0.54, radius: 0.22, intensity: 0.85, label: 'Even lycopene redness' },
        { x: 0.48, y: 0.30, radius: 0.14, intensity: 0.70, label: 'Fresh stem attachment' },
      ],
      visual_cues: [
        'Bright uniform ripeness without shoulder cracking',
        'Healthy green stem free from fungal lesions',
      ],
      explanation:
        'Network focuses on epidermal reflectance and stem junction health, verifying high commercial Grade A ripeness.',
      shelf_life_estimate: '4–6 days at cool ambient temp',
      storage_recommendation: 'Avoid refrigeration below 10 °C to preserve flavor compounds.',
      nutrition: getReferenceNutrition('Tomato', 'Fresh'),
      created_at: daysAgoIso(3, 1),
    },
    {
      id: 'FV-1004',
      userId: DEMO_USER_ID,
      produce_name: 'Cavendish Banana',
      produce_type: 'Banana',
      category: 'Fruit',
      freshness: 'Rotten',
      confidence: 92.3,
      original_image: '/src/assets/images/sample_rotten_banana_1797615099958.jpg',
      gradcam_image: '/src/assets/images/sample_rotten_banana_1797615099958.jpg',
      image_filename: 'sample_rotten_banana_1797615099958.jpg',
      source: 'sample',
      regions: [
        { x: 0.58, y: 0.54, radius: 0.20, intensity: 0.94, label: 'Brown oxidation zone' },
        { x: 0.85, y: 0.35, radius: 0.12, intensity: 0.75, label: 'Dry blackened stem' },
      ],
      visual_cues: [
        'Extensive enzymatic browning along central curvature',
        'Visible peel tearing with localized soft collapse',
      ],
      explanation:
        'Elevated heatmap focus on oxidized peel patches indicates late-stage spoilage past retail threshold.',
      shelf_life_estimate: 'Past optimal quality',
      storage_recommendation: 'Separate immediately from fresh fruit trays.',
      nutrition: getReferenceNutrition('Banana', 'Rotten'),
      created_at: daysAgoIso(4, 3),
    },
    {
      id: 'FV-1003',
      userId: DEMO_USER_ID,
      produce_name: 'Fuji Apple',
      produce_type: 'Apple',
      category: 'Fruit',
      freshness: 'Fresh',
      confidence: 98.1,
      original_image: '/src/assets/images/sample_fresh_apple_1797615100327.jpg',
      gradcam_image: '/src/assets/images/sample_fresh_apple_1797615100327.jpg',
      image_filename: 'sample_fresh_apple_1797615100327.jpg',
      source: 'sample',
      regions: [
        { x: 0.50, y: 0.57, radius: 0.25, intensity: 0.94, label: 'Unblemished crisp rind' },
        { x: 0.67, y: 0.28, radius: 0.13, intensity: 0.69, label: 'Active green leaf margin' },
      ],
      visual_cues: [
        'Consistent dense skin sheen and bright red striping',
        'Zero impact bruising or stem-end decay',
      ],
      explanation:
        'Model activation spans the entire healthy fruit body confirming strong cell firmness and commercial export readiness.',
      shelf_life_estimate: '18–25 days refrigerated',
      storage_recommendation: 'Store at 0–2 °C in controlled humidity.',
      nutrition: getReferenceNutrition('Apple', 'Fresh'),
      created_at: daysAgoIso(4, 6),
    },
    {
      id: 'FV-1002',
      userId: DEMO_USER_ID,
      produce_name: 'Valencia Orange',
      produce_type: 'Orange',
      category: 'Citrus',
      freshness: 'Rotten',
      confidence: 96.7,
      original_image: '/src/assets/images/sample_rotten_orange_1797615099328.jpg',
      gradcam_image: '/src/assets/images/sample_rotten_orange_1797615099328.jpg',
      image_filename: 'sample_rotten_orange_1797615099328.jpg',
      source: 'sample',
      regions: [
        { x: 0.45, y: 0.57, radius: 0.21, intensity: 0.99, label: 'Visible blue-green mold' },
        { x: 0.66, y: 0.46, radius: 0.15, intensity: 0.84, label: 'Rind softening & stain' },
      ],
      visual_cues: [
        'Distinctive green fungal growth ringed by white mycelium',
        'Softened dark outer rind indicating sub-surface decay',
      ],
      explanation:
        'Primary focus tightly wraps the fungal lesion confirming high-confidence rejection.',
      shelf_life_estimate: 'Spoiled — discard immediately',
      storage_recommendation: 'Inspect adjacent citrus units within the same pallet.',
      nutrition: getReferenceNutrition('Orange', 'Rotten'),
      created_at: daysAgoIso(5, 2),
    },
    {
      id: 'FV-1001',
      userId: DEMO_USER_ID,
      produce_name: 'Heirloom Tomato',
      produce_type: 'Tomato',
      category: 'Vegetable',
      freshness: 'Fresh',
      confidence: 95.3,
      original_image: '/src/assets/images/sample_fresh_tomato_1797615101894.jpg',
      gradcam_image: '/src/assets/images/sample_fresh_tomato_1797615101894.jpg',
      image_filename: 'sample_fresh_tomato_1797615101894.jpg',
      source: 'sample',
      regions: [
        { x: 0.49, y: 0.56, radius: 0.23, intensity: 0.90, label: 'Firm glossy skin' },
        { x: 0.49, y: 0.30, radius: 0.14, intensity: 0.72, label: 'Intact calyx crown' },
      ],
      visual_cues: [
        'Deep vibrant redness with firm tactile bounce indicators',
        'Healthy green vine attachment',
      ],
      explanation:
        'Even attention distribution with zero spoilage anomalies flagged across the skin or calyx.',
      shelf_life_estimate: '5–7 days cool ambient',
      storage_recommendation: 'Store single-layer on breathable tray.',
      nutrition: getReferenceNutrition('Tomato', 'Fresh'),
      created_at: daysAgoIso(6, 4),
    },
  ];
}

function createInitialStore(): StoreData {
  const demoUser: StoredUser = {
    id: DEMO_USER_ID,
    name: 'Dr. Maya Patel',
    email: 'demo@freshvision.ai',
    role: 'Quality Assurance Lead',
    passwordHash: '',
    passwordSalt: '',
    isDemo: true,
    notifications: {
      spoilageAlerts: true,
      weeklyDigest: true,
      reportReady: true,
    },
    createdAt: daysAgoIso(30, 0),
  };

  return {
    users: [demoUser],
    sessions: [],
    inspections: buildSeedInspections(),
    nextSeq: 1011,
  };
}

let cachedStore: StoreData | null = null;

function loadStore(): StoreData {
  if (cachedStore) return cachedStore;
  ensureDirectories();
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as StoreData;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.inspections)) {
        let mutated = false;
        parsed.inspections = parsed.inspections.map((rec) => {
          if (!rec.nutrition || typeof rec.nutrition.calories_kcal !== 'number') {
            mutated = true;
            return {
              ...rec,
              nutrition: normalizeNutritionProfile(rec.nutrition, rec.produce_type || rec.produce_name, rec.freshness),
            };
          }
          return rec;
        });
        cachedStore = parsed;
        if (mutated) persistStore(parsed);
        return cachedStore;
      }
    } catch {
      // Corrupt store file; recreate cleanly
    }
  }
  const initial = createInitialStore();
  cachedStore = initial;
  persistStore(initial);
  return initial;
}

function persistStore(store: StoreData): void {
  ensureDirectories();
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function toPublicUser(user: StoredUser): UserProfile {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isDemo: Boolean(user.isDemo),
    notifications: user.notifications,
    createdAt: user.createdAt,
  };
}

export function findUserByEmail(email: string): StoredUser | undefined {
  const store = loadStore();
  const normalized = email.trim().toLowerCase();
  return store.users.find((u) => u.email.toLowerCase() === normalized);
}

export function findUserById(id: string): StoredUser | undefined {
  return loadStore().users.find((u) => u.id === id);
}

export function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
}): StoredUser {
  const store = loadStore();
  const user: StoredUser = {
    id: `usr_${crypto.randomBytes(8).toString('hex')}`,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    role: 'Produce Inspector',
    passwordHash: input.passwordHash,
    passwordSalt: input.passwordSalt,
    isDemo: false,
    notifications: {
      spoilageAlerts: true,
      weeklyDigest: true,
      reportReady: true,
    },
    createdAt: new Date().toISOString(),
  };
  store.users.push(user);
  persistStore(store);
  return user;
}

export function updateUser(
  userId: string,
  patch: Partial<Pick<StoredUser, 'name' | 'email' | 'role' | 'notifications' | 'passwordHash' | 'passwordSalt'>>,
): StoredUser | null {
  const store = loadStore();
  const user = store.users.find((u) => u.id === userId);
  if (!user) return null;
  if (patch.name !== undefined) user.name = patch.name.trim();
  if (patch.email !== undefined) user.email = patch.email.trim().toLowerCase();
  if (patch.role !== undefined) user.role = patch.role.trim();
  if (patch.notifications !== undefined) user.notifications = { ...patch.notifications };
  if (patch.passwordHash !== undefined) user.passwordHash = patch.passwordHash;
  if (patch.passwordSalt !== undefined) user.passwordSalt = patch.passwordSalt;
  persistStore(store);
  return user;
}

export function createSession(userId: string): StoredSession {
  const store = loadStore();
  const now = Date.now();
  // Prune expired sessions
  store.sessions = store.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
  const session: StoredSession = {
    token: generateSessionToken(),
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString(),
  };
  store.sessions.push(session);
  persistStore(store);
  return session;
}

export function getSessionUser(token: string): StoredUser | null {
  const store = loadStore();
  const now = Date.now();
  const session = store.sessions.find((s) => s.token === token);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= now) {
    store.sessions = store.sessions.filter((s) => s.token !== token);
    persistStore(store);
    return null;
  }
  return store.users.find((u) => u.id === session.userId) ?? null;
}

export function deleteSession(token: string): void {
  const store = loadStore();
  store.sessions = store.sessions.filter((s) => s.token !== token);
  persistStore(store);
}

export function generateNextInspectionId(): string {
  const store = loadStore();
  const id = `FV-${store.nextSeq}`;
  store.nextSeq += 1;
  persistStore(store);
  return id;
}

export function saveInspection(record: InspectionRecord): InspectionRecord {
  const store = loadStore();
  store.inspections.unshift(record);
  persistStore(store);
  return record;
}

export function listInspectionsForUser(userId: string): InspectionRecord[] {
  const store = loadStore();
  return store.inspections.filter((r) => r.userId === userId);
}

export function getInspectionById(id: string, userId: string): InspectionRecord | null {
  const store = loadStore();
  return store.inspections.find((r) => r.id === id && r.userId === userId) ?? null;
}

export function updateInspectionGradcam(id: string, userId: string, gradcamUrl: string): InspectionRecord | null {
  const store = loadStore();
  const rec = store.inspections.find((r) => r.id === id && r.userId === userId);
  if (!rec) return null;
  rec.gradcam_image = gradcamUrl;
  persistStore(store);
  return rec;
}

export function deleteInspectionById(id: string, userId: string): InspectionRecord | null {
  const store = loadStore();
  const idx = store.inspections.findIndex((r) => r.id === id && r.userId === userId);
  if (idx === -1) return null;
  const [removed] = store.inspections.splice(idx, 1);
  persistStore(store);
  return removed;
}

export function computeAnalytics(records: InspectionRecord[]): AnalyticsSummary {
  const total = records.length;
  const freshCount = records.filter((r) => r.freshness === 'Fresh').length;
  const rottenCount = total - freshCount;
  const avgConfidence =
    total > 0 ? Number((records.reduce((sum, r) => sum + r.confidence, 0) / total).toFixed(1)) : 0;

  // Produce counts & breakdown
  const produceMap = new Map<string, { fresh: number; rotten: number }>();
  for (const rec of records) {
    const key = rec.produce_type || rec.produce_name;
    const entry = produceMap.get(key) ?? { fresh: 0, rotten: 0 };
    if (rec.freshness === 'Fresh') entry.fresh += 1;
    else entry.rotten += 1;
    produceMap.set(key, entry);
  }

  let mostInspected = '—';
  let mostInspectedCount = 0;
  const produceBreakdown = Array.from(produceMap.entries())
    .map(([produce, counts]) => {
      const pTotal = counts.fresh + counts.rotten;
      if (pTotal > mostInspectedCount) {
        mostInspectedCount = pTotal;
        mostInspected = produce;
      }
      return {
        produce,
        fresh: counts.fresh,
        rotten: counts.rotten,
        total: pTotal,
        freshRate: pTotal > 0 ? Math.round((counts.fresh / pTotal) * 100) : 0,
      };
    })
    .sort((a, b) => b.total - a.total);

  // 7-day rolling activity
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weeklyActivity: AnalyticsSummary['weekly_activity'] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const matching = records.filter((r) => r.created_at.slice(0, 10) === key);
    const fresh = matching.filter((r) => r.freshness === 'Fresh').length;
    const rotten = matching.length - fresh;
    weeklyActivity.push({
      day: dayNames[d.getDay()],
      date: key,
      fresh,
      rotten,
      total: matching.length,
    });
  }

  // Confidence distribution buckets
  const buckets = [
    { range: '60–74%', min: 0, max: 74.99, count: 0 },
    { range: '75–84%', min: 75, max: 84.99, count: 0 },
    { range: '85–94%', min: 85, max: 94.99, count: 0 },
    { range: '95–100%', min: 95, max: 100.1, count: 0 },
  ];
  for (const r of records) {
    const bucket = buckets.find((b) => r.confidence >= b.min && r.confidence <= b.max);
    if (bucket) bucket.count += 1;
  }

  // Nutrition analytics summary
  const nutMap = new Map<string, { calories: number; protein: number; carbs: number; fiber: number; vitaminC: number; count: number }>();
  const vitTotals = new Map<string, number>();
  let totalCalories = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFiber = 0;
  let totalVitCDv = 0;

  for (const r of records) {
    const nut = normalizeNutritionProfile(r.nutrition, r.produce_type || r.produce_name, r.freshness);
    const vitC = findVitaminDailyValue(nut, 'Vitamin C');
    totalCalories += nut.calories_kcal;
    totalProtein += nut.protein_g;
    totalCarbs += nut.carbs_g;
    totalFiber += nut.fiber_g;
    totalVitCDv += vitC;

    for (const v of nut.vitamins) {
      vitTotals.set(v.name, (vitTotals.get(v.name) ?? 0) + v.daily_value_pct);
    }

    const key = r.produce_type || r.produce_name;
    const prev = nutMap.get(key) ?? { calories: 0, protein: 0, carbs: 0, fiber: 0, vitaminC: 0, count: 0 };
    prev.calories += nut.calories_kcal;
    prev.protein += nut.protein_g;
    prev.carbs += nut.carbs_g;
    prev.fiber += nut.fiber_g;
    prev.vitaminC += vitC;
    prev.count += 1;
    nutMap.set(key, prev);
  }

  let topVitamin = '—';
  let topVitaminScore = 0;
  for (const [vName, dvSum] of vitTotals.entries()) {
    if (dvSum > topVitaminScore) {
      topVitaminScore = dvSum;
      topVitamin = vName;
    }
  }

  const nutritionSummary: NutritionSummary = {
    avg_calories_kcal: total > 0 ? Math.round(totalCalories / total) : 0,
    avg_protein_g: total > 0 ? Number((totalProtein / total).toFixed(1)) : 0,
    avg_carbs_g: total > 0 ? Number((totalCarbs / total).toFixed(1)) : 0,
    avg_fiber_g: total > 0 ? Number((totalFiber / total).toFixed(1)) : 0,
    avg_vitamin_c_dv_pct: total > 0 ? Math.round(totalVitCDv / total) : 0,
    total_calories_kcal: Math.round(totalCalories),
    total_protein_g: Number(totalProtein.toFixed(1)),
    top_vitamin: topVitamin,
    produce_nutrition: Array.from(nutMap.entries())
      .map(([produce, agg]) => ({
        produce,
        calories: Math.round(agg.calories / agg.count),
        protein: Number((agg.protein / agg.count).toFixed(1)),
        carbs: Number((agg.carbs / agg.count).toFixed(1)),
        fiber: Number((agg.fiber / agg.count).toFixed(1)),
        vitaminC: Math.round(agg.vitaminC / agg.count),
        count: agg.count,
      }))
      .sort((a, b) => b.calories - a.calories),
  };

  const sortedRecent = [...records]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 6);

  return {
    total_inspections: total,
    fresh_count: freshCount,
    rotten_count: rottenCount,
    fresh_percentage: total > 0 ? Number(((freshCount / total) * 100).toFixed(1)) : 0,
    rotten_percentage: total > 0 ? Number(((rottenCount / total) * 100).toFixed(1)) : 0,
    average_confidence: avgConfidence,
    most_inspected_produce: mostInspected,
    most_inspected_count: mostInspectedCount,
    weekly_activity: weeklyActivity,
    produce_breakdown: produceBreakdown,
    confidence_buckets: buckets.map(({ range, count }) => ({ range, count })),
    nutrition_summary: nutritionSummary,
    recent_inspections: sortedRecent,
  };
}
