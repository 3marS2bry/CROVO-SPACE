import React, { useEffect, useState } from 'react';
import { BellRing, ChevronLeft, ChevronRight, Megaphone, Newspaper } from 'lucide-react';
import type { NewsItemRecord } from '../types';
import { getNewsSize, getNewsTheme } from './newsStyles';

interface NewsTickerBarProps {
  items: NewsItemRecord[];
  onOpenNewsPage: () => void;
}

export const NewsTickerBar: React.FC<NewsTickerBarProps> = ({ items, onOpenNewsPage }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (activeIndex >= items.length) {
      setActiveIndex(0);
    }
  }, [items.length, activeIndex]);

  useEffect(() => {
    if (items.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [items.length, paused]);

  if (items.length === 0) return null;

  const current = items[activeIndex % items.length] || items[0];
  const theme = getNewsTheme(current.color);
  const size = getNewsSize(current.size);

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
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-black font-decorative shrink-0 shadow-xs ${
              current.isUrgent ? 'bg-rose-600 text-white' : theme.badgeBg
            }`}
          >
            {current.isUrgent ? (
              <BellRing className="w-3 h-3 shrink-0" />
            ) : (
              <Megaphone className="w-3 h-3 shrink-0" />
            )}
            <span>{current.isUrgent ? 'عاجل' : 'أخبار المنصة'}</span>
          </span>

          <button
            type="button"
            data-testid="news-ticker-item-btn"
            onClick={onOpenNewsPage}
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

        <div className="flex items-center gap-1 shrink-0">
          {items.length > 1 && (
            <div className="hidden sm:flex items-center gap-1">
              <button
                type="button"
                aria-label="الخبر السابق"
                onClick={() => setActiveIndex((prev) => (prev - 1 + items.length) % items.length)}
                className="p-1 rounded-lg bg-white/80 hover:bg-white text-slate-700 border border-slate-200/70"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] font-mono font-bold px-1 opacity-75">
                {activeIndex + 1}/{items.length}
              </span>
              <button
                type="button"
                aria-label="الخبر التالي"
                onClick={() => setActiveIndex((prev) => (prev + 1) % items.length)}
                className="p-1 rounded-lg bg-white/80 hover:bg-white text-slate-700 border border-slate-200/70"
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
        </div>
      </div>
    </div>
  );
};
