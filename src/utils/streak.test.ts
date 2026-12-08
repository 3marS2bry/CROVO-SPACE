import test from 'node:test';
import assert from 'node:assert/strict';
import { getStreakState, recordDailyActivity } from './streak';

function createMockWindow() {
  const store = new Map<string, string>();
  const events: Array<{ type: string; detail: unknown }> = [];
  return {
    events,
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    },
    dispatchEvent: (ev: { type: string; detail?: unknown }) => {
      events.push({ type: ev.type, detail: ev.detail });
      return true;
    },
  };
}

test('streak tracker increments on consecutive day and stays idempotent on same day', () => {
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

    const initial = getStreakState();
    assert.equal(initial.currentStreak, 1);
    assert.equal(initial.lastCompletedDate, null);

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yIso = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(
      yesterday.getDate()
    ).padStart(2, '0')}`;
    mockWin.localStorage.setItem(
      'crovo_user_streak_v1',
      JSON.stringify({ currentStreak: 3, lastCompletedDate: yIso })
    );

    const incremented = recordDailyActivity();
    assert.equal(incremented.currentStreak, 4);
    assert.equal(mockWin.events.length, 1);
    assert.equal(mockWin.events[0].type, 'crovo:streak-updated');

    const sameDay = recordDailyActivity();
    assert.equal(sameDay.currentStreak, 4);
    assert.equal(mockWin.events.length, 1);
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
