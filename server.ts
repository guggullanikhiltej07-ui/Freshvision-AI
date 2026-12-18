import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { analyzeProduceImage } from './server/gemini.ts';
import { generateInspectionPdfBuffer } from './server/pdf.ts';
import {
  computeAnalytics,
  createSession,
  createUser,
  deleteInspectionById,
  deleteSession,
  DEMO_USER_ID,
  findUserByEmail,
  findUserById,
  generateNextInspectionId,
  getInspectionById,
  getSessionUser,
  GRADCAM_DIR,
  listInspectionsForUser,
  saveInspection,
  toPublicUser,
  updateInspectionGradcam,
  updateUser,
  UPLOADS_DIR,
  type StoredUser,
} from './server/store.ts';
import {
  detectImageMimeFromBytes,
  escapeCsvCell,
  hashPassword,
  isValidEmail,
  MAX_UPLOAD_BYTES,
  resolveSafeFilePath,
  verifyPassword,
} from './server/validation.ts';
import type { InspectionRecord } from './shared/types.ts';

interface AuthenticatedRequest extends Request {
  authUser?: StoredUser;
  authToken?: string;
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

// Security response headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const user = getSessionUser(token);
  if (!user) {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    return;
  }
  req.authUser = user;
  req.authToken = token;
  next();
}

// ---------- Health ----------
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'FreshVision AI API',
    timestamp: new Date().toISOString(),
  });
});

// ---------- Authentication ----------
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body ?? {};
  if (typeof name !== 'string' || name.trim().length < 2) {
    res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    return;
  }
  if (typeof email !== 'string' || !isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (typeof password !== 'string' || password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    return;
  }
  if (findUserByEmail(email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const { hash, salt } = hashPassword(password);
  const user = createUser({ name, email, passwordHash: hash, passwordSalt: salt });
  const session = createSession(user.id);
  res.status(201).json({ token: session.token, user: toPublicUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || !isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (typeof password !== 'string' || password.length === 0) {
    res.status(400).json({ error: 'Please enter your password.' });
    return;
  }

  const user = findUserByEmail(email);
  if (!user || user.isDemo || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const session = createSession(user.id);
  res.json({ token: session.token, user: toPublicUser(user) });
});

app.post('/api/auth/demo', (_req, res) => {
  const demoUser = findUserById(DEMO_USER_ID);
  if (!demoUser) {
    res.status(500).json({ error: 'Demo workspace is temporarily unavailable.' });
    return;
  }
  const session = createSession(demoUser.id);
  res.json({ token: session.token, user: toPublicUser(demoUser) });
});

app.post('/api/auth/logout', (req: AuthenticatedRequest, res) => {
  const token = extractBearerToken(req);
  if (token) deleteSession(token);
  res.json({ success: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: toPublicUser(req.authUser!) });
});

app.put('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const { name, email, role, notifications } = req.body ?? {};

  const patch: Parameters<typeof updateUser>[1] = {};
  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Name must be at least 2 characters.' });
      return;
    }
    patch.name = name;
  }
  if (email !== undefined) {
    if (typeof email !== 'string' || !isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const existing = findUserByEmail(email);
    if (existing && existing.id !== user.id) {
      res.status(409).json({ error: 'That email address is already in use.' });
      return;
    }
    patch.email = email;
  }
  if (role !== undefined && typeof role === 'string') {
    patch.role = role.slice(0, 60);
  }
  if (notifications && typeof notifications === 'object') {
    patch.notifications = {
      spoilageAlerts: Boolean(notifications.spoilageAlerts),
      weeklyDigest: Boolean(notifications.weeklyDigest),
      reportReady: Boolean(notifications.reportReady),
    };
  }

  const updated = updateUser(user.id, patch);
  if (!updated) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({ user: toPublicUser(updated) });
});

app.put('/api/auth/password', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  if (user.isDemo) {
    res.status(400).json({ error: 'Password changes are disabled for the shared demo workspace.' });
    return;
  }
  const { currentPassword, newPassword } = req.body ?? {};
  if (typeof currentPassword !== 'string' || !verifyPassword(currentPassword, user.passwordHash, user.passwordSalt)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    res.status(400).json({ error: 'New password must be at least 6 characters.' });
    return;
  }
  const { hash, salt } = hashPassword(newPassword);
  updateUser(user.id, { passwordHash: hash, passwordSalt: salt });
  res.json({ success: true, message: 'Password updated successfully.' });
});

// ---------- Safe Image Serving ----------
app.get('/api/images/:filename', (req, res) => {
  const { filename } = req.params;
  const uploadPath = resolveSafeFilePath(UPLOADS_DIR, filename);
  const gradcamPath = resolveSafeFilePath(GRADCAM_DIR, filename);

  const targetPath =
    (gradcamPath && fs.existsSync(gradcamPath) ? gradcamPath : null) ??
    (uploadPath && fs.existsSync(uploadPath) ? uploadPath : null);

  if (!targetPath) {
    res.status(404).json({ error: 'Image not found.' });
    return;
  }
  const ext = path.extname(targetPath).toLowerCase();
  res.type(ext === '.png' ? 'image/png' : 'image/jpeg');
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.sendFile(targetPath);
});

// ---------- AI Produce Prediction ----------
app.post(
  '/api/predict',
  requireAuth,
  (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    upload.single('image')(req, res, (err: unknown) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({ error: 'Image file exceeds the 10 MB size limit.' });
          return;
        }
        res.status(400).json({ error: 'Failed to process uploaded image.' });
        return;
      }
      next();
    });
  },
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const file = req.file;
      if (!file || !file.buffer || file.buffer.length === 0) {
        res.status(400).json({ error: 'Please upload a JPG, JPEG, or PNG image.' });
        return;
      }

      const detectedMime = detectImageMimeFromBytes(file.buffer);
      if (!detectedMime) {
        res.status(400).json({ error: 'Unsupported or corrupted image file. Please upload a valid JPG or PNG.' });
        return;
      }

      const analysis = await analyzeProduceImage(file.buffer, detectedMime);

      const ext = detectedMime === 'image/png' ? '.png' : '.jpg';
      const filename = `fv_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
      const destination = resolveSafeFilePath(UPLOADS_DIR, filename);
      if (!destination) {
        res.status(500).json({ error: 'Could not generate a safe storage path for the upload.' });
        return;
      }
      fs.writeFileSync(destination, file.buffer);

      const sourceRaw = typeof req.body?.source === 'string' ? req.body.source : 'upload';
      const source: InspectionRecord['source'] = sourceRaw === 'camera' ? 'camera' : 'upload';
      const inspectionId = generateNextInspectionId();
      const imageUrl = `/api/images/${filename}`;

      const record: InspectionRecord = {
        id: inspectionId,
        userId: req.authUser!.id,
        produce_name: analysis.produce_name,
        produce_type: analysis.produce_type,
        category: analysis.category,
        freshness: analysis.freshness,
        confidence: analysis.confidence,
        original_image: imageUrl,
        gradcam_image: imageUrl,
        image_filename: filename,
        source,
        regions: analysis.regions,
        visual_cues: analysis.visual_cues,
        explanation: analysis.explanation,
        shelf_life_estimate: analysis.shelf_life_estimate,
        storage_recommendation: analysis.storage_recommendation,
        nutrition: analysis.nutrition,
        created_at: new Date().toISOString(),
      };

      saveInspection(record);

      res.json({
        success: true,
        inspection_id: record.id,
        produce_name: record.produce_name,
        produce_type: record.produce_type,
        category: record.category,
        freshness: record.freshness,
        confidence: record.confidence,
        original_image: record.original_image,
        gradcam_image: record.gradcam_image,
        regions: record.regions,
        visual_cues: record.visual_cues,
        explanation: record.explanation,
        shelf_life_estimate: record.shelf_life_estimate,
        storage_recommendation: record.storage_recommendation,
        nutrition: record.nutrition,
        created_at: record.created_at,
        message: 'Inspection completed successfully',
        record,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to complete freshness analysis. Please try again.';
      const lower = message.toLowerCase();
      let status = 500;
      if (lower.includes('no recognizable fruit') || lower.includes('unsupported')) {
        status = 422;
      } else if (lower.includes('429') || lower.includes('rate limit') || lower.includes('quota') || lower.includes('resource_exhausted')) {
        status = 429;
      } else if (lower.includes('unavailable') || lower.includes('overloaded') || lower.includes('503')) {
        status = 503;
      }
      res.status(status).json({ error: message });
    }
  },
);

// ---------- Persist Rendered Grad-CAM Heatmap ----------
app.post('/api/gradcam', requireAuth, (req: AuthenticatedRequest, res) => {
  const { inspection_id, heatmap_data_url } = req.body ?? {};
  if (typeof inspection_id !== 'string' || !inspection_id.trim()) {
    res.status(400).json({ error: 'Missing inspection_id.' });
    return;
  }
  const record = getInspectionById(inspection_id, req.authUser!.id);
  if (!record) {
    res.status(404).json({ error: 'Inspection record not found.' });
    return;
  }

  if (typeof heatmap_data_url === 'string' && heatmap_data_url.startsWith('data:image/png;base64,')) {
    const base64 = heatmap_data_url.slice('data:image/png;base64,'.length);
    const buffer = Buffer.from(base64, 'base64');
    if (buffer.length > 0 && buffer.length <= MAX_UPLOAD_BYTES && detectImageMimeFromBytes(buffer) === 'image/png') {
      const filename = `gradcam_${inspection_id.replace(/[^a-zA-Z0-9_-]/g, '')}_${crypto.randomBytes(4).toString('hex')}.png`;
      const targetPath = resolveSafeFilePath(GRADCAM_DIR, filename);
      if (targetPath) {
        fs.writeFileSync(targetPath, buffer);
        const url = `/api/images/${filename}`;
        updateInspectionGradcam(inspection_id, req.authUser!.id, url);
        res.json({ success: true, gradcam_image: url, regions: record.regions });
        return;
      }
    }
  }

  res.json({ success: true, gradcam_image: record.gradcam_image, regions: record.regions });
});

// ---------- Inspection History ----------
app.get('/api/history', requireAuth, (req: AuthenticatedRequest, res) => {
  const userRecords = listInspectionsForUser(req.authUser!.id);
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const freshness = typeof req.query.freshness === 'string' ? req.query.freshness : 'all';
  const produce = typeof req.query.produce === 'string' ? req.query.produce : 'all';
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'date_desc';

  const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit ?? '50'), 10) || 50));

  let filtered = userRecords.filter((rec) => {
    if (freshness !== 'all' && rec.freshness.toLowerCase() !== freshness.toLowerCase()) return false;
    if (produce !== 'all' && rec.produce_type.toLowerCase() !== produce.toLowerCase()) return false;
    if (search) {
      const haystack = `${rec.id} ${rec.produce_name} ${rec.produce_type} ${rec.category} ${rec.freshness}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });

  filtered = filtered.sort((a, b) => {
    switch (sort) {
      case 'date_asc':
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      case 'conf_desc':
        return b.confidence - a.confidence;
      case 'conf_asc':
        return a.confidence - b.confidence;
      case 'date_desc':
      default:
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
  });

  const total = filtered.length;
  const start = (page - 1) * limit;
  const items = filtered.slice(start, start + limit);
  const produceCategories = Array.from(new Set(userRecords.map((r) => r.produce_type))).sort();

  res.json({
    items,
    total,
    page,
    limit,
    total_pages: Math.max(1, Math.ceil(total / limit)),
    produce_categories: produceCategories,
  });
});

app.get('/api/history/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const record = getInspectionById(req.params.id, req.authUser!.id);
  if (!record) {
    res.status(404).json({ error: 'Inspection record not found.' });
    return;
  }
  res.json(record);
});

app.delete('/api/history/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const removed = deleteInspectionById(req.params.id, req.authUser!.id);
  if (!removed) {
    res.status(404).json({ error: 'Inspection record not found.' });
    return;
  }
  res.json({ success: true, deleted_id: removed.id });
});

// ---------- Analytics ----------
app.get('/api/analytics', requireAuth, (req: AuthenticatedRequest, res) => {
  const userRecords = listInspectionsForUser(req.authUser!.id);
  res.json(computeAnalytics(userRecords));
});

// ---------- Reports (PDF & CSV) ----------
app.get('/api/reports/pdf/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const record = getInspectionById(req.params.id, req.authUser!.id);
    if (!record) {
      res.status(404).json({ error: 'Inspection record not found.' });
      return;
    }
    const pdfBuffer = await generateInspectionPdfBuffer(record);
    const safeId = record.id.replace(/[^a-zA-Z0-9_-]/g, '');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="FreshVision_${safeId}.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'PDF generation failed.' });
  }
});

app.get('/api/reports/csv', requireAuth, (req: AuthenticatedRequest, res) => {
  const freshness = typeof req.query.freshness === 'string' ? req.query.freshness : 'all';
  const produce = typeof req.query.produce === 'string' ? req.query.produce : 'all';
  const singleId = typeof req.query.id === 'string' ? req.query.id : '';

  let records = listInspectionsForUser(req.authUser!.id);
  if (singleId) {
    records = records.filter((r) => r.id === singleId);
  } else {
    if (freshness !== 'all') {
      records = records.filter((r) => r.freshness.toLowerCase() === freshness.toLowerCase());
    }
    if (produce !== 'all') {
      records = records.filter((r) => r.produce_type.toLowerCase() === produce.toLowerCase());
    }
  }

  const header = [
    'Inspection ID',
    'Produce Name',
    'Produce Type',
    'Category',
    'Freshness Status',
    'Confidence (%)',
    'Serving Size',
    'Calories (kcal)',
    'Protein (g)',
    'Carbs (g)',
    'Fiber (g)',
    'Sugar (g)',
    'Fat (g)',
    'Key Vitamins',
    'Source',
    'Shelf Life Estimate',
    'Inspection Date',
    'Image Filename',
  ];

  const rows = records.map((r) => {
    const nut = r.nutrition;
    const vitText = nut?.vitamins?.slice(0, 3).map((v) => `${v.name} ${v.daily_value_pct}% DV`).join('; ') || '';
    return [
      escapeCsvCell(r.id),
      escapeCsvCell(r.produce_name),
      escapeCsvCell(r.produce_type),
      escapeCsvCell(r.category),
      escapeCsvCell(r.freshness),
      escapeCsvCell(r.confidence.toFixed(1)),
      escapeCsvCell(nut?.serving_label ?? ''),
      escapeCsvCell(nut?.calories_kcal ?? ''),
      escapeCsvCell(nut?.protein_g ?? ''),
      escapeCsvCell(nut?.carbs_g ?? ''),
      escapeCsvCell(nut?.fiber_g ?? ''),
      escapeCsvCell(nut?.sugar_g ?? ''),
      escapeCsvCell(nut?.fat_g ?? ''),
      escapeCsvCell(vitText),
      escapeCsvCell(r.source),
      escapeCsvCell(r.shelf_life_estimate),
      escapeCsvCell(r.created_at),
      escapeCsvCell(r.image_filename),
    ];
  });

  const csvContent = [header.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="FreshVision_Inspections_${new Date().toISOString().slice(0, 10)}.csv"`,
  );
  res.send(csvContent);
});

// Unknown API routes return JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer(): Promise<void> {
  const port = Number(process.env.PORT) || 3000;
  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`FreshVision AI server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FreshVision AI server:', err);
  process.exit(1);
});
