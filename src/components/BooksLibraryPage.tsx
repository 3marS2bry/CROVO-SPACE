import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  Bookmark,
  BookmarkCheck,
  Download,
  ExternalLink,
  Eye,
  FileText,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { BookItem } from '../types';
import { api } from '../utils/api';
import { getCachedBooks, isBooksFresh, setFastBooks } from '../utils/fastStore';

interface BooksLibraryPageProps {
  onBackToLibrary?: () => void;
}

const SAVED_BOOKS_STORAGE_KEY = 'crovo_saved_books_v1';

function buildDownloadHref(pdfUrl: string): string {
  if (!pdfUrl) return '';
  if (pdfUrl.startsWith('/api/books/') && pdfUrl.endsWith('/file')) {
    return `${pdfUrl}?download=1`;
  }
  if (pdfUrl.startsWith('/api/media/') && !pdfUrl.includes('download=1')) {
    return `${pdfUrl}${pdfUrl.includes('?') ? '&' : '?'}download=1`;
  }
  return pdfUrl;
}

function buildSafeFilename(book: BookItem): string {
  const base = book.title
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .slice(0, 60);
  return `${base || book.id}.pdf`;
}

export const BooksLibraryPage: React.FC<BooksLibraryPageProps> = ({ onBackToLibrary }) => {
  const [books, setBooks] = useState<BookItem[]>(() => getCachedBooks() || []);
  const [loading, setLoading] = useState(() => !getCachedBooks());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [brokenCovers, setBrokenCovers] = useState<Record<string, boolean>>({});
  const [previewBook, setPreviewBook] = useState<BookItem | null>(null);
  const [savedBookIds, setSavedBookIds] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = localStorage.getItem(SAVED_BOOKS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const loadBooks = useCallback(async (force = false) => {
    const cached = getCachedBooks();
    if (!force && isBooksFresh() && cached) {
      setBooks(cached);
      setLoading(false);
      setLoadError(null);
      return;
    }

    if (!cached) {
      setLoading(true);
    }
    setLoadError(null);
    try {
      const res = await api.getBooks();
      const incoming = Array.isArray(res.books) ? res.books : [];
      if (res.quotaDegraded && incoming.length === 0 && cached && cached.length > 0) {
        setBooks(cached);
      } else {
        setBooks(incoming);
        if (!res.quotaDegraded) {
          setFastBooks(incoming);
        }
      }
    } catch (err) {
      if (cached && cached.length > 0) {
        setBooks(cached);
      } else {
        setLoadError(
          err instanceof Error && err.message
            ? err.message
            : 'تعذر تحميل قائمة الكتب والمصادر حالياً.'
        );
        setBooks([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBooks(false);
    const onBooksUpdated = () => {
      const fresh = getCachedBooks();
      if (fresh) {
        setBooks(fresh);
        setLoading(false);
      } else {
        void loadBooks(true);
      }
    };
    window.addEventListener('crovo:books-updated', onBooksUpdated);
    return () => window.removeEventListener('crovo:books-updated', onBooksUpdated);
  }, [loadBooks]);

  const toggleSaveBook = (bookId: string) => {
    const next = { ...savedBookIds, [bookId]: !savedBookIds[bookId] };
    setSavedBookIds(next);
    try {
      localStorage.setItem(SAVED_BOOKS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    showToast(next[bookId] ? 'تم حفظ الكتاب في مكتبتك المحفوظة' : 'تمت إزالة الكتاب من المحفوظات');
  };

  const handleShare = async (book: BookItem) => {
    const shareData = {
      title: book.title,
      text: book.description,
      url: window.location.href,
    };
    if (typeof navigator !== 'undefined' && navigator.share && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${book.title}\n${window.location.href}`);
      showToast('تم نسخ رابط الكتاب إلى الحافظة');
    } catch {
      showToast('تعذر نسخ الرابط');
    }
  };

  const handleOpenPreview = (book: BookItem) => {
    setPreviewBook(book);
    void api
      .trackEvent({
        eventType: 'book_view',
        query: book.title.slice(0, 60),
        grade: book.grade,
        section: book.subject,
      })
      .catch(() => {});
  };

  const handleRecordDownload = (book: BookItem) => {
    setBooks((prev) =>
      prev.map((item) =>
        item.id === book.id
          ? { ...item, downloadsCount: (item.downloadsCount || 0) + 1 }
          : item
      )
    );
    void api.trackBookDownload(book.id).catch(() => {});
    void api
      .trackEvent({
        eventType: 'book_download',
        query: book.title.slice(0, 60),
        grade: book.grade,
        section: book.subject,
      })
      .catch(() => {});
    showToast('جاري بدء تحميل ملف PDF...');
  };

  const publishedBooks = useMemo(
    () => books.filter((book) => book.isPublished && Boolean(book.pdfUrl) && book.pdfUrl !== '#'),
    [books]
  );

  const filteredBooks = useMemo(() => {
    return publishedBooks.filter((book) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.trim().toLowerCase();
      const hay = `${book.title} ${book.description} ${book.category || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [publishedBooks, searchQuery]);

  return (
    <section
      data-testid="books-library-page"
      className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-6"
      dir="rtl"
    >
      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-xl text-xs sm:text-sm font-ios font-bold animate-modal-pop flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Hero Header Card */}
      <div className="clay-card ambient-ice p-5 sm:p-8 text-right relative overflow-hidden border border-white/90">
        <div className="relative z-10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-3xl font-black font-ios text-slate-900">
                الكتب والمذكرات
              </h1>
              <span className="px-3 py-1 rounded-full clay-inset text-xs font-bold text-indigo-700 font-decorative">
                {filteredBooks.length} كتاب ومذكرة PDF
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 font-ios font-medium leading-relaxed max-w-2xl">
              مكتبة موحدة لجميع الكتب والمذكرات والملخصات التعليمية (PDF) مع دعم القراءة الفورية والتحميل الآمن.
            </p>
          </div>
        </div>

        {/* Search Bar Only (No Subject or Grade Pills) */}
        <div className="relative z-10 mt-5 pt-4 border-t border-white/70">
          <div className="relative max-w-xl">
            <input
              type="text"
              data-testid="books-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم الكتاب أو المذكرة..."
              className="w-full pl-9 pr-9 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-slate-800 clay-inset border-none outline-none placeholder:text-slate-400 font-ios"
            />
            <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-indigo-400 pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="absolute left-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Unified Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="clay-card p-4 h-72 animate-pulse bg-white/70 rounded-3xl" />
          ))}
        </div>
      ) : loadError ? (
        <div className="clay-card p-8 text-center space-y-3">
          <BookMarked className="w-10 h-10 text-rose-400 mx-auto" />
          <p className="text-sm font-bold font-ios text-slate-700">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadBooks(true)}
            className="clay-purple-soft px-4 py-2 rounded-full text-xs font-bold font-ios inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="clay-card p-10 text-center space-y-3">
          <BookMarked className="w-12 h-12 text-indigo-400 mx-auto" />
          <p className="text-sm sm:text-base font-bold font-ios text-slate-700">
            {publishedBooks.length === 0
              ? 'لا توجد كتب أو مذكرات منشورة حالياً. سيتم إضافتها من لوحة الإدارة قريباً.'
              : 'لا توجد كتب أو مذكرات مطابقة لبحثك الحالي.'}
          </p>
          {publishedBooks.length > 0 && searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="clay-purple-soft px-4 py-2 rounded-full text-xs font-bold font-ios cursor-pointer"
            >
              عرض جميع الكتب
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {filteredBooks.map((book) => {
            const isSaved = Boolean(savedBookIds[book.id]);
            const hasValidCover = Boolean(book.coverUrl && !brokenCovers[book.id]);
            const downloadHref = buildDownloadHref(book.pdfUrl);
            return (
              <article
                key={book.id}
                data-testid={`book-card-${book.id}`}
                className="clay-card p-3 sm:p-5 flex flex-col justify-between gap-3 text-right rounded-3xl border border-white/90 hover:scale-[1.01] transition-transform"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-mono text-slate-500">
                      {book.fileSize ? `${book.fileSize} · PDF` : 'PDF'}
                    </span>
                    {book.category && (
                      <span className="text-[10px] font-bold font-decorative px-2 py-0.5 rounded-lg clay-inset text-indigo-700 truncate max-w-[70%]">
                        {book.category}
                      </span>
                    )}
                  </div>

                  {/* Cover Preview Button */}
                  <button
                    type="button"
                    onClick={() => handleOpenPreview(book)}
                    className="w-full h-28 sm:h-36 rounded-2xl clay-inset flex flex-col items-center justify-center gap-1.5 text-indigo-600 relative overflow-hidden cursor-pointer group"
                    aria-label={`معاينة ${book.title}`}
                  >
                    {hasValidCover ? (
                      <img
                        src={book.coverUrl}
                        alt={book.title}
                        loading="lazy"
                        decoding="async"
                        onError={() =>
                          setBrokenCovers((prev) => ({ ...prev, [book.id]: true }))
                        }
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <>
                        <FileText className="w-8 h-8 sm:w-10 sm:h-10 text-indigo-600 drop-shadow-sm" />
                        <span className="text-[10px] font-bold font-decorative text-slate-700 px-2 text-center">
                          مذكرة PDF
                        </span>
                      </>
                    )}
                    <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-lg bg-slate-900/75 text-white text-[9.5px] font-bold font-ios opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                      <Eye className="w-2.5 h-2.5" />
                      <span>معاينة</span>
                    </span>
                  </button>

                  <h3 className="text-xs sm:text-sm font-black font-ios text-slate-900 line-clamp-2 leading-snug">
                    {book.title}
                  </h3>

                  {book.description && (
                    <p className="text-[11px] text-slate-600 font-ios line-clamp-2 leading-relaxed">
                      {book.description}
                    </p>
                  )}

                  {book.downloadsCount > 0 && (
                    <div className="text-[10px] font-mono text-slate-500">
                      {book.downloadsCount} تحميل
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-2 border-t border-slate-200/70 flex flex-col gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenPreview(book)}
                      className="flex-1 clay-purple-soft py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 font-ios cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                      <span>قراءة</span>
                    </button>

                    <a
                      href={downloadHref}
                      download={buildSafeFilename(book)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleRecordDownload(book)}
                      className="flex-1 clay-apple-blue py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold text-white flex items-center justify-center gap-1 font-ios shadow-sm whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>تحميل</span>
                    </a>
                  </div>

                  <div className="flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleShare(book)}
                      title="مشاركة الكتاب"
                      aria-label="مشاركة الكتاب"
                      className="flex-1 py-1.5 px-2 rounded-xl clay-btn text-slate-600 hover:text-indigo-600 flex items-center justify-center gap-1 cursor-pointer text-[11px] font-bold font-ios"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>مشاركة</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleSaveBook(book.id)}
                      title={isSaved ? 'إزالة من المحفوظات' : 'حفظ الكتاب'}
                      aria-label="حفظ الكتاب"
                      className={`p-1.5 px-2.5 rounded-xl clay-btn flex items-center justify-center cursor-pointer ${
                        isSaved ? 'text-indigo-600 bg-indigo-50/80' : 'text-slate-600 hover:text-indigo-600'
                      }`}
                    >
                      {isSaved ? (
                        <BookmarkCheck className="w-3.5 h-3.5 fill-indigo-600" />
                      ) : (
                        <Bookmark className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Inline PDF Preview Modal */}
      {previewBook && (
        <div
          data-testid="book-preview-modal"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/55"
          dir="rtl"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewBook(null);
          }}
        >
          <div className="w-full sm:max-w-4xl bg-[#EEF2F7] rounded-t-3xl sm:rounded-3xl clay-card border border-white/90 flex flex-col h-[92dvh] sm:h-[88vh] overflow-hidden animate-modal-pop">
            <div className="px-4 sm:px-6 py-3 bg-[#F1F5FA] border-b border-white/85 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-black font-ios text-slate-900 truncate">
                  {previewBook.title}
                </h3>
                <p className="text-[11px] text-slate-600 font-ios truncate">
                  مذكرة PDF تعليمية{previewBook.fileSize ? ` · ${previewBook.fileSize}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={buildDownloadHref(previewBook.pdfUrl)}
                  download={buildSafeFilename(previewBook)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleRecordDownload(previewBook)}
                  className="clay-apple-blue px-3 py-1.5 rounded-xl text-xs font-bold text-white font-ios flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تحميل PDF</span>
                </a>
                <a
                  href={previewBook.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="clay-btn px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 font-ios hidden sm:inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>فتح خارجي</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewBook(null)}
                  aria-label="إغلاق المعاينة"
                  className="p-2 rounded-xl clay-btn text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-100 relative">
              <iframe
                src={previewBook.pdfUrl}
                title={previewBook.title}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
