import type { NewsColor, NewsSize } from '../types';

export interface NewsThemeStyle {
  label: string;
  barBg: string;
  barBorder: string;
  barText: string;
  badgeBg: string;
  cardBorder: string;
  cardTint: string;
  iconColor: string;
  swatchBg: string;
}

export const NEWS_THEME_STYLES: Record<NewsColor, NewsThemeStyle> = {
  indigo: {
    label: 'نيلي (رئيسي)',
    barBg: 'bg-indigo-50/95',
    barBorder: 'border-indigo-200/80',
    barText: 'text-indigo-900',
    badgeBg: 'bg-indigo-600 text-white',
    cardBorder: 'border-indigo-200/80',
    cardTint: 'from-indigo-50/90 via-white to-indigo-50/40',
    iconColor: 'text-indigo-600',
    swatchBg: 'bg-indigo-600',
  },
  sky: {
    label: 'سماوي',
    barBg: 'bg-sky-50/95',
    barBorder: 'border-sky-200/80',
    barText: 'text-sky-900',
    badgeBg: 'bg-sky-600 text-white',
    cardBorder: 'border-sky-200/80',
    cardTint: 'from-sky-50/90 via-white to-sky-50/40',
    iconColor: 'text-sky-600',
    swatchBg: 'bg-sky-600',
  },
  emerald: {
    label: 'أخضر زمردي',
    barBg: 'bg-emerald-50/95',
    barBorder: 'border-emerald-200/80',
    barText: 'text-emerald-900',
    badgeBg: 'bg-emerald-600 text-white',
    cardBorder: 'border-emerald-200/80',
    cardTint: 'from-emerald-50/90 via-white to-emerald-50/40',
    iconColor: 'text-emerald-600',
    swatchBg: 'bg-emerald-600',
  },
  amber: {
    label: 'ذهبي تنبيهي',
    barBg: 'bg-amber-50/95',
    barBorder: 'border-amber-200/80',
    barText: 'text-amber-950',
    badgeBg: 'bg-amber-600 text-white',
    cardBorder: 'border-amber-200/80',
    cardTint: 'from-amber-50/90 via-white to-amber-50/40',
    iconColor: 'text-amber-600',
    swatchBg: 'bg-amber-500',
  },
  rose: {
    label: 'أحمر عاجل',
    barBg: 'bg-rose-50/95',
    barBorder: 'border-rose-200/80',
    barText: 'text-rose-950',
    badgeBg: 'bg-rose-600 text-white',
    cardBorder: 'border-rose-200/80',
    cardTint: 'from-rose-50/90 via-white to-rose-50/40',
    iconColor: 'text-rose-600',
    swatchBg: 'bg-rose-600',
  },
  purple: {
    label: 'بنفسجي',
    barBg: 'bg-purple-50/95',
    barBorder: 'border-purple-200/80',
    barText: 'text-purple-950',
    badgeBg: 'bg-purple-600 text-white',
    cardBorder: 'border-purple-200/80',
    cardTint: 'from-purple-50/90 via-white to-purple-50/40',
    iconColor: 'text-purple-600',
    swatchBg: 'bg-purple-600',
  },
};

export const NEWS_SIZE_CLASSES: Record<
  NewsSize,
  {
    label: string;
    titleClass: string;
    bodyClass: string;
    tickerTextClass: string;
    alertPaddingClass: string;
  }
> = {
  sm: {
    label: 'صغير',
    titleClass: 'text-xs sm:text-sm',
    bodyClass: 'text-[11px] sm:text-xs',
    tickerTextClass: 'text-[11px] sm:text-xs',
    alertPaddingClass: 'p-3 sm:p-3.5',
  },
  md: {
    label: 'متوسط',
    titleClass: 'text-sm sm:text-base',
    bodyClass: 'text-xs sm:text-sm',
    tickerTextClass: 'text-xs sm:text-sm',
    alertPaddingClass: 'p-4 sm:p-5',
  },
  lg: {
    label: 'كبير بارز',
    titleClass: 'text-base sm:text-lg',
    bodyClass: 'text-sm sm:text-base',
    tickerTextClass: 'text-xs sm:text-[15px]',
    alertPaddingClass: 'p-5 sm:p-6',
  },
};

export function getNewsTheme(color?: string): NewsThemeStyle {
  return NEWS_THEME_STYLES[(color as NewsColor) || 'indigo'] || NEWS_THEME_STYLES.indigo;
}

export function getNewsSize(size?: string) {
  return NEWS_SIZE_CLASSES[(size as NewsSize) || 'md'] || NEWS_SIZE_CLASSES.md;
}
