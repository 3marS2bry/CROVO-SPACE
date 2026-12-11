import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Download,
  ExternalLink,
  Eye,
  List,
  PenLine,
  RotateCw,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { BookItem } from '../types';
import { loadPdfJs } from './tools/pdfLoader';

const LazyPdfEditorTool = lazy(() =>
  import('./tools/PdfEditorTool').then((m) => ({ default: m.PdfEditorTool }))
);

interface BookReaderModalProps {
  book: BookItem;
  initialMode?: 'preview' | 'edit';
  initialPage?: number;
  isSaved: boolean;
  onToggleSave: (bookId: string) => void;
  onDownload: (book: BookItem) => void;
  onShare: (book: BookItem) => void;
  onClose: () => void;
}

export function buildBookDownloadHref(pdfUrl: string): string {
  if (!pdfUrl) return '';
  if (pdfUrl.startsWith('/assets/aistudio/') && !pdfUrl.includes('download=1')) {
    return `${pdfUrl}${pdfUrl.includes('?') ? '&' : '?'}download=1`;
  }
  if (pdfUrl.startsWith('/api/books/') && pdfUrl.endsWith('/file')) {
    return `${pdfUrl}?download=1`;
  }
  if (pdfUrl.startsWith('/api/media/') && !pdfUrl.includes('download=1')) {
    return `${pdfUrl}${pdfUrl.includes('?') ? '&' : '?'}download=1`;
  }
  return pdfUrl;
}

export function buildBookSafeFilename(book: BookItem): string {
  if (book.originalFilename && book.originalFilename.trim()) {
    return book.originalFilename.trim();
  }
  const base = book.title
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .slice(0, 70);
  return `${base || book.id}.pdf`;
}

export const BookReaderModal: React.FC<BookReaderModalProps> = ({
  book,
  initialMode = 'preview',
  initialPage = 1,
  isSaved,
  onToggleSave,
  onDownload,
  onShare,
  onClose,
}) => {
  const [mode, setMode] = useState<'preview' | 'edit'>(initialMode);
  const [showTocMobile, setShowTocMobile] = useState(false);

  // PDF.js Canvas Reader State
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);
  const pdfDocRef = useRef<any>(null);
  const renderTaskRef = useRef<any>(null);
  const renderTokenRef = useRef(0);

  const [docLoading, setDocLoading] = useState(true);
  const [docError, setDocError] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState(book.pageCount || 1);
  const [currentPage, setCurrentPage] = useState(Math.max(1, initialPage));
  const [pageInput, setPageInput] = useState(String(Math.max(1, initialPage)));
  const [zoomScale, setZoomScale] = useState(1);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mode === 'preview') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, onClose]);

  // Load PDF document lazily with HTTP Range streaming for fast preview of large textbooks
  useEffect(() => {
    if (mode !== 'preview') return;
    let cancelled = false;
    let loadedDoc: any = null;
    setDocLoading(true);
    setDocError(null);

    const openDoc = async () => {
      try {
        const pdfjsLib = await loadPdfJs();
        if (cancelled) return;
        const loadingTask = pdfjsLib.getDocument({
          url: book.pdfUrl,
          rangeChunkSize: 65536,
          disableAutoFetch: true,
          disableStream: false,
        });
        loadedDoc = await loadingTask.promise;
        if (cancelled) {
          await loadedDoc?.destroy?.();
          return;
        }
        pdfDocRef.current = loadedDoc;
        setTotalPages(loadedDoc.numPages || book.pageCount || 1);
        setCurrentPage((prev) => Math.max(1, Math.min(loadedDoc.numPages || 1, prev)));
        setDocLoading(false);
      } catch (err) {
        if (!cancelled) {
          setDocLoading(false);
          setDocError(
            err instanceof Error && err.message
              ? err.message
              : 'تعذر تحميل معاينة ملف PDF حالياً.'
          );
        }
      }
    };

    void openDoc();

    return () => {
      cancelled = true;
      try {
        renderTaskRef.current?.cancel?.();
      } catch {
        // ignore cancel
      }
      renderTaskRef.current = null;
      if (pdfDocRef.current) {
        const toDestroy = pdfDocRef.current;
        pdfDocRef.current = null;
        void toDestroy.destroy?.().catch?.(() => {});
      } else if (loadedDoc) {
        void loadedDoc.destroy?.().catch?.(() => {});
      }
    };
  }, [book.pdfUrl, book.pageCount, mode]);

  const renderCurrentPage = useCallback(async () => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const tLayer = textLayerRef.current;
    if (!doc || !canvas || !stage || docLoading) return;

    const tok = ++renderTokenRef.current;
    try {
      renderTaskRef.current?.cancel?.();
    } catch {
      // ignore cancel
    }
    renderTaskRef.current = null;

    let page: any = null;
    try {
      const safeNum = Math.max(1, Math.min(doc.numPages, currentPage));
      page = await doc.getPage(safeNum);
      if (tok !== renderTokenRef.current) return;

      const baseVp = page.getViewport({ scale: 1, rotation });
      const availW = Math.max(260, stage.clientWidth - 28);
      const fitScale = Math.min(availW, 960) / Math.max(1, baseVp.width);
      const cssScale = Math.max(0.45, Math.min(2.8, fitScale * zoomScale));
      const cssVp = page.getViewport({ scale: cssScale, rotation });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const renderVp = page.getViewport({ scale: cssScale * dpr, rotation });

      canvas.width = Math.max(1, Math.round(renderVp.width));
      canvas.height = Math.max(1, Math.round(renderVp.height));
      canvas.style.width = `${Math.round(cssVp.width)}px`;
      canvas.style.height = `${Math.round(cssVp.height)}px`;

      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const task = page.render({ canvasContext: ctx, viewport: renderVp });
      renderTaskRef.current = task;
      await task.promise;
      if (tok !== renderTokenRef.current) return;

      // Render transparent selectable text layer
      if (tLayer) {
        tLayer.innerHTML = '';
        tLayer.style.width = `${Math.round(cssVp.width)}px`;
        tLayer.style.height = `${Math.round(cssVp.height)}px`;
        const pdfjsLib = await loadPdfJs();
        const tc = await page.getTextContent();
        if (tok !== renderTokenRef.current) return;
        const frag = document.createDocumentFragment();
        for (const item of tc.items || []) {
          const str = typeof item.str === 'string' ? item.str : '';
          if (!str) continue;
          const tx = pdfjsLib.Util.transform(cssVp.transform, item.transform);
          const fontHeight = Math.hypot(tx[2], tx[3]) || Math.abs(tx[0]) || 12;
          const angle = Math.atan2(tx[1], tx[0]);
          const span = document.createElement('span');
          span.textContent = str;
          span.style.position = 'absolute';
          span.style.left = `${tx[4]}px`;
          span.style.top = `${tx[5] - fontHeight}px`;
          span.style.fontSize = `${fontHeight}px`;
          span.style.fontFamily = 'sans-serif';
          span.style.color = 'transparent';
          span.style.whiteSpace = 'pre';
          span.style.transformOrigin = '0% 100%';
          span.style.lineHeight = '1';
          if (Math.abs(angle) > 0.01) {
            span.style.transform = `rotate(${angle}rad)`;
          }
          frag.appendChild(span);
        }
        tLayer.appendChild(frag);
      }

      if (stageRef.current) {
        stageRef.current.scrollTop = 0;
      }
    } catch (err: unknown) {
      const name = (err as { name?: string })?.name;
      if (name !== 'RenderingCancelledException' && tok === renderTokenRef.current) {
        setDocError('تعذر عرض هذه الصفحة من ملف PDF.');
      }
    } finally {
      try {
        page?.cleanup?.();
      } catch {
        // ignore cleanup
      }
    }
  }, [currentPage, docLoading, rotation, zoomScale]);

  useEffect(() => {
    if (mode !== 'preview' || docLoading) return;
    void renderCurrentPage();
  }, [mode, docLoading, renderCurrentPage]);

  useEffect(() => {
    if (mode !== 'preview') return;
    const onResize = () => {
      void renderCurrentPage();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [mode, renderCurrentPage]);

  const jumpToPage = (target: number) => {
    const clamped = Math.max(1, Math.min(totalPages, Math.round(target)));
    setCurrentPage(clamped);
    setPageInput(String(clamped));
    setShowTocMobile(false);
  };

  const downloadHref = buildBookDownloadHref(book.pdfUrl);
  const safeFilename = buildBookSafeFilename(book);
  const chapters = book.chapters || [];

  return (
    <div
      data-testid="book-preview-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-3 lg:p-5 bg-slate-900/65 backdrop-blur-xs"
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget && mode === 'preview') onClose();
      }}
    >
      <div className="w-full max-w-7xl bg-[#EEF2F7] rounded-t-3xl sm:rounded-3xl clay-card border border-white/95 flex flex-col h-[96dvh] sm:h-[92vh] overflow-hidden animate-modal-pop shadow-2xl">
        {/* Top Modal Workspace Header */}
        <div className="px-3 sm:px-5 py-2.5 sm:py-3 bg-[#F4F7FB] border-b border-white/90 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl clay-apple-blue text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm md:text-base font-black font-ios text-slate-900 truncate">
                {book.title}
              </h2>
              <p className="text-[10px] sm:text-[11px] text-slate-600 font-ios truncate">
                {book.curriculumLevel || book.subtitle || 'كتاب دراسي PDF'}
                {book.pageCount ? ` · ${book.pageCount} صفحة` : ''}
                {book.fileSize ? ` · ${book.fileSize}` : ''}
              </p>
            </div>
          </div>

          {/* Segmented Reader / Live Editor Switcher */}
          <div className="flex items-center gap-1 p-1 rounded-2xl clay-inset shrink-0">
            <button
              type="button"
              data-testid="reader-mode-preview-btn"
              onClick={() => setMode('preview')}
              className={`min-h-[34px] px-2.5 sm:px-3.5 rounded-xl text-[11px] sm:text-xs font-black font-ios inline-flex items-center gap-1.5 cursor-pointer transition ${
                mode === 'preview'
                  ? 'clay-pill-active text-indigo-700 bg-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>قراءة ومعاينة</span>
            </button>
            <button
              type="button"
              data-testid="reader-mode-edit-btn"
              onClick={() => setMode('edit')}
              className={`min-h-[34px] px-2.5 sm:px-3.5 rounded-xl text-[11px] sm:text-xs font-black font-ios inline-flex items-center gap-1.5 cursor-pointer transition ${
                mode === 'edit'
                  ? 'clay-apple-blue text-white shadow-sm'
                  : 'text-slate-700 hover:text-indigo-700'
              }`}
            >
              <PenLine className="w-3.5 h-3.5" />
              <span>تحرير مباشر</span>
            </button>
          </div>

          {/* Primary Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={downloadHref}
              download={safeFilename}
              onClick={() => onDownload(book)}
              className="min-h-[36px] clay-apple-blue px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-black text-white font-ios inline-flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">تحميل PDF</span>
            </a>

            <button
              type="button"
              onClick={() => onToggleSave(book.id)}
              title={isSaved ? 'إزالة من المحفوظات' : 'حفظ الكتاب'}
              aria-label="حفظ الكتاب"
              className={`w-9 h-9 rounded-xl clay-btn flex items-center justify-center cursor-pointer ${
                isSaved ? 'text-indigo-600' : 'text-slate-600'
              }`}
            >
              {isSaved ? <BookmarkCheck className="w-4 h-4 fill-indigo-600" /> : <Bookmark className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => onShare(book)}
              title="مشاركة الكتاب"
              aria-label="مشاركة الكتاب"
              className="w-9 h-9 rounded-xl clay-btn hidden sm:flex items-center justify-center text-slate-600 hover:text-indigo-600 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>

            <a
              href={book.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="فتح في تبويب مستقل"
              aria-label="فتح في تبويب مستقل"
              className="w-9 h-9 rounded-xl clay-btn hidden md:flex items-center justify-center text-slate-600 hover:text-indigo-600"
            >
              <ExternalLink className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق النافذة"
              className="w-9 h-9 rounded-xl clay-btn text-slate-600 hover:text-rose-600 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Workspace Body */}
        {mode === 'edit' ? (
          <div className="flex-1 overflow-y-auto p-2 sm:p-4 bg-[#E7ECF4]">
            <Suspense
              fallback={
                <div className="clay-card p-10 text-center space-y-3 my-8 max-w-md mx-auto">
                  <PenLine className="w-8 h-8 text-indigo-600 mx-auto animate-pulse" />
                  <p className="text-sm font-black font-ios text-slate-800">
                    جاري تجهيز محرر PDF المباشر...
                  </p>
                </div>
              }
            >
              <LazyPdfEditorTool
                embeddedMode
                initialPdfUrl={book.pdfUrl}
                initialPdfName={safeFilename}
                initialPage={currentPage}
                onCloseEditor={() => setMode('preview')}
              />
            </Suspense>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
            {/* Chapters TOC Sidebar (Desktop) */}
            {chapters.length > 0 && (
              <aside className="hidden lg:flex lg:w-80 shrink-0 border-l border-white/85 bg-[#F4F7FB] flex-col min-h-0">
                <div className="px-4 py-3 border-b border-slate-200/70 flex items-center justify-between">
                  <span className="text-xs font-black font-ios text-slate-800 flex items-center gap-1.5">
                    <List className="w-4 h-4 text-indigo-600" />
                    <span>فهرس الفصول والدروس</span>
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">{chapters.length}</span>
                </div>
                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                  {chapters.map((ch, idx) => {
                    const nextChPage = chapters[idx + 1]?.page ?? totalPages + 1;
                    const chStart = ch.page || 1;
                    const isActiveChapter = currentPage >= chStart && currentPage < nextChPage;
                    return (
                      <button
                        key={`${ch.title}-${idx}`}
                        type="button"
                        onClick={() => jumpToPage(chStart)}
                        className={`w-full text-right p-2.5 rounded-2xl transition cursor-pointer ${
                          isActiveChapter
                            ? 'clay-pill-active bg-white text-indigo-800 ring-1 ring-indigo-300'
                            : 'clay-card bg-white/75 text-slate-700 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold font-ios leading-snug">
                            {ch.title}
                          </span>
                          {ch.page && (
                            <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-md bg-slate-100 text-indigo-700 shrink-0">
                              ص {ch.page}
                            </span>
                          )}
                        </div>
                        {ch.topics && ch.topics.length > 0 && (
                          <p className="text-[10px] text-slate-500 font-ios mt-1 line-clamp-2">
                            {ch.topics.join(' · ')}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </aside>
            )}

            {/* Main PDF Reader Stage */}
            <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#DFE6F1]">
              {/* Reader Toolbar */}
              <div className="px-3 sm:px-4 py-2 bg-[#EEF2F7] border-b border-white/80 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-1.5">
                  {chapters.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowTocMobile((v) => !v)}
                      className="lg:hidden min-h-[36px] px-2.5 rounded-xl clay-btn text-xs font-bold font-ios text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <List className="w-3.5 h-3.5" />
                      <span>الفهرس</span>
                    </button>
                  )}

                  <div dir="ltr" className="clay-inset px-1.5 py-1 rounded-xl inline-flex items-center gap-1">
                    <button
                      type="button"
                      disabled={currentPage <= 1 || docLoading}
                      onClick={() => jumpToPage(currentPage - 1)}
                      aria-label="الصفحة السابقة"
                      className="w-8 h-8 rounded-lg clay-btn flex items-center justify-center disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        jumpToPage(Number(pageInput) || 1);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-mono font-bold text-slate-800 px-1"
                    >
                      <input
                        type="number"
                        min={1}
                        max={totalPages}
                        value={pageInput}
                        onChange={(e) => setPageInput(e.target.value)}
                        onBlur={() => jumpToPage(Number(pageInput) || currentPage)}
                        aria-label="رقم الصفحة"
                        className="w-11 text-center bg-white rounded-md py-0.5 outline-none focus:ring-2 focus:ring-indigo-400 tabular-nums"
                      />
                      <span className="text-slate-500 tabular-nums">/ {totalPages}</span>
                    </form>
                    <button
                      type="button"
                      disabled={currentPage >= totalPages || docLoading}
                      onClick={() => jumpToPage(currentPage + 1)}
                      aria-label="الصفحة التالية"
                      className="w-8 h-8 rounded-lg clay-btn flex items-center justify-center disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoomScale((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
                    aria-label="تصغير"
                    className="w-8 h-8 rounded-xl clay-btn flex items-center justify-center text-slate-700 cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-mono font-bold text-slate-700 min-w-[40px] text-center tabular-nums">
                    {Math.round(zoomScale * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomScale((z) => Math.min(2.2, +(z + 0.15).toFixed(2)))}
                    aria-label="تكبير"
                    className="w-8 h-8 rounded-xl clay-btn flex items-center justify-center text-slate-700 cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    aria-label="تدوير الصفحة"
                    className="w-8 h-8 rounded-xl clay-btn flex items-center justify-center text-slate-700 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('edit')}
                    className="hidden sm:inline-flex min-h-[34px] px-3 rounded-xl clay-purple-soft text-xs font-black font-ios text-indigo-700 items-center gap-1.5 cursor-pointer"
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    <span>تظليل وتحرير الصفحة</span>
                  </button>
                </div>
              </div>

              {/* Mobile Collapsible TOC Drawer */}
              {showTocMobile && chapters.length > 0 && (
                <div className="lg:hidden bg-[#F4F7FB] border-b border-slate-200 p-3 max-h-60 overflow-y-auto space-y-1.5 shrink-0">
                  {chapters.map((ch, idx) => (
                    <button
                      key={`${ch.title}-m-${idx}`}
                      type="button"
                      onClick={() => jumpToPage(ch.page || 1)}
                      className="w-full text-right p-2 rounded-xl bg-white/90 border border-slate-200/70 flex items-center justify-between gap-2 text-xs font-bold font-ios text-slate-800 cursor-pointer"
                    >
                      <span className="truncate">{ch.title}</span>
                      {ch.page && (
                        <span className="font-mono text-[10px] text-indigo-700 shrink-0">
                          ص {ch.page}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {/* Canvas Viewport */}
              <div
                ref={stageRef}
                className="flex-1 overflow-auto p-3 sm:p-5 flex justify-center items-start"
              >
                {docLoading ? (
                  <div className="clay-card p-8 my-auto text-center space-y-3 max-w-sm">
                    <BookOpen className="w-8 h-8 text-indigo-600 mx-auto animate-pulse" />
                    <p className="text-xs sm:text-sm font-bold font-ios text-slate-700">
                      جاري تجهيز صفحات الكتاب للمعاينة...
                    </p>
                  </div>
                ) : docError ? (
                  <div className="clay-card p-6 my-auto text-center space-y-3 max-w-md">
                    <p className="text-xs sm:text-sm font-bold font-ios text-rose-700">{docError}</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      <a
                        href={book.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="clay-apple-blue px-4 py-2 rounded-xl text-xs font-bold text-white font-ios inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>فتح الملف مباشرة</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div
                    dir="ltr"
                    className="relative bg-white shadow-xl rounded-sm overflow-hidden shrink-0 my-auto"
                  >
                    <canvas ref={canvasRef} className="block" />
                    <div
                      ref={textLayerRef}
                      className="absolute inset-0 overflow-hidden leading-none select-text cursor-text"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
