import test from 'node:test';
import assert from 'node:assert/strict';
import { getLocalCalendarDate, getStreakState, getStreakStorageKey, recordDailyActivity } from './streak';

function createMockWindow() {
  const store = new Map<string, string>();
  const events: Array<{ type: string; detail: unknown }> = [];
  return {
    store,
    events,
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
    dispatchEvent: (ev: { type: string; detail?: unknown }) => {
      events.push({ type: ev.type, detail: ev.detail });
      return true;
    },
  };
}

test('streak starts at 0, resets to 0 when broken, increments once per consecutive day, and stays isolated per user', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const prevCustomEvent = (globalThis as { CustomEvent?: unknown }).CustomEvent;

  try {
    const mockWin = createMockWindow();
    (globalThis as { window: unknown }).window = mockWin;
    (globalThis as { CustomEvent: unknown }).CustomEvent = class MockCustomEvent {
      type: string;
      detail: unknown;
      constructor(type: string, init?: { detail?: unknown }) {
        this.type = type;
        this.detail = init?.detail;
      }
    };

    // Fresh guest/new account starts strictly at 0
    const initialGuest = getStreakState();
    assert.equal(initialGuest.currentStreak, 0);
    assert.equal(initialGuest.lastCompletedDate, null);

    const initialUserA = getStreakState('user_a');
    assert.equal(initialUserA.currentStreak, 0);

    // Consecutive day increments for user_a only
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yIso = getLocalCalendarDate(yesterday);
    mockWin.localStorage.setItem(
      getStreakStorageKey('user_a'),
      JSON.stringify({ currentStreak: 3, lastCompletedDate: yIso })
    );

    const incrementedA = recordDailyActivity('user_a');
    assert.equal(incrementedA.currentStreak, 4);
    assert.equal(mockWin.events.length, 1);
    assert.equal(mockWin.events[0].type, 'crovo:streak-updated');

    // Same-day repeat is strictly idempotent
    const sameDayA = recordDailyActivity('user_a');
    assert.equal(sameDayA.currentStreak, 4);
    assert.equal(mockWin.events.length, 1);

    // Separate user B remains completely untouched at 0
    assert.equal(getStreakState('user_b').currentStreak, 0);

    // Broken streak (3 days ago) resets read state to 0 and restarts at 1 on next real activity
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    mockWin.localStorage.setItem(
      getStreakStorageKey('user_c'),
      JSON.stringify({ currentStreak: 7, lastCompletedDate: getLocalCalendarDate(threeDaysAgo) })
    );
    assert.equal(getStreakState('user_c').currentStreak, 0);
    const restartedC = recordDailyActivity('user_c');
    assert.equal(restartedC.currentStreak, 1);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
    if (prevCustomEvent === undefined) {
      delete (globalThis as { CustomEvent?: unknown }).CustomEvent;
    } else {
      (globalThis as { CustomEvent?: unknown }).CustomEvent = prevCustomEvent;
    }
  }
});
