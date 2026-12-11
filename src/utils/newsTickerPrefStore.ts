export const NEWS_TICKER_PREF_EVENT = 'crovo_news_ticker_pref_updated';

const TICKER_HIDDEN_STORAGE_PREFIX = 'crovo_news_ticker_hidden_v1';

export function getNewsTickerPrefStorageKey(uid?: string | null): string {
  const normalizedUid = typeof uid === 'string' && uid.trim() ? uid.trim() : 'guest';
  return `${TICKER_HIDDEN_STORAGE_PREFIX}_${normalizedUid}`;
}

export function isNewsTickerHidden(uid?: string | null): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(getNewsTickerPrefStorageKey(uid)) === '1';
  } catch {
    return false;
  }
}

export function setNewsTickerHidden(hidden: boolean, uid?: string | null): void {
  if (typeof window === 'undefined') return;
  const key = getNewsTickerPrefStorageKey(uid);
  try {
    if (hidden) {
      window.localStorage.setItem(key, '1');
    } else {
      window.localStorage.removeItem(key);
    }
    window.dispatchEvent(new CustomEvent(NEWS_TICKER_PREF_EVENT, { detail: { hidden, uid: uid || null } }));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function hideNewsTickerForUser(uid?: string | null): void {
  setNewsTickerHidden(true, uid);
}

export function showNewsTickerForUser(uid?: string | null): void {
  setNewsTickerHidden(false, uid);
}
