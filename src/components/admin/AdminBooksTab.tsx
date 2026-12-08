import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookMarked,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { auth } from '../../firebase';
import type { BookItem } from '../../types';
import { readAdminSnapshot, writeAdminSnapshot } from '../../utils/adminSnapshotCache';
import { ApiError, api } from '../../utils/api';
import {
  createBookAdminCloud,
  deleteBookAdminCloud,
  listAllBooksAdminCloud,
  updateBookAdminCloud,
} from '../../utils/cloudStore';

interface AdminBooksTabProps {
  onNotice: (msg: string) => void;
  onConfigUpdated: () => void;
}

const GRADE_LABELS: Record<BookItem['grade'], string> = {
  all: 'الكل (أولى وتانية)',
  bac1: 'أولى بكالوريا',
  bac2: 'تانية بكالوريا',
};

const SUBJECT_LABELS: Record<BookItem['subject'], string> = {
  js: 'Java (QUREO)',
  py: 'Python (QUREO)',
  fin: 'الثقافة المالية',
  general: 'عام / مراجعة شاملة',
};

export const AdminBooksTab: React.FC<AdminBooksTabProps> = ({ onNotice, onConfigUpdated }) => {
  const [books, setBooks] = useState<BookItem[]>(() => readAdminSnapshot<BookItem[]>('books')?.data || []);
  const [loading, setLoading] = useState(true);
  const [quotaNotice, setQuotaNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [grade, setGrade] = useState<BookItem['grade']>('all');
  const [subject, setSubject] = useState<BookItem['subject']>('js');
  const [category, setCategory] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [fileSize, setFileSize] = useState('');
  const [sortOrder, setSortOrder] = useState(10);
  const [isPublished, setIsPublished] = useState(true);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const resetForm = useCallback(() => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setGrade('all');
    setSubject('js');
    setCategory('');
    setCoverUrl('');
    setPdfUrl('');
    setFileSize('');
    setSortOrder(10);
    setIsPublished(true);
    setUploadedFileName(null);
  }, []);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.adminBooks();
      if (Array.isArray(res.books)) {
        if (res.quotaDegraded) {
          const cached = readAdminSnapshot<BookItem[]>('books')?.data;
          const preserved = res.books.length > 0 ? res.books : cached || [];
          setBooks(preserved);
          setQuotaNotice(
            res.dbError ||
              'تم بلوغ الحد اليومي لقراءة Firestore مؤقتاً. يتم عرض آخر نسخة محفوظة دون مسح أي كتب.'
          );
          return;
        }
        setQuotaNotice(null);
        setBooks(res.books);
        writeAdminSnapshot('books', res.books);
        return;
      }
    } catch (apiErr) {
      const isQuota =
        apiErr instanceof ApiError &&
        (apiErr.kind === 'quota_exceeded' || apiErr.status === 429);
      if (isQuota || !auth.currentUser) {
        const cached = readAdminSnapshot<BookItem[]>('books')?.data;
        if (cached && cached.length > 0) {
          setBooks(cached);
        }
        const msg =
          apiErr instanceof Error && apiErr.message
            ? apiErr.message
            : 'تعذر تحميل قائمة الكتب مؤقتاً.';
        setQuotaNotice(isQuota ? msg : null);
        if (!isQuota) onNotice(msg);
        setLoading(false);
        return;
      }
    }

    try {
      const cloudItems = await listAllBooksAdminCloud();
      setQuotaNotice(null);
      setBooks(cloudItems);
      writeAdminSnapshot('books', cloudItems);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر تحميل قائمة الكتب.');
    } finally {
      setLoading(false);
    }
  }, [onNotice]);

  useEffect(() => {
    void loadBooks();
  }, [loadBooks]);

  const handlePdfFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      onNotice('يرجى اختيار ملف بصيغة PDF فقط.');
      return;
    }
    if (file.size > 540 * 1024) {
      onNotice('حجم ملف PDF المرفوع مباشرة بحد أقصى 540 كيلوبايت. للكتب الكبيرة استخدم رابط Drive أو CDN مباشر.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result.startsWith('data:application/pdf;base64,')) {
        onNotice('تعذر قراءة ملف PDF.');
        return;
      }
      setPdfUrl(result);
      setUploadedFileName(file.name);
      const kb = Math.round(file.size / 1024);
      setFileSize(kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.pdf$/i, '').slice(0, 120));
      }
      onNotice('تم تجهيز ملف PDF للرفع بنجاح.');
    };
    reader.readAsDataURL(file);
  };

  const handleStartEdit = (book: BookItem) => {
    setEditingId(book.id);
    setTitle(book.title);
    setDescription(book.description);
    setGrade(book.grade);
    setSubject(book.subject);
    setCategory(book.category || '');
    setCoverUrl(book.coverUrl || '');
    setPdfUrl(book.pdfUrl);
    setFileSize(book.fileSize || '');
    setSortOrder(book.sortOrder ?? 10);
    setIsPublished(book.isPublished);
    setUploadedFileName(
      book.pdfUrl.startsWith('/api/books/') || book.pdfUrl.startsWith('data:application/pdf;base64,')
        ? 'ملف PDF مرفوع مسبقاً'
        : null
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (title.trim().length < 2 || description.trim().length < 2) {
      onNotice('يرجى إدخال عنوان الكتاب ووصفه بشكل كامل.');
      return;
    }
    if (!pdfUrl.trim()) {
      onNotice('يرجى إدخال رابط PDF مباشر أو رفع ملف PDF.');
      return;
    }

    setSubmitting(true);
    const payload = {
      title: title.trim(),
      description: description.trim(),
      grade,
      subject,
      category: category.trim(),
      coverUrl: coverUrl.trim(),
      pdfUrl: pdfUrl.trim(),
      fileSize: fileSize.trim(),
      isPublished,
      sortOrder: Math.max(0, Math.min(9999, Math.round(Number(sortOrder || 10)))),
    };

    try {
      const canFallbackCloud = (err: unknown) =>
        Boolean(auth.currentUser) &&
        !(err instanceof ApiError && err.status >= 400 && err.status < 500 && err.status !== 403);

      if (editingId) {
        try {
          await api.adminUpdateBook(editingId, payload);
        } catch (err) {
          if (!canFallbackCloud(err)) throw err;
          await updateBookAdminCloud(editingId, payload);
        }
        onNotice('تم تحديث بيانات الكتاب بنجاح.');
      } else {
        try {
          await api.adminCreateBook(payload);
        } catch (err) {
          if (!canFallbackCloud(err)) throw err;
          await createBookAdminCloud(payload);
        }
        onNotice('تم إضافة الكتاب ونشره في مكتبة الكتب بنجاح.');
      }
      resetForm();
      onConfigUpdated();
      await loadBooks();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر حفظ الكتاب.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePublished = async (book: BookItem) => {
    try {
      try {
        await api.adminUpdateBook(book.id, { isPublished: !book.isPublished });
      } catch (err) {
        if (!auth.currentUser) throw err;
        await updateBookAdminCloud(book.id, { isPublished: !book.isPublished });
      }
      onNotice(!book.isPublished ? 'تم نشر الكتاب في الموقع.' : 'تم إخفاء الكتاب مؤقتاً.');
      onConfigUpdated();
      await loadBooks();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر تغيير حالة النشر.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      try {
        await api.adminDeleteBook(id);
      } catch (err) {
        if (!auth.currentUser) throw err;
        await deleteBookAdminCloud(id);
      }
      setConfirmDeleteId(null);
      if (editingId === id) resetForm();
      onNotice('تم حذف الكتاب نهائياً.');
      onConfigUpdated();
      await loadBooks();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر حذف الكتاب.');
    }
  };

  const handleStepOrder = async (book: BookItem, delta: -1 | 1) => {
    const nextOrder = Math.max(0, Math.min(9999, (book.sortOrder ?? 10) + delta));
    if (nextOrder === book.sortOrder) return;
    try {
      try {
        await api.adminUpdateBook(book.id, { sortOrder: nextOrder });
      } catch (err) {
        if (!auth.currentUser) throw err;
        await updateBookAdminCloud(book.id, { sortOrder: nextOrder });
      }
      onNotice(`تم تحديث ترتيب "${book.title}" إلى ${nextOrder}.`);
      onConfigUpdated();
      await loadBooks();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر تعديل الترتيب.');
    }
  };

  return (
    <div className="space-y-5 text-xs font-ios" dir="rtl" data-testid="admin-books-tab">
      {quotaNotice && (
        <div className="clay-card p-3.5 rounded-2xl border border-amber-300/80 bg-amber-50/90 text-amber-950 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-[11px] leading-relaxed">
            <p className="font-black">{quotaNotice}</p>
            <p className="text-amber-800">
              تتجدد حصة القراءة المجانية في Firebase Firestore يومياً تلقائياً، ولن يتم مسح أو فقدان أي كتب محفوظة.
            </p>
          </div>
        </div>
      )}
      <div className="clay-card p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl clay-apple-blue flex items-center justify-center text-white">
              <BookMarked className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black font-decorative text-slate-900">
                {editingId ? 'تعديل كتاب أو مذكرة PDF' : 'إضافة كتاب أو مذكرة PDF جديدة'}
              </h2>
              <p className="text-[11px] text-slate-500">
                ارفع ملفات PDF مباشرة (حتى 540 KB) أو أضف روابط تحميل مباشرة من Google Drive أو السيرفر لتظهر فوراً في قسم الكتب والمذكرات.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadBooks()}
            className="clay-btn px-3 py-1.5 rounded-xl font-bold text-slate-700 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>تحديث القائمة</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 pt-2 border-t border-slate-200/70">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <label className="block sm:col-span-2">
              <span className="font-bold text-slate-700 block mb-1">عنوان الكتاب أو المذكرة *</span>
              <input
                type="text"
                required
                data-testid="admin-book-title-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: مذكرة مراجعة Java النهائية — أولى بكالوريا"
                className="w-full px-3 py-2 rounded-xl clay-inset border-none outline-none font-bold"
              />
            </label>

            <label className="block">
              <span className="font-bold text-slate-700 block mb-1">التصنيف (اختياري)</span>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="مثال: ملخص، امتحانات، برمجة"
                className="w-full px-3 py-2 rounded-xl clay-inset border-none outline-none"
              />
            </label>

            <label className="block">
              <span className="font-bold text-slate-700 block mb-1">الصف الدراسي</span>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value as BookItem['grade'])}
                className="w-full px-3 py-2 rounded-xl clay-inset border-none outline-none font-bold"
              >
                <option value="all">الكل (أولى وتانية بكالوريا)</option>
                <option value="bac1">أولى بكالوريا</option>
                <option value="bac2">تانية بكالوريا</option>
              </select>
            </label>

            <label className="block">
              <span className="font-bold text-slate-700 block mb-1">المادة</span>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value as BookItem['subject'])}
                className="w-full px-3 py-2 rounded-xl clay-inset border-none outline-none font-bold"
              >
                <option value="js">Java (QUREO)</option>
                <option value="py">Python (QUREO)</option>
                <option value="fin">الثقافة المالية</option>
                <option value="general">عام / شروحات</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="font-bold text-slate-700 block mb-1">الحجم</span>
                <input
                  type="text"
                  value={fileSize}
                  onChange={(e) => setFileSize(e.target.value)}
                  placeholder="2.4 MB"
                  dir="ltr"
                  className="w-full px-3 py-2 rounded-xl clay-inset border-none outline-none font-mono"
                />
              </label>

              <label className="block">
                <span className="font-bold text-slate-700 block mb-1">الترتيب</span>
                <input
                  type="number"
                  min={0}
                  max={9999}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Math.max(0, Number(e.target.value || 0)))}
                  className="w-full px-3 py-2 rounded-xl clay-inset border-none outline-none font-mono text-center"
                />
              </label>
            </div>
          </div>

          <label className="block">
            <span className="font-bold text-slate-700 block mb-1">وصف مختصر للمحتوى *</span>
            <textarea
              required
              rows={2}
              data-testid="admin-book-desc-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="اكتب نبذة واضحة عن محتوى المذكرة أو الكتاب للطلاب..."
              className="w-full px-3 py-2 rounded-xl clay-inset border-none outline-none resize-y"
            />
          </label>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="p-3 rounded-2xl clay-inset space-y-2">
              <span className="font-bold text-slate-800 block">
                ملف PDF (ارفع من جهازك أو أدخل رابط مباشر) *
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <label className="clay-btn px-3 py-2 rounded-xl font-bold text-indigo-700 flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>رفع ملف PDF</span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handlePdfFileChange}
                    className="hidden"
                  />
                </label>
                {uploadedFileName && (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                    ✓ {uploadedFileName}
                  </span>
                )}
              </div>
              <input
                type="text"
                dir="ltr"
                data-testid="admin-book-pdf-input"
                value={pdfUrl.startsWith('data:application/pdf;base64,') ? '[ملف PDF مرفوع جاهز للحفظ]' : pdfUrl}
                onChange={(e) => {
                  setUploadedFileName(null);
                  setPdfUrl(e.target.value);
                }}
                placeholder="https://drive.google.com/... أو /assets/book.pdf"
                className="w-full px-3 py-2 rounded-xl clay-card font-mono text-left border-none outline-none"
              />
            </div>

            <div className="p-3 rounded-2xl clay-inset space-y-2">
              <span className="font-bold text-slate-800 block">رابط صورة غلاف (اختياري)</span>
              <input
                type="text"
                dir="ltr"
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                placeholder="https://... (اتركه فارغاً لاستخدام غلاف PDF الأنيق)"
                className="w-full px-3 py-2 rounded-xl clay-card font-mono text-left border-none outline-none"
              />
              <label className="flex items-center gap-2 cursor-pointer font-bold pt-1">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                <span>نشر الكتاب فوراً في قسم الكتب والمذكرات للطلاب</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={submitting}
              data-testid="admin-book-submit-btn"
              className="clay-apple-blue px-5 py-2.5 rounded-xl font-black text-white flex items-center gap-1.5 shadow-sm disabled:opacity-60 cursor-pointer"
            >
              {editingId ? <CheckCircle2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{submitting ? 'جاري الحفظ...' : editingId ? 'حفظ تعديلات الكتاب' : 'إضافة ونشر الكتاب'}</span>
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="clay-btn px-4 py-2.5 rounded-xl font-bold text-slate-600 flex items-center gap-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>إلغاء التعديل</span>
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Books List */}
      <div className="clay-card p-4 sm:p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black font-decorative text-slate-900">
            الكتب والمذكرات المسجلة ({books.length})
          </h3>
        </div>

        {loading && books.length === 0 ? (
          <div className="p-6 text-center text-slate-500">جاري تحميل الكتب...</div>
        ) : books.length === 0 ? (
          <div className="p-6 rounded-2xl clay-inset text-center text-slate-500">
            لا توجد كتب مضافة في قاعدة البيانات بعد. أضف أول كتاب أو مذكرة من النموذج بالأعلى.
          </div>
        ) : (
          <div className="space-y-2.5">
            {books.map((book) => (
              <div
                key={book.id}
                className="p-3.5 rounded-2xl clay-inset flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span className="font-black text-slate-900 text-sm">{book.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                        book.isPublished
                          ? 'bg-emerald-500/15 text-emerald-700'
                          : 'bg-amber-500/15 text-amber-800'
                      }`}
                    >
                      {book.isPublished ? 'منشور' : 'مخفي'}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-white/80 text-indigo-700 text-[10px] font-bold">
                      {GRADE_LABELS[book.grade]} · {SUBJECT_LABELS[book.subject]}
                    </span>
                    {book.fileSize && (
                      <span className="font-mono text-[10px] text-slate-500">{book.fileSize}</span>
                    )}
                    <span className="font-mono text-[10px] text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                      ترتيب: {book.sortOrder}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">
                      ({book.downloadsCount} تحميل)
                    </span>
                  </div>
                  <p className="text-slate-600 line-clamp-2">{book.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    title="تقديم في الترتيب"
                    aria-label={`تقديم ${book.title}`}
                    onClick={() => void handleStepOrder(book, -1)}
                    className="clay-btn p-1.5 rounded-xl font-bold text-slate-600 hover:text-indigo-700 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="تأخير في الترتيب"
                    aria-label={`تأخير ${book.title}`}
                    onClick={() => void handleStepOrder(book, 1)}
                    className="clay-btn p-1.5 rounded-xl font-bold text-slate-600 hover:text-indigo-700 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>

                  <a
                    href={
                      book.pdfUrl.startsWith('data:application/pdf;base64,')
                        ? `/api/books/${encodeURIComponent(book.id)}/file`
                        : book.pdfUrl
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="clay-btn px-2.5 py-1.5 rounded-xl font-bold text-indigo-700 flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>معاينة</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => handleStartEdit(book)}
                    className="clay-btn px-2.5 py-1.5 rounded-xl font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>تعديل</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleTogglePublished(book)}
                    className="clay-btn px-2.5 py-1.5 rounded-xl font-bold text-amber-700 flex items-center gap-1 cursor-pointer"
                  >
                    {book.isPublished ? (
                      <>
                        <PauseCircle className="w-3.5 h-3.5" />
                        <span>إخفاء</span>
                      </>
                    ) : (
                      <>
                        <PlayCircle className="w-3.5 h-3.5" />
                        <span>نشر</span>
                      </>
                    )}
                  </button>

                  {confirmDeleteId === book.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleDelete(book.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
                      >
                        تأكيد الحذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="clay-btn px-2 py-1.5 rounded-xl font-bold cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(book.id)}
                      className="clay-btn px-2.5 py-1.5 rounded-xl font-bold text-rose-600 flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
