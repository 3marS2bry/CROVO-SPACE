import React, { useMemo, useState, useEffect, useCallback } from 'react';
import {
  ArrowRight,
  BellRing,
  Calendar,
  CheckCheck,
  Clock,
  Eye,
  EyeOff,
  Megaphone,
  Newspaper,
  User,
  X,
} from 'lucide-react';
import type { NewsItemRecord } from '../types';
import { useAuth } from '../context/AuthContext';
import { getNewsSize, getNewsTheme } from './newsStyles';
import {
  getUnreadNewsCount,
  isNewsRead,
  markAllNewsAsRead,
  markNewsAsRead,
} from '../utils/newsReadStore';
import {
  NEWS_TICKER_PREF_EVENT,
  hideNewsTickerForUser,
  isNewsTickerHidden,
  showNewsTickerForUser,
} from '../utils/newsTickerPrefStore';

interface NewsPageProps {
  items: NewsItemRecord[];
  loading?: boolean;
  onBackToLibrary: () => void;
}

function formatArabicDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

export const NewsPage: React.FC<NewsPageProps> = ({
  items,
  loading = false,
  onBackToLibrary,
}) => {
  const { user } = useAuth();
  const uid = user?.id || null;
  const [filter, setFilter] = useState<'all' | 'urgent'>('all');
  const [selectedNews, setSelectedNews] = useState<NewsItemRecord | null>(null);
  const [readTick, setReadTick] = useState(0);
  const [tickerHidden, setTickerHidden] = useState<boolean>(() => isNewsTickerHidden(uid));

  useEffect(() => {
    setTickerHidden(isNewsTickerHidden(uid));
  }, [uid]);

  useEffect(() => {
    const handleUpdate = () => setReadTick((p) => p + 1);
    const handleTickerPref = () => setTickerHidden(isNewsTickerHidden(uid));
    window.addEventListener('crovo_news_read_updated', handleUpdate);
    window.addEventListener(NEWS_TICKER_PREF_EVENT, handleTickerPref);
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('storage', handleTickerPref);
    return () => {
      window.removeEventListener('crovo_news_read_updated', handleUpdate);
      window.removeEventListener(NEWS_TICKER_PREF_EVENT, handleTickerPref);
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('storage', handleTickerPref);
    };
  }, [uid]);

  const urgentCount = useMemo(() => items.filter((i) => i.isUrgent).length, [items]);
  const unreadCount = useMemo(() => getUnreadNewsCount(items, uid), [items, readTick, uid]);

  const visibleItems = useMemo(() => {
    if (filter === 'urgent') return items.filter((i) => i.isUrgent);
    return items;
  }, [items, filter]);

  const handleSelectNews = useCallback(
    (item: NewsItemRecord) => {
      markNewsAsRead(item.id, uid);
      setSelectedNews(item);
    },
    [uid]
  );

  const handleMarkAllRead = useCallback(() => {
    markAllNewsAsRead(
      items.map((i) => i.id),
      uid
    );
  }, [items, uid]);

  return (
    <section
      data-testid="news-page"
      dir="rtl"
      className="max-w-5xl mx-auto px-3 sm:px-6 my-6 sm:my-10 space-y-5"
    >
      <div className="clay-card ambient-sky p-4 sm:p-7 text-right border border-white/85 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToLibrary}
            className="clay-btn px-3.5 py-2 rounded-xl text-xs font-bold text-indigo-600 flex items-center gap-1.5 font-ios cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>الرجوع للمكتبة والرئيسية</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {tickerHidden ? (
              <button
                type="button"
                data-testid="news-ticker-restore-btn"
                onClick={() => {
                  showNewsTickerForUser(uid);
                  setTickerHidden(false);
                }}
                className="clay-apple-blue px-3 py-1.5 rounded-full text-xs font-bold text-white flex items-center gap-1.5 font-ios cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>إظهار شريط الأخبار العلوي</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="news-ticker-hide-btn"
                onClick={() => {
                  hideNewsTickerForUser(uid);
                  setTickerHidden(true);
                }}
                className="clay-btn px-3 py-1.5 rounded-full text-xs font-bold text-slate-600 hover:text-rose-600 flex items-center gap-1.5 font-ios cursor-pointer"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>إخفاء شريط الأخبار العلوي</span>
              </button>
            )}

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="clay-btn px-3 py-1.5 rounded-full text-xs font-bold text-indigo-700 flex items-center gap-1 font-ios cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>تحديد الكل كمقروء ({unreadCount})</span>
              </button>
            )}

            <div className="clay-pill-track flex items-center gap-1 p-1">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-3 py-1 rounded-full text-xs font-bold font-ios transition-all cursor-pointer ${
                  filter === 'all' ? 'clay-pill-active' : 'text-slate-600 hover:text-indigo-600'
                }`}
              >
                الكل ({items.length})
              </button>
              {urgentCount > 0 && (
                <button
                  type="button"
                  onClick={() => setFilter('urgent')}
                  className={`px-3 py-1 rounded-full text-xs font-bold font-ios transition-all cursor-pointer ${
                    filter === 'urgent' ? 'clay-pill-active' : 'text-slate-600 hover:text-rose-600'
                  }`}
                >
                  عاجل ({urgentCount})
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="pb-3 border-b border-slate-200/70">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl clay-inset text-indigo-700 text-[11px] font-bold mb-1.5 font-decorative">
            <Newspaper className="w-3.5 h-3.5 text-indigo-600" />
            <span>سجل التحديثات والأخبار التعليمية</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black font-decorative text-slate-900">
            تحديثات منصة CROVO SPACE
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 font-ios mt-1">
            متابعة واضحة ومباشرة للتحديثات التقنية، إصلاحات الأداء، وتطويرات الأدوات التعليمية بإشراف المطور عمر صبري.
          </p>
        </div>

        {loading && items.length === 0 ? (
          <div className="space-y-3">
            <div className="h-28 rounded-2xl clay-inset animate-pulse" />
            <div className="h-28 rounded-2xl clay-inset animate-pulse" />
          </div>
        ) : visibleItems.length === 0 ? (
          <div
            data-testid="news-empty-state"
            className="clay-inset p-8 rounded-2xl text-center space-y-2"
          >
            <Newspaper className="w-8 h-8 text-indigo-400 mx-auto" />
            <p className="text-sm font-black font-ios text-slate-800">
              {filter === 'urgent'
                ? 'لا توجد تنبيهات عاجلة حالياً.'
                : 'لا توجد أخبار أو تحديثات منشورة حالياً.'}
            </p>
            <p className="text-xs text-slate-500 font-ios">
              سيظهر أي تحديث أو خبر جديد هنا فور اعتماده ونشره من لوحة الإدارة.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {visibleItems.map((item) => {
              const theme = getNewsTheme(item.color);
              const size = getNewsSize(item.size);
              const dateLabel = item.publishedAt || item.createdAt;
              return (
                <article
                  key={item.id}
                  data-testid={`news-card-${item.id}`}
                  onClick={() => handleSelectNews(item)}
                  className={`clay-inset bg-gradient-to-br ${theme.cardTint} p-4 sm:p-5 rounded-2xl border ${theme.cardBorder} text-right space-y-2.5 cursor-pointer hover:shadow-md transition-shadow relative`}
                >
                  {!isNewsRead(item.id, uid) && (
                    <span className="absolute top-4 left-4 w-2.5 h-2.5 rounded-full bg-indigo-600 shadow-sm" title="تحديث غير مقروء" />
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black font-decorative shrink-0 ${
                          item.isUrgent ? 'bg-rose-600 text-white' : theme.badgeBg
                        }`}
                      >
                        {item.isUrgent ? (
                          <BellRing className="w-3.5 h-3.5" />
                        ) : (
                          <Megaphone className="w-3.5 h-3.5" />
                        )}
                        <span>{item.isUrgent ? 'عاجل' : 'تحديث المنصة'}</span>
                      </span>

                      <h2 className={`font-black font-ios text-slate-900 ${size.titleClass}`}>
                        {item.title}
                      </h2>
                    </div>

                    <div className="flex items-center gap-3 text-[10px] font-mono text-slate-500 shrink-0">
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3 h-3 text-indigo-600" />
                        <span>عمر صبري</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>{formatArabicDateTime(dateLabel)}</span>
                      </span>
                    </div>
                  </div>

                  <p
                    className={`text-slate-700 font-ios leading-relaxed line-clamp-2 break-words ${size.bodyClass}`}
                  >
                    {item.content}
                  </p>

                  <div className="flex items-center justify-between pt-1 text-[11px] font-bold font-ios text-indigo-700">
                    <span>اقرأ التفاصيل كاملة ←</span>
                    {item.endsAt && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-ios text-slate-500">
                        <Clock className="w-3 h-3" />
                        <span>صالح حتى: {formatArabicDateTime(item.endsAt)}</span>
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Full Article Modal Reader */}
      {selectedNews && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedNews(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl clay-card bg-[#EEF2F7] p-6 sm:p-8 rounded-3xl border border-white/95 shadow-2xl relative text-right space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={() => setSelectedNews(null)}
              aria-label="إغلاق"
              className="absolute top-4 left-4 w-8 h-8 rounded-full clay-btn flex items-center justify-center text-slate-500 hover:text-rose-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black font-decorative ${
                    selectedNews.isUrgent ? 'bg-rose-600 text-white' : 'bg-indigo-100 text-indigo-700'
                  }`}
                >
                  {selectedNews.isUrgent ? 'تنبيه عاجل' : 'تحديث تعليمي'}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-600">
                  <User className="w-3.5 h-3.5 text-indigo-600" />
                  <span>الكاتب: عمر صبري</span>
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-black font-decorative text-slate-900 leading-tight">
                {selectedNews.title}
              </h2>

              <div className="flex items-center gap-2 text-xs font-mono text-slate-500 pb-2 border-b border-slate-200">
                <Calendar className="w-3.5 h-3.5" />
                <span>تاريخ النشر: {formatArabicDateTime(selectedNews.publishedAt || selectedNews.createdAt)}</span>
              </div>
            </div>

            <div className="text-slate-800 font-ios text-sm leading-relaxed whitespace-pre-line break-words clay-inset p-4 sm:p-5 rounded-2xl bg-white/60">
              {selectedNews.content}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedNews(null)}
                className="clay-apple-blue px-6 py-2.5 rounded-full text-xs sm:text-sm font-black text-white cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
