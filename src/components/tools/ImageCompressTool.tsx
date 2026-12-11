import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crop as CropIcon,
  Download,
  ExternalLink,
  FlipHorizontal,
  FlipVertical,
  Minimize2,
  Plus,
  RefreshCcw,
  RotateCw,
  Sliders,
  Trash2,
} from 'lucide-react';
import {
  ImageCropRatio,
  clampImagePan,
  clampImageZoom,
  computeCropFrameBox,
  formatBytesAr,
} from '../../utils/studentToolsLogic';
import {
  ToolAlert,
  ToolConfirmDialog,
  ToolDropzone,
  ToolEmptyState,
} from './ToolShell';

interface CompressedImageItem {
  id: string;
  name: string;
  url?: string;
  beforeSize: number;
  afterSize: number;
  savedPct: number;
  error?: string;
}

interface ImageEditorEdits {
  zoom: number;
  pan: { x: number; y: number };
  rotation: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
  cropRatio: ImageCropRatio;
  brightness: number;
  contrast: number;
  saturation: number;
  grayscale: boolean;
}

const DEFAULT_EDITOR_EDITS: ImageEditorEdits = {
  zoom: 1,
  pan: { x: 0, y: 0 },
  rotation: 0,
  flipH: false,
  flipV: false,
  cropRatio: 'free',
  brightness: 100,
  contrast: 100,
  saturation: 100,
  grayscale: false,
};

const CROP_RATIOS: Array<{ id: ImageCropRatio; label: string }> = [
  { id: 'free', label: 'حر' },
  { id: '1:1', label: '1:1' },
  { id: '4:3', label: '4:3' },
  { id: '16:9', label: '16:9' },
  { id: '3:4', label: '3:4' },
];

function getFileKey(file: File): string {
  return `${file.name}::${file.size}::${file.lastModified}`;
}

async function decodeImageForCompress(file: File): Promise<{
  width: number;
  height: number;
  source: CanvasImageSource;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    const bmp = await createImageBitmap(file);
    return {
      width: bmp.width,
      height: bmp.height,
      source: bmp,
      cleanup: () => bmp.close(),
    };
  }
  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => {
      URL.revokeObjectURL(url);
      resolve(el);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`تعذرت قراءة: ${file.name}`));
    };
    el.src = url;
  });
  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    source: img,
    cleanup: () => {},
  };
}

export const ImageCompressTool: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'compress' | 'touchEditor'>('compress');
  const [files, setFiles] = useState<File[]>([]);
  const [quality, setQuality] = useState(80);
  const [maxDim, setMaxDim] = useState(1920);
  const [format, setFormat] = useState<'image/jpeg' | 'image/webp'>('image/jpeg');
  const [status, setStatus] = useState('');
  const [isError, setIsError] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [results, setResults] = useState<CompressedImageItem[]>([]);
  const [totals, setTotals] = useState<{ before: number; after: number; savedPct: number } | null>(null);

  // Touch Image Editor State (preserved per image across tab switches)
  const [editorFile, setEditorFile] = useState<File | null>(null);
  const [editorImgUrl, setEditorImgUrl] = useState<string | null>(null);
  const [editorNaturalSize, setEditorNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [editsByFileKey, setEditsByFileKey] = useState<Record<string, ImageEditorEdits>>({});
  const [editedResultUrl, setEditedResultUrl] = useState<string | null>(null);
  const [editedFileBlob, setEditedFileBlob] = useState<File | null>(null);
  const [editorStatus, setEditorStatus] = useState('');
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({ w: 360, h: 360 });

  const activeUrlsRef = useRef<string[]>([]);
  const editorUrlRef = useRef<string | null>(null);
  const editedOutUrlRef = useRef<string | null>(null);
  const mountedRef = useRef(true);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  // Multi-pointer map for smooth 1-finger pan + 2-finger pinch zoom
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const panAnchorRef = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null);
  const pinchAnchorRef = useRef<{
    startDist: number;
    startZoom: number;
    startMidX: number;
    startMidY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);

  const currentFileKey = editorFile ? getFileKey(editorFile) : '';
  const currentEdits: ImageEditorEdits = useMemo(
    () => (currentFileKey && editsByFileKey[currentFileKey]) || DEFAULT_EDITOR_EDITS,
    [currentFileKey, editsByFileKey]
  );

  const updateCurrentEdits = useCallback(
    (updater: (prev: ImageEditorEdits) => ImageEditorEdits) => {
      if (!currentFileKey) return;
      setEditsByFileKey((prevMap) => {
        const prevItem = prevMap[currentFileKey] || DEFAULT_EDITOR_EDITS;
        return {
          ...prevMap,
          [currentFileKey]: updater(prevItem),
        };
      });
    },
    [currentFileKey]
  );

  const revokeActiveUrls = () => {
    activeUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    activeUrlsRef.current = [];
  };

  const revokeEditorUrls = () => {
    if (editorUrlRef.current) {
      URL.revokeObjectURL(editorUrlRef.current);
      editorUrlRef.current = null;
    }
    if (editedOutUrlRef.current) {
      URL.revokeObjectURL(editedOutUrlRef.current);
      editedOutUrlRef.current = null;
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      revokeActiveUrls();
      revokeEditorUrls();
    };
  }, []);

  // Measure interactive touch viewport cleanly for responsive crop frame overlay
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const obs = new ResizeObserver(measure);
      obs.observe(el);
      return () => obs.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [activeTab, editorFile]);

  const loadEditorFile = useCallback((file: File) => {
    if (editorUrlRef.current) URL.revokeObjectURL(editorUrlRef.current);
    const u = URL.createObjectURL(file);
    editorUrlRef.current = u;
    setEditorFile(file);
    setEditorImgUrl(u);
    setEditedResultUrl(null);
    setEditedFileBlob(null);
    setEditorStatus('');
    const key = getFileKey(file);
    setEditsByFileKey((prev) => (prev[key] ? prev : { ...prev, [key]: { ...DEFAULT_EDITOR_EDITS } }));
  }, []);

  const addImageFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    const imgs = Array.from(incoming).filter((f) => f.type.startsWith('image/'));
    if (imgs.length === 0) {
      setStatus('اختر ملفات صور صالحة (JPG, PNG, WebP...)');
      setIsError(true);
      return;
    }
    setIsError(false);
    setFiles((prev) => {
      const next = [...prev, ...imgs];
      setStatus(`${next.length} صورة جاهزة للضغط`);
      return next;
    });

    if (!editorFile && imgs[0]) {
      loadEditorFile(imgs[0]);
    }
  };

  const handleClear = () => {
    revokeActiveUrls();
    revokeEditorUrls();
    setFiles([]);
    setResults([]);
    setTotals(null);
    setEditorFile(null);
    setEditorImgUrl(null);
    setEditedResultUrl(null);
    setEditedFileBlob(null);
    setEditsByFileKey({});
    setEditorStatus('');
    setStatus('');
    setIsError(false);
  };

  const handleCompress = async () => {
    if (files.length === 0 || isProcessing) return;
    revokeActiveUrls();
    setResults([]);
    setTotals(null);
    setIsError(false);
    setIsProcessing(true);

    const ext = format === 'image/webp' ? '.webp' : '.jpg';
    const q = quality / 100;
    const nextResults: CompressedImageItem[] = [];
    let totalBefore = 0;
    let totalAfter = 0;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { alpha: false });

    try {
      for (let i = 0; i < files.length; i++) {
        if (!mountedRef.current) return;
        const f = files[i];
        setStatus(`جاري الضغط... (${i + 1}/${files.length})`);
        try {
          if (!ctx) throw new Error('تعذر تهيئة Canvas في المتصفح');
          const img = await decodeImageForCompress(f);
          try {
            if (!mountedRef.current) return;
            let w = img.width;
            let h = img.height;
            if (maxDim > 0 && Math.max(w, h) > maxDim) {
              const s = maxDim / Math.max(w, h);
              w = Math.round(w * s);
              h = Math.round(h * s);
            }
            canvas.width = w;
            canvas.height = h;
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img.source, 0, 0, w, h);
          } finally {
            img.cleanup();
          }

          if (!mountedRef.current) return;
          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob((b) => resolve(b), format, q)
          );
          if (!mountedRef.current) return;
          if (!blob) throw new Error('صيغة غير مدعومة على هذا المتصفح');

          const outBlob = blob.size < f.size ? blob : f;
          totalBefore += f.size;
          totalAfter += outBlob.size;
          const outUrl = URL.createObjectURL(outBlob);
          activeUrlsRef.current.push(outUrl);
          const savedPct = Math.max(0, Math.round((1 - outBlob.size / f.size) * 100));
          nextResults.push({
            id: `${i}-${f.name}`,
            name: f.name.replace(/\.[^.]+$/, '') + ext,
            url: outUrl,
            beforeSize: f.size,
            afterSize: outBlob.size,
            savedPct,
          });
        } catch (err) {
          nextResults.push({
            id: `${i}-${f.name}`,
            name: f.name,
            beforeSize: f.size,
            afterSize: f.size,
            savedPct: 0,
            error: err instanceof Error ? err.message : 'حدث خطأ',
          });
        }
        if (i + 1 < files.length) {
          await new Promise((r) => window.setTimeout(r, 0));
        }
      }

      if (!mountedRef.current) {
        revokeActiveUrls();
        return;
      }

      setResults(nextResults);
      if (totalBefore > 0) {
        setTotals({
          before: totalBefore,
          after: totalAfter,
          savedPct: Math.max(0, Math.round((1 - totalAfter / totalBefore) * 100)),
        });
      }
      setStatus(`تمت معالجة ${files.length} صورة`);
    } finally {
      canvas.width = 0;
      canvas.height = 0;
      if (mountedRef.current) {
        setIsProcessing(false);
      }
    }
  };

  const cropBox = useMemo(
    () => computeCropFrameBox(viewportSize.w, viewportSize.h, currentEdits.cropRatio),
    [viewportSize.w, viewportSize.h, currentEdits.cropRatio]
  );

  // WYSIWYG crop + transform + filter Canvas export matching what user framed in the crop box
  const handleExportEditedImage = async () => {
    if (!editorFile) return;
    setEditorStatus('جاري قص ومعالجة الصورة بدقة كاملة...');
    try {
      const decoded = await decodeImageForCompress(editorFile);
      try {
        const natW = decoded.width;
        const natH = decoded.height;
        const isRot90 = currentEdits.rotation === 90 || currentEdits.rotation === 270;
        const fitScale = Math.min(viewportSize.w / natW, viewportSize.h / natH);
        const vpCenterX = viewportSize.w / 2;
        const vpCenterY = viewportSize.h / 2;
        const cropCenterX = cropBox.x + cropBox.width / 2;
        const cropCenterY = cropBox.y + cropBox.height / 2;

        // Upscale crop box proportionally to source image detail (capped cleanly at 2400px longest side)
        const baseScaleFactor = Math.max(1, 1 / Math.max(0.05, fitScale * currentEdits.zoom));
        let outW = Math.max(32, Math.round(cropBox.width * baseScaleFactor));
        let outH = Math.max(32, Math.round(cropBox.height * baseScaleFactor));
        const maxOutSide = Math.max(outW, outH);
        if (maxOutSide > 2400) {
          const shrink = 2400 / maxOutSide;
          outW = Math.round(outW * shrink);
          outH = Math.round(outH * shrink);
        }
        const exportScale = outW / cropBox.width;

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('تعذر تهيئة Canvas للتصدير');

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, outW, outH);

        const imgCenterInVpX = vpCenterX + currentEdits.pan.x;
        const imgCenterInVpY = vpCenterY + currentEdits.pan.y;
        const offsetInCropX = (imgCenterInVpX - cropCenterX) * exportScale;
        const offsetInCropY = (imgCenterInVpY - cropCenterY) * exportScale;

        ctx.save();
        ctx.translate(outW / 2 + offsetInCropX, outH / 2 + offsetInCropY);
        ctx.rotate((currentEdits.rotation * Math.PI) / 180);
        ctx.scale(currentEdits.flipH ? -1 : 1, currentEdits.flipV ? -1 : 1);
        ctx.filter = `brightness(${currentEdits.brightness}%) contrast(${currentEdits.contrast}%) saturate(${currentEdits.saturation}%) ${
          currentEdits.grayscale ? 'grayscale(100%)' : ''
        }`;

        const drawW = natW * fitScale * currentEdits.zoom * exportScale;
        const drawH = natH * fitScale * currentEdits.zoom * exportScale;
        ctx.drawImage(decoded.source, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();

        const blob = await new Promise<Blob | null>((res) => canvas.toBlob((b) => res(b), 'image/jpeg', 0.92));
        canvas.width = 0;
        canvas.height = 0;
        if (!blob) throw new Error('تعذر إنشاء الصورة النهائية');

        if (editedOutUrlRef.current) URL.revokeObjectURL(editedOutUrlRef.current);
        const outU = URL.createObjectURL(blob);
        editedOutUrlRef.current = outU;
        const cleanName = editorFile.name.replace(/\.[^.]+$/, '') + '_edited.jpg';
        const outFile = new File([blob], cleanName, { type: 'image/jpeg' });
        setEditedResultUrl(outU);
        setEditedFileBlob(outFile);
        setEditorStatus(
          `تم القص والتصدير (${isRot90 ? `${outH}×${outW}` : `${outW}×${outH}`} بكسل · ${formatBytesAr(blob.size)})`
        );
      } finally {
        decoded.cleanup();
      }
    } catch (err) {
      setEditorStatus(err instanceof Error ? err.message : 'تعذر تصدير الصورة المعدلة');
    }
  };

  // Pointer Events handler for both 1-finger drag and 2-finger pinch zoom
  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const pts = Array.from(pointersRef.current.values());
    if (pts.length === 1) {
      pinchAnchorRef.current = null;
      panAnchorRef.current = {
        startX: pts[0].x,
        startY: pts[0].y,
        panX: currentEdits.pan.x,
        panY: currentEdits.pan.y,
      };
    } else if (pts.length >= 2) {
      panAnchorRef.current = null;
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchAnchorRef.current = {
        startDist: Math.max(10, dist),
        startZoom: currentEdits.zoom,
        startMidX: (pts[0].x + pts[1].x) / 2,
        startMidY: (pts[0].y + pts[1].y) / 2,
        startPanX: currentEdits.pan.x,
        startPanY: currentEdits.pan.y,
      };
    }
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = Array.from(pointersRef.current.values());

    if (pts.length >= 2 && pinchAnchorRef.current) {
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const anchor = pinchAnchorRef.current;
      const nextZoom = clampImageZoom(anchor.startZoom * (dist / anchor.startDist));
      const nextPan = clampImagePan(
        anchor.startPanX + (midX - anchor.startMidX),
        anchor.startPanY + (midY - anchor.startMidY)
      );
      updateCurrentEdits((prev) => ({ ...prev, zoom: nextZoom, pan: nextPan }));
    } else if (pts.length === 1 && panAnchorRef.current) {
      const anchor = panAnchorRef.current;
      const nextPan = clampImagePan(
        anchor.panX + (pts[0].x - anchor.startX),
        anchor.panY + (pts[0].y - anchor.startY)
      );
      updateCurrentEdits((prev) => ({ ...prev, pan: nextPan }));
    }
  };

  const handleViewportPointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    const pts = Array.from(pointersRef.current.values());
    if (pts.length === 1) {
      pinchAnchorRef.current = null;
      panAnchorRef.current = {
        startX: pts[0].x,
        startY: pts[0].y,
        panX: currentEdits.pan.x,
        panY: currentEdits.pan.y,
      };
    } else if (pts.length === 0) {
      pinchAnchorRef.current = null;
      panAnchorRef.current = null;
    }
  };

  return (
    <div className="clay-card p-3 sm:p-6 space-y-4">
      {/* Sub-tabs header */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/80 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('compress')}
          className={`min-h-[44px] px-4 rounded-2xl text-xs sm:text-sm font-black font-ios inline-flex items-center gap-2 cursor-pointer ${
            activeTab === 'compress' ? 'clay-apple-blue text-white' : 'clay-btn text-slate-700'
          }`}
        >
          <Minimize2 className="w-4 h-4 shrink-0" />
          <span>ضغط جماعي ({files.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('touchEditor')}
          className={`min-h-[44px] px-4 rounded-2xl text-xs sm:text-sm font-black font-ios inline-flex items-center gap-2 cursor-pointer ${
            activeTab === 'touchEditor' ? 'clay-apple-blue text-white' : 'clay-btn text-slate-700'
          }`}
        >
          <Sliders className="w-4 h-4 shrink-0" />
          <span>محرر الصور اللمسي</span>
        </button>
      </div>

      {activeTab === 'compress' ? (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-4 items-start">
          <div className="space-y-4 min-w-0">
            <ToolDropzone
              accept="image/*"
              multiple
              title="اضغط لاختيار الصور أو اسحبها هنا"
              subtitle="يمكنك اختيار أكثر من صورة لضغطها دفعة واحدة"
              icon={<Plus className="w-5 h-5" />}
              disabled={isProcessing}
              onFiles={addImageFiles}
            />

            <div className="space-y-2.5">
              <div className="text-xs font-black font-ios text-slate-700">إعدادات الضغط</div>

              <div className="clay-inset px-3.5 py-3 rounded-2xl flex items-center gap-3">
                <label className="text-xs font-bold font-ios text-slate-600 whitespace-nowrap">
                  الجودة
                </label>
                <input
                  type="range"
                  min={10}
                  max={95}
                  value={quality}
                  dir="ltr"
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="flex-1 min-w-0 accent-indigo-600"
                />
                <span className="font-mono text-xs font-black text-indigo-700 w-10 text-center shrink-0">
                  {quality}%
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="clay-inset px-3.5 py-2.5 min-h-[46px] rounded-2xl flex items-center justify-between gap-2">
                  <label className="text-xs font-bold font-ios text-slate-600 whitespace-nowrap">
                    أقصى أبعاد
                  </label>
                  <select
                    value={maxDim}
                    onChange={(e) => setMaxDim(Number(e.target.value))}
                    className="bg-transparent text-xs sm:text-sm font-bold font-ios text-slate-900 outline-none min-w-0"
                  >
                    <option value={0}>بدون تصغير</option>
                    <option value={2560}>2560 بكسل</option>
                    <option value={1920}>1920 بكسل (موصى به)</option>
                    <option value={1280}>1280 بكسل</option>
                    <option value={1024}>1024 بكسل</option>
                  </select>
                </div>

                <div className="clay-inset px-3.5 py-2.5 min-h-[46px] rounded-2xl flex items-center justify-between gap-2">
                  <label className="text-xs font-bold font-ios text-slate-600 whitespace-nowrap">
                    الصيغة
                  </label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as 'image/jpeg' | 'image/webp')}
                    className="bg-transparent text-xs sm:text-sm font-bold font-ios text-slate-900 outline-none min-w-0"
                  >
                    <option value="image/jpeg">JPG</option>
                    <option value="image/webp">WebP</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={files.length === 0 || isProcessing}
                onClick={() => void handleCompress()}
                className="flex-1 min-w-[160px] min-h-[46px] clay-apple-blue rounded-2xl px-5 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
              >
                <Minimize2 className="w-4 h-4 shrink-0" />
                <span>{isProcessing ? 'جاري الضغط...' : 'ضغط الصور'}</span>
              </button>

              <button
                type="button"
                disabled={files.length === 0 || isProcessing}
                onClick={() => setConfirmClearOpen(true)}
                className="min-h-[46px] px-4 rounded-2xl clay-btn text-xs sm:text-sm font-bold font-ios text-slate-700 inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
              >
                <Trash2 className="w-4 h-4 text-rose-600 shrink-0" />
                <span>مسح الكل</span>
              </button>
            </div>

            {status && <ToolAlert tone={isError ? 'error' : 'info'}>{status}</ToolAlert>}
          </div>

          <div className="space-y-3 min-w-0">
            {!totals ? (
              <ToolEmptyState
                icon={<Minimize2 className="w-5 h-5" />}
                title="النتائج ستظهر هنا"
                description="اختر صورة أو أكثر ثم اضغط «ضغط الصور» لمعاينة الحجم الجديد وتنزيله، أو افتح «محرر الصور اللمسي» للقص والتعديل."
              />
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-center">
                  <div className="clay-inset p-2.5 sm:p-3 rounded-2xl min-w-0">
                    <div className="text-[11px] sm:text-sm font-black font-ios text-slate-900 tabular-nums truncate">
                      {formatBytesAr(totals.before)}
                    </div>
                    <div className="text-[10px] sm:text-[11px] font-ios text-slate-500">الأصلي</div>
                  </div>
                  <div className="clay-inset p-2.5 sm:p-3 rounded-2xl min-w-0">
                    <div className="text-[11px] sm:text-sm font-black font-ios text-slate-900 tabular-nums truncate">
                      {formatBytesAr(totals.after)}
                    </div>
                    <div className="text-[10px] sm:text-[11px] font-ios text-slate-500">الجديد</div>
                  </div>
                  <div className="clay-inset p-2.5 sm:p-3 rounded-2xl min-w-0">
                    <div className="text-[11px] sm:text-sm font-black font-ios text-emerald-700 tabular-nums">
                      {totals.savedPct}%
                    </div>
                    <div className="text-[10px] sm:text-[11px] font-ios text-slate-500">التوفير</div>
                  </div>
                </div>

                <ul className="space-y-2 max-h-96 overflow-y-auto pr-0.5">
                  {results.map((item) => (
                    <li
                      key={item.id}
                      className="clay-inset p-2.5 sm:p-3 rounded-2xl flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {item.url && (
                          <img
                            src={item.url}
                            alt={item.name}
                            className="w-11 h-11 rounded-xl object-cover bg-white shrink-0"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm font-bold font-ios text-slate-900 truncate">
                            {item.name}
                          </div>
                          {item.error ? (
                            <div className="text-xs font-bold text-rose-600">{item.error}</div>
                          ) : (
                            <div className="text-[11px] sm:text-xs font-ios text-slate-500">
                              {formatBytesAr(item.beforeSize)} → {formatBytesAr(item.afterSize)}{' '}
                              <b className="text-emerald-700">-{item.savedPct}%</b>
                            </div>
                          )}
                        </div>
                      </div>
                      {item.url && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (!item.url) return;
                              void fetch(item.url)
                                .then((res) => res.blob())
                                .then((blob) => {
                                  loadEditorFile(
                                    new File([blob], item.name, { type: blob.type || 'image/jpeg' })
                                  );
                                  setActiveTab('touchEditor');
                                });
                            }}
                            aria-label={`تحرير ${item.name}`}
                            className="min-w-[40px] min-h-[40px] w-10 h-10 rounded-xl clay-btn text-indigo-700 flex items-center justify-center cursor-pointer"
                          >
                            <Sliders className="w-4 h-4" />
                          </button>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`معاينة ${item.name}`}
                            className="min-w-[40px] min-h-[40px] w-10 h-10 rounded-xl clay-btn text-slate-700 flex items-center justify-center"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                          <a
                            href={item.url}
                            download={item.name}
                            aria-label={`تنزيل ${item.name}`}
                            className="min-w-[40px] min-h-[40px] w-10 h-10 rounded-xl clay-apple-blue text-white flex items-center justify-center"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {!editorFile ? (
            <div className="space-y-3">
              <ToolDropzone
                accept="image/*"
                multiple={false}
                title="اختر صورة لبدء التحرير اللمسي"
                subtitle="تحريك بإصبع واحد وتكبير بإصبعين، قص بنسب متعددة، تدوير وقلب، وفلاتر فورية"
                icon={<Sliders className="w-5 h-5" />}
                onFiles={(list) => {
                  if (list?.[0]) loadEditorFile(list[0]);
                }}
              />
              {files.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  <div className="text-xs font-bold text-slate-600 w-full">أو اختر من الصور المرفوعة مسبقًا:</div>
                  {files.map((f, i) => (
                    <button
                      key={`${getFileKey(f)}-${i}`}
                      type="button"
                      onClick={() => loadEditorFile(f)}
                      className="min-h-[40px] clay-btn px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-700 cursor-pointer truncate max-w-[200px]"
                    >
                      {f.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-start">
              {/* Interactive Multi-Touch Viewport with Rule-of-Thirds Crop Box */}
              <div className="space-y-2.5 min-w-0">
                <div
                  ref={viewportRef}
                  style={{ touchAction: 'none' }}
                  onPointerDown={handleViewportPointerDown}
                  onPointerMove={handleViewportPointerMove}
                  onPointerUp={handleViewportPointerUpOrCancel}
                  onPointerCancel={handleViewportPointerUpOrCancel}
                  onWheel={(e) => {
                    e.preventDefault();
                    const factor = e.deltaY < 0 ? 1.12 : 0.89;
                    updateCurrentEdits((prev) => ({ ...prev, zoom: clampImageZoom(prev.zoom * factor) }));
                  }}
                  className="clay-inset rounded-3xl h-[340px] sm:h-[440px] relative overflow-hidden select-none bg-slate-900/90 flex items-center justify-center cursor-grab active:cursor-grabbing"
                >
                  {editorImgUrl && (
                    <img
                      src={editorImgUrl}
                      alt={editorFile.name}
                      onLoad={(e) => {
                        setEditorNaturalSize({
                          w: e.currentTarget.naturalWidth,
                          h: e.currentTarget.naturalHeight,
                        });
                      }}
                      draggable={false}
                      className="max-w-full max-h-full object-contain pointer-events-none select-none will-change-transform"
                      style={{
                        transform: `translate3d(${currentEdits.pan.x}px, ${currentEdits.pan.y}px, 0) scale(${currentEdits.zoom}) rotate(${currentEdits.rotation}deg) scaleX(${currentEdits.flipH ? -1 : 1}) scaleY(${currentEdits.flipV ? -1 : 1})`,
                        filter: `brightness(${currentEdits.brightness}%) contrast(${currentEdits.contrast}%) saturate(${currentEdits.saturation}%) ${
                          currentEdits.grayscale ? 'grayscale(100%)' : ''
                        }`,
                      }}
                    />
                  )}

                  {/* Crop Frame Overlay */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute border-2 border-white rounded-lg shadow-[0_0_0_2000px_rgba(15,23,42,0.52)] transition-all duration-150"
                    style={{
                      left: `${cropBox.x}px`,
                      top: `${cropBox.y}px`,
                      width: `${cropBox.width}px`,
                      height: `${cropBox.height}px`,
                    }}
                  >
                    <span className="absolute inset-x-0 top-1/3 h-px bg-white/30" />
                    <span className="absolute inset-x-0 top-2/3 h-px bg-white/30" />
                    <span className="absolute inset-y-0 left-1/3 w-px bg-white/30" />
                    <span className="absolute inset-y-0 left-2/3 w-px bg-white/30" />
                  </div>

                  {/* Floating Viewport Zoom & Reset Bar */}
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 bg-white/95 backdrop-blur-md p-1.5 rounded-2xl shadow-lg"
                  >
                    <div className="flex items-center gap-1" dir="ltr">
                      <button
                        type="button"
                        aria-label="تصغير الصورة"
                        onClick={() =>
                          updateCurrentEdits((prev) => ({
                            ...prev,
                            zoom: clampImageZoom(prev.zoom / 1.15),
                          }))
                        }
                        className="min-w-[40px] min-h-[40px] rounded-xl clay-btn text-sm font-black text-slate-800 flex items-center justify-center cursor-pointer"
                      >
                        −
                      </button>
                      <span className="font-mono text-xs font-bold text-indigo-700 w-12 text-center tabular-nums">
                        {Math.round(currentEdits.zoom * 100)}%
                      </span>
                      <button
                        type="button"
                        aria-label="تكبير الصورة"
                        onClick={() =>
                          updateCurrentEdits((prev) => ({
                            ...prev,
                            zoom: clampImageZoom(prev.zoom * 1.15),
                          }))
                        }
                        className="min-w-[40px] min-h-[40px] rounded-xl clay-btn text-sm font-black text-slate-800 flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateCurrentEdits(() => ({
                          ...DEFAULT_EDITOR_EDITS,
                        }))
                      }
                      className="min-h-[40px] px-3 rounded-xl clay-btn text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCcw className="w-3.5 h-3.5" />
                      <span>إعادة ضبط</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-ios text-slate-500 px-1">
                  <span>اسحب بإصبع للتحريك داخل الإطار، وبإصبعين للتكبير والتصغير.</span>
                  {editorNaturalSize.w > 0 && (
                    <span className="font-mono">
                      {editorNaturalSize.w}×{editorNaturalSize.h}
                    </span>
                  )}
                </div>
              </div>

              {/* Sidebar Controls */}
              <div className="space-y-3 min-w-0">
                <div className="clay-card p-3.5 rounded-2xl space-y-2.5">
                  <div className="text-xs font-black font-ios text-slate-900 flex items-center gap-1.5">
                    <CropIcon className="w-4 h-4 text-indigo-600" />
                    <span>نسبة القص</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CROP_RATIOS.map((r) => {
                      const active = currentEdits.cropRatio === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() =>
                            updateCurrentEdits((prev) => ({ ...prev, cropRatio: r.id }))
                          }
                          className={`min-h-[40px] px-3 rounded-xl text-xs font-bold font-mono cursor-pointer ${
                            active ? 'clay-apple-blue text-white' : 'clay-btn text-slate-700'
                          }`}
                        >
                          {r.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="clay-card p-3.5 rounded-2xl space-y-2.5">
                  <div className="text-xs font-black font-ios text-slate-900">التدوير والقلب</div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateCurrentEdits((prev) => ({
                          ...prev,
                          rotation: ((prev.rotation + 90) % 360) as 0 | 90 | 180 | 270,
                        }))
                      }
                      className="min-h-[44px] rounded-xl clay-btn text-xs font-bold text-indigo-700 inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <RotateCw className="w-4 h-4" />
                      <span>90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateCurrentEdits((prev) => ({ ...prev, flipH: !prev.flipH }))
                      }
                      className={`min-h-[44px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                        currentEdits.flipH ? 'clay-apple-blue text-white' : 'clay-btn text-slate-700'
                      }`}
                    >
                      <FlipHorizontal className="w-4 h-4" />
                      <span>أفقي</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateCurrentEdits((prev) => ({ ...prev, flipV: !prev.flipV }))
                      }
                      className={`min-h-[44px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                        currentEdits.flipV ? 'clay-apple-blue text-white' : 'clay-btn text-slate-700'
                      }`}
                    >
                      <FlipVertical className="w-4 h-4" />
                      <span>رأسي</span>
                    </button>
                  </div>
                </div>

                <div className="clay-card p-3.5 rounded-2xl space-y-2.5">
                  <div className="text-xs font-black font-ios text-slate-900">الفلاتر والألوان</div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-[11px] font-bold text-slate-600">
                      <span>السطوع</span>
                      <span className="font-mono text-indigo-700">{currentEdits.brightness}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={150}
                      value={currentEdits.brightness}
                      onChange={(e) =>
                        updateCurrentEdits((prev) => ({
                          ...prev,
                          brightness: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-indigo-600"
                    />

                    <div className="flex justify-between text-[11px] font-bold text-slate-600 pt-1">
                      <span>التباين</span>
                      <span className="font-mono text-indigo-700">{currentEdits.contrast}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={150}
                      value={currentEdits.contrast}
                      onChange={(e) =>
                        updateCurrentEdits((prev) => ({
                          ...prev,
                          contrast: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-indigo-600"
                    />

                    <div className="flex justify-between text-[11px] font-bold text-slate-600 pt-1">
                      <span>الإشباع اللوني</span>
                      <span className="font-mono text-indigo-700">{currentEdits.saturation}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={200}
                      value={currentEdits.saturation}
                      onChange={(e) =>
                        updateCurrentEdits((prev) => ({
                          ...prev,
                          saturation: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-indigo-600"
                    />

                    <label className="flex items-center gap-2 pt-2 min-h-[40px] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={currentEdits.grayscale}
                        onChange={(e) =>
                          updateCurrentEdits((prev) => ({
                            ...prev,
                            grayscale: e.target.checked,
                          }))
                        }
                        className="rounded accent-indigo-600 w-4 h-4"
                      />
                      <span className="text-xs font-bold text-slate-700">تدرج رمادي (أبيض وأسود)</span>
                    </label>
                  </div>
                </div>

                {editorStatus && <ToolAlert tone="info">{editorStatus}</ToolAlert>}

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => void handleExportEditedImage()}
                    className="w-full min-h-[46px] clay-apple-blue rounded-2xl text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>تطبيق القص والتصدير</span>
                  </button>

                  {editedResultUrl && editedFileBlob && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <a
                        href={editedResultUrl}
                        download={editedFileBlob.name}
                        className="min-h-[44px] clay-purple-soft rounded-2xl text-xs font-black font-ios inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>تنزيل الصورة</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setFiles((prev) => [...prev, editedFileBlob]);
                          setStatus(`تمت إضافة ${editedFileBlob.name} لقائمة الضغط الجماعي.`);
                          setActiveTab('compress');
                        }}
                        className="min-h-[44px] clay-btn text-emerald-700 rounded-2xl text-xs font-black font-ios inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>إضافة للضغط</span>
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setEditorFile(null)}
                    className="w-full min-h-[42px] clay-btn rounded-2xl text-xs font-bold text-slate-600 cursor-pointer"
                  >
                    اختيار صورة أخرى
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <ToolConfirmDialog
        open={confirmClearOpen}
        title="مسح جميع الصور والنتائج؟"
        description="سيتم تفريغ القائمة الحالية ونتائج الضغط."
        confirmLabel="نعم، امسح"
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          setConfirmClearOpen(false);
          handleClear();
        }}
      />
    </div>
  );
};
