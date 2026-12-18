import { useEffect, useRef, useState } from 'react';
import type { AttentionRegion } from '../../shared/types.ts';
import { computeRegionActivation, gradcamColormap } from '../utils/inspection.ts';

interface GradCamCanvasProps {
  imageSrc: string;
  regions: AttentionRegion[];
  alt: string;
  opacity?: number; // 0..1
  showLabels?: boolean;
  onRenderedDataUrl?: (dataUrl: string) => void;
  className?: string;
}

export function GradCamCanvas({
  imageSrc,
  regions,
  alt,
  opacity = 0.56,
  showLabels = false,
  onRenderedDataUrl,
  className = '',
}: GradCamCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setHasError(false);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const w = Math.min(640, img.naturalWidth || 480);
      const h = Math.round(w * ((img.naturalHeight || 480) / (img.naturalWidth || 480)));
      canvas.width = w;
      canvas.height = h;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Draw base photograph
      ctx.drawImage(img, 0, 0, w, h);

      // 2. Render smooth Grad-CAM thermal overlay onto offscreen buffer
      const heatW = 128;
      const heatH = Math.max(64, Math.round(heatW * (h / w)));
      const offscreen = document.createElement('canvas');
      offscreen.width = heatW;
      offscreen.height = heatH;
      const offCtx = offscreen.getContext('2d');
      if (offCtx) {
        const imgData = offCtx.createImageData(heatW, heatH);
        const data = imgData.data;

        for (let py = 0; py < heatH; py++) {
          const ny = py / heatH;
          for (let px = 0; px < heatW; px++) {
            const nx = px / heatW;
            const activation = computeRegionActivation(nx, ny, regions);
            const idx = (py * heatW + px) * 4;
            if (activation < 0.08) {
              data[idx + 3] = 0;
              continue;
            }
            const [r, g, b] = gradcamColormap(activation);
            const alpha = Math.round(Math.min(1, activation * 1.15) * opacity * 255);
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
            data[idx + 3] = alpha;
          }
        }
        offCtx.putImageData(imgData, 0, 0);

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(offscreen, 0, 0, w, h);
        ctx.restore();
      }

      // 3. Emit PNG data URL for report export / backend persistence
      if (onRenderedDataUrl) {
        try {
          const dataUrl = canvas.toDataURL('image/png');
          onRenderedDataUrl(dataUrl);
        } catch {
          // Cross-origin tainted canvas safely skipped
        }
      }
    };
    img.onerror = () => {
      if (!cancelled) setHasError(true);
    };
    img.src = imageSrc;

    return () => {
      cancelled = true;
    };
  }, [imageSrc, regions, opacity, onRenderedDataUrl]);

  if (hasError) {
    return (
      <div className={`flex aspect-square items-center justify-center rounded-lg border border-[#E2E8E0] bg-[#F1F5EF] text-sm text-[#526058] ${className}`}>
        Heatmap unavailable
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-lg bg-[#F1F5EF] ${className}`}>
      <canvas
        ref={canvasRef}
        aria-label={alt}
        data-testid="gradcam-canvas"
        className="block h-full w-full object-contain"
      />
      {showLabels &&
        regions.slice(0, 4).map((region, idx) => (
          <div
            key={`${region.label}-${idx}`}
            style={{
              left: `${region.x * 100}%`,
              top: `${region.y * 100}%`,
            }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#1F2937]/85 font-mono text-[10px] font-semibold text-white shadow">
              {idx + 1}
            </span>
          </div>
        ))}
    </div>
  );
}
