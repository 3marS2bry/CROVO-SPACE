export interface StreakState {
  currentStreak: number;
  lastCompletedDate: string | null;
}

const STREAK_STORAGE_KEY = 'crovo_user_streak_v1';

function getTodayIsoDate(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getYesterdayIsoDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getStreakState(): StreakState {
  if (typeof window === 'undefined') {
    return { currentStreak: 1, lastCompletedDate: null };
  }
  try {
    const raw = window.localStorage.getItem(STREAK_STORAGE_KEY);
    if (!raw) {
      return { currentStreak: 1, lastCompletedDate: null };
    }
    const parsed = JSON.parse(raw) as StreakState;
    if (parsed && typeof parsed.currentStreak === 'number') {
      const today = getTodayIsoDate();
      const yesterday = getYesterdayIsoDate();
      const last = parsed.lastCompletedDate;

      // If last completed was older than yesterday and not today, streak resets to 1 (if active today) or keeps if today
      if (last && last !== today && last !== yesterday) {
        // Streak broken if missed yesterday and today isn't completed yet
        if (last < yesterday) {
          return { currentStreak: 1, lastCompletedDate: last };
        }
      }
      return {
        currentStreak: Math.max(1, parsed.currentStreak),
        lastCompletedDate: parsed.lastCompletedDate,
      };
    }
  } catch {
    // fallback
  }
  return { currentStreak: 1, lastCompletedDate: null };
}

export function recordDailyActivity(): StreakState {
  if (typeof window === 'undefined') {
    return { currentStreak: 1, lastCompletedDate: null };
  }
  const today = getTodayIsoDate();
  const yesterday = getYesterdayIsoDate();
  const current = getStreakState();

  if (current.lastCompletedDate === today) {
    return current;
  }

  let nextStreak = 1;
  if (current.lastCompletedDate === yesterday) {
    nextStreak = current.currentStreak + 1;
  } else if (current.lastCompletedDate === today) {
    nextStreak = current.currentStreak;
  } else {
    nextStreak = 1;
  }

  const nextState: StreakState = {
    currentStreak: nextStreak,
    lastCompletedDate: today,
  };

  try {
    window.localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(nextState));
    window.dispatchEvent(new CustomEvent('crovo:streak-updated', { detail: nextState }));
  } catch {
    // ignore storage errors
  }

  return nextState;
}
