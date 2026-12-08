import React, { useEffect, useMemo, useState } from 'react';
import { BellRing, Newspaper, X } from 'lucide-react';
import type { NewsItemRecord } from '../types';
import { getNewsSize, getNewsTheme } from './newsStyles';

const DISMISSED_NEWS_STORAGE_KEY = 'crovo_dismissed_breaking_news_v1';

function readDismissedKeys(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(DISMISSED_NEWS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveDismissedKeys(keys: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      DISMISSED_NEWS_STORAGE_KEY,
      JSON.stringify(Array.from(keys).slice(-80))
    );
  } catch {
    // Ignore storage quota errors
  }
}

function buildNewsRevisionKey(item: NewsItemRecord): string {
  return `${item.id}:${item.updatedAt || item.createdAt}`;
}

interface BreakingNewsAlertProps {
  items: NewsItemRecord[];
  onOpenNewsPage: () => void;
}

export const BreakingNewsAlert: React.FC<BreakingNewsAlertProps> = ({
  items,
  onOpenNewsPage,
}) => {
  const [dismissedKeys, setDismissedKeys] = useState<Set<string>>(() => readDismissedKeys());

  const activeUrgentItem = useMemo(() => {
    return items.find((item) => item.isUrgent && !dismissedKeys.has(buildNewsRevisionKey(item))) || null;
  }, [items, dismissedKeys]);

  const dismissCurrent = (item: NewsItemRecord) => {
    const revKey = buildNewsRevisionKey(item);
    setDismissedKeys((prev) => {
      if (prev.has(revKey)) return prev;
      const next = new Set(prev);
      next.add(revKey);
      saveDismissedKeys(next);
      return next;
    });
  };

  useEffect(() => {
    if (!activeUrgentItem || activeUrgentItem.displaySeconds <= 0) return;
    const ms = Math.max(1000, activeUrgentItem.displaySeconds * 1000);
    const timer = window.setTimeout(() => {
      dismissCurrent(activeUrgentItem);
    }, ms);
    return () => window.clearTimeout(timer);
  }, [activeUrgentItem]);

  if (!activeUrgentItem) return null;

  const theme = getNewsTheme(activeUrgentItem.color);
  const size = getNewsSize(activeUrgentItem.size);

  return (
    <aside
      dir="rtl"
      role="status"
      aria-live="polite"
      data-testid="breaking-news-alert"
      className="fixed bottom-4 left-3 right-3 sm:right-auto sm:left-5 sm:w-[400px] z-50 pointer-events-auto"
    >
      <div
        className={`clay-card bg-gradient-to-br ${theme.cardTint} border-2 ${theme.cardBorder} ${size.alertPaddingClass} shadow-xl text-right space-y-2.5`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-black font-decorative shrink-0 shadow-xs">
              <BellRing className="w-3.5 h-3.5" />
              <span>خبر عاجل</span>
            </span>
            <h4 className={`font-black font-ios text-slate-900 leading-snug ${size.titleClass}`}>
              {activeUrgentItem.title}
            </h4>
          </div>

          <button
            type="button"
            data-testid="breaking-news-close-btn"
            aria-label="إغلاق الخبر العاجل"
            onClick={() => dismissCurrent(activeUrgentItem)}
            className="p-1.5 rounded-full clay-btn text-slate-500 hover:text-rose-600 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p
          className={`text-slate-700 font-ios leading-relaxed whitespace-pre-line break-words ${size.bodyClass}`}
        >
          {activeUrgentItem.content}
        </p>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
          <button
            type="button"
            onClick={() => {
              dismissCurrent(activeUrgentItem);
              onOpenNewsPage();
            }}
            className="clay-purple-soft px-3 py-1.5 rounded-xl text-[11px] font-bold font-ios flex items-center gap-1.5 cursor-pointer"
          >
            <Newspaper className="w-3.5 h-3.5" />
            <span>عرض كل الأخبار</span>
          </button>

          {activeUrgentItem.displaySeconds > 0 && (
            <span className="text-[10px] font-mono text-slate-500 font-bold">
              يختفي خلال {activeUrgentItem.displaySeconds}ث
            </span>
          )}
        </div>
      </div>
    </aside>
  );
};
