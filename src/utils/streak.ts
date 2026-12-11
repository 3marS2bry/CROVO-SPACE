export interface StreakState {
  currentStreak: number;
  lastCompletedDate: string | null;
}

const STREAK_STORAGE_PREFIX = 'crovo_user_streak_v1';

export function getStreakStorageKey(uid?: string | null): string {
  const normalizedUid = typeof uid === 'string' && uid.trim() ? uid.trim() : 'guest';
  return `${STREAK_STORAGE_PREFIX}_${normalizedUid}`;
}

export function getLocalCalendarDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTodayIsoDate(): string {
  return getLocalCalendarDate(new Date());
}

function getYesterdayIsoDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalCalendarDate(d);
}

export function getStreakState(uid?: string | null): StreakState {
  if (typeof window === 'undefined') {
    return { currentStreak: 0, lastCompletedDate: null };
  }
  const key = getStreakStorageKey(uid);
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return { currentStreak: 0, lastCompletedDate: null };
    }
    const parsed = JSON.parse(raw) as StreakState;
    if (parsed && typeof parsed.currentStreak === 'number') {
      const today = getTodayIsoDate();
      const yesterday = getYesterdayIsoDate();
      const last = typeof parsed.lastCompletedDate === 'string' && parsed.lastCompletedDate ? parsed.lastCompletedDate : null;

      if (!last) {
        return { currentStreak: 0, lastCompletedDate: null };
      }

      // If last completed activity was neither today nor yesterday, streak has broken -> reset to 0
      if (last !== today && last !== yesterday) {
        return { currentStreak: 0, lastCompletedDate: last };
      }

      return {
        currentStreak: Math.max(0, Math.floor(parsed.currentStreak)),
        lastCompletedDate: last,
      };
    }
  } catch {
    // fallback to clean 0 state
  }
  return { currentStreak: 0, lastCompletedDate: null };
}

export function recordDailyActivity(uid?: string | null): StreakState {
  if (typeof window === 'undefined') {
    return { currentStreak: 0, lastCompletedDate: null };
  }
  const key = getStreakStorageKey(uid);
  const today = getTodayIsoDate();
  const yesterday = getYesterdayIsoDate();
  const current = getStreakState(uid);

  if (current.lastCompletedDate === today && current.currentStreak > 0) {
    return current;
  }

  let nextStreak = 1;
  if (current.lastCompletedDate === yesterday && current.currentStreak > 0) {
    nextStreak = current.currentStreak + 1;
  } else {
    nextStreak = 1;
  }

  const nextState: StreakState = {
    currentStreak: nextStreak,
    lastCompletedDate: today,
  };

  try {
    window.localStorage.setItem(key, JSON.stringify(nextState));
    window.dispatchEvent(
      new CustomEvent('crovo:streak-updated', { detail: { ...nextState, uid: uid || null } })
    );
  } catch {
    // ignore storage errors
  }

  return nextState;
}
