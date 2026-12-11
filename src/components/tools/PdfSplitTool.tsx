import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  FileText,
  Plus,
  Scissors,
} from 'lucide-react';
import { formatBytesAr, parsePdfPageRanges } from '../../utils/studentToolsLogic';
import { loadPdfLib } from './pdfLoader';
import {
  ToolAlert,
  ToolDropzone,
  ToolEmptyState,
  ToolResultCard,
} from './ToolShell';

type SplitMode = 'range' | 'each';

export const PdfSplitTool: React.FC = () => {
  const [fileName, setFileName] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useState<SplitMode>('range');
  const [rangeSpec, setRangeSpec] = useState('');
  const [status, setStatus] = useState('');
  const [isError, setIsError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [singleResult, setSingleResult] = useState<{ url: string; info: string } | null>(null);
  const [perPageResults, setPerPageResults] = useState<Array<{ page: number; url: string }>>([]);

  const srcDocRef = useRef<any>(null);
  const urlsRef = useRef<string[]>([]);
  const mountedRef = useRef(true);

  const revokeUrls = () => {
    urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    urlsRef.current = [];
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      revokeUrls();
      srcDocRef.current = null;
    };
  }, []);

  const handleFile = async (incoming: FileList | null) => {
    const file = incoming?.[0];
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
      if (!mountedRef.current) return;
      const bytes = await file.arrayBuffer();
      if (!mountedRef.current) return;
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      if (!mountedRef.current) return;
      const count = doc.getPageCount();
      srcDocRef.current = doc;
      setFileName(file.name);
      setPageCount(count);
      setRangeSpec(count > 1 ? `1-${Math.min(3, count)}` : '1');
      setStatus('');
    } catch {
      if (mountedRef.current) {
        srcDocRef.current = null;
        setFileName(null);
        setPageCount(0);
        setStatus('تعذرت قراءة الملف: قد يكون تالفًا أو محميًا بكلمة سر');
        setIsError(true);
      }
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
      if (!mountedRef.current) return;
      if (mode === 'range') {
        const indices = parsePdfPageRanges(rangeSpec, pageCount);
        const out = await PDFLib.PDFDocument.create();
        const copied = await out.copyPages(src, indices);
        copied.forEach((p: any) => out.addPage(p));
        const outBytes = await out.save();
        if (!mountedRef.current) return;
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
          if (!mountedRef.current) {
            revokeUrls();
            return;
          }
          if (i % 3 === 0) {
            setStatus(`جاري فصل الصفحة ${i + 1} من ${pageCount}...`);
          }
          const out = await PDFLib.PDFDocument.create();
          const [copied] = await out.copyPages(src, [i]);
          out.addPage(copied);
          const outBytes = await out.save();
          if (!mountedRef.current) {
            revokeUrls();
            return;
          }
          const url = URL.createObjectURL(
            new Blob([outBytes.slice().buffer], { type: 'application/pdf' })
          );
          urlsRef.current.push(url);
          pagesList.push({ page: i + 1, url });
          if ((i + 1) % 3 === 0) {
            await new Promise<void>((r) => window.setTimeout(r, 0));
          }
        }
        if (!mountedRef.current) {
          revokeUrls();
          return;
        }
        setPerPageResults(pagesList);
        setStatus('اضغط على أي صفحة لتنزيلها');
      }
    } catch (err) {
      if (mountedRef.current) {
        setStatus(err instanceof Error ? err.message : 'حدث خطأ أثناء الاستخراج');
        setIsError(true);
      }
    } finally {
      if (mountedRef.current) {
        setIsBusy(false);
      }
    }
  };

  return (
    <div className="clay-card p-3 sm:p-6 space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-4 items-start">
        <div className="space-y-4 min-w-0">
          <ToolDropzone
            accept="application/pdf,.pdf"
            title="اضغط لاختيار ملف PDF أو اسحبه هنا"
            subtitle="استخرج صفحات محددة أو افصل كل صفحة في ملف مستقل"
            icon={<Plus className="w-5 h-5" />}
            disabled={isBusy}
            onFiles={(f) => void handleFile(f)}
          />

          {fileName && (
            <div className="space-y-4">
              <div className="clay-inset px-3.5 py-3 rounded-2xl flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl clay-purple-soft flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <span className="flex-1 text-xs sm:text-sm font-bold font-ios text-slate-900 truncate min-w-0">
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
                    className={`min-h-[54px] rounded-2xl px-2.5 py-2 text-xs sm:text-sm font-black font-ios flex flex-col items-center justify-center cursor-pointer ${
                      mode === 'range' ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
                    }`}
                  >
                    <span>نطاق صفحات</span>
                    <small className="text-[10px] font-normal text-slate-500">مثال: 1-3, 7</small>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('each')}
                    className={`min-h-[54px] rounded-2xl px-2.5 py-2 text-xs sm:text-sm font-black font-ios flex flex-col items-center justify-center cursor-pointer ${
                      mode === 'each' ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
                    }`}
                  >
                    <span>كل صفحة ملف</span>
                    <small className="text-[10px] font-normal text-slate-500">ملف مستقل لكل صفحة</small>
                  </button>
                </div>
              </div>

              {mode === 'range' && (
                <div className="space-y-2">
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
                  {pageCount > 1 && (
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: 'الصفحة الأولى', val: '1' },
                        { label: `أول ${Math.min(3, pageCount)}`, val: `1-${Math.min(3, pageCount)}` },
                        { label: 'الأخيرة', val: String(pageCount) },
                      ].map((q) => (
                        <button
                          key={q.label}
                          type="button"
                          onClick={() => setRangeSpec(q.val)}
                          className="min-h-[36px] px-3 rounded-full clay-btn text-[11px] font-bold font-ios text-slate-700 cursor-pointer"
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleSplit()}
                className="w-full min-h-[46px] clay-apple-blue rounded-2xl px-5 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
              >
                <Scissors className="w-4 h-4 shrink-0" />
                <span>{isBusy ? 'جاري الاستخراج...' : 'استخراج الصفحات'}</span>
              </button>
            </div>
          )}

          {status && <ToolAlert tone={isError ? 'error' : 'info'}>{status}</ToolAlert>}
        </div>

        <div className="min-w-0 space-y-3">
          {!singleResult && perPageResults.length === 0 ? (
            <ToolEmptyState
              icon={<Scissors className="w-5 h-5" />}
              title="نتائج التقسيم ستظهر هنا"
              description="اختر ملف PDF وحدد الصفحات أو وضع الفصل، وسيتم حفظ النصوص الأصلية بجودتها الكاملة."
            />
          ) : null}

          {singleResult && (
            <ToolResultCard
              title="تم الاستخراج بنجاح"
              subtitle={singleResult.info}
              openUrl={singleResult.url}
              downloadUrl={singleResult.url}
              downloadFilename="crovo-pages.pdf"
              downloadLabel="تنزيل PDF"
            />
          )}

          {perPageResults.length > 0 && (
            <ul className="space-y-2 max-h-96 overflow-y-auto pr-0.5">
              {perPageResults.map((item) => (
                <li key={item.page}>
                  <a
                    href={item.url}
                    download={`page-${item.page}.pdf`}
                    className="clay-inset px-3.5 py-2.5 min-h-[48px] rounded-2xl flex items-center justify-between gap-3 hover:ring-1 hover:ring-indigo-300"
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
      </div>
    </div>
  );
};
