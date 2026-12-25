import { useEffect, useRef, useState } from 'react';
import { Crop, Maximize2, RotateCcw, SkipForward, X, ZoomIn, ZoomOut } from 'lucide-react';

function canvasToFile(canvas, filenameBase = 'banner') {
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(new File([blob], `${filenameBase}.webp`, { type: 'image/webp' }));
          return;
        }
        canvas.toBlob(
          (jpgBlob) => {
            resolve(
              jpgBlob
                ? new File([jpgBlob], `${filenameBase}.jpg`, { type: 'image/jpeg' })
                : null
            );
          },
          'image/jpeg',
          0.9
        );
      },
      'image/webp',
      0.88
    );
  });
}

export function ImageCropModal({
  open,
  file,
  imageSrc,
  targetWidth = 1440,
  targetHeight = 520,
  maxSkipSize = 1500,
  title = 'Crop & Resize Image',
  onClose,
  onConfirm,
}) {
  const containerRef = useRef(null);
  const imgRef = useRef(null);
  const dragRef = useRef(null);

  const [objectUrl, setObjectUrl] = useState('');
  const [naturalSize, setNaturalSize] = useState({ w: 0, h: 0 });
  const [viewport, setViewport] = useState({ w: 560, h: Math.round((560 * targetHeight) / targetWidth) });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [processing, setProcessing] = useState(false);

  const effectiveSrc = objectUrl || imageSrc || '';
  const targetRatio = targetWidth / targetHeight;

  useEffect(() => {
    if (!open || !file) {
      setObjectUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [open, file]);

  useEffect(() => {
    if (!open) return;
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setNaturalSize({ w: 0, h: 0 });
  }, [open, file, imageSrc, targetWidth, targetHeight]);

  useEffect(() => {
    if (!open) return;
    const measure = () => {
      const box = containerRef.current;
      const fallbackW = Math.min(window.innerWidth - 56, 560);
      const innerW = box ? Math.max(160, box.clientWidth - 32) : fallbackW;
      const maxW = Math.min(600, innerW);
      const maxH = Math.min(340, Math.max(180, Math.round(window.innerHeight * 0.42)));
      let w = maxW;
      let h = w / targetRatio;
      if (h > maxH) {
        h = maxH;
        w = h * targetRatio;
      }
      setViewport({ w: Math.max(160, Math.round(w)), h: Math.max(110, Math.round(h)) });
    };
    measure();
    const raf = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
    };
  }, [open, targetRatio]);

  if (!open || !effectiveSrc) return null;

  const { w: natW, h: natH } = naturalSize;
  const loaded = natW > 0 && natH > 0;

  // Base cover scale so image always fills the crop viewport at zoom = 1
  const baseScale = loaded
    ? Math.max(viewport.w / natW, viewport.h / natH)
    : 1;
  const renderScale = baseScale * zoom;
  const renderW = natW * renderScale;
  const renderH = natH * renderScale;

  const clampOffset = (x, y, z = zoom) => {
    if (!loaded) return { x: 0, y: 0 };
    const rW = natW * baseScale * z;
    const rH = natH * baseScale * z;
    const maxX = Math.max(0, (rW - viewport.w) / 2);
    const maxY = Math.max(0, (rH - viewport.h) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    };
  };

  const handleZoomChange = (nextZoom) => {
    const z = Math.min(3, Math.max(1, Number(nextZoom) || 1));
    setZoom(z);
    setOffset((prev) => clampOffset(prev.x, prev.y, z));
  };

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const srcRatio = loaded ? natW / natH : targetRatio;
  const isLargerThanTarget = loaded && (natW > targetWidth || natH > targetHeight);
  const isRatioMismatch = loaded && Math.abs(srcRatio - targetRatio) / targetRatio > 0.06;

  const handleCropConfirm = async () => {
    const img = imgRef.current;
    if (!img || !loaded) return;
    setProcessing(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');

      // Map viewport rectangle back to source image coordinates
      const imgLeft = viewport.w / 2 - renderW / 2 + offset.x;
      const imgTop = viewport.h / 2 - renderH / 2 + offset.y;
      const sx = Math.max(0, (0 - imgLeft) / renderScale);
      const sy = Math.max(0, (0 - imgTop) / renderScale);
      const sw = Math.min(natW - sx, viewport.w / renderScale);
      const sh = Math.min(natH - sy, viewport.h / renderScale);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);

      const baseName = (file?.name || 'banner').replace(/\.[^.]+$/, '');
      const outFile = await canvasToFile(canvas, `${baseName}-${targetWidth}x${targetHeight}`);
      if (outFile) {
        onConfirm?.(outFile, { mode: 'cropped', width: targetWidth, height: targetHeight });
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleSkipCrop = async () => {
    const img = imgRef.current;
    if (!img || !loaded) {
      if (file) onConfirm?.(file, { mode: 'skipped', width: natW, height: natH });
      return;
    }

    const longest = Math.max(natW, natH);
    if (longest <= maxSkipSize && file) {
      onConfirm?.(file, { mode: 'skipped', width: natW, height: natH });
      return;
    }

    setProcessing(true);
    try {
      const scale = Math.min(1, maxSkipSize / longest);
      const outW = Math.max(1, Math.round(natW * scale));
      const outH = Math.max(1, Math.round(natH * scale));
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, outW, outH);

      const baseName = (file?.name || 'banner').replace(/\.[^.]+$/, '');
      const outFile = await canvasToFile(canvas, `${baseName}-max${maxSkipSize}`);
      if (outFile) {
        onConfirm?.(outFile, { mode: 'skipped-resized', width: outW, height: outH });
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/65 p-3 sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <Crop className="h-4 w-4 text-indigo-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">{title}</h3>
              <p className="text-[11px] text-slate-500">
                Target: <strong>{targetWidth} × {targetHeight} px</strong>
                {loaded && (
                  <>
                    {' '}· Original: <strong>{natW} × {natH} px</strong>
                  </>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close crop modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Size / Aspect Notice */}
        {(isLargerThanTarget || isRatioMismatch) && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-[11px] font-medium text-amber-900 sm:px-5">
            {isRatioMismatch
              ? `Image ratio differs from ${targetWidth}×${targetHeight}. Drag & zoom to crop cleanly, or click Skip Crop to keep full image (auto-resized max ${maxSkipSize}px).`
              : `Image is larger than ${targetWidth}×${targetHeight}. Crop to resize exactly, or Skip Crop to resize proportionally (max ${maxSkipSize}px).`}
          </div>
        )}

        {/* Crop Viewport */}
        <div ref={containerRef} className="flex flex-1 flex-col items-center justify-center bg-slate-900/95 p-4">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: viewport.w, height: viewport.h }}
            className="relative cursor-grab touch-none overflow-hidden rounded-lg border-2 border-white/80 bg-slate-800 shadow-lg active:cursor-grabbing"
          >
            <img
              ref={imgRef}
              src={effectiveSrc}
              alt="Crop preview"
              draggable={false}
              crossOrigin="anonymous"
              onLoad={(e) => {
                setNaturalSize({
                  w: e.currentTarget.naturalWidth,
                  h: e.currentTarget.naturalHeight,
                });
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              style={{
                width: renderW || '100%',
                height: renderH || '100%',
                left: loaded ? viewport.w / 2 - renderW / 2 + offset.x : 0,
                top: loaded ? viewport.h / 2 - renderH / 2 + offset.y : 0,
              }}
              className="pointer-events-none absolute max-w-none select-none"
            />

            {/* Rule-of-thirds overlay */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35">
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="border border-white/60" />
              ))}
            </div>
          </div>

          {/* Zoom Controls */}
          <div className="mt-4 flex w-full max-w-sm items-center gap-3 text-white">
            <ZoomOut className="h-4 w-4 shrink-0 text-slate-300" />
            <input
              type="range"
              min={1}
              max={3}
              step={0.02}
              value={zoom}
              onChange={(e) => handleZoomChange(e.target.value)}
              className="w-full accent-indigo-400"
            />
            <ZoomIn className="h-4 w-4 shrink-0 text-slate-300" />
            <span className="w-10 text-right font-mono text-[11px] text-slate-200">
              {zoom.toFixed(1)}×
            </span>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              title="Reset crop position"
              className="rounded-md bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-2 inline-flex items-center gap-1 text-[10.5px] text-slate-300">
            <Maximize2 className="h-3 w-3" /> Drag image inside the frame to adjust crop area
          </p>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-5">
          <button
            type="button"
            disabled={processing}
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >
            Cancel
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={processing || !loaded}
              onClick={handleSkipCrop}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Skip Crop (Max {maxSkipSize}px)
            </button>
            <button
              type="button"
              disabled={processing || !loaded}
              onClick={handleCropConfirm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-600 disabled:opacity-50"
            >
              <Crop className="h-3.5 w-3.5" />
              {processing ? 'Processing...' : `Crop & Resize (${targetWidth}×${targetHeight})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
