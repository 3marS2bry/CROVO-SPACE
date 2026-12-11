import React, { useEffect, useRef, useState } from 'react';
import { Download, ExternalLink, Minimize2, Plus, Trash2 } from 'lucide-react';
import { formatBytesAr } from '../../utils/studentToolsLogic';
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

  const activeUrlsRef = useRef<string[]>([]);
  const mountedRef = useRef(true);

  const revokeActiveUrls = () => {
    activeUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    activeUrlsRef.current = [];
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      revokeActiveUrls();
    };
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
  };

  const handleClear = () => {
    revokeActiveUrls();
    setFiles([]);
    setResults([]);
    setTotals(null);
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

  return (
    <div className="clay-card p-3 sm:p-6 space-y-4">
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
              description="اختر صورة أو أكثر ثم اضغط «ضغط الصور» لمعاينة الحجم الجديد وتنزيله."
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
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`معاينة ${item.name}`}
                          className="w-10 h-10 rounded-xl clay-btn text-indigo-700 flex items-center justify-center"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <a
                          href={item.url}
                          download={item.name}
                          aria-label={`تنزيل ${item.name}`}
                          className="w-10 h-10 rounded-xl clay-apple-blue text-white flex items-center justify-center"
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
