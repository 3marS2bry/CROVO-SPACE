import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  ExternalLink,
  FileImage,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { formatBytesAr } from '../../utils/studentToolsLogic';
import { loadPdfLib } from './pdfLoader';

type PageSizeMode = 'a4' | 'fit';

async function decodeImageDimensions(file: File): Promise<{
  width: number;
  height: number;
  bitmap?: ImageBitmap;
  img?: HTMLImageElement;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return {
      width: bitmap.width,
      height: bitmap.height,
      bitmap,
      cleanup: () => bitmap.close(),
    };
  }
  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`تعذرت قراءة ${file.name}`));
    };
    el.src = url;
  });
  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    img,
    cleanup: () => URL.revokeObjectURL(url),
  };
}

async function imageFileToJpegBytes(
  file: File
): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const decoded = await decodeImageDimensions(file);
  try {
    const maxSide = Math.max(decoded.width, decoded.height);
    // Fast-path: JPEG already under 2400px skips Canvas decode + re-encode completely
    if ((file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)) && maxSide <= 2400) {
      const raw = new Uint8Array(await file.arrayBuffer());
      return { bytes: raw, width: decoded.width, height: decoded.height };
    }

    const scale = Math.min(1, 2400 / maxSide);
    const w = Math.max(1, Math.round(decoded.width * scale));
    const h = Math.max(1, Math.round(decoded.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('تعذر تجهيز الصورة');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage((decoded.bitmap ?? decoded.img)!, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9)
    );
    canvas.width = 0;
    canvas.height = 0;
    if (!blob) throw new Error(`تعذر تحويل الصورة: ${file.name}`);
    return { bytes: new Uint8Array(await blob.arrayBuffer()), width: w, height: h };
  } finally {
    decoded.cleanup();
  }
}

export const ImageToPdfTool: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [pageMode, setPageMode] = useState<PageSizeMode>('a4');
  const [status, setStatus] = useState('');
  const [isError, setIsError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [output, setOutput] = useState<{ url: string; info: string } | null>(null);

  const outUrlRef = useRef<string | null>(null);

  const clearOutput = () => {
    if (outUrlRef.current) {
      URL.revokeObjectURL(outUrlRef.current);
      outUrlRef.current = null;
    }
    setOutput(null);
  };

  useEffect(() => {
    return () => {
      if (outUrlRef.current) URL.revokeObjectURL(outUrlRef.current);
    };
  }, []);

  const addImages = (incoming: FileList | null) => {
    if (!incoming) return;
    const imgs = Array.from(incoming).filter((f) => f.type.startsWith('image/'));
    if (imgs.length === 0) {
      setStatus('من فضلك اختر صورًا صالحة');
      setIsError(true);
      return;
    }
    clearOutput();
    setIsError(false);
    setFiles((prev) => {
      const next = [...prev, ...imgs];
      setStatus(`${next.length} صورة جاهزة للتحويل`);
      return next;
    });
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    clearOutput();
    setFiles((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const removeItem = (index: number) => {
    clearOutput();
    setFiles((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      setStatus(next.length ? `${next.length} صورة جاهزة` : '');
      return next;
    });
  };

  const handleConvert = async () => {
    if (files.length === 0 || isBusy) return;
    clearOutput();
    setIsError(false);
    setIsBusy(true);
    try {
      const PDFLib = await loadPdfLib();
      const doc = await PDFLib.PDFDocument.create();
      for (let i = 0; i < files.length; i++) {
        setStatus(`معالجة الصورة ${i + 1} من ${files.length}...`);
        const imgData = await imageFileToJpegBytes(files[i]);
        const embedded = await doc.embedJpg(imgData.bytes);
        if (pageMode === 'fit') {
          const page = doc.addPage([imgData.width, imgData.height]);
          page.drawImage(embedded, {
            x: 0,
            y: 0,
            width: imgData.width,
            height: imgData.height,
          });
        } else {
          const W = 595.28;
          const H = 841.89;
          const M = 24;
          const isLandscape = imgData.width > imgData.height;
          const pw = isLandscape ? H : W;
          const ph = isLandscape ? W : H;
          const page = doc.addPage([pw, ph]);
          const scale = Math.min((pw - 2 * M) / imgData.width, (ph - 2 * M) / imgData.height);
          const drawW = imgData.width * scale;
          const drawH = imgData.height * scale;
          page.drawImage(embedded, {
            x: (pw - drawW) / 2,
            y: (ph - drawH) / 2,
            width: drawW,
            height: drawH,
          });
        }
      }
      const bytes = await doc.save();
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      outUrlRef.current = url;
      setOutput({
        url,
        info: `${files.length} صورة · ${formatBytesAr(blob.size)}`,
      });
      setStatus('');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'حدث خطأ أثناء التحويل');
      setIsError(true);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="clay-card p-4 sm:p-6 space-y-4">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          addImages(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center gap-2 min-h-[145px] p-5 rounded-3xl clay-inset text-center cursor-pointer transition ${
          isDragging ? 'ring-2 ring-indigo-500 bg-indigo-50/40' : ''
        }`}
      >
        <input
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            addImages(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="w-12 h-12 rounded-2xl clay-purple-soft flex items-center justify-center">
          <Plus className="w-6 h-6" />
        </div>
        <div className="text-sm font-black font-ios text-slate-900">اضغط لاختيار الصور</div>
        <div className="text-xs font-ios text-slate-500">
          JPG أو PNG أو WebP · رتب الصور كما تفضل قبل التحويل
        </div>
      </label>

      {files.length > 0 && (
        <ul className="space-y-2">
          {files.map((file, idx) => (
            <li key={`${idx}-${file.name}`} className="clay-inset px-3 py-2 rounded-2xl flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg clay-purple-soft text-xs font-black font-mono flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <span className="flex-1 text-xs sm:text-sm font-bold font-ios text-slate-900 truncate">
                {file.name}
              </span>
              <span className="text-[11px] font-ios text-slate-500 shrink-0">
                {formatBytesAr(file.size)}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveItem(idx, -1)}
                  aria-label="تحريك لأعلى"
                  className="w-8 h-8 rounded-lg clay-btn flex items-center justify-center disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === files.length - 1}
                  onClick={() => moveItem(idx, 1)}
                  aria-label="تحريك لأسفل"
                  className="w-8 h-8 rounded-lg clay-btn flex items-center justify-center disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  aria-label="حذف"
                  className="w-8 h-8 rounded-lg clay-btn text-rose-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2">
        <div className="text-xs font-black font-ios text-slate-700">مقاس الصفحة</div>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ['a4', 'مقاس A4 قياسي'],
              ['fit', 'بحجم كل صورة'],
            ] as Array<[PageSizeMode, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPageMode(id)}
              className={`min-h-[44px] rounded-2xl px-3 text-xs sm:text-sm font-black font-ios cursor-pointer ${
                pageMode === id ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={files.length === 0 || isBusy}
          onClick={() => void handleConvert()}
          className="flex-1 min-h-[46px] clay-apple-blue rounded-2xl px-5 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
        >
          <FileImage className="w-4 h-4" />
          <span>{isBusy ? 'جاري التحويل...' : 'تحويل إلى PDF'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            clearOutput();
            setFiles([]);
            setStatus('');
            setIsError(false);
          }}
          className="min-h-[46px] px-4 rounded-2xl clay-btn text-xs sm:text-sm font-bold font-ios text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Trash2 className="w-4 h-4 text-rose-600" />
          <span>مسح</span>
        </button>
      </div>

      {status && (
        <p className={`text-center text-xs font-bold font-ios ${isError ? 'text-rose-600' : 'text-slate-600'}`}>
          {status}
        </p>
      )}

      {output && (
        <div className="clay-inset p-4 rounded-3xl text-center space-y-3">
          <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-black font-ios text-slate-900">تم إنشاء ملف PDF</h3>
            <p className="text-xs font-ios text-slate-600 mt-0.5">{output.info}</p>
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            <a
              href={output.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-[130px] min-h-[44px] clay-apple-blue rounded-2xl px-4 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-4 h-4" />
              <span>فتح الملف</span>
            </a>
            <a
              href={output.url}
              download="crovo-images.pdf"
              className="flex-1 min-w-[130px] min-h-[44px] clay-btn rounded-2xl px-4 text-xs sm:text-sm font-black font-ios text-indigo-700 inline-flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>تنزيل PDF</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
