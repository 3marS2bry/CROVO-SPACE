import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpDown,
  BellRing,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  FileText,
  Megaphone,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { auth } from '../../firebase';
import type { NewsColor, NewsItemRecord, NewsSize } from '../../types';
import { readAdminSnapshot, writeAdminSnapshot } from '../../utils/adminSnapshotCache';
import { ApiError, api } from '../../utils/api';
import {
  createNewsAdminCloud,
  deleteNewsAdminCloud,
  isNewsItemValidClient,
  listAllNewsAdminCloud,
  updateNewsAdminCloud,
} from '../../utils/cloudStore';
import { NEWS_SIZE_CLASSES, NEWS_THEME_STYLES, getNewsSize, getNewsTheme } from '../newsStyles';

interface AdminNewsTabProps {
  onNotice: (msg: string) => void;
  onConfigUpdated: () => void;
}

function toLocalDateTimeInput(iso: string | null | undefined): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return '';
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  } catch {
    return '';
  }
}

function fromLocalDateTimeInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const ms = Date.parse(trimmed);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

function formatArabicDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

export const AdminNewsTab: React.FC<AdminNewsTabProps> = ({ onNotice, onConfigUpdated }) => {
  const [items, setItems] = useState<NewsItemRecord[]>(() => readAdminSnapshot<NewsItemRecord[]>('news')?.data || []);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [color, setColor] = useState<NewsColor>('indigo');
  const [size, setSize] = useState<NewsSize>('md');
  const [isUrgent, setIsUrgent] = useState(false);
  const [displaySeconds, setDisplaySeconds] = useState(0);
  const [startsAtLocal, setStartsAtLocal] = useState('');
  const [endsAtLocal, setEndsAtLocal] = useState('');
  const [publishedAtLocal, setPublishedAtLocal] = useState('');
  const [sortOrder, setSortOrder] = useState(10);
  const [showInTicker, setShowInTicker] = useState(true);
  const [isDraft, setIsDraft] = useState(false);
  const [isActive, setIsActive] = useState(true);

  const [confirmPauseId, setConfirmPauseId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const resetForm = useCallback(() => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setColor('indigo');
    setSize('md');
    setIsUrgent(false);
    setDisplaySeconds(0);
    setStartsAtLocal('');
    setEndsAtLocal('');
    setPublishedAtLocal('');
    setSortOrder(10);
    setShowInTicker(true);
    setIsDraft(false);
    setIsActive(true);
  }, []);

  const loadNews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.adminNews();
      if (Array.isArray(res.news)) {
        if (res.quotaDegraded) {
          const cached = readAdminSnapshot<NewsItemRecord[]>('news')?.data;
          setItems(res.news.length > 0 ? res.news : cached || []);
          if (res.dbError) onNotice(res.dbError);
          return;
        }
        setItems(res.news);
        writeAdminSnapshot('news', res.news);
        return;
      }
    } catch (apiErr) {
      const isQuota =
        apiErr instanceof ApiError &&
        (apiErr.kind === 'quota_exceeded' || apiErr.status === 429);
      if (isQuota || !auth.currentUser) {
        const cached = readAdminSnapshot<NewsItemRecord[]>('news')?.data;
        if (cached && cached.length > 0) setItems(cached);
        onNotice(apiErr instanceof Error ? apiErr.message : 'تعذر تحميل الأخبار.');
        return;
      }
    } finally {
      setLoading(false);
    }
    try {
      const cloudItems = await listAllNewsAdminCloud();
      setItems(cloudItems);
      writeAdminSnapshot('news', cloudItems);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر تحميل الأخبار.');
    }
  }, [onNotice]);

  useEffect(() => {
    void loadNews();
  }, [loadNews]);

  const handleStartEdit = (item: NewsItemRecord) => {
    setEditingId(item.id);
    setTitle(item.title);
    setContent(item.content);
    setColor(item.color);
    setSize(item.size);
    setIsUrgent(item.isUrgent);
    setDisplaySeconds(item.displaySeconds);
    setStartsAtLocal(toLocalDateTimeInput(item.startsAt));
    setEndsAtLocal(toLocalDateTimeInput(item.endsAt));
    setPublishedAtLocal(toLocalDateTimeInput(item.publishedAt));
    setSortOrder(Math.max(0, Number(item.sortOrder ?? 10)));
    setShowInTicker(item.showInTicker !== false);
    setIsDraft(Boolean(item.isDraft));
    setIsActive(Boolean(item.isActive));
  };

  const submitNews = async (forceDraft?: boolean) => {
    if (submitting) return;
    if (title.trim().length < 2 || content.trim().length < 2) {
      onNotice('اكتب عنوان الخبر ونصه الكامل أولاً.');
      return;
    }

    const startsAt = fromLocalDateTimeInput(startsAtLocal);
    const endsAt = fromLocalDateTimeInput(endsAtLocal);
    const publishedAt = fromLocalDateTimeInput(publishedAtLocal);
    if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) {
      onNotice('وقت انتهاء الخبر يجب أن يكون بعد وقت البداية.');
      return;
    }

    const effectiveDraft = typeof forceDraft === 'boolean' ? forceDraft : isDraft;
    const effectiveActive = effectiveDraft ? false : isActive;

    setSubmitting(true);
    const payload = {
      title: title.trim(),
      content: content.trim(),
      color,
      size,
      isUrgent,
      displaySeconds: Math.max(0, Math.min(600, Math.round(Number(displaySeconds || 0)))),
      startsAt,
      endsAt,
      publishedAt,
      sortOrder: Math.max(0, Math.min(9999, Math.round(Number(sortOrder ?? 10)))),
      showInTicker,
      isDraft: effectiveDraft,
      isActive: effectiveActive,
    };

    try {
      if (editingId) {
        try {
          await api.adminUpdateNews(editingId, payload);
        } catch {
          await updateNewsAdminCloud(editingId, payload);
        }
        onNotice(effectiveDraft ? 'تم حفظ التعديلات كمسودة (غير ظاهرة للطلاب).' : 'تم تحديث الخبر بنجاح.');
      } else {
        try {
          await api.adminCreateNews(payload);
        } catch {
          await createNewsAdminCloud(payload);
        }
        onNotice(effectiveDraft ? 'تم حفظ المسودة في الإدارة فقط دون نشرها للطلاب.' : 'تم نشر التحديث بنجاح.');
      }
      resetForm();
      onConfigUpdated();
      await loadNews();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر حفظ الخبر.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitNews();
  };

  const handleToggleActive = async (item: NewsItemRecord) => {
    try {
      const nextActive = !item.isActive;
      const patch = nextActive ? { isActive: true, isDraft: false } : { isActive: false };
      try {
        await api.adminUpdateNews(item.id, patch);
      } catch {
        await updateNewsAdminCloud(item.id, patch);
      }
      setConfirmPauseId(null);
      onNotice(nextActive ? 'تم تفعيل ونشر الخبر.' : 'تم إيقاف ظهور الخبر للطلاب.');
      onConfigUpdated();
      await loadNews();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر تحديث حالة الخبر.');
    }
  };

  const handleToggleTicker = async (item: NewsItemRecord) => {
    try {
      const nextTicker = item.showInTicker === false;
      try {
        await api.adminUpdateNews(item.id, { showInTicker: nextTicker });
      } catch {
        await updateNewsAdminCloud(item.id, { showInTicker: nextTicker });
      }
      onNotice(nextTicker ? 'سيظهر الخبر في الشريط العلوي.' : 'تم إخفاء الخبر من الشريط العلوي مع بقائه في صفحة الأخبار.');
      onConfigUpdated();
      await loadNews();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر تحديث إعداد الشريط.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      try {
        await api.adminDeleteNews(id);
      } catch {
        await deleteNewsAdminCloud(id);
      }
      setConfirmDeleteId(null);
      if (editingId === id) resetForm();
      onNotice('تم حذف الخبر نهائياً.');
      onConfigUpdated();
      await loadNews();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر حذف الخبر.');
    }
  };

  const colorList = Object.entries(NEWS_THEME_STYLES) as Array<
    [NewsColor, (typeof NEWS_THEME_STYLES)[NewsColor]]
  >;
  const sizeList = Object.entries(NEWS_SIZE_CLASSES) as Array<
    [NewsSize, (typeof NEWS_SIZE_CLASSES)[NewsSize]]
  >;

  const previewTheme = getNewsTheme(color);
  const previewSize = getNewsSize(size);

  return (
    <div className="space-y-5 text-xs font-ios" data-testid="admin-news-tab">
      <form onSubmit={handleSubmit} className="clay-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-black font-decorative text-sm text-slate-900">
            {editingId ? (
              <Edit3 className="w-4 h-4 text-indigo-600" />
            ) : (
              <Plus className="w-4 h-4 text-indigo-600" />
            )}
            <span>
              {editingId
                ? 'تعديل تحديث / خبر منصة'
                : 'إنشاء تحديث تقني أو خبر جديد'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="admin-news-preview-btn"
              onClick={() => setPreviewOpen(true)}
              className="clay-btn px-3 py-1.5 rounded-xl font-bold text-indigo-700 flex items-center gap-1 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>معاينة حية قبل النشر</span>
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="clay-btn px-3 py-1.5 rounded-xl font-bold text-slate-600 flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>إلغاء التعديل</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="block space-y-1 md:col-span-2">
            <span className="font-bold text-slate-700">عنوان التحديث / الخبر *</span>
            <input
              type="text"
              required
              data-testid="admin-news-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: تحديث الآلة الحاسبة العلمية وتحسين سرعة الأدوات"
              className="w-full px-3 py-2 rounded-xl clay-inset border-none outline-none font-bold"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <ArrowUpDown className="w-3.5 h-3.5 text-indigo-600" />
              <span>ترتيب الظهور (الأصغر أولاً)</span>
            </span>
            <input
              type="number"
              min={0}
              max={9999}
              data-testid="admin-news-sort-input"
              value={sortOrder}
              onChange={(e) => setSortOrder(Math.max(0, Math.min(9999, Number(e.target.value || 0))))}
              className="w-full px-3 py-2 rounded-xl clay-inset border-none outline-none font-mono"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="font-bold text-slate-700">نص الخبر الكامل *</span>
          <textarea
            rows={3}
            required
            data-testid="admin-news-content-input"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="اشرح التحديث بوضوح وبأسلوب مباشر بدون مبالغة..."
            className="w-full px-3 py-2 rounded-xl clay-inset border-none outline-none resize-y"
          />
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3 rounded-2xl clay-inset space-y-2">
            <span className="font-bold text-slate-700 block">لون الشريط والبطاقة:</span>
            <div className="flex flex-wrap gap-2">
              {colorList.map(([key, theme]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setColor(key)}
                  className={`px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    color === key
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'clay-card text-slate-700 hover:bg-white'
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full ${theme.swatchBg}`} />
                  <span>{theme.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-2xl clay-inset space-y-2">
            <span className="font-bold text-slate-700 block">حجم العرض والنص:</span>
            <div className="flex flex-wrap gap-2">
              {sizeList.map(([value, opt]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setSize(value)}
                  className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer ${
                    size === value
                      ? 'clay-apple-blue text-white'
                      : 'clay-card text-slate-700 hover:bg-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="p-3 rounded-2xl clay-inset block space-y-1">
            <span className="font-bold text-slate-700">تاريخ النشر (اختياري):</span>
            <input
              type="datetime-local"
              value={publishedAtLocal}
              onChange={(e) => setPublishedAtLocal(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg clay-card font-mono"
            />
          </label>

          <label className="p-3 rounded-2xl clay-inset block space-y-1">
            <span className="font-bold text-slate-700">بدء الظهور (اختياري):</span>
            <input
              type="datetime-local"
              value={startsAtLocal}
              onChange={(e) => setStartsAtLocal(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg clay-card font-mono"
            />
          </label>

          <label className="p-3 rounded-2xl clay-inset block space-y-1">
            <span className="font-bold text-slate-700">انتهاء الظهور (اختياري):</span>
            <input
              type="datetime-local"
              value={endsAtLocal}
              onChange={(e) => setEndsAtLocal(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg clay-card font-mono"
            />
          </label>

          <label className="p-3 rounded-2xl clay-inset block space-y-1">
            <span className="font-bold text-slate-700">مدة التنبيه العاجل (ث):</span>
            <input
              type="number"
              min={0}
              max={600}
              data-testid="admin-news-seconds-input"
              value={displaySeconds}
              onChange={(e) => setDisplaySeconds(Math.max(0, Math.min(600, Number(e.target.value || 0))))}
              className="w-full px-2.5 py-1.5 rounded-lg clay-card font-mono"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-2xl clay-inset">
          <label className="flex items-center gap-2 font-bold text-indigo-800 cursor-pointer">
            <input
              type="checkbox"
              data-testid="admin-news-ticker-checkbox"
              checked={showInTicker}
              onChange={(e) => setShowInTicker(e.target.checked)}
            />
            <Megaphone className="w-4 h-4 shrink-0" />
            <span>عرض في شريط الأخبار العلوي</span>
          </label>

          <label className="flex items-center gap-2 font-bold text-amber-800 cursor-pointer">
            <input
              type="checkbox"
              data-testid="admin-news-draft-checkbox"
              checked={isDraft}
              onChange={(e) => {
                setIsDraft(e.target.checked);
                if (e.target.checked) setIsActive(false);
              }}
            />
            <FileText className="w-4 h-4 shrink-0" />
            <span>حفظ كمسودة (مخفية عن الطلاب تماماً)</span>
          </label>

          <label className="flex items-center gap-2 font-bold text-emerald-700 cursor-pointer">
            <input
              type="checkbox"
              data-testid="admin-news-active-checkbox"
              checked={!isDraft && isActive}
              disabled={isDraft}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>مفعّل ومنشور للطلاب الآن</span>
          </label>

          <label className="flex items-center gap-2 font-bold text-rose-700 cursor-pointer">
            <input
              type="checkbox"
              data-testid="admin-news-urgent-checkbox"
              checked={isUrgent}
              onChange={(e) => setIsUrgent(e.target.checked)}
            />
            <BellRing className="w-4 h-4 shrink-0" />
            <span>وسم كـ «عاجل» (يُفضل بقاؤه مغلقاً للتحديثات العادية)</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            disabled={submitting}
            data-testid="admin-news-submit-btn"
            className="clay-apple-blue px-5 py-2.5 rounded-xl font-black text-white flex items-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {editingId ? <CheckCircle2 className="w-4 h-4" /> : <Megaphone className="w-4 h-4" />}
            <span>
              {submitting
                ? 'جاري الحفظ...'
                : isDraft
                ? 'حفظ كمسودة'
                : editingId
                ? 'حفظ تعديلات الخبر'
                : 'اعتماد ونشر الخبر'}
            </span>
          </button>

          {!isDraft && (
            <button
              type="button"
              disabled={submitting}
              data-testid="admin-news-save-draft-btn"
              onClick={() => void submitNews(true)}
              className="clay-btn px-4 py-2.5 rounded-xl font-bold text-amber-800 flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>حفظ كمسودة</span>
            </button>
          )}
        </div>
      </form>

      {/* News List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-black font-decorative text-slate-900">
            الأخبار والتحديثات المسجلة ({items.length})
          </h3>
          <button
            type="button"
            onClick={() => void loadNews()}
            className="clay-btn px-3 py-1.5 rounded-xl font-bold flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>
        </div>

        {loading && items.length === 0 ? (
          <div className="clay-card p-6 text-center text-slate-500">جاري تحميل الأخبار...</div>
        ) : items.length === 0 ? (
          <div className="clay-card p-6 text-center text-slate-500">
            لا توجد أخبار أو تحديثات مضافة حتى الآن.
          </div>
        ) : (
          items.map((item) => {
            const theme = getNewsTheme(item.color);
            const sizeMeta = getNewsSize(item.size);
            const nowMs = Date.now();
            const isLiveNow = isNewsItemValidClient(item, nowMs);
            const isDraftItem = Boolean(item.isDraft);
            const isScheduledPub =
              !isDraftItem && item.isActive && item.publishedAt && Number.isFinite(Date.parse(item.publishedAt)) && nowMs < Date.parse(item.publishedAt);
            const isUpcoming =
              !isDraftItem &&
              item.isActive &&
              ((item.startsAt && Number.isFinite(Date.parse(item.startsAt)) && nowMs < Date.parse(item.startsAt)) || Boolean(isScheduledPub));
            const isExpired =
              item.endsAt && Number.isFinite(Date.parse(item.endsAt)) && nowMs >= Date.parse(item.endsAt);

            return (
              <div
                key={item.id}
                data-testid={`admin-news-item-${item.id}`}
                className={`clay-card bg-gradient-to-br ${theme.cardTint} border ${theme.cardBorder} p-4 space-y-2.5`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          item.isUrgent ? 'bg-rose-600 text-white' : theme.badgeBg
                        }`}
                      >
                        {item.isUrgent ? 'عاجل' : 'تحديث'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isDraftItem
                            ? 'bg-amber-200 text-amber-900'
                            : !item.isActive
                            ? 'bg-slate-200 text-slate-700'
                            : isExpired
                            ? 'bg-rose-100 text-rose-700'
                            : isUpcoming
                            ? 'bg-amber-100 text-amber-800'
                            : isLiveNow
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {isDraftItem
                          ? 'مسودة'
                          : !item.isActive
                          ? 'موقوف'
                          : isExpired
                          ? 'منتهي الصلاحية'
                          : isUpcoming
                          ? 'مجدول'
                          : 'منشور ونشط'}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleToggleTicker(item)}
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold cursor-pointer ${
                          item.showInTicker !== false
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                            : 'bg-slate-100 border-slate-200 text-slate-500'
                        }`}
                        title="اضغط للتبديل بين الظهور أو الإخفاء في الشريط العلوي"
                      >
                        {item.showInTicker !== false ? 'الشريط: مفعّل' : 'الشريط: مخفي'}
                      </button>
                      <span className="px-2 py-0.5 rounded-full bg-white/80 border border-slate-200/70 text-[10px] font-bold text-slate-600 font-mono">
                        ترتيب #{item.sortOrder ?? 10}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white/80 border border-slate-200/70 text-[10px] font-bold text-slate-600">
                        الحجم: {sizeMeta.label}
                      </span>
                      {item.displaySeconds > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-600">
                          <Clock className="w-3 h-3" />
                          <span>{item.displaySeconds}ث</span>
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm sm:text-base font-black text-slate-900">{item.title}</h4>
                    <p className="text-xs text-slate-700 whitespace-pre-line">{item.content}</p>

                    <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-500 font-mono pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>نشر: {formatArabicDateTime(item.publishedAt || item.createdAt)}</span>
                      </span>
                      {item.startsAt && <span>يبدأ: {formatArabicDateTime(item.startsAt)}</span>}
                      {item.endsAt && <span>ينتهي: {formatArabicDateTime(item.endsAt)}</span>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(item)}
                      className="clay-btn px-2.5 py-1.5 rounded-xl font-bold text-indigo-700 flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>تعديل</span>
                    </button>

                    {!isDraftItem && item.isActive ? (
                      confirmPauseId === item.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(item)}
                            className="px-2.5 py-1.5 rounded-xl bg-amber-600 text-white font-bold cursor-pointer"
                          >
                            تأكيد الإيقاف
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmPauseId(null)}
                            className="clay-btn px-2 py-1.5 rounded-xl cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmPauseId(item.id)}
                          className="clay-btn px-2.5 py-1.5 rounded-xl font-bold text-amber-700 flex items-center gap-1 cursor-pointer"
                        >
                          <PauseCircle className="w-3.5 h-3.5" />
                          <span>إيقاف</span>
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(item)}
                        className="clay-apple-blue px-2.5 py-1.5 rounded-xl font-bold text-white flex items-center gap-1 cursor-pointer"
                      >
                        <PlayCircle className="w-3.5 h-3.5" />
                        <span>{isDraftItem ? 'اعتماد ونشر' : 'تفعيل'}</span>
                      </button>
                    )}

                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
                        >
                          تأكيد الحذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="clay-btn px-2 py-1.5 rounded-xl cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="clay-btn px-2.5 py-1.5 rounded-xl font-bold text-rose-600 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Live Preview Modal before Publish */}
      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="admin-news-preview-modal"
          onClick={() => setPreviewOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            dir="rtl"
            className="w-full max-w-2xl clay-card bg-[#EEF2F7] p-5 sm:p-7 rounded-3xl border border-white/95 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto text-right"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2 font-black font-decorative text-sm text-slate-900">
                <Eye className="w-4 h-4 text-indigo-600" />
                <span>معاينة حية لظهور الخبر قبل النشر</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="w-8 h-8 rounded-full clay-btn flex items-center justify-center text-slate-600 hover:text-rose-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {showInTicker && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500 block">معاينة في شريط الأخبار العلوي:</span>
                <div className={`w-full rounded-xl border px-3 py-2 flex items-center gap-2 ${previewTheme.barBg} ${previewTheme.barBorder} ${previewTheme.barText}`}>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${isUrgent ? 'bg-rose-600 text-white' : previewTheme.badgeBg}`}>
                    {isUrgent ? 'عاجل' : 'تحديثات المنصة'}
                  </span>
                  <span className={`font-black truncate ${previewSize.tickerTextClass}`}>
                    {title.trim() || 'عنوان التحديث سيظهر هنا'}
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-500 block">معاينة بطاقة المقال في صفحة الأخبار:</span>
              <article className={`clay-inset bg-gradient-to-br ${previewTheme.cardTint} p-4 sm:p-5 rounded-2xl border ${previewTheme.cardBorder} space-y-2.5`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black ${isUrgent ? 'bg-rose-600 text-white' : previewTheme.badgeBg}`}>
                    {isUrgent ? 'عاجل' : 'تحديث المنصة'}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">
                    {formatArabicDateTime(fromLocalDateTimeInput(publishedAtLocal) || new Date().toISOString())}
                  </span>
                </div>
                <h3 className={`font-black text-slate-900 ${previewSize.titleClass}`}>
                  {title.trim() || 'عنوان التحديث سيظهر هنا'}
                </h3>
                <p className={`text-slate-700 leading-relaxed whitespace-pre-line break-words ${previewSize.bodyClass}`}>
                  {content.trim() || 'محتوى الخبر الكامل سيظهر للطلاب بهذا التنسيق.'}
                </p>
              </article>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="clay-apple-blue px-5 py-2 rounded-xl font-black text-white cursor-pointer"
              >
                إغلاق المعاينة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
