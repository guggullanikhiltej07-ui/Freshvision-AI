import { useCallback, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  RefreshCw,
} from 'lucide-react';
import type { InspectionRecord } from '../../shared/types.ts';
import { downloadServerCsv, downloadServerPdf, extractApiError, saveGradcamOverlay } from '../services/api.ts';
import { useToast } from '../context/ToastContext.tsx';
import {
  formatConfidence,
  formatInspectionDateTime,
  triggerBlobDownload,
} from '../utils/inspection.ts';
import { exportInspectionPdfClient } from '../utils/pdf.ts';
import { normalizeNutritionProfile } from '../../shared/nutrition.ts';
import { GradCamCanvas } from './GradCamCanvas.tsx';
import { NutritionPanel } from './NutritionPanel.tsx';
import { QualityVisualizationPanel } from './QualityVisualizationPanel.tsx';

interface InspectionResultViewProps {
  record: InspectionRecord;
  onAnalyzeAnother?: () => void;
  persistGradcamOnRender?: boolean;
}

export function InspectionResultView({
  record,
  onAnalyzeAnother,
  persistGradcamOnRender = false,
}: InspectionResultViewProps) {
  const { notify } = useToast();
  const [heatmapOpacity, setHeatmapOpacity] = useState(0.56);
  const [showRegionPins, setShowRegionPins] = useState(true);
  const [renderedDataUrl, setRenderedDataUrl] = useState<string | null>(null);
  const [persistedForId, setPersistedForId] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingCsv, setDownloadingCsv] = useState(false);

  const isFresh = record.freshness === 'Fresh';

  const handleRendered = useCallback(
    (dataUrl: string) => {
      setRenderedDataUrl(dataUrl);
      if (persistGradcamOnRender && persistedForId !== record.id) {
        setPersistedForId(record.id);
        void saveGradcamOverlay(record.id, dataUrl).catch(() => {
          // Non-blocking persistence for PDF server fallback
        });
      }
    },
    [persistGradcamOnRender, persistedForId, record.id],
  );

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await exportInspectionPdfClient(record, renderedDataUrl);
      notify(`PDF report downloaded for ${record.id}.`, 'success');
    } catch {
      try {
        const blob = await downloadServerPdf(record.id);
        triggerBlobDownload(blob, `FreshVision_${record.id}.pdf`);
        notify(`PDF report downloaded for ${record.id}.`, 'success');
      } catch (err) {
        notify(extractApiError(err, 'Could not generate PDF report.'), 'error');
      }
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadCsv = async () => {
    setDownloadingCsv(true);
    try {
      const blob = await downloadServerCsv({ id: record.id });
      triggerBlobDownload(blob, `FreshVision_${record.id}.csv`);
      notify(`CSV report exported for ${record.id}.`, 'success');
    } catch (err) {
      notify(extractApiError(err, 'Could not export CSV report.'), 'error');
    } finally {
      setDownloadingCsv(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Classification Summary Card */}
      <div className="rounded-xl border border-[#E2E8E0] bg-white p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#526058]">
              <span className="font-mono tabular-nums">{record.id}</span>
              <span className="mx-2 text-[#CBD5CB]" aria-hidden="true">·</span>
              <span>{record.category}</span>
              <span className="mx-2 text-[#CBD5CB]" aria-hidden="true">·</span>
              <span>{formatInspectionDateTime(record.created_at)}</span>
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
              {record.produce_name}
            </h2>
            <p className="mt-1 text-sm text-[#526058]">
              Produce group: {record.produce_type}
              <span className="mx-2 text-[#CBD5CB]" aria-hidden="true">·</span>
              Captured via {record.source === 'camera' ? 'Live Camera' : record.source === 'sample' ? 'Reference Sample' : 'File Upload'}
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold tracking-wide ${
                isFresh
                  ? 'border-green-200 bg-green-50 text-[#15803D]'
                  : 'border-red-200 bg-red-50 text-[#DC2626]'
              }`}
              data-testid="prediction-freshness"
            >
              {isFresh ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{isFresh ? 'FRESH' : 'ROTTEN'}</span>
            </div>
            <p className="text-sm text-[#526058]">
              Confidence:{' '}
              <span
                className="font-mono font-semibold text-[#1F2937] tabular-nums"
                data-testid="prediction-confidence"
              >
                {formatConfidence(record.confidence)}
              </span>
            </p>
          </div>
        </div>

        {/* Confidence bar */}
        <div className="mt-5">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EDF2EA]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isFresh ? 'bg-[#22C55E]' : 'bg-[#DC2626]'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, record.confidence))}%` }}
            />
          </div>
        </div>

        {/* Action buttons */}
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#E2E8E0] pt-5">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#166534] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#14532D] disabled:opacity-60"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{downloadingPdf ? 'Generating PDF...' : 'Download PDF Report'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={downloadingCsv}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#E2E8E0] bg-white px-4 py-2 text-xs font-semibold text-[#1F2937] transition-colors hover:bg-[#F8FAF7] disabled:opacity-60"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#166534]" aria-hidden="true" />
            <span>{downloadingCsv ? 'Exporting...' : 'Download CSV Report'}</span>
          </button>

          {onAnalyzeAnother && (
            <button
              type="button"
              onClick={onAnalyzeAnother}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#E2E8E0] bg-[#F8FAF7] px-4 py-2 text-xs font-semibold text-[#1F2937] transition-colors hover:bg-[#EDF2EA]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Analyze Another Image</span>
            </button>
          )}
        </div>
      </div>

      {/* Graphical Quality Score & Multi-Factor Radar */}
      <QualityVisualizationPanel record={record} />

      {/* Side-by-side Original vs Grad-CAM Visualization */}
      <div className="rounded-xl border border-[#E2E8E0] bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#1F2937]">
              Grad-CAM Visual Explanation
            </h3>
            <p className="text-sm text-[#526058]">
              Compare the original photo with the AI attention map highlighting regions that drove the prediction.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#526058]">
            <label className="flex items-center gap-2">
              <span className="whitespace-nowrap">Overlay</span>
              <input
                type="range"
                min={0.15}
                max={0.85}
                step={0.05}
                value={heatmapOpacity}
                onChange={(e) => setHeatmapOpacity(Number(e.target.value))}
                className="h-1.5 w-24 accent-[#166534]"
              />
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap">
              <input
                type="checkbox"
                checked={showRegionPins}
                onChange={(e) => setShowRegionPins(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#166534]"
              />
              <span>Region markers</span>
            </label>
          </div>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div>
            <div className="aspect-square overflow-hidden rounded-lg border border-[#E2E8E0] bg-[#F8FAF7]">
              <img
                src={record.original_image}
                alt={`Original image of ${record.produce_name}`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </div>
            <p className="mt-2.5 text-center text-xs font-medium text-[#526058]">
              Original Uploaded Image
            </p>
          </div>

          <div>
            <div className="aspect-square overflow-hidden rounded-lg border border-[#E2E8E0] bg-[#F8FAF7]">
              <GradCamCanvas
                imageSrc={record.original_image}
                regions={record.regions}
                alt={`Grad-CAM heatmap highlighting influential areas of ${record.produce_name}`}
                opacity={heatmapOpacity}
                showLabels={showRegionPins}
                onRenderedDataUrl={handleRendered}
                className="h-full w-full"
              />
            </div>
            <div className="mt-2.5 flex items-center justify-center gap-3 text-xs text-[#526058]">
              <span className="font-medium">Grad-CAM Heatmap</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="text-[11px]">Low</span>
                <span
                  className="h-2 w-16 rounded-full"
                  style={{
                    background: 'linear-gradient(90deg, #1D4ED8 0%, #06B6D4 35%, #EAB308 70%, #DC2626 100%)',
                  }}
                />
                <span className="text-[11px]">High</span>
              </span>
            </div>
          </div>
        </div>

        {/* Highlighted regions & explanation prose */}
        <div className="mt-6 grid gap-6 border-t border-[#E2E8E0] pt-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h4 className="font-display text-sm font-semibold text-[#1F2937]">
              Why the Model Predicted {record.freshness}
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-[#4B5A50]">{record.explanation}</p>

            {record.visual_cues.length > 0 && (
              <ul className="mt-4 space-y-2 text-sm text-[#4B5A50]">
                {record.visual_cues.map((cue, index) => (
                  <li key={index} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#166534]" aria-hidden="true" />
                    <span>{cue}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-4 lg:col-span-5">
            <h4 className="font-display text-sm font-semibold text-[#1F2937]">
              Influential Image Regions
            </h4>
            <ul className="divide-y divide-[#EDF2EA] border-y border-[#EDF2EA]">
              {record.regions.map((region, idx) => (
                <li key={`${region.label}-${idx}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1F2937] font-mono text-[10px] font-semibold text-white">
                      {idx + 1}
                    </span>
                    <span className="truncate text-[#1F2937]">{region.label}</span>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-[#526058] tabular-nums">
                    {Math.round(region.intensity * 100)}%
                  </span>
                </li>
              ))}
            </ul>

            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2 lg:grid-cols-1">
              <div>
                <p className="text-xs font-medium text-[#526058]">Estimated Shelf Life</p>
                <p className="mt-0.5 text-sm font-medium text-[#1F2937]">{record.shelf_life_estimate}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#526058]">Storage & Handling</p>
                <p className="mt-0.5 text-sm text-[#4B5A50]">{record.storage_recommendation}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full Nutritional Analysis Panel */}
      <NutritionPanel
        produceName={record.produce_name}
        freshness={record.freshness}
        nutrition={normalizeNutritionProfile(record.nutrition, record.produce_type || record.produce_name, record.freshness)}
      />

      {/* Helpful note on rendered overlay export */}
      {renderedDataUrl && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              const a = document.createElement('a');
              a.href = renderedDataUrl;
              a.download = `FreshVision_GradCAM_${record.id}.png`;
              a.click();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#166534] hover:underline"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Save Grad-CAM overlay image (PNG)
          </button>
        </div>
      )}
    </div>
  );
}
