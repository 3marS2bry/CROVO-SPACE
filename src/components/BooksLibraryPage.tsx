import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  GraduationCap,
  Layers,
  PenLine,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { BookItem } from '../types';
import {
  mergeBooksWithOfficialCatalog,
  resolveBookBySlugOrId,
} from '../data/officialBooks';
import { api } from '../utils/api';
import { getCachedBooks, isBooksFresh, setFastBooks } from '../utils/fastStore';
import { applyBookSeo } from '../utils/seo';
import { PdfBookCover } from './PdfBookCover';
import {
  BookReaderModal,
  buildBookDownloadHref,
  buildBookSafeFilename,
} from './BookReaderModal';

interface BooksLibraryPageProps {
  onBackToLibrary?: () => void;
}

type GradeFilter = 'all' | 'bac1' | 'bac2';
type TermFilter = 'all' | 'full_year' | 'term1' | 'term2';
type LangFilter = 'all' | 'ar' | 'en';

const SAVED_BOOKS_STORAGE_KEY = 'crovo_saved_books_v1';

function readInitialBookQueryParam(): { slug: string | null; mode: 'preview' | 'edit' } {
  if (typeof window === 'undefined') return { slug: null, mode: 'preview' };
  const params = new URLSearchParams(window.location.search);
  const slug = params.get('book');
  const mode = params.get('mode') === 'edit' ? 'edit' : 'preview';
  return { slug, mode };
}

function getGradeLabel(grade: BookItem['grade']): string {
  if (grade === 'bac1') return 'الصف الأول الثانوي';
  if (grade === 'bac2') return 'الصف الثاني البكالوريا';
  return 'أولى وتانية بكالوريا';
}

function getTermLabel(term?: BookItem['term']): string {
  if (term === 'full_year') return 'العام كاملًا (ترم 1 و2)';
  if (term === 'term1') return 'الترم الأول';
  if (term === 'term2') return 'الترم الثاني';
  return 'شامل';
}

function getLanguageLabel(lang?: BookItem['language']): string {
  if (lang === 'en') return 'لغات · English';
  return 'النسخة العربية';
}

export const BooksLibraryPage: React.FC<BooksLibraryPageProps> = ({ onBackToLibrary }) => {
  const [books, setBooks] = useState<BookItem[]>(() =>
    mergeBooksWithOfficialCatalog(getCachedBooks() || [])
  );
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>('all');
  const [termFilter, setTermFilter] = useState<TermFilter>('all');
  const [langFilter, setLangFilter] = useState<LangFilter>('all');
  const [savedOnly, setSavedOnly] = useState(false);
  const [expandedChaptersMap, setExpandedChaptersMap] = useState<Record<string, boolean>>({});

  const [readerState, setReaderState] = useState<{
    book: BookItem;
    mode: 'preview' | 'edit';
    page: number;
  } | null>(null);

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
      setBooks(mergeBooksWithOfficialCatalog(cached));
      return;
    }

    setRefreshing(true);
    try {
      const res = await api.getBooks();
      const incoming = Array.isArray(res.books) ? res.books : [];
      if (res.quotaDegraded && incoming.length === 0 && cached && cached.length > 0) {
        setBooks(mergeBooksWithOfficialCatalog(cached));
      } else {
        const merged = mergeBooksWithOfficialCatalog(incoming);
        setBooks(merged);
        if (!res.quotaDegraded && incoming.length > 0) {
          setFastBooks(incoming);
        }
      }
    } catch {
      if (cached && cached.length > 0) {
        setBooks(mergeBooksWithOfficialCatalog(cached));
      } else {
        setBooks(mergeBooksWithOfficialCatalog([]));
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadBooks(false);
    const onBooksUpdated = () => {
      const fresh = getCachedBooks();
      if (fresh) {
        setBooks(mergeBooksWithOfficialCatalog(fresh));
      } else {
        void loadBooks(true);
      }
    };
    window.addEventListener('crovo:books-updated', onBooksUpdated);
    return () => window.removeEventListener('crovo:books-updated', onBooksUpdated);
  }, [loadBooks]);

  const publishedBooks = useMemo(
    () => books.filter((book) => book.isPublished && Boolean(book.pdfUrl) && book.pdfUrl !== '#'),
    [books]
  );

  // Sync deep-link ?book=<slug> on mount and browser back/forward
  useEffect(() => {
    const syncFromUrl = () => {
      const { slug, mode } = readInitialBookQueryParam();
      if (!slug) {
        setReaderState(null);
        return;
      }
      const matched = resolveBookBySlugOrId(publishedBooks, slug);
      if (matched) {
        setReaderState((prev) =>
          prev?.book.id === matched.id ? prev : { book: matched, mode, page: 1 }
        );
      }
    };
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, [publishedBooks]);

  // Apply dynamic SEO & Schema.org Book/CollectionPage metadata
  useEffect(() => {
    applyBookSeo(readerState?.book || null, publishedBooks);
  }, [readerState?.book, publishedBooks]);

  const openBookWorkspace = useCallback(
    (book: BookItem, mode: 'preview' | 'edit' = 'preview', page = 1) => {
      setReaderState({ book, mode, page });
      if (typeof window !== 'undefined') {
        const slug = book.slug || book.id;
        const target =
          mode === 'edit'
            ? `/books?book=${encodeURIComponent(slug)}&mode=edit`
            : `/books?book=${encodeURIComponent(slug)}`;
        if (`${window.location.pathname}${window.location.search}` !== target) {
          window.history.pushState(null, '', target);
        }
      }
      void api
        .trackEvent({
          eventType: 'book_view',
          query: book.title.slice(0, 60),
          grade: book.grade === 'all' ? undefined : book.grade,
          section: book.subject === 'general' ? undefined : book.subject,
        })
        .catch(() => {});
    },
    []
  );

  const closeBookWorkspace = useCallback(() => {
    setReaderState(null);
    if (typeof window !== 'undefined' && window.location.pathname === '/books' && window.location.search) {
      window.history.replaceState(null, '', '/books');
    }
  }, []);

  const toggleSaveBook = (bookId: string) => {
    const next = { ...savedBookIds, [bookId]: !savedBookIds[bookId] };
    setSavedBookIds(next);
    try {
      localStorage.setItem(SAVED_BOOKS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    showToast(next[bookId] ? 'تم حفظ الكتاب في قائمتك المحفوظة' : 'تمت إزالة الكتاب من المحفوظات');
  };

  const handleShare = async (book: BookItem) => {
    const slug = book.slug || book.id;
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/books?book=${encodeURIComponent(slug)}`
        : '';
    const shareData = {
      title: book.title,
      text: book.subtitle || book.description,
      url: shareUrl,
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
      await navigator.clipboard.writeText(`${book.title}\n${shareUrl}`);
      showToast('تم نسخ رابط الكتاب للمشاركة');
    } catch {
      showToast('تعذر نسخ الرابط');
    }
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
        grade: book.grade === 'all' ? undefined : book.grade,
        section: book.subject === 'general' ? undefined : book.subject,
      })
      .catch(() => {});
    showToast('بدأ تحميل ملف PDF...');
  };

  const savedCount = useMemo(
    () => publishedBooks.filter((b) => Boolean(savedBookIds[b.id])).length,
    [publishedBooks, savedBookIds]
  );

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedBooks.filter((book) => {
      if (gradeFilter !== 'all' && book.grade !== gradeFilter && book.grade !== 'all') return false;
      if (termFilter !== 'all' && book.term && book.term !== termFilter) return false;
      if (termFilter !== 'all' && !book.term) return false;
      if (langFilter !== 'all' && (book.language || 'ar') !== langFilter) return false;
      if (savedOnly && !savedBookIds[book.id]) return false;
      if (!q) return true;
      const chaptersText = (book.chapters || [])
        .map((ch) => `${ch.title} ${(ch.topics || []).join(' ')}`)
        .join(' ');
      const hay = [
        book.title,
        book.subtitle || '',
        book.description,
        book.category || '',
        book.curriculumLevel || '',
        ...(book.topics || []),
        chaptersText,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [publishedBooks, gradeFilter, termFilter, langFilter, savedOnly, savedBookIds, searchQuery]);

  const hasActiveFilters =
    gradeFilter !== 'all' ||
    termFilter !== 'all' ||
    langFilter !== 'all' ||
    savedOnly ||
    Boolean(searchQuery.trim());

  const bac1Books = useMemo(
    () => filteredBooks.filter((b) => b.grade === 'bac1'),
    [filteredBooks]
  );
  const bac2Books = useMemo(
    () => filteredBooks.filter((b) => b.grade === 'bac2'),
    [filteredBooks]
  );
  const extraBooks = useMemo(
    () => filteredBooks.filter((b) => b.grade !== 'bac1' && b.grade !== 'bac2'),
    [filteredBooks]
  );

  const totalPagesCount = useMemo(
    () => publishedBooks.reduce((sum, b) => sum + (b.pageCount || 0), 0),
    [publishedBooks]
  );

  const renderBookCard = (book: BookItem) => {
    const isSaved = Boolean(savedBookIds[book.id]);
    const downloadHref = buildBookDownloadHref(book.pdfUrl);
    const safeFilename = buildBookSafeFilename(book);
    const isExpanded = Boolean(expandedChaptersMap[book.id]);
    const chapters = book.chapters || [];
    const topics = book.topics || [];
    const isEn = book.language === 'en';

    return (
      <article
        key={book.id}
        data-testid={`book-card-${book.id}`}
        className="clay-card p-4 sm:p-5 flex flex-col justify-between gap-4 text-right rounded-3xl border border-white/95 hover:shadow-lg transition-all duration-200"
      >
        <div className="space-y-3.5">
          {/* Structured Cover + Quick Hover Read Overlay */}
          <div className="flex gap-3.5 items-stretch">
            <button
              type="button"
              onClick={() => openBookWorkspace(book, 'preview', 1)}
              className="w-24 sm:w-28 h-32 sm:h-36 rounded-2xl overflow-hidden shadow-md border border-white/80 shrink-0 relative group cursor-pointer"
              aria-label={`معاينة ${book.title}`}
            >
              <PdfBookCover book={book} />
              <span className="absolute inset-x-0 bottom-0 py-1 bg-slate-900/80 text-white text-[10px] font-bold font-ios opacity-95 sm:opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                <Eye className="w-3 h-3" />
                <span>معاينة</span>
              </span>
            </button>

            <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5 space-y-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-indigo-700 font-ios">
                  <span className="truncate">
                    {getGradeLabel(book.grade)} · {getTermLabel(book.term)}
                  </span>
                  <span className="text-[10px] font-mono uppercase text-slate-500 shrink-0">
                    {isEn ? 'EN' : 'AR'}
                  </span>
                </div>

                <h3
                  dir={isEn ? 'ltr' : 'rtl'}
                  className={`text-sm sm:text-[15px] font-black font-ios text-slate-900 leading-snug line-clamp-2 ${
                    isEn ? 'text-left' : 'text-right'
                  }`}
                >
                  {book.title}
                </h3>

                {book.subtitle && (
                  <p className="text-[11px] font-bold text-slate-600 font-ios line-clamp-1">
                    {book.subtitle}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-slate-500 pt-1 border-t border-slate-200/70">
                {book.pageCount && <span>{book.pageCount} صفحة</span>}
                {book.fileSize && <span>{book.fileSize}</span>}
                <span>{getLanguageLabel(book.language)}</span>
                {book.downloadsCount > 0 && <span>{book.downloadsCount} تحميل</span>}
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-600 font-ios leading-relaxed line-clamp-3">
            {book.description}
          </p>

          {/* Compact Topic Summary (plain text, zero pill clutter) */}
          {topics.length > 0 && (
            <div className="clay-inset px-3 py-2 rounded-2xl text-[11px] font-ios text-slate-700 leading-relaxed">
              <span className="font-black text-slate-900">أبرز الموضوعات: </span>
              <span>{topics.slice(0, 4).join(' · ')}</span>
              {topics.length > 4 && <span className="text-indigo-700 font-bold"> ...</span>}
            </div>
          )}

          {/* Expandable Chapters Index */}
          {chapters.length > 0 && (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() =>
                  setExpandedChaptersMap((prev) => ({ ...prev, [book.id]: !prev[book.id] }))
                }
                className="w-full py-1.5 px-3 rounded-xl clay-btn text-[11px] font-bold font-ios text-slate-700 hover:text-indigo-700 flex items-center justify-between cursor-pointer"
              >
                <span>فهرس الفصول ({chapters.length}) — انتقال مباشر</span>
                {isExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {isExpanded && (
                <div className="clay-inset p-2.5 rounded-2xl space-y-1 max-h-52 overflow-y-auto">
                  {chapters.map((ch, idx) => (
                    <button
                      key={`${book.id}-ch-${idx}`}
                      type="button"
                      onClick={() => openBookWorkspace(book, 'preview', ch.page || 1)}
                      className="w-full text-right px-2.5 py-1.5 rounded-xl hover:bg-white/90 text-[11px] font-ios text-slate-700 hover:text-indigo-700 flex items-center justify-between gap-2 transition cursor-pointer"
                    >
                      <span className="truncate font-bold">{ch.title}</span>
                      {ch.page && (
                        <span className="font-mono text-[10px] text-indigo-600 tabular-nums shrink-0">
                          ص {ch.page}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="pt-3 border-t border-slate-200/80 space-y-2">
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              data-testid={`book-preview-btn-${book.id}`}
              onClick={() => openBookWorkspace(book, 'preview', 1)}
              className="min-h-[38px] clay-purple-soft px-2 rounded-xl text-[11px] sm:text-xs font-black flex items-center justify-center gap-1 font-ios cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>معاينة</span>
            </button>

            <button
              type="button"
              data-testid={`book-edit-btn-${book.id}`}
              onClick={() => openBookWorkspace(book, 'edit', 1)}
              className="min-h-[38px] clay-btn px-2 rounded-xl text-[11px] sm:text-xs font-black text-indigo-700 hover:bg-white flex items-center justify-center gap-1 font-ios cursor-pointer"
            >
              <PenLine className="w-3.5 h-3.5 shrink-0" />
              <span>تحرير مباشر</span>
            </button>

            <a
              href={downloadHref}
              download={safeFilename}
              data-testid={`book-download-btn-${book.id}`}
              onClick={() => handleRecordDownload(book)}
              className="min-h-[38px] clay-apple-blue px-2 rounded-xl text-[11px] sm:text-xs font-black text-white flex items-center justify-center gap-1 font-ios shadow-sm whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>تحميل</span>
            </a>
          </div>

          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => void handleShare(book)}
              className="flex-1 py-1.5 px-2 rounded-xl clay-btn text-slate-600 hover:text-indigo-600 flex items-center justify-center gap-1 cursor-pointer text-[11px] font-bold font-ios"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>نسخ رابط الكتاب</span>
            </button>

            <button
              type="button"
              onClick={() => toggleSaveBook(book.id)}
              aria-label={isSaved ? 'إزالة من المحفوظات' : 'حفظ الكتاب'}
              className={`py-1.5 px-3 rounded-xl clay-btn flex items-center justify-center gap-1 cursor-pointer text-[11px] font-bold font-ios ${
                isSaved ? 'text-indigo-700 bg-indigo-50/80' : 'text-slate-600 hover:text-indigo-600'
              }`}
            >
              {isSaved ? (
                <BookmarkCheck className="w-3.5 h-3.5 fill-indigo-600" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )}
              <span>{isSaved ? 'محفوظ' : 'حفظ'}</span>
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <section
      data-testid="books-library-page"
      className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-9 space-y-6"
      dir="rtl"
    >
      {toastMsg && (
        <div
          role="status"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-xl text-xs sm:text-sm font-ios font-bold animate-modal-pop flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Hero Header & Organized Filter Controls */}
      <header className="clay-card ambient-ice p-5 sm:p-8 text-right relative overflow-hidden border border-white/95 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold font-ios text-indigo-700">
              {onBackToLibrary && (
                <button
                  type="button"
                  onClick={onBackToLibrary}
                  className="clay-btn px-3 py-1 rounded-xl text-slate-700 hover:text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>المكتبة</span>
                </button>
              )}
              <span>منهج البرمجة والذكاء الاصطناعي · CROVO SPACE</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black font-ios text-slate-900 leading-tight">
              مكتبة كتب البرمجة والذكاء الاصطناعي (PDF)
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 font-ios font-medium leading-relaxed">
              تصفح جميع الكتب الدراسية الرسمية للصف الأول الثانوي والثاني البكالوريا بالنسختين العربية والإنجليزية (لغات) مع المعاينة الفورية بالفصول، التحرير والتظليل المباشر على صفحات PDF، والتحميل الكامل.
            </p>
          </div>

          {/* Crisp Numeric Summary */}
          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="clay-inset px-3.5 py-2.5 rounded-2xl text-center">
              <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-indigo-700">
                {publishedBooks.length}
              </div>
              <div className="text-[10px] sm:text-[11px] font-bold font-ios text-slate-600">
                كتاب PDF
              </div>
            </div>
            <div className="clay-inset px-3.5 py-2.5 rounded-2xl text-center">
              <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-slate-900">
                {totalPagesCount}
              </div>
              <div className="text-[10px] sm:text-[11px] font-bold font-ios text-slate-600">
                إجمالي الصفحات
              </div>
            </div>
            <div className="clay-inset px-3.5 py-2.5 rounded-2xl text-center">
              <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-emerald-700">
                2
              </div>
              <div className="text-[10px] sm:text-[11px] font-bold font-ios text-slate-600">
                عربي · لغات
              </div>
            </div>
          </div>
        </div>

        {/* Search + Segmented Filters */}
        <div className="pt-4 border-t border-white/80 space-y-3">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1 max-w-xl">
              <input
                type="text"
                data-testid="books-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم الكتاب أو الفصل أو الموضوع (مثل: التشفير، Python، الأمن السيبراني، LLM)..."
                className="w-full pl-9 pr-10 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold text-slate-800 clay-inset border-none outline-none placeholder:text-slate-400 font-ios"
              />
              <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-indigo-500 pointer-events-none" />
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

            <div className="flex flex-wrap items-center gap-2">
              {savedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setSavedOnly((v) => !v)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold font-ios inline-flex items-center gap-1.5 cursor-pointer ${
                    savedOnly ? 'clay-apple-blue text-white' : 'clay-btn text-slate-700'
                  }`}
                >
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  <span>المحفوظة ({savedCount})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void loadBooks(true)}
                disabled={refreshing}
                title="تحديث القائمة"
                className="px-3 py-2 rounded-xl clay-btn text-xs font-bold font-ios text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>تحديث</span>
              </button>
            </div>
          </div>

          {/* Grade / Term / Language Segmented Controls */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {/* Grade Filter */}
            <div className="clay-inset p-1 rounded-2xl flex items-center gap-1" role="group" aria-label="تصفية حسب الصف">
              {(
                [
                  { id: 'all', label: 'كل الصفوف' },
                  { id: 'bac1', label: 'أولى ثانوي' },
                  { id: 'bac2', label: 'تانية بكالوريا' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`books-filter-grade-${opt.id}`}
                  onClick={() => setGradeFilter(opt.id)}
                  className={`flex-1 py-1.5 px-2 rounded-xl text-[11px] sm:text-xs font-black font-ios transition cursor-pointer ${
                    gradeFilter === opt.id
                      ? 'clay-pill-active bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Term Filter */}
            <div className="clay-inset p-1 rounded-2xl flex items-center gap-1" role="group" aria-label="تصفية حسب الترم">
              {(
                [
                  { id: 'all', label: 'كل الفصول' },
                  { id: 'full_year', label: 'عام كامل' },
                  { id: 'term1', label: 'ترم 1' },
                  { id: 'term2', label: 'ترم 2' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`books-filter-term-${opt.id}`}
                  onClick={() => setTermFilter(opt.id)}
                  className={`flex-1 py-1.5 px-1.5 rounded-xl text-[11px] sm:text-xs font-black font-ios transition cursor-pointer ${
                    termFilter === opt.id
                      ? 'clay-pill-active bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Language Filter */}
            <div className="clay-inset p-1 rounded-2xl flex items-center gap-1" role="group" aria-label="تصفية حسب اللغة">
              {(
                [
                  { id: 'all', label: 'كل اللغات' },
                  { id: 'ar', label: 'عربي' },
                  { id: 'en', label: 'لغات (English)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`books-filter-lang-${opt.id}`}
                  onClick={() => setLangFilter(opt.id)}
                  className={`flex-1 py-1.5 px-2 rounded-xl text-[11px] sm:text-xs font-black font-ios transition cursor-pointer ${
                    langFilter === opt.id
                      ? 'clay-pill-active bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Catalog Content */}
      {filteredBooks.length === 0 ? (
        <div className="clay-card p-10 text-center space-y-3">
          <BookMarked className="w-12 h-12 text-indigo-400 mx-auto" />
          <p className="text-sm sm:text-base font-bold font-ios text-slate-700">
            لا توجد كتب مطابقة للبحث أو عوامل التصفية الحالية.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setGradeFilter('all');
                setTermFilter('all');
                setLangFilter('all');
                setSavedOnly(false);
              }}
              className="clay-purple-soft px-4 py-2 rounded-xl text-xs font-black font-ios cursor-pointer"
            >
              إعادة ضبط الفلاتر وعرض جميع الكتب
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Grade 1: 1st Secondary Section */}
          {bac1Books.length > 0 && (
            <section className="space-y-4" aria-labelledby="grade-bac1-heading">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl clay-purple-soft flex items-center justify-center text-indigo-700">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 id="grade-bac1-heading" className="text-lg sm:text-xl font-black font-ios text-slate-900">
                      الصف الأول الثانوي — العام الدراسي كاملًا
                    </h2>
                    <p className="text-xs font-ios text-slate-600">
                      كتاب السنة الكاملة (الترم الأول والثاني) بالنسخة العربية (218 صفحة) ونسخة اللغات English (202 صفحة)
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-slate-500 tabular-nums">
                  {bac1Books.length} كتاب
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {bac1Books.map(renderBookCard)}
              </div>
            </section>
          )}

          {/* Grade 2: 2nd Baccalaureate Section */}
          {bac2Books.length > 0 && (
            <section className="space-y-4" aria-labelledby="grade-bac2-heading">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl clay-apple-blue flex items-center justify-center text-white">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 id="grade-bac2-heading" className="text-lg sm:text-xl font-black font-ios text-slate-900">
                      الصف الثاني البكالوريا — الترم الأول والثاني
                    </h2>
                    <p className="text-xs font-ios text-slate-600">
                      الجزء الأول للترم الأول (الفصول 1–4) والجزء الثاني للترم الثاني (الفصول 5–7) باللغتين العربية والإنجليزية
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-slate-500 tabular-nums">
                  {bac2Books.length} كتب
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {bac2Books.map(renderBookCard)}
              </div>
            </section>
          )}

          {/* Extra Admin-Uploaded Notes or Summaries */}
          {extraBooks.length > 0 && (
            <section className="space-y-4" aria-labelledby="extra-books-heading">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl clay-btn flex items-center justify-center text-indigo-700">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 id="extra-books-heading" className="text-lg sm:text-xl font-black font-ios text-slate-900">
                      مذكرات ومراجعات إضافية
                    </h2>
                    <p className="text-xs font-ios text-slate-600">
                      ملخصات ومصادر مساعدة مضافة عبر إدارة CROVO SPACE
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-slate-500 tabular-nums">
                  {extraBooks.length}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {extraBooks.map(renderBookCard)}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Unified Reader + Live Direct PDF Editor Modal */}
      {readerState && (
        <BookReaderModal
          key={`${readerState.book.id}-${readerState.mode}-${readerState.page}`}
          book={readerState.book}
          initialMode={readerState.mode}
          initialPage={readerState.page}
          isSaved={Boolean(savedBookIds[readerState.book.id])}
          onToggleSave={toggleSaveBook}
          onDownload={handleRecordDownload}
          onShare={(b) => void handleShare(b)}
          onClose={closeBookWorkspace}
        />
      )}
    </section>
  );
};
