import { auth } from '../firebase';

export interface NotificationRecord {
  id: string;
  title: string;
  content: string;
  type: 'general' | 'news' | 'book' | 'tutor' | 'reminder';
  createdAt: string;
  read: boolean;
  link?: string;
}

const STORAGE_KEY_PREFIX = 'crovo_notifications_v1_';
const DELETED_KEY_PREFIX = 'crovo_deleted_notifications_v1_';

export const DEFAULT_WELCOME_ID = 'welcome_note_1';
export const DEFAULT_WELCOME_TITLE = 'أهلاً بيك في CROVO SPACE 👋';
export const DEFAULT_WELCOME_CONTENT = [
  'نورت منصة كروفو سبيس في نسختها الجديدة والمحدثة لطلاب البكالوريا.',
  'هتلاقي هنا مكتبة الحلول الشاملة، الكتب والمذكرات، أدوات الطالب الـ22، والمدرس الذكي إدريس لمساعدتك خطوة بخطوة.',
  'استخدم التنقل السريع للوصول لكل الأدوات والملفات بسهولة في أي وقت.',
  'نتمنى لك كل التوفيق والتفوق في البكالوريا!',
].join('\n');
export const DEFAULT_WELCOME_DATE = '2026-12-10T10:00:00.000Z';

function resolveUid(uid?: string | null): string {
  if (typeof uid === 'string' && uid.trim()) return uid.trim();
  try {
    return auth?.currentUser?.uid || 'guest';
  } catch {
    return 'guest';
  }
}

function getDeletedNotificationIds(uid?: string | null): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const resolvedUid = resolveUid(uid);
    const raw = window.localStorage.getItem(DELETED_KEY_PREFIX + resolvedUid);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveDeletedNotificationIds(ids: Set<string>, uid?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    const resolvedUid = resolveUid(uid);
    window.localStorage.setItem(
      DELETED_KEY_PREFIX + resolvedUid,
      JSON.stringify(Array.from(ids).slice(-300))
    );
  } catch {
    // ignore storage errors
  }
}

function createWelcomeNotification(): NotificationRecord {
  return {
    id: DEFAULT_WELCOME_ID,
    title: DEFAULT_WELCOME_TITLE,
    content: DEFAULT_WELCOME_CONTENT,
    type: 'general',
    createdAt: DEFAULT_WELCOME_DATE,
    read: false,
  };
}

export function getStoredNotifications(uid?: string | null): NotificationRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const resolvedUid = resolveUid(uid);
    const deletedIds = getDeletedNotificationIds(resolvedUid);
    const storageKey = STORAGE_KEY_PREFIX + resolvedUid;
    const raw = window.localStorage.getItem(storageKey);

    if (raw === null) {
      const defaults: NotificationRecord[] = deletedIds.has(DEFAULT_WELCOME_ID)
        ? []
        : [createWelcomeNotification()];
      window.localStorage.setItem(storageKey, JSON.stringify(defaults));
      return defaults;
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    let migrated = false;
    const filtered: NotificationRecord[] = [];
    for (const item of parsed as NotificationRecord[]) {
      if (!item || typeof item.id !== 'string') continue;
      if (deletedIds.has(item.id)) {
        migrated = true;
        continue;
      }
      if (
        item.id === DEFAULT_WELCOME_ID &&
        (item.title === 'أهلاً بك في CROVO SPACE 🚀' ||
          item.content.includes('تم تحديث منصة كروفو سبيس بمكتبة الحلول الشاملة'))
      ) {
        migrated = true;
        filtered.push({
          ...item,
          title: DEFAULT_WELCOME_TITLE,
          content: DEFAULT_WELCOME_CONTENT,
          createdAt: DEFAULT_WELCOME_DATE,
        });
      } else {
        filtered.push(item);
      }
    }

    if (migrated) {
      window.localStorage.setItem(storageKey, JSON.stringify(filtered.slice(-100)));
    }
    return filtered;
  } catch {
    return [];
  }
}

export function saveStoredNotifications(items: NotificationRecord[], uid?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    const resolvedUid = resolveUid(uid);
    window.localStorage.setItem(STORAGE_KEY_PREFIX + resolvedUid, JSON.stringify(items.slice(-100)));
    window.dispatchEvent(new Event('crovo_notifications_updated'));
  } catch {
    // ignore storage errors
  }
}

export function markNotificationAsRead(id: string, uid?: string | null): void {
  const items = getStoredNotifications(uid);
  const next = items.map((i) => (i.id === id ? { ...i, read: true } : i));
  saveStoredNotifications(next, uid);
}

export function markAllNotificationsAsRead(uid?: string | null): void {
  const items = getStoredNotifications(uid);
  const next = items.map((i) => ({ ...i, read: true }));
  saveStoredNotifications(next, uid);
}

export function deleteNotification(id: string, uid?: string | null): boolean {
  if (typeof window === 'undefined' || !id) return false;
  const items = getStoredNotifications(uid);
  const target = items.find((i) => i.id === id);
  if (!target || !target.read) return false;
  const deletedIds = getDeletedNotificationIds(uid);
  deletedIds.add(id);
  saveDeletedNotificationIds(deletedIds, uid);
  const next = items.filter((i) => i.id !== id);
  saveStoredNotifications(next, uid);
  return true;
}

export function addNotification(
  record: Omit<NotificationRecord, 'id' | 'createdAt' | 'read'>,
  uid?: string | null
): void {
  const items = getStoredNotifications(uid);
  const newItem: NotificationRecord = {
    ...record,
    id: 'notif_' + Math.random().toString(36).slice(2, 9),
    createdAt: new Date().toISOString(),
    read: false,
  };
  saveStoredNotifications([newItem, ...items], uid);
}

export function getUnreadNotificationCount(uid?: string | null): number {
  return getStoredNotifications(uid).filter((i) => !i.read).length;
}
