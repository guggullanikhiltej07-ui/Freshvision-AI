import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Check,
  Flashlight,
  FlashlightOff,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import { validateImageFile } from '../utils/inspection.ts';

interface CameraScannerProps {
  onUseImage: (file: File) => void;
  onClose: () => void;
  isSubmitting?: boolean;
}

type FacingMode = 'environment' | 'user';

export function CameraScanner({ onUseImage, onClose, isSubmitting = false }: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<FacingMode>('environment');
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [isLoadingStream, setIsLoadingStream] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
  }, []);

  const startStream = useCallback(
    async (requestedFacing: FacingMode) => {
      stopStream();
      setCameraError(null);
      setIsLoadingStream(true);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Live camera access is unavailable in this browser context. Please use HTTPS or switch to Upload Image.',
        );
        setIsLoadingStream(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: requestedFacing },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
          setTorchSupported(Boolean(caps.torch));
        }
      } catch (err) {
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraError(
            'Camera permission was denied. Allow camera access in your browser settings and retry, or upload a photo instead.',
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError(
            'No camera device was found on this computer or phone. Connect a camera or use Upload Image instead.',
          );
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          setCameraError('Your camera is currently in use by another application. Close it and try again.');
        } else {
          setCameraError('Unable to access the camera right now. Please check permissions or upload an image.');
        }
      } finally {
        setIsLoadingStream(false);
      }
    },
    [stopStream],
  );

  // Start / stop stream lifecycle
  useEffect(() => {
    if (cameraEnabled && !capturedUrl) {
      void startStream(facingMode);
    } else {
      stopStream();
    }
    return () => {
      stopStream();
    };
  }, [cameraEnabled, facingMode, capturedUrl, startStream, stopStream]);

  // Revoke preview URL on unmount / change
  useEffect(() => {
    return () => {
      if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    };
  }, [capturedUrl]);

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const handleSwitchCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const handleCapture = () => {
    setCaptureError(null);
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) {
      setCaptureError('Camera frame is not ready yet. Wait a moment and try capturing again.');
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setCaptureError('Could not capture image frame.');
      return;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCaptureError('Failed to encode captured frame. Please try again.');
          return;
        }
        const filename = `camera_scan_${Date.now()}.jpg`;
        const file = new File([blob], filename, { type: 'image/jpeg' });
        const check = validateImageFile(file, filename);
        if (!check.valid) {
          setCaptureError(check.error || 'Invalid captured image format.');
          return;
        }
        if (capturedUrl) URL.revokeObjectURL(capturedUrl);
        setCapturedUrl(URL.createObjectURL(file));
        setCapturedFile(file);
        stopStream();
      },
      'image/jpeg',
      0.92,
    );
  };

  const handleRetake = () => {
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedUrl(null);
    setCapturedFile(null);
    setCaptureError(null);
    setCameraEnabled(true);
  };

  const handleClose = () => {
    stopStream();
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    onClose();
  };

  const handleUse = () => {
    if (capturedFile) {
      onUseImage(capturedFile);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#E2E8E0] bg-white shadow-sm">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8E0] px-5 py-3.5">
        <div>
          <h3 className="font-display text-base font-semibold text-[#1F2937]">Live Camera Scanner</h3>
          <p className="text-xs text-[#526058]">
            {capturedUrl
              ? 'Review captured frame before sending to AI inspection'
              : `Position produce inside the green frame · ${facingMode === 'environment' ? 'Rear camera' : 'Front camera'}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!capturedUrl && (
            <>
              <button
                type="button"
                onClick={() => setCameraEnabled((prev) => !prev)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E8E0] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2937] transition-colors hover:bg-[#F8FAF7]"
              >
                {cameraEnabled ? (
                  <>
                    <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Turn Off
                  </>
                ) : (
                  <>
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    Turn On
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleSwitchCamera}
                aria-label="Switch camera"
                disabled={!cameraEnabled || Boolean(cameraError)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E8E0] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2937] transition-colors hover:bg-[#F8FAF7] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Switch
              </button>
              {torchSupported && (
                <button
                  type="button"
                  onClick={handleToggleTorch}
                  aria-label={torchOn ? 'Turn flashlight off' : 'Turn flashlight on'}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    torchOn
                      ? 'border-[#166534] bg-[#166534] text-white'
                      : 'border-[#E2E8E0] bg-white text-[#1F2937] hover:bg-[#F8FAF7]'
                  }`}
                >
                  {torchOn ? (
                    <FlashlightOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Flashlight className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Light
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close camera"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E8E0] bg-white px-3 py-1.5 text-xs font-medium text-[#526058] transition-colors hover:bg-[#F8FAF7] hover:text-[#1F2937]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Close
          </button>
        </div>
      </div>

      {/* Viewport */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#101A14] sm:aspect-[16/10]">
        {capturedUrl ? (
          <img
            src={capturedUrl}
            alt="Captured produce ready for AI freshness analysis"
            referrerPolicy="no-referrer"
            className="h-full w-full object-contain"
          />
        ) : !cameraEnabled ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-white">
            <CameraOff className="h-10 w-10 text-emerald-300/70" aria-hidden="true" />
            <p className="font-display text-base font-semibold">Camera is paused</p>
            <p className="max-w-sm text-xs text-slate-300">
              Click Turn On to resume the live video stream, or close the scanner to upload a photo.
            </p>
            <button
              type="button"
              onClick={() => setCameraEnabled(true)}
              className="mt-1 inline-flex items-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2 text-xs font-semibold text-[#0F2417] transition-colors hover:bg-[#A3E635]"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              Turn On Camera
            </button>
          </div>
        ) : cameraError ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-white">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/20 text-red-300">
              <CameraOff className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="font-display text-base font-semibold">Camera unavailable</p>
            <p className="max-w-md text-xs leading-relaxed text-slate-300">{cameraError}</p>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => void startStream(facingMode)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#22C55E] px-4 py-2 text-xs font-semibold text-[#0F2417] transition-colors hover:bg-[#A3E635]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry Camera
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-4 py-2 text-xs font-medium text-white hover:bg-white/10"
              >
                Use File Upload Instead
              </button>
            </div>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover"
            />
            {isLoadingStream && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#101A14]/85 text-white">
                <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#A3E635] border-t-transparent" />
                <span className="text-xs text-emerald-100">Requesting camera access...</span>
              </div>
            )}
            {/* Green AI Scanning Frame Overlay */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 sm:p-10">
              <div className="fv-scan-track relative h-full w-full max-w-md rounded-xl border border-[#22C55E]/40">
                {/* Corner brackets */}
                <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-xl border-l-4 border-t-4 border-[#A3E635]" />
                <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-xl border-r-4 border-t-4 border-[#A3E635]" />
                <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-xl border-b-4 border-l-4 border-[#A3E635]" />
                <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-xl border-b-4 border-r-4 border-[#A3E635]" />
                {/* Animated compositor-only scan line */}
                {!isLoadingStream && (
                  <div className="fv-scan-beam">
                    <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-[#A3E635] to-transparent shadow-[0_0_14px_rgba(163,230,53,0.9)]" />
                  </div>
                )}
              </div>
            </div>
          </>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Bottom Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8E0] bg-[#F8FAF7] px-5 py-3.5">
        {captureError ? (
          <p className="text-xs font-medium text-red-600">{captureError}</p>
        ) : (
          <p className="text-xs text-[#526058]">
            {capturedUrl
              ? 'Ready to inspect using FreshVision AI backend.'
              : 'Ensure good lighting and center one fruit or vegetable.'}
          </p>
        )}

        <div className="flex items-center gap-2.5">
          {capturedUrl ? (
            <>
              <button
                type="button"
                onClick={handleRetake}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E8E0] bg-white px-4 py-2 text-xs font-medium text-[#1F2937] transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Retake Image
              </button>
              <button
                type="button"
                onClick={handleUse}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#166534] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#14532D] disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {isSubmitting ? 'Analyzing...' : 'Use This Image'}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleCapture}
              disabled={!cameraEnabled || isLoadingStream || Boolean(cameraError)}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#166534] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#14532D] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              Capture Image
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
