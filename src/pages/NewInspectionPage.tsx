import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  ImagePlus,
  ScanLine,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import type { InspectionRecord } from '../../shared/types.ts';
import { CameraScanner } from '../components/CameraScanner.tsx';
import { InspectionResultView } from '../components/InspectionResultView.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { extractApiError, predictFreshness } from '../services/api.ts';
import { validateImageFile } from '../utils/inspection.ts';

type InputMode = 'upload' | 'camera';

export function NewInspectionPage() {
  const { notify } = useToast();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const initialMode: InputMode = searchParams.get('mode') === 'camera' ? 'camera' : 'upload';
  const [mode, setMode] = useState<InputMode>(initialMode);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (searchParams.get('mode') === 'camera') {
      setMode('camera');
    }
  }, [searchParams]);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [result, setResult] = useState<InspectionRecord | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const acceptFile = (file: File) => {
    setAnalysisError(null);
    const check = validateImageFile(file, file.name);
    if (!check.valid) {
      setAnalysisError(check.error || 'Unsupported image file.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) acceptFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) acceptFile(file);
  };

  const handleClearImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setAnalysisError(null);
  };

  const runPrediction = async (file: File, source: 'upload' | 'camera') => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const response = await predictFreshness(file, file.name || `scan_${Date.now()}.jpg`, source);
      setResult(response.record);
      notify(
        `${response.produce_name} classified as ${response.freshness.toUpperCase()} (${response.confidence.toFixed(1)}%).`,
        response.freshness === 'Fresh' ? 'success' : 'info',
      );
    } catch (err) {
      const message = extractApiError(err, 'Failed to analyze image. Please try again.');
      setAnalysisError(message);
      notify(message, 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeUpload = async () => {
    if (!selectedFile) return;
    await runPrediction(selectedFile, 'upload');
  };

  const handleCameraUseImage = async (file: File) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setMode('upload');
    await runPrediction(file, 'camera');
  };

  const handleResetAll = () => {
    handleClearImage();
    setResult(null);
    setMode('upload');
  };

  return (
    <div className="space-y-6">
      {/* Page Header & Dual Mode Buttons */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#1F2937]">
            New Produce Inspection
          </h2>
          <p className="mt-1 text-sm text-[#526058]">
            Upload a produce photo or scan with your live camera to detect freshness, Grad-CAM regions, calories, protein, vitamins, and minerals.
          </p>
        </div>

        {!result && (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setMode('upload');
                setAnalysisError(null);
              }}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                mode === 'upload'
                  ? 'bg-[#166534] text-white'
                  : 'border border-[#E2E8E0] bg-white text-[#1F2937] hover:bg-[#EDF2EA]'
              }`}
            >
              <UploadCloud className="h-4 w-4" aria-hidden="true" />
              <span>Upload Image</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('camera');
                setAnalysisError(null);
              }}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                mode === 'camera'
                  ? 'bg-[#166534] text-white'
                  : 'border border-[#166534]/30 bg-white text-[#166534] hover:bg-green-50'
              }`}
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Scan Using Camera</span>
            </button>
          </div>
        )}
      </div>

      {analysisError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{analysisError}</span>
        </div>
      )}

      {/* Results View */}
      {result ? (
        <InspectionResultView
          record={result}
          onAnalyzeAnother={handleResetAll}
          persistGradcamOnRender
        />
      ) : mode === 'camera' ? (
        isAnalyzing ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#E2E8E0] bg-white px-6 py-16 text-center">
            {previewUrl && (
              <div className="fv-scan-track relative mb-6 h-56 w-56 overflow-hidden rounded-xl border border-[#22C55E]">
                <img
                  src={previewUrl}
                  alt="Scanning captured produce"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="fv-scan-beam">
                  <div className="h-1 w-full bg-gradient-to-r from-transparent via-[#A3E635] to-transparent shadow-[0_0_18px_rgba(163,230,53,0.95)]" />
                </div>
              </div>
            )}
            <p className="font-display text-lg font-semibold text-[#1F2937]">
              Analyzing captured image...
            </p>
            <p className="mt-1 text-sm text-[#526058]">
              Identifying produce type, evaluating freshness markers, and generating Grad-CAM attention regions.
            </p>
          </div>
        ) : (
          <CameraScanner
            onUseImage={handleCameraUseImage}
            onClose={() => setMode('upload')}
            isSubmitting={isAnalyzing}
          />
        )
      ) : (
        /* Upload Image Interface */
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Upload fruit or vegetable image"
            />

            {!previewUrl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`flex min-h-[380px] flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
                  isDragging
                    ? 'border-[#166534] bg-green-50/70'
                    : 'border-[#CBD5CB] bg-white hover:border-[#22C55E]'
                }`}
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EDF2EA] text-[#166534]">
                  <ImagePlus className="h-7 w-7" aria-hidden="true" />
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold text-[#1F2937]">
                  Drag and drop a produce image here
                </h3>
                <p className="mt-1.5 max-w-sm text-sm text-[#526058]">
                  Supports JPG, JPEG, and PNG files up to 10 MB. Clear, well-lit close-ups yield the sharpest inspection maps.
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#166534] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#14532D]"
                  >
                    <UploadCloud className="h-4 w-4" aria-hidden="true" />
                    <span>Browse Files</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('camera')}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#D4DDD1] bg-[#F8FAF7] px-5 py-2.5 text-xs font-semibold text-[#166534] transition-colors hover:bg-[#EDF2EA]"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    <span>Scan Using Camera</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-[#E2E8E0] bg-white">
                <div className="fv-scan-track relative flex aspect-[4/3] w-full items-center justify-center bg-[#F4F7F2] sm:aspect-[16/10]">
                  <img
                    src={previewUrl}
                    alt="Selected produce preview"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-[#14532D]/25 backdrop-blur-[1px]">
                      <div className="fv-scan-beam">
                        <div className="h-1 w-full bg-gradient-to-r from-transparent via-[#A3E635] to-transparent shadow-[0_0_20px_rgba(163,230,53,0.95)]" />
                      </div>
                      <div className="absolute inset-x-0 bottom-5 flex justify-center">
                        <div className="inline-flex items-center gap-2.5 rounded-lg bg-[#14532D]/90 px-4 py-2 text-xs font-semibold text-white shadow">
                          <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#A3E635] border-t-transparent" />
                          <span>Analyzing freshness & computing Grad-CAM regions...</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8E0] px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#1F2937]">
                      {selectedFile?.name || 'selected_image.jpg'}
                    </p>
                    <p className="font-mono text-xs text-[#526058] tabular-nums">
                      {selectedFile ? `${(selectedFile.size / 1024).toFixed(0)} KB` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isAnalyzing}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8E0] bg-white px-3.5 py-2 text-xs font-medium text-[#1F2937] hover:bg-[#F8FAF7] disabled:opacity-50"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={handleClearImage}
                      disabled={isAnalyzing}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8E0] bg-white px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                    <button
                      type="button"
                      onClick={handleAnalyzeUpload}
                      disabled={isAnalyzing}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#166534] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#14532D] disabled:opacity-60"
                    >
                      <ScanLine className="h-4 w-4" aria-hidden="true" />
                      <span>{isAnalyzing ? 'Analyzing...' : 'Analyze Image'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Guidelines Panel */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="rounded-xl border border-[#E2E8E0] bg-white p-6">
              <h3 className="font-display text-base font-semibold text-[#1F2937]">
                Tips for Best Results
              </h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#4B5A50]">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#22C55E]" aria-hidden="true" />
                  <span>Center a single fruit or vegetable in frame against a plain background.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#22C55E]" aria-hidden="true" />
                  <span>Use soft, even daylight so mold spots, bruising, and skin sheen remain visible.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#22C55E]" aria-hidden="true" />
                  <span>Avoid motion blur when using the live camera scanner.</span>
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-[#E2E8E0] bg-[#F1F5EF] p-6">
              <h3 className="font-display text-sm font-semibold text-[#1F2937]">
                Real AI Vision Analysis
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#4B5A50]">
                Every uploaded photo or camera capture is sent via <span className="font-mono">POST /api/predict</span> to our live server-side AI vision pipeline. Results are never fabricated or hardcoded—non-produce images are cleanly rejected.
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
