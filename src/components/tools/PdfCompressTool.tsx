import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Minimize2,
  Plus,
} from 'lucide-react';
import { formatBytesAr } from '../../utils/studentToolsLogic';
import { loadPdfJs, loadPdfLib } from './pdfLoader';
import {
  ToolAlert,
  ToolDropzone,
  ToolEmptyState,
  ToolProgressBar,
  ToolResultCard,
} from './ToolShell';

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
  const [result, setResult] = useState<{
    url: string;
    keptOriginal: boolean;
    beforeLabel: string;
    afterLabel: string;
    savedLabel: string;
  } | null>(null);

  const outUrlRef = useRef<string | null>(null);
  const mountedRef = useRef(true);

  const clearResult = () => {
    if (outUrlRef.current) {
      URL.revokeObjectURL(outUrlRef.current);
      outUrlRef.current = null;
    }
    setResult(null);
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (outUrlRef.current) {
        URL.revokeObjectURL(outUrlRef.current);
        outUrlRef.current = null;
      }
    };
  }, []);

  const handleSelectFile = (incomingList: FileList | null) => {
    const incoming = incomingList?.[0];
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
    let canvas: HTMLCanvasElement | null = null;

    try {
      const [pdfjsLib, PDFLib] = await Promise.all([loadPdfJs(), loadPdfLib()]);
      if (!mountedRef.current) return;
      const bytes = await file.arrayBuffer();
      if (!mountedRef.current) return;
      try {
        srcDoc = await pdfjsLib.getDocument({ data: bytes }).promise;
      } catch {
        throw new Error('تعذرت قراءة الملف — قد يكون محميًا بكلمة سر أو تالفًا');
      }
      if (!mountedRef.current) return;

      const numPages = srcDoc.numPages;
      if (numPages > 120) {
        throw new Error(`الملف كبير جدًا (${numPages} صفحة) — جرّب ملفًا أقل من 120 صفحة`);
      }

      const out = await PDFLib.PDFDocument.create();
      canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) throw new Error('تعذر تهيئة Canvas في المتصفح');

      for (let i = 1; i <= numPages; i++) {
        if (!mountedRef.current) return;
        if (i === 1 || i % 2 === 0 || i === numPages) {
          setStatus(`جاري ضغط الصفحة ${i} من ${numPages}...`);
          setProgress(Math.round((i / numPages) * 92));
        }
        const page = await srcDoc.getPage(i);
        try {
          if (!mountedRef.current) return;
          const base = page.getViewport({ scale: 1 });
          const vp = page.getViewport({ scale: preset.dpi / 72 });
          canvas.width = Math.ceil(vp.width);
          canvas.height = Math.ceil(vp.height);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
          if (!mountedRef.current) return;

          const jpgBlob = await new Promise<Blob | null>((resolve) =>
            canvas!.toBlob((b) => resolve(b), 'image/jpeg', preset.quality)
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
        if (i < numPages) {
          await new Promise((r) => window.setTimeout(r, 0));
        }
      }

      if (!mountedRef.current) return;
      setStatus('جاري حفظ الملف المضغوط...');
      const outData = await out.save({ useObjectStreams: true });
      if (!mountedRef.current) return;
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
      if (mountedRef.current) {
        setStatus(err instanceof Error ? err.message : 'حدث خطأ غير متوقع');
        setIsError(true);
      }
    } finally {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      try {
        await srcDoc?.destroy?.();
      } catch {
        // ignore cleanup failure
      }
      if (mountedRef.current) {
        setIsBusy(false);
        setProgress(null);
      }
    }
  };

  return (
    <div className="clay-card p-3 sm:p-6 space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-4 items-start">
        <div className="space-y-4 min-w-0">
          <ToolDropzone
            accept="application/pdf,.pdf"
            title="اضغط لاختيار ملف PDF أو اسحبه هنا"
            subtitle="ملف واحد في كل مرة (حتى 120 صفحة)"
            icon={<Plus className="w-5 h-5" />}
            disabled={isBusy}
            onFiles={handleSelectFile}
          />

          {file && (
            <div className="clay-inset px-3.5 py-3 rounded-2xl flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl clay-purple-soft flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <span className="flex-1 text-xs sm:text-sm font-bold font-ios text-slate-900 truncate min-w-0">
                {file.name}
              </span>
              <span className="text-xs font-ios text-slate-500 shrink-0">
                {formatBytesAr(file.size)}
              </span>
            </div>
          )}

          <div className="space-y-2">
            <div className="text-xs font-black font-ios text-slate-700">مستوى الضغط</div>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPresetId(p.id)}
                  className={`min-h-[58px] rounded-2xl px-1.5 sm:px-2 py-2 text-[11px] sm:text-sm font-black font-ios flex flex-col items-center justify-center cursor-pointer ${
                    presetId === p.id ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
                  }`}
                >
                  <span>{p.label}</span>
                  <small className="text-[10px] font-normal text-slate-500">{p.sub}</small>
                </button>
              ))}
            </div>
          </div>

          <ToolAlert tone="warning">
            ملاحظة: الضغط يعيد تصيير الصفحات كصور مضغوطة لتقليل الحجم، لذا لن يكون النص قابلًا للتحديد داخل الملف المضغوط.
          </ToolAlert>

          <button
            type="button"
            disabled={!file || isBusy}
            onClick={() => void handleCompress()}
            className="w-full min-h-[46px] clay-apple-blue rounded-2xl px-5 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
          >
            <Minimize2 className="w-4 h-4 shrink-0" />
            <span>{isBusy ? 'جاري الضغط...' : 'ضغط الملف'}</span>
          </button>

          {progress !== null && <ToolProgressBar value={progress} label={status} />}
          {status && progress === null && (
            <ToolAlert tone={isError ? 'error' : 'info'}>{status}</ToolAlert>
          )}
        </div>

        <div className="min-w-0">
          {result ? (
            <ToolResultCard
              title={result.keptOriginal ? 'ملفك مضغوط بالفعل' : 'تم الضغط بنجاح'}
              openUrl={result.url}
              downloadUrl={result.url}
              downloadFilename="crovo-compressed.pdf"
              downloadLabel="تنزيل PDF"
            >
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                <div className="clay-card p-2.5 rounded-2xl min-w-0">
                  <div className="text-[11px] sm:text-xs font-black font-ios text-slate-900 truncate">
                    {result.beforeLabel}
                  </div>
                  <div className="text-[10px] font-ios text-slate-500">الأصلي</div>
                </div>
                <div className="clay-card p-2.5 rounded-2xl min-w-0">
                  <div className="text-[11px] sm:text-xs font-black font-ios text-slate-900 truncate">
                    {result.afterLabel}
                  </div>
                  <div className="text-[10px] font-ios text-slate-500">الجديد</div>
                </div>
                <div className="clay-card p-2.5 rounded-2xl min-w-0">
                  <div className="text-[11px] sm:text-xs font-black font-ios text-emerald-700">
                    {result.savedLabel}
                  </div>
                  <div className="text-[10px] font-ios text-slate-500">التوفير</div>
                </div>
              </div>
            </ToolResultCard>
          ) : (
            <ToolEmptyState
              icon={<Minimize2 className="w-5 h-5" />}
              title="ملخص الضغط سيظهر هنا"
              description="اختر ملف PDF واضغط «ضغط الملف» لمقارنة الحجم قبل وبعد التنزيل."
            />
          )}
        </div>
      </div>
    </div>
  );
};
