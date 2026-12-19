import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, RefreshCw, Trash2, Upload, VideoOff, X } from 'lucide-react';
import { AlertBanner } from '../common/UiPrimitives';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function ProblemPhotoCapture({
  images = [],
  onImagesChange,
  description = '',
  onDescriptionChange,
}) {
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedPreview, setCapturedPreview] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    setCameraError('');
    setCapturedPreview(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Camera capture is not supported in this browser/context. Please upload an image from your device instead.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch (err) {
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission was denied. Enable camera access in your browser settings or upload an existing photo.'
        );
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        setCameraError('No camera device was found on this device. You can upload an image file instead.');
      } else {
        setCameraError('Unable to start camera stream. Please upload a photo from your device.');
      }
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const previewUrl = URL.createObjectURL(blob);
        const file = new File([blob], `camera-capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
        setCapturedPreview({ file, previewUrl, sourceType: 'camera' });
        stopCamera();
      },
      'image/jpeg',
      0.9
    );
  };

  const confirmCapturedPhoto = () => {
    if (!capturedPreview) return;
    onImagesChange([...images, capturedPreview]);
    setCapturedPreview(null);
  };

  const retakePhoto = () => {
    if (capturedPreview?.previewUrl) {
      URL.revokeObjectURL(capturedPreview.previewUrl);
    }
    setCapturedPreview(null);
    startCamera();
  };

  const handleFileUpload = (e) => {
    setUploadError('');
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;

    const validItems = [];
    for (const file of selected) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setUploadError(`Unsupported file type (${file.name}). Use JPG, PNG, or WebP images.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setUploadError(`${file.name} exceeds the 5 MB limit.`);
        continue;
      }
      validItems.push({
        file,
        previewUrl: URL.createObjectURL(file),
        sourceType: 'upload',
      });
    }

    if (validItems.length > 0) {
      onImagesChange([...images, ...validItems].slice(0, 4));
    }
    e.target.value = '';
  };

  const removeImage = (index) => {
    const next = [...images];
    const [removed] = next.splice(index, 1);
    if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
    onImagesChange(next);
  };

  const latestPreview = capturedPreview?.previewUrl || images[images.length - 1]?.previewUrl || null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Form & Upload Controls */}
      <div className="lg:col-span-7 space-y-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-charcoal">Describe Your Problem</h2>
          <p className="mt-1 text-sm text-warm-muted">
            Add clear details and take or upload a photo so your assigned professional understands the issue before
            arriving.
          </p>
        </div>

        {cameraError && <AlertBanner type="warning" title="Camera unavailable" message={cameraError} onClose={() => setCameraError('')} />}
        {uploadError && <AlertBanner type="error" title="Upload error" message={uploadError} onClose={() => setUploadError('')} />}

        {/* Dashed Capture / Upload Dropzone */}
        <div className="rounded-3xl border-2 border-dashed border-sand bg-ivory/80 p-6 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-peach/45 text-terracotta-bright">
            <Camera className="h-6 w-6" />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={startCamera} className="ss-btn-olive py-2.5 px-5 text-xs sm:text-sm">
              <Camera className="h-4 w-4" />
              Take a Photo
            </button>

            <span className="text-xs font-medium text-warm-muted">or</span>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="ss-btn-cream py-2.5 px-5 text-xs sm:text-sm"
            >
              <Upload className="h-4 w-4" />
              Upload from Device
            </button>
          </div>

          <p className="text-[11px] text-warm-muted">
            Up to 4 images (JPG, PNG, WebP · max 5 MB each). Stored privately for your assigned professional.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>

        {/* Thumbnails */}
        {images.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-warm-muted mb-2">Attached Problem Photos ({images.length}/4)</p>
            <div className="flex flex-wrap gap-3">
              {images.map((img, idx) => (
                <div key={img.previewUrl} className="relative group rounded-2xl overflow-hidden border border-sand bg-cream h-20 w-28 shadow-warm-sm">
                  <img src={img.previewUrl} alt={`Problem preview ${idx + 1}`} className="h-full w-full object-cover" />
                  <span className="absolute bottom-1 left-1 rounded-full bg-charcoal/75 px-2 py-0.5 text-[10px] text-white">
                    {img.sourceType === 'camera' ? 'Camera' : 'Upload'}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-charcoal/80 text-white hover:bg-terracotta-bright"
                    aria-label="Remove photo"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Problem Description */}
        <div>
          <label htmlFor="problem-desc" className="block text-xs font-semibold text-warm-muted mb-1.5">
            Problem Description
          </label>
          <textarea
            id="problem-desc"
            rows={4}
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="E.g. Water leakage from kitchen sink pipe joint when tap is turned on..."
            className="ss-input"
            required
          />
        </div>
      </div>

      {/* Right Interactive Phone Viewfinder */}
      <div className="lg:col-span-5 flex justify-center">
        <div className="w-full max-w-[300px] rounded-[2.6rem] border-[7px] border-charcoal bg-charcoal p-2.5 shadow-warm-lg">
          <div className="mx-auto mb-2 h-4 w-24 rounded-full bg-black/60" />

          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[1.8rem] bg-[#1D1B18] flex items-center justify-center">
            {cameraActive ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover"
              />
            ) : latestPreview ? (
              <img src={latestPreview} alt="Selected problem" className="h-full w-full object-cover" />
            ) : (
              <div className="px-6 text-center space-y-2 text-ivory/70">
                <VideoOff className="h-9 w-9 mx-auto text-peach/80" />
                <p className="text-xs font-semibold text-ivory">Camera Viewfinder Ready</p>
                <p className="text-[11px] leading-relaxed text-ivory/65">
                  Click &ldquo;Take a Photo&rdquo; to request camera permission, or upload an image from your device.
                </p>
              </div>
            )}
          </div>

          {/* Camera Shutter Controls */}
          <div className="mt-3 px-2 pb-1 flex items-center justify-between gap-2 text-white">
            {cameraActive ? (
              <>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                  aria-label="Cancel camera"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={captureFrame}
                  className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-white/60 bg-white hover:scale-105 transition"
                  aria-label="Capture photo"
                >
                  <span className="h-10 w-10 rounded-full bg-terracotta-bright" />
                </button>
                <div className="w-10" />
              </>
            ) : capturedPreview ? (
              <>
                <button
                  type="button"
                  onClick={retakePhoto}
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-2 text-xs font-semibold hover:bg-white/25"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retake
                </button>
                <button
                  type="button"
                  onClick={confirmCapturedPhoto}
                  className="inline-flex items-center gap-1 rounded-full bg-olive px-4 py-2 text-xs font-semibold text-ivory hover:bg-sage"
                >
                  <Check className="h-3.5 w-3.5" />
                  Use Photo
                </button>
              </>
            ) : (
              <div className="w-full text-center text-[11px] text-ivory/60 py-1.5">
                {images.length > 0 ? 'Photo attached to booking' : 'Photo · Preview'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
