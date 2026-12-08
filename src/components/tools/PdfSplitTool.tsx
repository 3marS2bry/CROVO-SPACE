import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Plus,
  Scissors,
} from 'lucide-react';
import { formatBytesAr, parsePdfPageRanges } from '../../utils/studentToolsLogic';
import { loadPdfLib } from './pdfLoader';

type SplitMode = 'range' | 'each';

export const PdfSplitTool: React.FC = () => {
  const [fileName, setFileName] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useState<SplitMode>('range');
  const [rangeSpec, setRangeSpec] = useState('');
  const [status, setStatus] = useState('');
  const [isError, setIsError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [singleResult, setSingleResult] = useState<{ url: string; info: string } | null>(null);
  const [perPageResults, setPerPageResults] = useState<Array<{ page: number; url: string }>>([]);

  const srcDocRef = useRef<any>(null);
  const urlsRef = useRef<string[]>([]);

  const revokeUrls = () => {
    urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    urlsRef.current = [];
  };

  useEffect(() => {
    return () => {
      revokeUrls();
      srcDocRef.current = null;
    };
  }, []);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!(file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
      setStatus('من فضلك اختر ملف PDF صالحًا');
      setIsError(true);
      return;
    }
    revokeUrls();
    setSingleResult(null);
    setPerPageResults([]);
    setIsError(false);

    try {
      const PDFLib = await loadPdfLib();
      const bytes = await file.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const count = doc.getPageCount();
      srcDocRef.current = doc;
      setFileName(file.name);
      setPageCount(count);
      setRangeSpec(count > 1 ? `1-${Math.min(3, count)}` : '1');
      setStatus('');
    } catch {
      srcDocRef.current = null;
      setFileName(null);
      setPageCount(0);
      setStatus('تعذرت قراءة الملف: قد يكون تالفًا أو محميًا بكلمة سر');
      setIsError(true);
    }
  };

  const handleSplit = async () => {
    const src = srcDocRef.current;
    if (!src || isBusy) return;
    revokeUrls();
    setSingleResult(null);
    setPerPageResults([]);
    setIsError(false);
    setIsBusy(true);

    try {
      const PDFLib = await loadPdfLib();
      if (mode === 'range') {
        const indices = parsePdfPageRanges(rangeSpec, pageCount);
        const out = await PDFLib.PDFDocument.create();
        const copied = await out.copyPages(src, indices);
        copied.forEach((p: any) => out.addPage(p));
        const outBytes = await out.save();
        const blob = new Blob([outBytes.slice().buffer], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        urlsRef.current.push(url);
        setSingleResult({
          url,
          info: `${indices.length} صفحة · ${formatBytesAr(blob.size)}`,
        });
        setStatus('');
      } else {
        const pagesList: Array<{ page: number; url: string }> = [];
        for (let i = 0; i < pageCount; i++) {
          if (i % 3 === 0) {
            setStatus(`جاري فصل الصفحة ${i + 1} من ${pageCount}...`);
          }
          const out = await PDFLib.PDFDocument.create();
          const [copied] = await out.copyPages(src, [i]);
          out.addPage(copied);
          const outBytes = await out.save();
          const url = URL.createObjectURL(
            new Blob([outBytes.slice().buffer], { type: 'application/pdf' })
          );
          urlsRef.current.push(url);
          pagesList.push({ page: i + 1, url });
          if ((i + 1) % 5 === 0) {
            await new Promise<void>((r) => window.setTimeout(r, 0));
          }
        }
        setPerPageResults(pagesList);
        setStatus('اضغط على أي صفحة لتنزيلها');
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'حدث خطأ أثناء الاستخراج');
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
          void handleFile(e.dataTransfer.files[0]);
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
            void handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <div className="w-12 h-12 rounded-2xl clay-purple-soft flex items-center justify-center">
          <Plus className="w-6 h-6" />
        </div>
        <div className="text-sm font-black font-ios text-slate-900">اضغط لاختيار ملف PDF</div>
        <div className="text-xs font-ios text-slate-500">استخرج صفحات محددة أو قسّم كل صفحة</div>
      </label>

      {fileName && (
        <div className="space-y-4">
          <div className="clay-inset px-4 py-3 rounded-2xl flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl clay-purple-soft flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <span className="flex-1 text-xs sm:text-sm font-bold font-ios text-slate-900 truncate">
              {fileName}
            </span>
            <span className="text-xs font-bold font-ios text-indigo-700 shrink-0">
              {pageCount} صفحة
            </span>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-black font-ios text-slate-700">اختر نوع التقسيم</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('range')}
                className={`min-h-[54px] rounded-2xl px-3 py-2 text-xs sm:text-sm font-black font-ios flex flex-col items-center justify-center cursor-pointer ${
                  mode === 'range' ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
                }`}
              >
                <span>نطاق صفحات</span>
                <small className="text-[10px] font-normal text-slate-500">مثال: 1-3, 7</small>
              </button>
              <button
                type="button"
                onClick={() => setMode('each')}
                className={`min-h-[54px] rounded-2xl px-3 py-2 text-xs sm:text-sm font-black font-ios flex flex-col items-center justify-center cursor-pointer ${
                  mode === 'each' ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
                }`}
              >
                <span>كل صفحة ملف</span>
                <small className="text-[10px] font-normal text-slate-500">ملف مستقل لكل صفحة</small>
              </button>
            </div>
          </div>

          {mode === 'range' && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold font-ios text-slate-600 block">
                الصفحات المطلوبة (من 1 إلى {pageCount})
              </label>
              <input
                type="text"
                dir="ltr"
                value={rangeSpec}
                onChange={(e) => setRangeSpec(e.target.value)}
                placeholder={`1-${pageCount}`}
                className="w-full min-h-[48px] px-4 rounded-2xl clay-inset font-mono text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleSplit()}
            className="w-full min-h-[46px] clay-apple-blue rounded-2xl px-5 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
          >
            <Scissors className="w-4 h-4" />
            <span>{isBusy ? 'جاري الاستخراج...' : 'استخراج الصفحات'}</span>
          </button>
        </div>
      )}

      {status && (
        <p className={`text-center text-xs font-bold font-ios ${isError ? 'text-rose-600' : 'text-slate-600'}`}>
          {status}
        </p>
      )}

      {singleResult && (
        <div className="clay-inset p-4 rounded-3xl text-center space-y-3">
          <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-black font-ios text-slate-900">تم الاستخراج بنجاح</h3>
            <p className="text-xs font-ios text-slate-600 mt-0.5">{singleResult.info}</p>
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            <a
              href={singleResult.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-[130px] min-h-[44px] clay-apple-blue rounded-2xl px-4 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-4 h-4" />
              <span>فتح الملف</span>
            </a>
            <a
              href={singleResult.url}
              download="crovo-pages.pdf"
              className="flex-1 min-w-[130px] min-h-[44px] clay-btn rounded-2xl px-4 text-xs sm:text-sm font-black font-ios text-indigo-700 inline-flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>تنزيل</span>
            </a>
          </div>
        </div>
      )}

      {perPageResults.length > 0 && (
        <ul className="space-y-2 max-h-80 overflow-auto">
          {perPageResults.map((item) => (
            <li key={item.page}>
              <a
                href={item.url}
                download={`page-${item.page}.pdf`}
                className="clay-inset px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 hover:ring-1 hover:ring-indigo-300"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg clay-purple-soft text-xs font-black font-mono flex items-center justify-center">
                    {item.page}
                  </span>
                  <span className="text-xs sm:text-sm font-bold font-ios text-slate-900">
                    صفحة {item.page}
                  </span>
                </div>
                <span className="text-xs font-black font-ios text-indigo-700 inline-flex items-center gap-1">
                  <Download className="w-3.5 h-3.5" />
                  <span>تنزيل</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
