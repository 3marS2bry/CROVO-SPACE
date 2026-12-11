import React, { useEffect, useMemo, useState } from 'react';
import { BellRing, ChevronLeft, ChevronRight, Megaphone, Newspaper, X } from 'lucide-react';
import type { NewsItemRecord } from '../types';
import { useAuth } from '../context/AuthContext';
import { getNewsSize, getNewsTheme } from './newsStyles';
import { markNewsAsRead, isNewsRead } from '../utils/newsReadStore';
import {
  NEWS_TICKER_PREF_EVENT,
  hideNewsTickerForUser,
  isNewsTickerHidden,
} from '../utils/newsTickerPrefStore';

interface NewsTickerBarProps {
  items: NewsItemRecord[];
  onOpenNewsPage: () => void;
}

export const NewsTickerBar: React.FC<NewsTickerBarProps> = ({ items, onOpenNewsPage }) => {
  const { user } = useAuth();
  const uid = user?.id || null;
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [, setReadTick] = useState(0);
  const [hidden, setHidden] = useState<boolean>(() => isNewsTickerHidden(uid));

  const tickerItems = useMemo(
    () => items.filter((item) => item.showInTicker !== false),
    [items]
  );

  useEffect(() => {
    setHidden(isNewsTickerHidden(uid));
  }, [uid]);

  useEffect(() => {
    const handleUpdate = () => setReadTick((p) => p + 1);
    const handlePrefUpdate = () => setHidden(isNewsTickerHidden(uid));
    window.addEventListener('crovo_news_read_updated', handleUpdate);
    window.addEventListener(NEWS_TICKER_PREF_EVENT, handlePrefUpdate);
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('storage', handlePrefUpdate);
    return () => {
      window.removeEventListener('crovo_news_read_updated', handleUpdate);
      window.removeEventListener(NEWS_TICKER_PREF_EVENT, handlePrefUpdate);
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('storage', handlePrefUpdate);
    };
  }, [uid]);

  useEffect(() => {
    if (activeIndex >= tickerItems.length) {
      setActiveIndex(0);
    }
  }, [tickerItems.length, activeIndex]);

  useEffect(() => {
    if (hidden || tickerItems.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % tickerItems.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [hidden, tickerItems.length, paused]);

  if (hidden || tickerItems.length === 0) return null;

  const current = tickerItems[activeIndex % tickerItems.length] || tickerItems[0];
  const theme = getNewsTheme(current.color);
  const size = getNewsSize(current.size);
  const unread = !isNewsRead(current.id, uid);

  return (
    <div
      dir="rtl"
      data-testid="news-ticker-bar"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`w-full border-b ${theme.barBg} ${theme.barBorder} ${theme.barText} transition-colors duration-300`}
    >
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-black font-decorative shrink-0 shadow-xs relative ${
              current.isUrgent ? 'bg-rose-600 text-white' : theme.badgeBg
            }`}
          >
            {unread && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" title="تحديث غير مقروء" />
            )}
            {current.isUrgent ? (
              <BellRing className="w-3 h-3 shrink-0" />
            ) : (
              <Megaphone className="w-3 h-3 shrink-0" />
            )}
            <span>{current.isUrgent ? 'عاجل' : 'تحديثات المنصة'}</span>
          </span>

          <button
            type="button"
            data-testid="news-ticker-item-btn"
            onClick={() => {
              markNewsAsRead(current.id, uid);
              onOpenNewsPage();
            }}
            className="min-w-0 flex-1 text-right flex items-center gap-2 hover:underline cursor-pointer"
            title={`${current.title} — اضغط لعرض صفحة الأخبار`}
          >
            <span className={`font-black font-ios truncate ${size.tickerTextClass}`}>
              {current.title}
            </span>
            <span className="hidden md:inline text-xs opacity-80 font-ios truncate">
              — {current.content}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {tickerItems.length > 1 && (
            <div className="hidden sm:flex items-center gap-1">
              <button
                type="button"
                aria-label="الخبر السابق"
                onClick={() => setActiveIndex((prev) => (prev - 1 + tickerItems.length) % tickerItems.length)}
                className="p-1 rounded-lg bg-white/80 hover:bg-white text-slate-700 border border-slate-200/70 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] font-mono font-bold px-1 opacity-75 tabular-nums">
                {activeIndex + 1}/{tickerItems.length}
              </span>
              <button
                type="button"
                aria-label="الخبر التالي"
                onClick={() => setActiveIndex((prev) => (prev + 1) % tickerItems.length)}
                className="p-1 rounded-lg bg-white/80 hover:bg-white text-slate-700 border border-slate-200/70 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            data-testid="news-ticker-all-btn"
            onClick={onOpenNewsPage}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 hover:bg-white text-[10px] sm:text-xs font-bold text-slate-800 border border-slate-200/80 shadow-xs shrink-0 font-ios cursor-pointer"
          >
            <Newspaper className="w-3 h-3 text-indigo-600" />
            <span>كل الأخبار</span>
          </button>

          <button
            type="button"
            data-testid="news-ticker-dismiss-btn"
            aria-label="إخفاء شريط الأخبار نهائياً لهذا الحساب"
            title="إخفاء شريط الأخبار (يمكنك إعادته من صفحة الأخبار)"
            onClick={() => {
              hideNewsTickerForUser(uid);
              setHidden(true);
            }}
            className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white/85 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200/80 shadow-xs shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
