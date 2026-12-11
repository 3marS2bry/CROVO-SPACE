import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookMarked,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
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

import { setFastBooks } from '../../utils/fastStore';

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

function sortAdminBooksList(items: BookItem[]): BookItem[] {
  return [...items].sort((a, b) => {
    const ao = typeof a.sortOrder === 'number' ? a.sortOrder : 10;
    const bo = typeof b.sortOrder === 'number' ? b.sortOrder : 10;
    if (ao !== bo) return ao - bo;
    return Date.parse(b.createdAt || '') - Date.parse(a.createdAt || '');
  });
}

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
  const [pendingPdfFile, setPendingPdfFile] = useState<File | null>(null);
  const [fileSize, setFileSize] = useState('');
  const [sortOrder, setSortOrder] = useState(10);
  const [isPublished, setIsPublished] = useState(true);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [diagLogs, setDiagLogs] = useState<string[]>([]);
  const [uploadSha256, setUploadSha256] = useState<string | null>(null);
  const [r2Configured, setR2Configured] = useState<boolean | null>(null);
  const [localPreviewBlobUrl, setLocalPreviewBlobUrl] = useState<string | null>(null);
  const [previewModalState, setPreviewModalState] = useState<{
    title: string;
    url: string;
    fileSize?: string;
    isLocal: boolean;
  } | null>(null);

  const addDiagLog = (msg: string) => {
    const timeStr = new Date().toLocaleTimeString('ar-EG');
    setDiagLogs((prev) => [`[${timeStr}] ${msg}`, ...prev.slice(0, 19)]);
  };

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Maintain and clean up Blob URL for pre-upload local PDF inspection
  useEffect(() => {
    if (!pendingPdfFile) {
      setLocalPreviewBlobUrl(null);
      return;
    }
    const objUrl = URL.createObjectURL(pendingPdfFile);
    setLocalPreviewBlobUrl(objUrl);
    return () => {
      URL.revokeObjectURL(objUrl);
    };
  }, [pendingPdfFile]);

  const syncBookListState = useCallback((updater: (prev: BookItem[]) => BookItem[]) => {
    setBooks((prev) => {
      const next = sortAdminBooksList(updater(prev));
      writeAdminSnapshot('books', next);
      setFastBooks(next.filter((b) => b.isPublished));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('crovo:books-updated'));
      }
      return next;
    });
  }, []);

  const resetForm = useCallback(() => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setGrade('all');
    setSubject('js');
    setCategory('');
    setCoverUrl('');
    setPdfUrl('');
    setPendingPdfFile(null);
    setFileSize('');
    setSortOrder(10);
    setIsPublished(true);
    setUploadedFileName(null);
    setUploadProgress(null);
    setUploadSha256(null);
    setPreviewModalState(null);
  }, []);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.adminBooks();
      if (typeof res.r2Configured === 'boolean') {
        setR2Configured(res.r2Configured);
      }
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
        const sorted = sortAdminBooksList(res.books);
        setBooks(sorted);
        writeAdminSnapshot('books', sorted);
        setFastBooks(sorted.filter((b) => b.isPublished));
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
    } finally {
      setLoading(false);
    }

    try {
      const cloudItems = sortAdminBooksList(await listAllBooksAdminCloud());
      setQuotaNotice(null);
      setBooks(cloudItems);
      writeAdminSnapshot('books', cloudItems);
      setFastBooks(cloudItems.filter((b) => b.isPublished));
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر تحميل قائمة الكتب.');
    } finally {
      setLoading(false);
    }
  }, [onNotice]);

  useEffect(() => {
    void loadBooks();
  }, [loadBooks]);

  const handlePdfFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    addDiagLog(`1. اختيار الملف: ${file.name} (${Math.round(file.size / 1024)} KB)`);

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      addDiagLog(`خطأ: نوع الملف غير صالح (${file.type})`);
      onNotice('يرجى اختيار ملف بصيغة PDF فقط.');
      return;
    }
    if (file.size <= 0) {
      addDiagLog('خطأ: الملف المختار فارغ.');
      onNotice('الملف المختار فارغ.');
      return;
    }
    if (file.size > 40 * 1024 * 1024) {
      addDiagLog(`خطأ: حجم الملف ${Math.round(file.size / (1024 * 1024))}MB يتجاوز الحد الأقصى 40MB`);
      onNotice('حجم ملف PDF المرفوع يتجاوز الحد الأقصى (40 ميجابايت).');
      return;
    }

    try {
      const headSlice = await file.slice(0, 1024).arrayBuffer();
      const headText = new TextDecoder('latin1').decode(headSlice);
      if (!headText.includes('%PDF')) {
        addDiagLog('خطأ: الملف لا يحتوي على توقيع %PDF سليم');
        onNotice('الملف المختار ليس ملف PDF صالحاً (فشل التحقق من التوقيع الرقمي).');
        return;
      }
      addDiagLog('2. نجاح التحقق السريع من توقيع PDF السليم (%PDF).');
    } catch (err) {
      addDiagLog(`تعذر قراءة مقدمة الملف: ${err instanceof Error ? err.message : ''}`);
      onNotice('تعذر قراءة ملف PDF.');
      return;
    }

    setPendingPdfFile(file);
    setPdfUrl('');
    setUploadedFileName(file.name);
    setUploadSha256(null);
    const kb = Math.round(file.size / 1024);
    setFileSize(kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.pdf$/i, '').slice(0, 120));
    }

    try {
      if (typeof crypto !== 'undefined' && crypto.subtle) {
        const buf = await file.arrayBuffer();
        const hashBuf = await crypto.subtle.digest('SHA-256', buf);
        const hashHex = Array.from(new Uint8Array(hashBuf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        setUploadSha256(hashHex);
        addDiagLog(`3. حساب SHA-256 للملف بنجاح: ${hashHex.slice(0, 16)}...`);
      }
    } catch (err) {
      addDiagLog(`تحذير حساب SHA-256: ${err instanceof Error ? err.message : ''}`);
    }

    addDiagLog('4. جاهز للرفع المباشر كملف ثنائي إلى الخادم والتخزين (حتى 40MB).');
    onNotice('تم اختيار وفحص ملف PDF بنجاح. اضغط على زر الحفظ لبدء الرفع والنشر.');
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
    setPendingPdfFile(null);
    setFileSize(book.fileSize || '');
    setSortOrder(book.sortOrder ?? 10);
    setIsPublished(book.isPublished);
    setUploadedFileName(
      book.pdfUrl.startsWith('/api/books/') ||
        book.pdfUrl.startsWith('/api/media/') ||
        book.pdfUrl.startsWith('data:application/pdf;base64,')
        ? 'ملف PDF مرفوع مسبقاً'
        : null
    );
  };

  const saveBookWithPublishState = async (publishTarget: boolean) => {
    if (submitting) return;
    if (title.trim().length < 2) {
      onNotice('يرجى إدخال عنوان الكتاب (حرفان على الأقل).');
      return;
    }
    if (!pdfUrl.trim() && !pendingPdfFile) {
      onNotice('يرجى إدخال رابط PDF مباشر أو رفع ملف PDF.');
      return;
    }

    setSubmitting(true);
    let finalPdfUrl = pdfUrl.trim();

    try {
      if (pendingPdfFile) {
        setUploadProgress(0);
        addDiagLog(`5. بدء رفع الملف مباشرة إلى الخادم (${pendingPdfFile.name})...`);
        const uploaded = await api.adminUploadBookPdf(pendingPdfFile, (pct) => {
          setUploadProgress(pct);
        });
        finalPdfUrl = uploaded.pdfUrl;
        setUploadProgress(100);
        addDiagLog(`6. اكتمل رفع الملف بنجاح: ${uploaded.r2Key || finalPdfUrl}`);
      }

      const payload = {
        title: title.trim(),
        description: description.trim(),
        grade,
        subject,
        category: category.trim(),
        coverUrl: coverUrl.trim(),
        pdfUrl: finalPdfUrl,
        fileSize: fileSize.trim(),
        isPublished: publishTarget,
        sortOrder: Math.max(0, Math.min(9999, Math.round(Number(sortOrder || 10)))),
      };

      const canFallbackCloud = (err: unknown) =>
        Boolean(auth.currentUser) &&
        !pendingPdfFile &&
        !finalPdfUrl.startsWith('/api/media/') &&
        !(
          err instanceof ApiError &&
          ((err.status >= 400 && err.status < 500 && err.status !== 403) || err.kind === 'quota_exceeded')
        );

      if (editingId) {
        let updatedItem: BookItem | null = null;
        try {
          const res = await api.adminUpdateBook(editingId, payload);
          updatedItem = res.item || null;
        } catch (err) {
          if (!canFallbackCloud(err)) throw err;
          await updateBookAdminCloud(editingId, payload);
        }
        syncBookListState((prev) =>
          prev.map((b) =>
            b.id === editingId
              ? updatedItem || {
                  ...b,
                  ...payload,
                  updatedAt: new Date().toISOString(),
                }
              : b
          )
        );
        onNotice(
          publishTarget
            ? 'تم تحديث بيانات الكتاب ونشره بنجاح.'
            : 'تم حفظ الكتاب كمسودة مخفية عن الطلاب.'
        );
      } else {
        let createdItem: BookItem | null = null;
        try {
          const res = await api.adminCreateBook(payload);
          createdItem = res.item || null;
        } catch (err) {
          if (!canFallbackCloud(err)) throw err;
          createdItem = await createBookAdminCloud(payload);
        }
        if (createdItem) {
          syncBookListState((prev) => [createdItem!, ...prev.filter((b) => b.id !== createdItem!.id)]);
        }
        addDiagLog('7. تم حفظ بيانات الكتاب وتحديث القائمة فورياً دون قراءة إضافية من Firestore.');
        onNotice(
          publishTarget
            ? 'تم إضافة الكتاب ونشره في مكتبة الكتب بنجاح.'
            : 'تم حفظ الكتاب كمسودة في لوحة الإدارة (غير منشور للطلاب).'
        );
      }

      setQuotaNotice(null);
      resetForm();
      onConfigUpdated();
    } catch (err) {
      setUploadProgress(null);
      const errMsg = err instanceof Error ? err.message : 'تعذر حفظ الكتاب.';
      addDiagLog(`فشل الحفظ: ${errMsg}`);
      onNotice(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void saveBookWithPublishState(isPublished);
  };

  const handleTogglePublished = async (book: BookItem) => {
    const nextPublished = !book.isPublished;
    try {
      let updatedItem: BookItem | null = null;
      try {
        const res = await api.adminUpdateBook(book.id, { isPublished: nextPublished });
        updatedItem = res.item || null;
      } catch (err) {
        if (!auth.currentUser) throw err;
        await updateBookAdminCloud(book.id, { isPublished: nextPublished });
      }
      syncBookListState((prev) =>
        prev.map((b) =>
          b.id === book.id
            ? updatedItem || { ...b, isPublished: nextPublished, updatedAt: new Date().toISOString() }
            : b
        )
      );
      setQuotaNotice(null);
      onNotice(nextPublished ? 'تم نشر الكتاب في الموقع.' : 'تم إخفاء الكتاب مؤقتاً.');
      onConfigUpdated();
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
      syncBookListState((prev) => prev.filter((b) => b.id !== id));
      setQuotaNotice(null);
      onNotice('تم حذف الكتاب نهائياً.');
      onConfigUpdated();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر حذف الكتاب.');
    }
  };

  const handleStepOrder = async (book: BookItem, delta: -1 | 1) => {
    const nextOrder = Math.max(0, Math.min(9999, (book.sortOrder ?? 10) + delta));
    if (nextOrder === book.sortOrder) return;
    try {
      let updatedItem: BookItem | null = null;
      try {
        const res = await api.adminUpdateBook(book.id, { sortOrder: nextOrder });
        updatedItem = res.item || null;
      } catch (err) {
        if (!auth.currentUser) throw err;
        await updateBookAdminCloud(book.id, { sortOrder: nextOrder });
      }
      syncBookListState((prev) =>
        prev.map((b) =>
          b.id === book.id
            ? updatedItem || { ...b, sortOrder: nextOrder, updatedAt: new Date().toISOString() }
            : b
        )
      );
      setQuotaNotice(null);
      onNotice(`تم تحديث ترتيب "${book.title}" إلى ${nextOrder}.`);
      onConfigUpdated();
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
              تتجدد حصة القراءة المجانية في Firebase Firestore يومياً تلقائياً، ويمكنك إضافة الكتب ورفعها مباشرة دون تأثر البيانات المحفوظة.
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
                ارفع ملفات PDF مباشرة (حتى 40 ميجابايت) أو أضف روابط تحميل مباشرة من Google Drive أو السيرفر لتظهر فوراً في قسم الكتب والمذكرات.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="books-r2-status-badge"
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                r2Configured === true
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : r2Configured === false
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              {r2Configured === true
                ? 'تخزين الملفات الثنائية: متصل (MEDIA_BUCKET R2 جاهز)'
                : r2Configured === false
                  ? 'تنبيه التخزين: R2 (MEDIA_BUCKET) غير مهيأ في هذه البيئة — استخدم رابطاً مباشراً أو فعّل R2 قبل رفع الملفات الكبيرة'
                  : 'جاري فحص حالة التخزين...'}
            </span>
            <button
              type="button"
              onClick={() => void loadBooks()}
              className="clay-btn px-3 py-1.5 rounded-xl font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>تحديث القائمة</span>
            </button>
          </div>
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
            <span className="font-bold text-slate-700 block mb-1">وصف مختصر للمحتوى (اختياري)</span>
            <textarea
              rows={2}
              data-testid="admin-book-desc-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="اختياري: اكتب نبذة مختصرة عن محتوى المذكرة أو الكتاب للطلاب..."
              className="w-full px-3 py-2 rounded-xl clay-inset border-none outline-none resize-y"
            />
          </label>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="p-3 rounded-2xl clay-inset space-y-2">
              <span className="font-bold text-slate-800 block">
                {editingId
                  ? 'ملف PDF (ارفع بديلاً جديداً أو احتفظ بالملف/الرابط الحالي) *'
                  : 'ملف PDF (ارفع من جهازك أو أدخل رابط مباشر) *'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <label className="clay-btn px-3 py-2 rounded-xl font-bold text-indigo-700 flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{editingId ? 'استبدال ملف PDF' : 'رفع ملف PDF'}</span>
                  <input
                    type="file"
                    data-testid="admin-book-file-input"
                    accept="application/pdf,.pdf"
                    onChange={handlePdfFileChange}
                    className="hidden"
                  />
                </label>
                {localPreviewBlobUrl && pendingPdfFile && (
                  <button
                    type="button"
                    data-testid="admin-book-local-preview-btn"
                    onClick={() =>
                      setPreviewModalState({
                        title: title.trim() || pendingPdfFile.name,
                        url: localPreviewBlobUrl,
                        fileSize,
                        isLocal: true,
                      })
                    }
                    className="clay-purple-soft px-3 py-2 rounded-xl font-bold text-indigo-700 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>معاينة محلية قبل الرفع</span>
                  </button>
                )}
                {!localPreviewBlobUrl && pdfUrl.trim() && (
                  <button
                    type="button"
                    data-testid="admin-book-remote-preview-btn"
                    onClick={() =>
                      setPreviewModalState({
                        title: title.trim() || 'معاينة الكتاب',
                        url: pdfUrl.trim(),
                        fileSize,
                        isLocal: false,
                      })
                    }
                    className="clay-btn px-3 py-2 rounded-xl font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>معاينة الرابط</span>
                  </button>
                )}
                {uploadedFileName && (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                    ✓ {uploadedFileName}
                  </span>
                )}
              </div>
              {uploadProgress !== null && (
                <div className="w-full space-y-1 pt-1">
                  <div className="flex justify-between text-[10px] font-mono text-indigo-700 font-bold">
                    <span>جاري رفع ملف PDF إلى التخزين (حتى 40MB)...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden clay-inset">
                    <div
                      className="h-full bg-indigo-600 transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
              <input
                type="text"
                dir="ltr"
                data-testid="admin-book-pdf-input"
                value={
                  pendingPdfFile
                    ? `[ملف PDF جاهز للرفع: ${pendingPdfFile.name}]`
                    : pdfUrl.startsWith('data:application/pdf;base64,')
                    ? '[ملف PDF مرفوع جاهز للحفظ]'
                    : pdfUrl
                }
                onChange={(e) => {
                  setPendingPdfFile(null);
                  setUploadedFileName(null);
                  setPdfUrl(e.target.value);
                }}
                placeholder="https://drive.google.com/... أو /assets/book.pdf"
                className="w-full px-3 py-2 rounded-xl clay-card font-mono text-left border-none outline-none"
              />
              {diagLogs.length > 0 && (
                <div className="mt-2 p-2.5 rounded-xl clay-inset bg-slate-900 text-slate-100 font-mono text-[10px] space-y-1 max-h-36 overflow-y-auto" dir="ltr">
                  <div className="flex justify-between items-center text-slate-400 font-bold border-b border-slate-700 pb-1">
                    <span>Admin Upload Diagnostics & SHA-256</span>
                    <span>{uploadSha256 ? `SHA: ${uploadSha256.slice(0, 10)}...` : 'Verifying...'}</span>
                  </div>
                  {diagLogs.map((log, idx) => (
                    <div key={idx} className="text-emerald-300 whitespace-pre-wrap">{log}</div>
                  ))}
                </div>
              )}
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
              type="button"
              disabled={submitting}
              data-testid="admin-book-submit-btn"
              onClick={() => void saveBookWithPublishState(isPublished)}
              className="clay-apple-blue px-5 py-2.5 rounded-xl font-black text-white flex items-center gap-1.5 shadow-sm disabled:opacity-60 cursor-pointer"
            >
              {editingId ? <CheckCircle2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>
                {submitting
                  ? 'جاري الحفظ...'
                  : editingId
                    ? isPublished
                      ? 'حفظ ونشر التعديلات'
                      : 'حفظ التعديلات كمسودة'
                    : isPublished
                      ? 'إضافة ونشر الكتاب'
                      : 'حفظ كمسودة (مخفي)'}
              </span>
            </button>

            <button
              type="button"
              disabled={submitting}
              data-testid="admin-book-draft-btn"
              onClick={() => void saveBookWithPublishState(false)}
              className="clay-btn px-4 py-2.5 rounded-xl font-bold text-amber-800 flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              <PauseCircle className="w-4 h-4" />
              <span>حفظ كمسودة</span>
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

      {/* Pre-Upload / Remote Inline PDF Preview Modal */}
      {previewModalState && (
        <div
          data-testid="admin-book-preview-modal"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60"
          dir="rtl"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewModalState(null);
          }}
        >
          <div className="w-full sm:max-w-4xl bg-[#EEF2F7] rounded-t-3xl sm:rounded-3xl clay-card border border-white/90 flex flex-col h-[90dvh] sm:h-[85vh] overflow-hidden">
            <div className="px-4 sm:px-6 py-3 bg-[#F1F5FA] border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                  {previewModalState.title}
                </h3>
                <p className="text-[11px] text-slate-600 truncate">
                  {previewModalState.isLocal
                    ? 'معاينة محلية مباشرة من جهازك قبل الرفع أو النشر'
                    : 'معاينة الملف الحالي'}
                  {previewModalState.fileSize ? ` · ${previewModalState.fileSize}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalState(null)}
                aria-label="إغلاق المعاينة"
                className="p-2 rounded-xl clay-btn text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 bg-slate-100 relative">
              <iframe
                src={previewModalState.url}
                title={previewModalState.title}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
