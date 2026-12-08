import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Minimize2,
  Plus,
} from 'lucide-react';
import { formatBytesAr } from '../../utils/studentToolsLogic';
import { loadPdfJs, loadPdfLib } from './pdfLoader';

interface PresetOption {
  id: 'strong' | 'balanced' | 'high';
  label: string;
  sub: string;
  dpi: number;
  quality: number;
}

const PRESETS: PresetOption[] = [
  { id: 'strong', label: 'قوي', sub: 'أصغر حجم', dpi: 100, quality: 0.5 },
  { id: 'balanced', label: 'متوازن', sub: 'موصى به', dpi: 150, quality: 0.72 },
  { id: 'high', label: 'جودة عالية', sub: 'حجم أكبر', dpi: 220, quality: 0.85 },
];

export const PdfCompressTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [presetId, setPresetId] = useState<PresetOption['id']>('balanced');
  const [status, setStatus] = useState('');
  const [isError, setIsError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [result, setResult] = useState<{
    url: string;
    keptOriginal: boolean;
    beforeLabel: string;
    afterLabel: string;
    savedLabel: string;
  } | null>(null);

  const outUrlRef = useRef<string | null>(null);

  const clearResult = () => {
    if (outUrlRef.current) {
      URL.revokeObjectURL(outUrlRef.current);
      outUrlRef.current = null;
    }
    setResult(null);
  };

  useEffect(() => {
    return () => {
      if (outUrlRef.current) URL.revokeObjectURL(outUrlRef.current);
    };
  }, []);

  const handleSelectFile = (incoming: File | undefined) => {
    if (!incoming) return;
    if (!(incoming.type === 'application/pdf' || /\.pdf$/i.test(incoming.name))) {
      setStatus('من فضلك اختر ملف PDF صالحًا');
      setIsError(true);
      return;
    }
    clearResult();
    setIsError(false);
    setStatus('');
    setFile(incoming);
  };

  const handleCompress = async () => {
    if (!file || isBusy) return;
    clearResult();
    setIsError(false);
    setIsBusy(true);
    setProgress(2);

    const preset = PRESETS.find((p) => p.id === presetId) || PRESETS[1];
    let srcDoc: any = null;

    try {
      const [pdfjsLib, PDFLib] = await Promise.all([loadPdfJs(), loadPdfLib()]);
      const bytes = await file.arrayBuffer();
      try {
        srcDoc = await pdfjsLib.getDocument({ data: bytes }).promise;
      } catch {
        throw new Error('تعذرت قراءة الملف — قد يكون محميًا بكلمة سر أو تالفًا');
      }

      const numPages = srcDoc.numPages;
      if (numPages > 120) {
        throw new Error(`الملف كبير جدًا (${numPages} صفحة) — جرّب ملفًا أقل من 120 صفحة`);
      }

      const out = await PDFLib.PDFDocument.create();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) throw new Error('تعذر تهيئة Canvas في المتصفح');

      for (let i = 1; i <= numPages; i++) {
        if (i === 1 || i % 2 === 0 || i === numPages) {
          setStatus(`جاري ضغط الصفحة ${i} من ${numPages}...`);
          setProgress(Math.round((i / numPages) * 92));
        }
        const page = await srcDoc.getPage(i);
        try {
          const base = page.getViewport({ scale: 1 });
          const vp = page.getViewport({ scale: preset.dpi / 72 });
          canvas.width = Math.ceil(vp.width);
          canvas.height = Math.ceil(vp.height);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;

          const jpgBlob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob((b) => resolve(b), 'image/jpeg', preset.quality)
          );
          if (!jpgBlob) throw new Error('تعذر ضغط إحدى الصفحات');

          const embedded = await out.embedJpg(await jpgBlob.arrayBuffer());
          const outPage = out.addPage([base.width, base.height]);
          outPage.drawImage(embedded, {
            x: 0,
            y: 0,
            width: base.width,
            height: base.height,
          });
        } finally {
          page.cleanup?.();
        }
      }
      canvas.width = 0;
      canvas.height = 0;

      setStatus('جاري حفظ الملف المضغوط...');
      const outData = await out.save({ useObjectStreams: true });
      setProgress(100);

      let outBlob: Blob = new Blob([outData.slice().buffer], { type: 'application/pdf' });
      let keptOriginal = false;
      if (outBlob.size >= file.size) {
        outBlob = file;
        keptOriginal = true;
      }

      const url = URL.createObjectURL(outBlob);
      outUrlRef.current = url;
      const saved = Math.max(0, file.size - outBlob.size);

      setResult({
        url,
        keptOriginal,
        beforeLabel: formatBytesAr(file.size),
        afterLabel: keptOriginal ? `${formatBytesAr(file.size)} (الأصلي)` : formatBytesAr(outBlob.size),
        savedLabel: keptOriginal ? '0%' : `${Math.round((saved / file.size) * 100)}%`,
      });
      setStatus('');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'حدث خطأ غير متوقع');
      setIsError(true);
    } finally {
      try {
        await srcDoc?.destroy?.();
      } catch {
        // ignore cleanup failure
      }
      setIsBusy(false);
      setProgress(null);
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
          handleSelectFile(e.dataTransfer.files[0]);
        }}
        className={`flex flex-col items-center justify-center gap-2 min-h-[140px] p-5 rounded-3xl clay-inset text-center cursor-pointer transition ${
          isDragging ? 'ring-2 ring-indigo-500 bg-indigo-50/40' : ''
        }`}
      >
        <input
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(e) => {
            handleSelectFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <div className="w-12 h-12 rounded-2xl clay-purple-soft flex items-center justify-center">
          <Plus className="w-6 h-6" />
        </div>
        <div className="text-sm font-black font-ios text-slate-900">اضغط لاختيار ملف PDF</div>
        <div className="text-xs font-ios text-slate-500">ملف واحد في كل مرة (حتى 120 صفحة)</div>
      </label>

      {file && (
        <div className="clay-inset px-4 py-3 rounded-2xl flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl clay-purple-soft flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <span className="flex-1 text-xs sm:text-sm font-bold font-ios text-slate-900 truncate">
            {file.name}
          </span>
          <span className="text-xs font-ios text-slate-500 shrink-0">
            {formatBytesAr(file.size)}
          </span>
        </div>
      )}

      <div className="space-y-2">
        <div className="text-xs font-black font-ios text-slate-700">مستوى الضغط</div>
        <div className="grid grid-cols-3 gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPresetId(p.id)}
              className={`min-h-[56px] rounded-2xl px-2 py-2 text-xs sm:text-sm font-black font-ios flex flex-col items-center justify-center cursor-pointer ${
                presetId === p.id ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
              }`}
            >
              <span>{p.label}</span>
              <small className="text-[10px] font-normal text-slate-500">{p.sub}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="clay-inset px-4 py-3 rounded-2xl text-xs font-ios text-amber-800 bg-amber-50/60 leading-relaxed">
        ملاحظة: الضغط يعيد تصيير الصفحات كصور عالية الجودة لتقليل الحجم، لذا لن يكون النص قابلًا للتحديد داخل الملف المضغوط.
      </div>

      <button
        type="button"
        disabled={!file || isBusy}
        onClick={() => void handleCompress()}
        className="w-full min-h-[46px] clay-apple-blue rounded-2xl px-5 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
      >
        <Minimize2 className="w-4 h-4" />
        <span>{isBusy ? 'جاري الضغط...' : 'ضغط الملف'}</span>
      </button>

      {progress !== null && (
        <div className="h-2 rounded-full clay-inset overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-sky-500 to-indigo-600 transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {status && (
        <p className={`text-center text-xs font-bold font-ios ${isError ? 'text-rose-600' : 'text-slate-600'}`}>
          {status}
        </p>
      )}

      {result && (
        <div className="clay-inset p-4 rounded-3xl text-center space-y-3">
          <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-black font-ios text-slate-900">
            {result.keptOriginal ? 'ملفك مضغوط بالفعل' : 'تم الضغط بنجاح'}
          </h3>
          <div className="grid grid-cols-3 gap-2">
            <div className="clay-card p-2.5 rounded-2xl">
              <div className="text-xs font-black font-ios text-slate-900">{result.beforeLabel}</div>
              <div className="text-[10px] font-ios text-slate-500">الأصلي</div>
            </div>
            <div className="clay-card p-2.5 rounded-2xl">
              <div className="text-xs font-black font-ios text-slate-900">{result.afterLabel}</div>
              <div className="text-[10px] font-ios text-slate-500">الجديد</div>
            </div>
            <div className="clay-card p-2.5 rounded-2xl">
              <div className="text-xs font-black font-ios text-emerald-700">{result.savedLabel}</div>
              <div className="text-[10px] font-ios text-slate-500">التوفير</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            <a
              href={result.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-[130px] min-h-[44px] clay-apple-blue rounded-2xl px-4 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-4 h-4" />
              <span>فتح الملف</span>
            </a>
            <a
              href={result.url}
              download="crovo-compressed.pdf"
              className="flex-1 min-w-[130px] min-h-[44px] clay-btn rounded-2xl px-4 text-xs sm:text-sm font-black font-ios text-indigo-700 inline-flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>تنزيل</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
