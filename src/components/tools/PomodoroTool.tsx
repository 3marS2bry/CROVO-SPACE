import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

type PomoMode = '25' | '5' | '15' | 'c';

function todayStorageKey(): string {
  return `crovo-pomo-${new Date().toISOString().slice(0, 10)}`;
}

function playBeep(): void {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [0, 0.25, 0.5].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      osc.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.setValueAtTime(0.2, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.2);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.22);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 950);
  } catch {
    // ignore Web Audio failure
  }
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate([200, 100, 200]);
  }
}

const POMO_SESSION_KEY = 'crovo-pomo-session';

interface SavedPomoSession {
  mode: PomoMode;
  minutes: number;
  customMin: string;
  running: boolean;
  endAt: number;
  secondsLeft: number;
}

function loadPomoSession(): SavedPomoSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(POMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedPomoSession;
    if (!parsed || typeof parsed.minutes !== 'number') return null;
    if (parsed.running && parsed.endAt > Date.now()) {
      return {
        ...parsed,
        secondsLeft: Math.max(0, Math.round((parsed.endAt - Date.now()) / 1000)),
      };
    }
    return {
      ...parsed,
      running: false,
      secondsLeft: Math.max(0, Math.min(parsed.minutes * 60, parsed.secondsLeft || parsed.minutes * 60)),
    };
  } catch {
    return null;
  }
}

export const PomodoroTool: React.FC<{ isActive?: boolean }> = ({ isActive = true }) => {
  const initialSession = useRef<SavedPomoSession | null>(loadPomoSession()).current;
  const [mode, setMode] = useState<PomoMode>(initialSession?.mode || '25');
  const [minutes, setMinutes] = useState(initialSession?.minutes || 25);
  const [customMin, setCustomMin] = useState(initialSession?.customMin || '');
  const [secondsLeft, setSecondsLeft] = useState(initialSession?.secondsLeft ?? 25 * 60);
  const [running, setRunning] = useState(initialSession?.running || false);
  const [sessionsToday, setSessionsToday] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      return Number(window.localStorage.getItem(todayStorageKey()) || 0) || 0;
    } catch {
      return 0;
    }
  });

  const endAtRef = useRef<number>(initialSession?.endAt || 0);
  const originalTitleRef = useRef<string>(
    typeof document !== 'undefined' ? document.title : 'CROVO SPACE'
  );

  const stopTimer = useCallback(() => {
    setRunning(false);
  }, []);

  const selectPreset = (m: PomoMode, mins: number) => {
    stopTimer();
    setMode(m);
    setMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  useEffect(() => {
    const savedTitle = originalTitleRef.current;
    return () => {
      if (typeof document !== 'undefined') {
        document.title = savedTitle;
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(
        POMO_SESSION_KEY,
        JSON.stringify({
          mode,
          minutes,
          customMin,
          running,
          endAt: running ? endAtRef.current : 0,
          secondsLeft,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [mode, minutes, customMin, running, secondsLeft]);

  useEffect(() => {
    if (!isActive) return;
    const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const ss = String(secondsLeft % 60).padStart(2, '0');
    if (typeof document !== 'undefined') {
      document.title = running ? `${mm}:${ss} · بومودورو` : originalTitleRef.current;
    }
  }, [secondsLeft, running, isActive]);

  useEffect(() => {
    if (!running) return;
    if (!endAtRef.current || endAtRef.current <= Date.now()) {
      endAtRef.current = Date.now() + secondsLeft * 1000;
    }
    const id = window.setInterval(() => {
      const next = Math.max(0, Math.round((endAtRef.current - Date.now()) / 1000));
      setSecondsLeft(next);
      if (next <= 0) {
        window.clearInterval(id);
        endAtRef.current = 0;
        setRunning(false);
        playBeep();
        if (mode === '25') {
          setSessionsToday((prev) => {
            const updated = prev + 1;
            try {
              window.localStorage.setItem(todayStorageKey(), String(updated));
            } catch {
              // ignore storage errors
            }
            return updated;
          });
        }
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [running, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const totalSec = Math.max(1, minutes * 60);
  const progressPct = Math.min(100, Math.max(0, ((totalSec - secondsLeft) / totalSec) * 100));

  return (
    <div className="clay-card p-3 sm:p-6 space-y-5 text-center max-w-xl mx-auto">
      {/* Mode Tabs */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
        {(
          [
            ['25', 'مذاكرة 25 د', 25],
            ['5', 'راحة 5 د', 5],
            ['15', 'راحة 15 د', 15],
          ] as Array<[PomoMode, string, number]>
        ).map(([m, label, val]) => (
          <button
            key={m}
            type="button"
            onClick={() => selectPreset(m, val)}
            className={`min-h-[44px] rounded-2xl px-1.5 sm:px-3 py-2 text-[11px] sm:text-sm font-black font-ios cursor-pointer ${
              mode === m ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Timer Display */}
      <div className="clay-inset rounded-3xl py-6 sm:py-7 px-3 sm:px-4 space-y-4">
        <div
          data-testid="pomodoro-clock"
          dir="ltr"
          className="text-4xl sm:text-6xl font-black font-mono tracking-tight text-slate-900 tabular-nums"
        >
          {mm}:{ss}
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0A7AE8] to-[#4F46E5] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="flex-1 min-h-[48px] clay-apple-blue rounded-2xl px-5 text-sm sm:text-base font-black font-ios text-white inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          <span>{running ? 'إيقاف مؤقت' : 'ابدأ'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            stopTimer();
            setSecondsLeft(minutes * 60);
          }}
          className="min-h-[48px] clay-btn rounded-2xl px-5 text-xs sm:text-sm font-bold font-ios text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>إعادة</span>
        </button>
      </div>

      {/* Custom Minutes */}
      <div className="clay-inset rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <label className="text-xs sm:text-sm font-bold font-ios text-slate-700">
          مدة مخصصة (بالدقائق):
        </label>
        <input
          type="number"
          min={1}
          max={180}
          value={customMin}
          onChange={(e) => {
            setCustomMin(e.target.value);
            const v = Number(e.target.value);
            if (v > 0 && v <= 180) {
              selectPreset('c', v);
            }
          }}
          placeholder="45"
          dir="ltr"
          className="w-24 min-h-[40px] px-3 rounded-xl bg-white/90 text-center font-mono font-bold text-sm text-slate-800 outline-none focus:ring-2 focus:ring-indigo-400"
        />
      </div>

      <p className="text-xs sm:text-sm font-bold font-ios text-slate-600">
        جلسات اليوم المكتملة:{' '}
        <span className="font-mono font-black text-indigo-700">{sessionsToday}</span>
      </p>
    </div>
  );
};
