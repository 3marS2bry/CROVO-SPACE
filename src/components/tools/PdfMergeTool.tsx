import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Layers,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { formatBytesAr } from '../../utils/studentToolsLogic';
import { loadPdfLib } from './pdfLoader';
import {
  ToolAlert,
  ToolConfirmDialog,
  ToolDropzone,
  ToolEmptyState,
  ToolProgressBar,
  ToolResultCard,
} from './ToolShell';

export const PdfMergeTool: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState('');
  const [isError, setIsError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [result, setResult] = useState<{ url: string; info: string } | null>(null);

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

  const addPdfFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    const pdfs = Array.from(incoming).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
    );
    if (pdfs.length === 0) {
      setStatus('من فضلك اختر ملفات PDF صالحة فقط');
      setIsError(true);
      return;
    }
    clearResult();
    setIsError(false);
    setFiles((prev) => {
      const next = [...prev, ...pdfs];
      setStatus(`${next.length} ملف جاهز للدمج`);
      return next;
    });
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    clearResult();
    setFiles((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const removeItem = (index: number) => {
    clearResult();
    setFiles((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      setStatus(next.length ? `${next.length} ملف جاهز للدمج` : '');
      return next;
    });
  };

  const handleMerge = async () => {
    if (files.length < 2 || isBusy) return;
    clearResult();
    setIsError(false);
    setIsBusy(true);
    setProgress(2);

    try {
      const PDFLib = await loadPdfLib();
      if (!mountedRef.current) return;
      const out = await PDFLib.PDFDocument.create();
      let totalPages = 0;

      for (let i = 0; i < files.length; i++) {
        if (!mountedRef.current) return;
        setStatus(`جاري إضافة: ${files[i].name}`);
        const bytes = await files[i].arrayBuffer();
        if (!mountedRef.current) return;
        let src: Awaited<ReturnType<typeof PDFLib.PDFDocument.load>>;
        try {
          src = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
        } catch {
          throw new Error(`تعذرت قراءة "${files[i].name}" — قد يكون محميًا بكلمة سر أو تالفًا`);
        }
        const copied = await out.copyPages(src, src.getPageIndices());
        copied.forEach((p) => out.addPage(p));
        totalPages += src.getPageCount();
        if (!mountedRef.current) return;
        setProgress(Math.round(((i + 1) / files.length) * 90));
        if (i + 1 < files.length) {
          await new Promise((r) => window.setTimeout(r, 0));
        }
      }

      if (!mountedRef.current) return;
      setStatus('جاري حفظ الملف النهائي...');
      const mergedBytes = await out.save({ useObjectStreams: true });
      if (!mountedRef.current) return;
      setProgress(100);
      const blob = new Blob([mergedBytes.slice().buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      outUrlRef.current = url;
      setResult({
        url,
        info: `${files.length} ملفات · ${totalPages} صفحة · ${formatBytesAr(blob.size)}`,
      });
      setStatus('');
    } catch (err) {
      if (mountedRef.current) {
        setStatus(err instanceof Error ? err.message : 'حدث خطأ غير متوقع');
        setIsError(true);
      }
    } finally {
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
            multiple
            title="اضغط لاختيار ملفات PDF أو اسحبها هنا"
            subtitle="اختر ملفين أو أكثر، ثم رتّبها من الأعلى للأسفل قبل الدمج"
            icon={<Plus className="w-5 h-5" />}
            disabled={isBusy}
            onFiles={addPdfFiles}
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={files.length < 2 || isBusy}
              onClick={() => void handleMerge()}
              className="flex-1 min-w-[160px] min-h-[46px] clay-apple-blue rounded-2xl px-5 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span>{isBusy ? 'جاري الدمج...' : 'دمج الملفات'}</span>
            </button>

            <button
              type="button"
              disabled={files.length === 0 || isBusy}
              onClick={() => setConfirmClearOpen(true)}
              className="min-h-[46px] px-4 rounded-2xl clay-btn text-xs sm:text-sm font-bold font-ios text-slate-700 inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
            >
              <Trash2 className="w-4 h-4 text-rose-600 shrink-0" />
              <span>مسح الكل</span>
            </button>
          </div>

          {progress !== null && <ToolProgressBar value={progress} label={status} />}
          {status && progress === null && (
            <ToolAlert tone={isError ? 'error' : 'info'}>{status}</ToolAlert>
          )}
        </div>

        <div className="space-y-3 min-w-0">
          {files.length === 0 ? (
            <ToolEmptyState
              icon={<Layers className="w-5 h-5" />}
              title="قائمة الملفات فارغة"
              description="أضف ملفين على الأقل لتظهر هنا إمكانية الترتيب والدمج."
            />
          ) : (
            <ul className="space-y-2 max-h-[340px] overflow-y-auto pr-0.5">
              {files.map((file, idx) => (
                <li
                  key={`${idx}-${file.name}`}
                  className="clay-inset p-2.5 sm:px-3 sm:py-2.5 rounded-2xl flex flex-wrap sm:flex-nowrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="w-7 h-7 rounded-lg clay-purple-soft text-xs font-black font-mono flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-bold font-ios text-slate-900 truncate">
                        {file.name}
                      </div>
                      <div className="text-[11px] font-ios text-slate-500">
                        {formatBytesAr(file.size)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0 || isBusy}
                      onClick={() => moveItem(idx, -1)}
                      aria-label={`تقديم ${file.name}`}
                      className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl clay-btn flex items-center justify-center disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === files.length - 1 || isBusy}
                      onClick={() => moveItem(idx, 1)}
                      aria-label={`تأخير ${file.name}`}
                      className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl clay-btn flex items-center justify-center disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => removeItem(idx)}
                      aria-label={`حذف ${file.name}`}
                      className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl clay-btn text-rose-600 flex items-center justify-center disabled:opacity-30 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {result && (
            <ToolResultCard
              title="تم الدمج بنجاح"
              subtitle={result.info}
              openUrl={result.url}
              downloadUrl={result.url}
              downloadFilename="crovo-merged.pdf"
              downloadLabel="تنزيل PDF"
            />
          )}
        </div>
      </div>

      <ToolConfirmDialog
        open={confirmClearOpen}
        title="مسح قائمة الملفات؟"
        description={`سيتم إزالة جميع الملفات المحددة (${files.length} ملف) من قائمة الدمج الحالية.`}
        confirmLabel="نعم، امسح القائمة"
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          setConfirmClearOpen(false);
          clearResult();
          setFiles([]);
          setStatus('');
          setIsError(false);
        }}
      />
    </div>
  );
};
