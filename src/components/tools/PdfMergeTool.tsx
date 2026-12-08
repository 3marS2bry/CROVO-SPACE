import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  ExternalLink,
  Layers,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { formatBytesAr } from '../../utils/studentToolsLogic';
import { loadPdfLib } from './pdfLoader';

export const PdfMergeTool: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState('');
  const [isError, setIsError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [result, setResult] = useState<{ url: string; info: string } | null>(null);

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

  const addPdfFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    const pdfs = Array.from(incoming).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
    );
    if (pdfs.length === 0) {
      setStatus('من فضلك اختر ملفات PDF فقط');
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
      const out = await PDFLib.PDFDocument.create();
      let totalPages = 0;

      for (let i = 0; i < files.length; i++) {
        setStatus(`جاري إضافة: ${files[i].name}`);
        const bytes = await files[i].arrayBuffer();
        let src: Awaited<ReturnType<typeof PDFLib.PDFDocument.load>>;
        try {
          src = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
        } catch {
          throw new Error(`تعذرت قراءة "${files[i].name}" — قد يكون محميًا بكلمة سر أو تالفًا`);
        }
        const copied = await out.copyPages(src, src.getPageIndices());
        copied.forEach((p) => out.addPage(p));
        totalPages += src.getPageCount();
        setProgress(Math.round(((i + 1) / files.length) * 90));
        if (i + 1 < files.length) {
          await new Promise((r) => window.setTimeout(r, 0));
        }
      }

      setStatus('جاري حفظ الملف النهائي...');
      const mergedBytes = await out.save({ useObjectStreams: true });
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
      setStatus(err instanceof Error ? err.message : 'حدث خطأ غير متوقع');
      setIsError(true);
    } finally {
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
          addPdfFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center gap-2 min-h-[145px] p-5 rounded-3xl clay-inset text-center cursor-pointer transition ${
          isDragging ? 'ring-2 ring-indigo-500 bg-indigo-50/40' : ''
        }`}
      >
        <input
          type="file"
          accept="application/pdf,.pdf"
          multiple
          className="sr-only"
          onChange={(e) => {
            addPdfFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="w-12 h-12 rounded-2xl clay-purple-soft flex items-center justify-center">
          <Plus className="w-6 h-6" />
        </div>
        <div className="text-sm font-black font-ios text-slate-900">اضغط لاختيار ملفات PDF</div>
        <div className="text-xs font-ios text-slate-500">
          اختر ملفين أو أكثر، ثم رتّبها قبل الدمج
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
                  aria-label="تقديم"
                  className="w-8 h-8 rounded-lg clay-btn flex items-center justify-center disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === files.length - 1}
                  onClick={() => moveItem(idx, 1)}
                  aria-label="تأخير"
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

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={files.length < 2 || isBusy}
          onClick={() => void handleMerge()}
          className="flex-1 min-h-[46px] clay-apple-blue rounded-2xl px-5 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
        >
          <Layers className="w-4 h-4" />
          <span>{isBusy ? 'جاري الدمج...' : 'دمج الملفات'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            clearResult();
            setFiles([]);
            setStatus('');
            setIsError(false);
          }}
          className="min-h-[46px] px-4 rounded-2xl clay-btn text-xs sm:text-sm font-bold font-ios text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Trash2 className="w-4 h-4 text-rose-600" />
          <span>مسح الكل</span>
        </button>
      </div>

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
          <div>
            <h3 className="text-base font-black font-ios text-slate-900">تم الدمج بنجاح</h3>
            <p className="text-xs font-ios text-slate-600 mt-0.5">{result.info}</p>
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
              download="crovo-merged.pdf"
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
