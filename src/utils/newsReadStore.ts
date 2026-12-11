import { auth } from '../firebase';

const STORAGE_KEY_PREFIX = 'crovo_read_news_ids_v1_';

function resolveUid(uid?: string | null): string {
  if (typeof uid === 'string' && uid.trim()) return uid.trim();
  try {
    return auth?.currentUser?.uid || 'guest';
  } catch {
    return 'guest';
  }
}

export function getReadNewsIds(uid?: string | null): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const resolvedUid = resolveUid(uid);
    const raw = window.localStorage.getItem(STORAGE_KEY_PREFIX + resolvedUid);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.map((v) => String(v).trim()).filter(Boolean));
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

export function markNewsAsRead(newsId: string, uid?: string | null): void {
  if (typeof window === 'undefined' || !newsId || !newsId.trim()) return;
  try {
    const resolvedUid = resolveUid(uid);
    const key = STORAGE_KEY_PREFIX + resolvedUid;
    const current = getReadNewsIds(resolvedUid);
    if (current.has(newsId)) return;
    current.add(newsId);
    const trimmed = Array.from(current).slice(-200);
    window.localStorage.setItem(key, JSON.stringify(trimmed));
    window.dispatchEvent(new Event('crovo_news_read_updated'));
  } catch {
    // ignore storage errors
  }
}

export function markAllNewsAsRead(newsIds: string[], uid?: string | null): void {
  if (typeof window === 'undefined' || !Array.isArray(newsIds) || newsIds.length === 0) return;
  try {
    const resolvedUid = resolveUid(uid);
    const key = STORAGE_KEY_PREFIX + resolvedUid;
    const current = getReadNewsIds(resolvedUid);
    let changed = false;
    for (const id of newsIds) {
      if (typeof id === 'string' && id.trim() && !current.has(id.trim())) {
        current.add(id.trim());
        changed = true;
      }
    }
    if (!changed) return;
    window.localStorage.setItem(key, JSON.stringify(Array.from(current).slice(-200)));
    window.dispatchEvent(new Event('crovo_news_read_updated'));
  } catch {
    // ignore storage errors
  }
}

export function isNewsRead(newsId: string, uid?: string | null): boolean {
  if (!newsId) return true;
  return getReadNewsIds(uid).has(newsId);
}

export function getUnreadNewsCount(items: Array<{ id: string }>, uid?: string | null): number {
  if (!Array.isArray(items) || items.length === 0) return 0;
  const readSet = getReadNewsIds(uid);
  return items.filter((item) => Boolean(item?.id) && !readSet.has(item.id)).length;
}
