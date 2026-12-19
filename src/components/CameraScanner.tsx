import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Camera,
  CameraOff,
  Check,
  Flashlight,
  FlashlightOff,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { validateImageFile } from '../utils/inspection.ts';

interface CameraScannerProps {
  onUseImage: (file: File) => void;
  onClose: () => void;
  isSubmitting?: boolean;
}

type FacingMode = 'environment' | 'user';
type PermissionUiState = 'checking' | 'prompt' | 'granted' | 'denied' | 'unsupported';

interface CameraDeviceOption {
  deviceId: string;
  label: string;
}

export function CameraScanner({ onUseImage, onClose, isSubmitting = false }: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nativeCaptureRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [permissionState, setPermissionState] = useState<PermissionUiState>('checking');
  const [facingMode, setFacingMode] = useState<FacingMode>('environment');
  const [devices, setDevices] = useState<CameraDeviceOption[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [isLoadingStream, setIsLoadingStream] = useState(false);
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

  const refreshVideoDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = list
        .filter((d) => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Camera ${idx + 1}`,
        }));
      setDevices(videoInputs);
    } catch {
      // Non-fatal; device picker stays hidden
    }
  }, []);

  const acquireCameraStream = useCallback(
    async (requestedFacing: FacingMode, deviceId?: string): Promise<MediaStream> => {
      const candidates: MediaStreamConstraints[] = [];
      if (deviceId) {
        candidates.push({
          video: {
            deviceId: { exact: deviceId },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
      }
      candidates.push(
        {
          video: {
            facingMode: { ideal: requestedFacing },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        },
        {
          video: { facingMode: { ideal: requestedFacing } },
          audio: false,
        },
        {
          video: true,
          audio: false,
        },
      );

      let lastErr: unknown = null;
      for (const constraints of candidates) {
        try {
          return await navigator.mediaDevices.getUserMedia(constraints);
        } catch (err) {
          lastErr = err;
          const name = err instanceof DOMException ? err.name : '';
          // Stop retrying immediately if user explicitly denied permission or no device exists
          if (
            name === 'NotAllowedError' ||
            name === 'PermissionDeniedError' ||
            name === 'NotFoundError' ||
            name === 'DevicesNotFoundError'
          ) {
            throw err;
          }
        }
      }
      throw lastErr;
    },
    [],
  );

  const startStream = useCallback(
    async (requestedFacing: FacingMode, deviceId?: string) => {
      stopStream();
      setCameraError(null);
      setIsLoadingStream(true);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setPermissionState('unsupported');
        setCameraError(
          'Live browser video streaming is unavailable in this window. Use "Open Device Camera" below to snap a photo directly, or switch to Upload Image.',
        );
        setIsLoadingStream(false);
        return;
      }

      try {
        const stream = await acquireCameraStream(requestedFacing, deviceId);
        streamRef.current = stream;
        setPermissionState('granted');
        setCameraEnabled(true);

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          const settings = typeof videoTrack.getSettings === 'function' ? videoTrack.getSettings() : {};
          if (settings.deviceId) {
            setSelectedDeviceId(settings.deviceId);
          }
          if (typeof videoTrack.getCapabilities === 'function') {
            const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
            setTorchSupported(Boolean(caps.torch));
          }
        }

        await refreshVideoDevices();
      } catch (err) {
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setPermissionState('denied');
          setCameraError(
            'Camera permission was denied. Click the camera icon in your browser address bar to allow access, then tap Retry—or use Open Device Camera below.',
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setPermissionState('unsupported');
          setCameraError(
            'No camera device was detected. Connect a webcam, use Open Device Camera on mobile, or switch to Upload Image.',
          );
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          setCameraError(
            'Your camera is currently in use by another app or tab. Close it and click Retry Camera.',
          );
        } else {
          setCameraError(
            'Unable to start the live camera preview right now. You can retry or use Open Device Camera below.',
          );
        }
      } finally {
        setIsLoadingStream(false);
      }
    },
    [acquireCameraStream, refreshVideoDevices, stopStream],
  );

  // Check current camera permission state on mount without forcing an unexpected silent block
  useEffect(() => {
    let active = true;
    let statusRef: PermissionStatus | null = null;

    async function checkPermission() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (active) setPermissionState('unsupported');
        return;
      }

      if (navigator.permissions?.query) {
        try {
          const status = await navigator.permissions.query({ name: 'camera' as PermissionName });
          if (!active) return;
          statusRef = status;
          setPermissionState(status.state);
          if (status.state === 'granted') {
            setCameraEnabled(true);
            void startStream(facingMode);
          }
          status.onchange = () => {
            if (!active) return;
            setPermissionState(status.state);
          };
          return;
        } catch {
          // Permissions API query('camera') is unsupported on Safari/some browsers — show explicit Allow prompt button.
        }
      }

      if (active) {
        setPermissionState('prompt');
      }
    }

    void checkPermission();

    return () => {
      active = false;
      if (statusRef) statusRef.onchange = null;
      stopStream();
    };
    // Intentionally run permission probe once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Revoke preview URL on unmount / change
  useEffect(() => {
    return () => {
      if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    };
  }, [capturedUrl]);

  const handleRequestCamera = () => {
    setCameraEnabled(true);
    void startStream(facingMode, selectedDeviceId || undefined);
  };

  const handleTogglePower = () => {
    if (cameraEnabled) {
      setCameraEnabled(false);
      stopStream();
    } else {
      setCameraEnabled(true);
      void startStream(facingMode, selectedDeviceId || undefined);
    }
  };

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
    const nextFacing: FacingMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    setSelectedDeviceId('');
    if (cameraEnabled) {
      void startStream(nextFacing);
    }
  };

  const handleDeviceSelect = (deviceId: string) => {
    setSelectedDeviceId(deviceId);
    if (cameraEnabled) {
      void startStream(facingMode, deviceId);
    }
  };

  const handleNativeCaptureChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCaptureError(null);
    const check = validateImageFile(file, file.name || 'camera_capture.jpg');
    if (!check.valid) {
      setCaptureError(check.error || 'Unsupported captured image format.');
      return;
    }
    stopStream();
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedUrl(URL.createObjectURL(file));
    setCapturedFile(file);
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
    if (permissionState === 'granted') {
      setCameraEnabled(true);
      void startStream(facingMode, selectedDeviceId || undefined);
    }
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

  const showPermissionPrompt =
    !capturedUrl &&
    !cameraEnabled &&
    !cameraError &&
    (permissionState === 'checking' || permissionState === 'prompt' || permissionState === 'unsupported');

  const isLivePreviewVisible = !capturedUrl && cameraEnabled && !cameraError;

  return (
    <div className="overflow-hidden rounded-xl border border-[#E2E8E0] bg-white">
      {/* Hidden native device camera input fallback (works reliably on mobile & restricted iframes) */}
      <input
        ref={nativeCaptureRef}
        type="file"
        accept="image/jpeg,image/png,image/*"
        capture="environment"
        onChange={handleNativeCaptureChange}
        className="hidden"
        aria-label="Open device camera to take a produce photo"
      />

      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8E0] px-5 py-3.5">
        <div>
          <h3 className="font-display text-base font-semibold text-[#1F2937]">Live Camera Scanner</h3>
          <p className="text-xs text-[#526058]">
            {capturedUrl
              ? 'Review captured frame before sending to AI inspection'
              : permissionState === 'granted' && cameraEnabled
                ? `Position produce inside the green frame · ${facingMode === 'environment' ? 'Rear camera' : 'Front camera'}`
                : 'Grant browser camera access or open your device camera to scan produce'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!capturedUrl && devices.length > 1 && cameraEnabled && (
            <select
              value={selectedDeviceId}
              onChange={(e) => handleDeviceSelect(e.target.value)}
              aria-label="Select camera device"
              className="max-w-[160px] rounded-lg border border-[#E2E8E0] bg-white px-2.5 py-1.5 text-xs text-[#1F2937] outline-none focus:border-[#166534]"
            >
              {devices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label}
                </option>
              ))}
            </select>
          )}

          {!capturedUrl && permissionState === 'granted' && (
            <>
              <button
                type="button"
                onClick={handleTogglePower}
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
      <div className="relative min-h-[340px] w-full overflow-hidden bg-[#101A14] sm:aspect-[16/10]">
        {capturedUrl ? (
          <img
            src={capturedUrl}
            alt="Captured produce ready for AI freshness analysis"
            referrerPolicy="no-referrer"
            className="h-full w-full object-contain"
          />
        ) : showPermissionPrompt ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-6 py-8 text-center text-white">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#22C55E]/20 text-[#A3E635]">
              <Camera className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="max-w-md space-y-1.5">
              <p className="font-display text-lg font-semibold">
                {permissionState === 'unsupported'
                  ? 'Open your device camera'
                  : 'Allow camera access to scan produce'}
              </p>
              <p className="text-xs leading-relaxed text-emerald-100/80">
                {permissionState === 'unsupported'
                  ? 'Live video streaming is unavailable in this browser window, but you can launch your device camera directly to take and inspect a photo.'
                  : 'FreshVision AI uses your camera only while this scanner is open to capture a photo for freshness, Grad-CAM, and nutrition inspection.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {permissionState !== 'unsupported' && (
                <button
                  type="button"
                  onClick={handleRequestCamera}
                  disabled={permissionState === 'checking'}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#22C55E] px-5 py-2.5 text-xs font-semibold text-[#0F2417] transition-colors hover:bg-[#A3E635] disabled:opacity-60"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{permissionState === 'checking' ? 'Checking access...' : 'Allow Camera Access'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => nativeCaptureRef.current?.click()}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors ${
                  permissionState === 'unsupported'
                    ? 'bg-[#22C55E] text-[#0F2417] hover:bg-[#A3E635]'
                    : 'border border-white/25 text-white hover:bg-white/10'
                }`}
              >
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                <span>Open Device Camera</span>
              </button>
            </div>
          </div>
        ) : cameraError ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-white">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/20 text-red-300">
              <CameraOff className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="font-display text-base font-semibold">Camera access needed</p>
            <p className="max-w-md text-xs leading-relaxed text-slate-300">{cameraError}</p>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleRequestCamera}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#22C55E] px-4 py-2 text-xs font-semibold text-[#0F2417] transition-colors hover:bg-[#A3E635]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry Camera Permission</span>
              </button>
              <button
                type="button"
                onClick={() => nativeCaptureRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Device Camera</span>
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                <span>Use File Upload</span>
              </button>
            </div>
          </div>
        ) : !cameraEnabled ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-white">
            <CameraOff className="h-10 w-10 text-emerald-300/70" aria-hidden="true" />
            <p className="font-display text-base font-semibold">Camera is paused</p>
            <p className="max-w-sm text-xs text-slate-300">
              Click Turn On to resume the live video stream, or open your device camera directly.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleRequestCamera}
                className="mt-1 inline-flex items-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2 text-xs font-semibold text-[#0F2417] transition-colors hover:bg-[#A3E635]"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>Turn On Camera</span>
              </button>
              <button
                type="button"
                onClick={() => nativeCaptureRef.current?.click()}
                className="mt-1 inline-flex items-center gap-2 rounded-lg border border-white/25 px-4 py-2 text-xs font-medium text-white hover:bg-white/10"
              >
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                <span>Open Device Camera</span>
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
                <span className="text-xs text-emerald-100">Waiting for browser camera permission...</span>
              </div>
            )}
            {/* Green AI Scanning Frame Overlay */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 sm:p-10">
              <div className="fv-scan-track relative h-full w-full max-w-md rounded-xl border border-[#22C55E]/40">
                <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-xl border-l-4 border-t-4 border-[#A3E635]" />
                <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-xl border-r-4 border-t-4 border-[#A3E635]" />
                <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-xl border-b-4 border-l-4 border-[#A3E635]" />
                <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-xl border-b-4 border-r-4 border-[#A3E635]" />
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
              ? 'Ready to inspect freshness, quality score, Grad-CAM heatmap, and nutrition.'
              : isLivePreviewVisible
                ? 'Ensure good lighting and center one fruit or vegetable.'
                : 'No video leaves your device until you capture and submit a frame.'}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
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
            <>
              <button
                type="button"
                onClick={() => nativeCaptureRef.current?.click()}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D4DDD1] bg-white px-3.5 py-2 text-xs font-medium text-[#166534] transition-colors hover:bg-[#EDF2EA]"
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                Device Camera
              </button>
              <button
                type="button"
                onClick={handleCapture}
                disabled={!isLivePreviewVisible || isLoadingStream}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#166534] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#14532D] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                Capture Image
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
