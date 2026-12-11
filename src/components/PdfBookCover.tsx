import React, { useEffect, useRef, useState } from 'react';
import { BookOpen } from 'lucide-react';
import type { BookItem } from '../types';
import { loadPdfJs } from './tools/pdfLoader';

const coverCache = new Map<string, string>();
const failedCache = new Set<string>();

interface PdfBookCoverProps {
  book: BookItem;
  className?: string;
}

export const PdfBookCover: React.FC<PdfBookCoverProps> = ({ book, className = '' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [renderedSrc, setRenderedSrc] = useState<string | null>(() => {
    if (book.coverUrl) return book.coverUrl;
    return coverCache.get(book.pdfUrl) || null;
  });
  const [imgBroken, setImgBroken] = useState(false);

  useEffect(() => {
    if (book.coverUrl && !imgBroken) {
      setRenderedSrc(book.coverUrl);
      return;
    }
    const cached = coverCache.get(book.pdfUrl);
    if (cached) {
      setRenderedSrc(cached);
      return;
    }
    if (!book.pdfUrl || book.pdfUrl === '#' || failedCache.has(book.pdfUrl)) return;

    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    let cancelled = false;
    const renderFirstPage = async () => {
      let doc: any = null;
      let page: any = null;
      const canvas = document.createElement('canvas');
      try {
        const pdfjsLib = await loadPdfJs();
        if (cancelled) return;
        const loadingTask = pdfjsLib.getDocument({
          url: book.pdfUrl,
          rangeChunkSize: 65536,
          disableAutoFetch: true,
          disableStream: true,
        });
        doc = await loadingTask.promise;
        if (cancelled) return;
        page = await doc.getPage(1);
        if (cancelled) return;
        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = 340;
        const scale = Math.max(0.35, Math.min(1.5, targetWidth / Math.max(1, baseViewport.width)));
        const viewport = page.getViewport({ scale });
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
        if (cancelled) return;
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        coverCache.set(book.pdfUrl, dataUrl);
        setRenderedSrc(dataUrl);
      } catch {
        failedCache.add(book.pdfUrl);
      } finally {
        canvas.width = 0;
        canvas.height = 0;
        try {
          page?.cleanup?.();
          await doc?.destroy?.();
        } catch {
          // ignore cleanup
        }
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          void renderFirstPage();
        }
      },
      { rootMargin: '160px' }
    );
    observer.observe(el);

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [book.coverUrl, book.pdfUrl, imgBroken]);

  const isEn = book.language === 'en';
  const gradeTag =
    book.grade === 'bac1'
      ? isEn
        ? '1st Secondary'
        : 'الأول الثانوي'
      : book.grade === 'bac2'
      ? isEn
        ? '2nd Baccalaureate'
        : 'الثاني البكالوريا'
      : 'CROVO SPACE';
  const accentGrad =
    book.grade === 'bac1'
      ? 'from-indigo-600 via-blue-600 to-sky-600'
      : book.term === 'term2'
      ? 'from-emerald-600 via-teal-600 to-cyan-700'
      : 'from-slate-800 via-indigo-800 to-violet-800';

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden select-none ${className}`}
    >
      {/* Structured Typographic Cover Fallback / Backdrop */}
      <div
        className={`w-full h-full bg-gradient-to-br ${accentGrad} p-3.5 sm:p-4 flex flex-col justify-between text-white`}
        dir={isEn ? 'ltr' : 'rtl'}
      >
        <div className="flex items-center justify-between gap-2 text-[10px] font-bold tracking-wide text-white/90">
          <span className="uppercase">{gradeTag}</span>
          {book.pageCount && (
            <span className="font-mono tabular-nums text-white/85">
              {book.pageCount}p
            </span>
          )}
        </div>

        <div className="space-y-1.5 my-auto">
          <div className="w-8 h-8 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center mb-2">
            <BookOpen className="w-4 h-4 text-white" />
          </div>
          <p className="text-xs sm:text-sm font-black font-ios leading-snug line-clamp-3">
            {book.title}
          </p>
          {book.subtitle && (
            <p className="text-[10px] text-white/80 font-ios line-clamp-2">
              {book.subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-[10px] text-white/80 border-t border-white/20 pt-2">
          <span className="font-bold">CROVO SPACE</span>
          <span className="font-mono uppercase">{isEn ? 'EN · PDF' : 'AR · PDF'}</span>
        </div>
      </div>

      {/* Rendered PDF First Page Cover */}
      {renderedSrc && !imgBroken && (
        <img
          src={renderedSrc}
          alt={book.title}
          loading="lazy"
          decoding="async"
          onError={() => {
            setImgBroken(true);
            setRenderedSrc(null);
          }}
          className="absolute inset-0 w-full h-full object-cover object-top bg-white transition-transform duration-300 group-hover:scale-[1.03]"
        />
      )}
    </div>
  );
};
