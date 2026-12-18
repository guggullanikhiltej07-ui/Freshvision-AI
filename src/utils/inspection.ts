import type { AttentionRegion, InspectionRecord } from '../../shared/types.ts';

export const ALLOWED_UPLOAD_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export function validateImageFile(file: File | Blob, fileName?: string): { valid: boolean; error?: string } {
  const mime = file.type.toLowerCase();
  const name = (fileName ?? (file instanceof File ? file.name : '')).toLowerCase();
  const hasAllowedExt = !name || name.endsWith('.jpg') || name.endsWith('.jpeg') || name.endsWith('.png');
  const hasAllowedMime = !mime || ALLOWED_UPLOAD_TYPES.includes(mime);

  if (!hasAllowedExt || !hasAllowedMime) {
    return { valid: false, error: 'Only JPG, JPEG, and PNG images are supported.' };
  }
  if (file.size === 0) {
    return { valid: false, error: 'The selected image file is empty.' };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { valid: false, error: 'Image size must be 10 MB or smaller.' };
  }
  return { valid: true };
}

export function normalizeConfidence(value: number): number {
  if (!Number.isFinite(value)) return 0;
  // Support backends returning 0..1 decimals (e.g. 0.96) as well as 0..100 percentages
  const pct = value > 0 && value <= 1 ? value * 100 : value;
  return Number(Math.min(100, Math.max(0, pct)).toFixed(1));
}

export function formatConfidence(value: number): string {
  return `${normalizeConfidence(value).toFixed(1)}%`;
}

export function formatInspectionDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatInspectionDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function filterAndSortInspections(
  records: InspectionRecord[],
  options: {
    search?: string;
    freshness?: string;
    produce?: string;
    sort?: 'date_desc' | 'date_asc' | 'conf_desc' | 'conf_asc';
  },
): InspectionRecord[] {
  const query = (options.search ?? '').trim().toLowerCase();
  const freshness = (options.freshness ?? 'all').toLowerCase();
  const produce = (options.produce ?? 'all').toLowerCase();
  const sort = options.sort ?? 'date_desc';

  return records
    .filter((rec) => {
      if (freshness !== 'all' && rec.freshness.toLowerCase() !== freshness) return false;
      if (produce !== 'all' && rec.produce_type.toLowerCase() !== produce) return false;
      if (query) {
        const text = `${rec.id} ${rec.produce_name} ${rec.produce_type} ${rec.category} ${rec.freshness}`.toLowerCase();
        if (!text.includes(query)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sort === 'date_asc') return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      if (sort === 'conf_desc') return b.confidence - a.confidence;
      if (sort === 'conf_asc') return a.confidence - b.confidence;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
}

export function paginateItems<T>(items: T[], page: number, pageSize: number): {
  slice: T[];
  page: number;
  totalPages: number;
} {
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / safePageSize));
  const safePage = Math.min(totalPages, Math.max(1, page));
  const start = (safePage - 1) * safePageSize;
  return {
    slice: items.slice(start, start + safePageSize),
    page: safePage,
    totalPages,
  };
}

/**
 * Converts a normalized Grad-CAM activation value (0..1) into an RGB color
 * using a perceptually vibrant thermal colormap (blue -> cyan -> yellow -> red).
 */
export function gradcamColormap(value: number): [number, number, number] {
  const t = Math.min(1, Math.max(0, value));
  // Smooth 4-stop thermal ramp: Blue (0.0) -> Cyan (0.33) -> Yellow (0.67) -> Vivid Red (1.0)
  if (t < 0.33) {
    const k = t / 0.33;
    return [Math.round(29 * (1 - k) + 6 * k), Math.round(78 * (1 - k) + 182 * k), Math.round(216 * (1 - k) + 212 * k)];
  }
  if (t < 0.67) {
    const k = (t - 0.33) / 0.34;
    return [Math.round(6 * (1 - k) + 234 * k), Math.round(182 * (1 - k) + 179 * k), Math.round(212 * (1 - k) + 8 * k)];
  }
  const k = (t - 0.67) / 0.33;
  return [Math.round(234 * (1 - k) + 220 * k), Math.round(179 * (1 - k) + 38 * k), Math.round(8 * (1 - k) + 38 * k)];
}

export function computeRegionActivation(x: number, y: number, regions: AttentionRegion[]): number {
  let maxVal = 0;
  for (const r of regions) {
    const dx = x - r.x;
    const dy = y - r.y;
    const sigma = Math.max(0.05, r.radius * 0.65);
    const val = r.intensity * Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
    if (val > maxVal) maxVal = val;
  }
  return Math.min(1, maxVal);
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
