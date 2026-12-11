import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CALC_TOKEN_DISPLAY,
  CALC_VARS,
  CalcAngleMode,
  CalcNumberFormat,
  CalcSynErr,
  calcEvalTokens,
  calcSurd,
  calcToFrac,
} from '../../utils/studentToolsLogic';

type KeyAction =
  | { t: string[]; back?: number }
  | {
      f:
        | 'shift'
        | 'alpha'
        | 'hyp'
        | 'left'
        | 'right'
        | 'up'
        | 'down'
        | 'del'
        | 'ac'
        | 'clr'
        | 'eq'
        | 'sd'
        | 'mode'
        | 'sto'
        | 'rcl';
    }
  | { f: 'trig'; n: 'sin' | 'cos' | 'tan' | 'asin' | 'acos' | 'atan'; s?: number };

type CalcKeyDef = [
  main: string,
  shiftLabel: string,
  alphaLabel: string,
  kind: '' | 'sh' | 'al' | 'rp' | 'n' | 'op' | 'ac' | 'eq',
  mainAct: KeyAction,
  shiftAct?: KeyAction | null,
  alphaAct?: KeyAction | null
];

const T = (...t: string[]): KeyAction => ({ t });

const TOP_KEYS: CalcKeyDef[] = [
  ['SHIFT', '', '', 'sh', { f: 'shift' }],
  ['ALPHA', '', '', 'al', { f: 'alpha' }],
  ['◀', '', '', 'rp', { f: 'left' }],
  ['▲', '', '', 'rp', { f: 'up' }],
  ['▼', '', '', 'rp', { f: 'down' }],
  ['▶', '', '', 'rp', { f: 'right' }],
  ['MODE', 'SETUP', '', '', { f: 'mode' }, { f: 'mode' }],
  ['x⁻¹', 'x!', '', '', T('⁻¹'), T('!')],
  ['a b/c', '', '', '', T('⁄')],
  ['√', '∛', '', '', T('√('), T('∛(')],
  ['x²', 'x³', '', '', T('²'), T('³')],
  ['x□', '', '', '', { t: ['^(', ')'], back: 1 }],
  ['log', '10ˣ', '', '', T('log('), T('10^(')],
  ['ln', 'eˣ', '', '', T('ln('), T('e^(')],
  ['(−)', '', 'A', '', T('-'), null, T('A')],
  ['° ′ ″', '', 'B', '', T('°'), null, T('B')],
  ['hyp', '', 'C', '', { f: 'hyp' }, null, T('C')],
  ['sin', 'sin⁻¹', 'D', '', { f: 'trig', n: 'sin' }, { f: 'trig', n: 'asin', s: 1 }, T('D')],
  ['cos', 'cos⁻¹', 'E', '', { f: 'trig', n: 'cos' }, { f: 'trig', n: 'acos', s: 1 }, T('E')],
  ['tan', 'tan⁻¹', 'F', '', { f: 'trig', n: 'tan' }, { f: 'trig', n: 'atan', s: 1 }, T('F')],
  ['RCL', 'STO', '', '', { f: 'rcl' }, { f: 'sto' }],
  ['(', '', 'X', '', T('('), null, T('X')],
  [')', '', 'Y', '', T(')'), null, T('Y')],
  ['S⇔D', '', 'M', '', { f: 'sd' }, null, T('M')],
];

const NUM_KEYS: CalcKeyDef[] = [
  ['7', '', '', 'n', T('7')],
  ['8', '', '', 'n', T('8')],
  ['9', '', '', 'n', T('9')],
  ['DEL', 'INS', '', 'ac', { f: 'del' }],
  ['AC', 'CLR', '', 'ac', { f: 'ac' }, { f: 'clr' }],
  ['4', '', '', 'n', T('4')],
  ['5', '', '', 'n', T('5')],
  ['6', '', '', 'n', T('6')],
  ['×', 'nPr', '', 'op', T('×'), T('nPr')],
  ['÷', 'nCr', '', 'op', T('÷'), T('nCr')],
  ['1', '', '', 'n', T('1')],
  ['2', '', '', 'n', T('2')],
  ['3', '', '', 'n', T('3')],
  ['+', '', '', 'op', T('+')],
  ['−', '', '', 'op', T('-')],
  ['0', '', '', 'n', T('0')],
  ['.', 'Ran#', '', 'n', T('.'), T('Ran#')],
  ['×10ˣ', 'π', '', 'op', T('x10'), T('π')],
  ['Ans', 'DRG▸', '', 'op', T('Ans'), { f: 'mode' }],
  ['=', '', '', 'eq', { f: 'eq' }],
];

const CONTINUE_WITH_ANS = new Set([
  '+',
  '×',
  '÷',
  '⁄',
  '²',
  '³',
  '⁻¹',
  '!',
  'nPr',
  'nCr',
  '^(',
  'x10',
  '°',
]);

interface CalcState {
  toks: string[];
  cur: number;
  shift: boolean;
  alpha: boolean;
  hyp: boolean;
  pend: 'sto' | 'rcl' | null;
  ang: CalcAngleMode;
  fmt: CalcNumberFormat;
  dig: number;
  mem: Record<string, number>;
  ans: number;
  hist: Array<{ toks: string[]; v: number }>;
  hi: number;
  lastRes: { v?: number; err: string | null } | null;
  exact: boolean;
  justEq: boolean;
  asDec: boolean;
  lastExpr: string[] | null;
}

const INITIAL_CALC_STATE: CalcState = {
  toks: [],
  cur: 0,
  shift: false,
  alpha: false,
  hyp: false,
  pend: null,
  ang: 'D',
  fmt: 'norm',
  dig: 3,
  mem: {},
  ans: 0,
  hist: [],
  hi: -1,
  lastRes: null,
  exact: true,
  justEq: false,
  asDec: false,
  lastExpr: null,
};

const tokStr = (t: string) => (CALC_TOKEN_DISPLAY[t] !== undefined ? CALC_TOKEN_DISPLAY[t] : t);

function FractionSpan({ num, den }: { num: React.ReactNode; den: React.ReactNode }) {
  return (
    <span className="inline-flex flex-col items-center align-middle mx-1 leading-[1.05] text-[0.76em]">
      <span className="block px-1 border-b-2 border-[#14532D]">{num}</span>
      <span className="block px-1">{den}</span>
    </span>
  );
}

function renderDecimalResult(v: number, fmt: CalcNumberFormat, dig: number): React.ReactNode {
  if (v === 0) return '0';
  let s: string | null = null;
  if (fmt === 'fix' && Math.abs(v) < 1e10) {
    s = v.toFixed(dig);
  }
  if (fmt === 'sci') {
    const [m, e] = v.toExponential(dig).split('e');
    return (
      <>
        {m.replace('-', '−')}×10
        <span className="text-[0.6em] align-super">{String(Number(e)).replace('-', '−')}</span>
      </>
    );
  }
  if (!s) {
    const a = Math.abs(v);
    if (a >= 1e10 || (a < 1e-9 && fmt === 'norm')) {
      const parts = v.toPrecision(10).replace(/\.?0+(e|$)/, '$1').split('e');
      let m = parts[0];
      let e = parts[1];
      if (!e) {
        const expParts = v.toExponential(9).split('e');
        m = expParts[0].replace(/\.?0+$/, '');
        e = expParts[1];
      }
      return (
        <>
          {m.replace('-', '−')}×10
          <span className="text-[0.6em] align-super">{String(Number(e)).replace('-', '−')}</span>
        </>
      );
    }
    s = String(parseFloat(v.toPrecision(10)));
    if (/e/.test(s)) {
      const expParts = v.toExponential(9).split('e');
      return (
        <>
          {expParts[0].replace(/\.?0+$/, '').replace('-', '−')}×10
          <span className="text-[0.6em] align-super">
            {String(Number(expParts[1])).replace('-', '−')}
          </span>
        </>
      );
    }
  }
  return s.replace('-', '−');
}

export const CalculatorTool: React.FC = () => {
  const [st, setSt] = useState<CalcState>(INITIAL_CALC_STATE);
  const [modeOpen, setModeOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const caretRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    caretRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [st.toks, st.cur]);

  const runAction = useCallback((act: KeyAction, isShiftAware = false) => {
    if (!('t' in act) && act.f === 'mode') {
      setModeOpen(true);
      return;
    }
    setSt((prev) => {
      const next: CalcState = {
        ...prev,
        toks: [...prev.toks],
        mem: { ...prev.mem },
        hist: [...prev.hist],
      };

      if (isShiftAware && (!('f' in act) || (act.f !== 'shift' && act.f !== 'alpha'))) {
        next.shift = false;
        next.alpha = false;
      }

      if ('t' in act) {
        if (next.pend) {
          const v =
            act.t.length === 1 && (CALC_VARS as readonly string[]).includes(act.t[0])
              ? act.t[0]
              : null;
          if (v) {
            if (next.pend === 'sto') {
              next.mem[v] = next.ans;
            } else {
              if (next.justEq) {
                next.toks = [];
                next.cur = 0;
                next.justEq = false;
                next.lastRes = null;
                next.hi = -1;
              }
              next.toks.splice(next.cur, 0, v);
              next.cur += 1;
            }
            next.pend = null;
            return next;
          }
          next.pend = null;
        }
        if (next.justEq) {
          const first = act.t[0];
          if (CONTINUE_WITH_ANS.has(first)) {
            next.toks = ['Ans'];
            next.cur = 1;
          } else {
            next.toks = [];
            next.cur = 0;
          }
          next.justEq = false;
          next.lastRes = null;
          next.hi = -1;
        }
        next.toks.splice(next.cur, 0, ...act.t);
        next.cur += act.t.length - (act.back || 0);
        return next;
      }

      switch (act.f) {
        case 'shift':
          next.shift = !prev.shift;
          next.alpha = false;
          return next;
        case 'alpha':
          next.alpha = !prev.alpha;
          next.shift = false;
          return next;
        case 'hyp':
          next.hyp = !prev.hyp;
          return next;
        case 'trig': {
          const fnName = prev.hyp ? `${act.n}h(` : `${act.n}(`;
          next.hyp = false;
          if (next.justEq) {
            next.toks = [];
            next.cur = 0;
            next.justEq = false;
            next.lastRes = null;
            next.hi = -1;
          }
          next.toks.splice(next.cur, 0, fnName);
          next.cur += 1;
          return next;
        }
        case 'sto':
          next.pend = 'sto';
          next.alpha = true;
          return next;
        case 'rcl':
          next.pend = 'rcl';
          next.alpha = true;
          return next;
        case 'left':
          if (next.cur > 0) next.cur--;
          return next;
        case 'right':
          if (next.cur < next.toks.length) next.cur++;
          return next;
        case 'up':
        case 'down': {
          if (!next.hist.length) return next;
          const delta = act.f === 'up' ? -1 : 1;
          const baseIdx = next.hi === -1 && delta < 0 ? next.hist.length : next.hi;
          const idx = baseIdx + delta;
          if (idx < 0 || idx >= next.hist.length) return next;
          next.hi = idx;
          next.toks = [...next.hist[idx].toks];
          next.cur = next.toks.length;
          next.justEq = false;
          return next;
        }
        case 'del':
          if (next.cur > 0) {
            next.toks.splice(next.cur - 1, 1);
            next.cur--;
          }
          return next;
        case 'ac':
          next.toks = [];
          next.cur = 0;
          next.lastRes = null;
          next.justEq = false;
          next.hi = -1;
          return next;
        case 'clr':
          next.mem = {};
          next.ans = 0;
          next.hist = [];
          return next;
        case 'sd':
          next.asDec = !prev.asDec;
          return next;
        case 'mode':
          return next;
        case 'eq': {
          if (!next.toks.length) return next;
          try {
            const v = calcEvalTokens(next.toks, next.ang, next.ans, next.mem);
            const badExact = next.toks.some(
              (t) =>
                t === '.' ||
                t === 'Ran#' ||
                t === 'e' ||
                t === 'x10' ||
                /^a?(sin|cos|tan)h?\($|^(log|ln)\($|^e\^\($/.test(t)
            );
            next.lastExpr = [...next.toks];
            next.exact = !badExact;
            next.asDec = false;
            next.ans = v;
            next.lastRes = { v, err: null };
            next.justEq = true;
            next.hist.push({ toks: [...next.toks], v });
            if (next.hist.length > 60) next.hist.shift();
            next.hi = -1;
          } catch (err) {
            next.lastRes = {
              err: err instanceof CalcSynErr ? 'Syntax ERROR' : 'Math ERROR',
            };
            next.justEq = false;
          }
          return next;
        }
      }
    });
  }, []);

  const handlePress = (keyDef: CalcKeyDef) => {
    let act: KeyAction = keyDef[4];
    if (st.shift && keyDef[5] !== undefined && keyDef[5] !== null) act = keyDef[5];
    else if (st.alpha && keyDef[6]) act = keyDef[6];
    runAction(act, true);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (modeOpen || !rootRef.current || rootRef.current.offsetParent === null) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest('input, textarea, select, [contenteditable="true"]')) return;
      const map: Record<string, string> = {
        '+': '+',
        '-': '-',
        '*': '×',
        '/': '÷',
        '(': '(',
        ')': ')',
        '.': '.',
        '^': '^(',
      };
      if (/^[0-9]$/.test(e.key)) {
        runAction({ t: [e.key] });
      } else if (map[e.key]) {
        runAction({ t: [map[e.key]] });
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        runAction({ f: 'eq' });
      } else if (e.key === 'Backspace') {
        runAction({ f: 'del' });
      } else if (e.key === 'Escape') {
        runAction({ f: 'ac' });
      } else if (e.key === 'ArrowLeft') {
        runAction({ f: 'left' });
      } else if (e.key === 'ArrowRight') {
        runAction({ f: 'right' });
      } else if (e.key === 'ArrowUp') {
        runAction({ f: 'up' });
      } else if (e.key === 'ArrowDown') {
        runAction({ f: 'down' });
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [modeOpen, runAction]);

  const renderResultNode = (): React.ReactNode => {
    const r = st.lastRes;
    if (!r) return null;
    if (r.err) return <span className="text-[22px] text-rose-800">{r.err}</span>;
    const v = r.v ?? 0;
    if (st.exact && !st.asDec && st.fmt === 'norm' && v !== 0) {
      const neg = v < 0 ? '−' : '';
      if (Number.isInteger(v) && Math.abs(v) < 1e10) {
        return String(v).replace('-', '−');
      }
      const fr = calcToFrac(v);
      if (fr && Math.abs(fr[0]) < 1e7 && fr[1] > 1) {
        return (
          <>
            {neg}
            <FractionSpan num={Math.abs(fr[0])} den={fr[1]} />
          </>
        );
      }
      if (st.lastExpr?.includes('π')) {
        const g = calcToFrac(v / Math.PI, 1000);
        if (g && g[0] !== 0 && Math.abs(g[0]) < 10000) {
          const [p, q] = g;
          const num = `${Math.abs(p) === 1 ? '' : Math.abs(p)}π`;
          return q === 1 ? `${neg}${num}` : <>{neg}<FractionSpan num={num} den={q} /></>;
        }
      }
      const sd = calcSurd(v);
      if (sd) {
        const rad = (
          <span>
            {sd.a !== 1 ? String(sd.a) : ''}√
            <span className="border-t-2 border-[#14532D] px-0.5 ml-0.5">{sd.b}</span>
          </span>
        );
        return (
          <>
            {sd.neg ? '−' : ''}
            {sd.c === 1 ? rad : <FractionSpan num={rad} den={sd.c} />}
          </>
        );
      }
    }
    return renderDecimalResult(v, st.fmt, st.dig);
  };

  const renderKeyButton = (k: CalcKeyDef, idx: number) => {
    const [main, sLabel, aLabel, kind] = k;
    const isShOn = main === 'SHIFT' && st.shift;
    const isAlOn = main === 'ALPHA' && st.alpha;
    let bgClass =
      'bg-gradient-to-br from-[#6577A3] to-[#3A4670] text-white shadow-[4px_5px_10px_rgba(58,70,112,0.34),-3px_-3px_7px_rgba(255,255,255,0.85)] pt-2.5 text-[10.5px] sm:text-[13px]';
    if (kind === 'n') {
      bgClass =
        'bg-gradient-to-br from-white to-[#E6EBF6] text-[#1E2A3B] text-[18px] sm:text-[20px] shadow-[4px_4px_10px_rgba(94,110,150,0.18),-3px_-3px_8px_rgba(255,255,255,0.95)]';
    } else if (kind === 'op') {
      bgClass =
        'bg-gradient-to-br from-[#E8EEFF] to-[#C9D4F3] text-[#312E81] text-[18px] sm:text-[20px] shadow-[4px_4px_10px_rgba(94,110,150,0.18),-3px_-3px_8px_rgba(255,255,255,0.95)]';
    } else if (kind === 'sh') {
      bgClass = 'bg-gradient-to-br from-amber-300 to-amber-500 text-slate-900 text-xs';
    } else if (kind === 'al') {
      bgClass = 'bg-gradient-to-br from-rose-400 to-rose-600 text-white text-xs';
    } else if (kind === 'ac' || kind === 'eq') {
      bgClass =
        'bg-gradient-to-br from-[#0A7AE8] to-[#4F46E5] text-white text-base sm:text-lg shadow-[4px_6px_14px_rgba(79,70,229,0.32)]';
    } else if (kind === 'rp') {
      bgClass = 'bg-gradient-to-br from-[#5B6B93] to-[#33406A] text-white text-sm';
    }

    return (
      <button
        key={`${main}_${idx}`}
        type="button"
        onClick={() => handlePress(k)}
        className={`relative border-none rounded-[12px] sm:rounded-[14px] h-[46px] sm:h-[50px] px-0.5 font-ios font-bold select-none active:translate-y-0.5 transition-transform cursor-pointer ${bgClass} ${
          isShOn || isAlOn ? 'ring-2 ring-indigo-500' : ''
        }`}
      >
        {sLabel && (
          <span
            className={`absolute top-0.5 left-1.5 text-[9px] font-extrabold leading-none ${
              kind === 'n' || kind === 'op' ? 'text-amber-700' : 'text-amber-300'
            }`}
          >
            {sLabel}
          </span>
        )}
        {aLabel && (
          <span
            className={`absolute top-0.5 right-1.5 text-[9px] font-extrabold leading-none ${
              kind === 'n' ? 'text-rose-600' : 'text-rose-300'
            }`}
          >
            {aLabel}
          </span>
        )}
        <span>{main}</span>
      </button>
    );
  };

  return (
    <div ref={rootRef} className="clay-card p-3 sm:p-5 rounded-[26px] sm:rounded-[34px] space-y-3 sm:space-y-3.5 max-w-[440px] mx-auto">
      <div className="flex items-center justify-between px-1.5 text-[11px] font-extrabold tracking-wider text-slate-500" dir="ltr">
        <span>
          CROVO <b className="text-indigo-600">CALC</b> ES
        </span>
        <span>fx-991ES · NATURAL-V.P.A.M.</span>
      </div>

      {/* LCD Screen */}
      <div
        data-testid="calc-lcd"
        dir="ltr"
        className="rounded-2xl bg-gradient-to-b from-[#DCE8D2] to-[#CFDDC4] shadow-[inset_3px_4px_10px_rgba(60,70,40,0.42),inset_-2px_-2px_6px_rgba(255,255,240,0.5)] px-3 py-2 text-[#14532D] font-mono"
      >
        <div className="flex gap-2.5 text-[10px] font-extrabold h-4 items-center">
          <span className={st.shift ? 'opacity-100' : 'opacity-20'}>S</span>
          <span className={st.alpha ? 'opacity-100' : 'opacity-20'}>A</span>
          <span className={(st.mem.M || 0) !== 0 ? 'opacity-100' : 'opacity-20'}>M</span>
          <span className="opacity-100">{st.ang}</span>
          <span className={st.fmt === 'fix' ? 'opacity-100' : 'opacity-20'}>FIX</span>
          <span className={st.fmt === 'sci' ? 'opacity-100' : 'opacity-20'}>SCI</span>
          <span className={st.hyp ? 'opacity-100' : 'opacity-20'}>hyp</span>
          <span className={st.pend === 'sto' ? 'opacity-100' : 'opacity-20'}>STO</span>
          <span className={st.pend === 'rcl' ? 'opacity-100' : 'opacity-20'}>RCL</span>
        </div>

        <div className="min-h-[34px] text-[20px] sm:text-[22px] font-semibold overflow-x-auto whitespace-nowrap leading-[34px] text-left">
          {st.toks.map((t, i) => (
            <React.Fragment key={`${t}_${i}`}>
              {i === st.cur && (
                <span
                  ref={caretRef}
                  className={`inline-block w-0.5 h-6 align-middle animate-pulse ${
                    st.shift ? 'bg-amber-700' : 'bg-[#14532D]'
                  }`}
                />
              )}
              {['²', '³', '⁻¹'].includes(t) ? (
                <span className="text-[0.6em] align-super">
                  {t === '⁻¹' ? '−1' : t === '²' ? '2' : '3'}
                </span>
              ) : (
                <span>{tokStr(t)}</span>
              )}
            </React.Fragment>
          ))}
          {st.cur >= st.toks.length && (
            <span
              ref={caretRef}
              className={`inline-block w-0.5 h-6 align-middle animate-pulse ${
                st.shift ? 'bg-amber-700' : 'bg-[#14532D]'
              }`}
            />
          )}
        </div>

        <div
          data-testid="calc-result"
          className="min-h-[46px] text-[28px] sm:text-[32px] font-bold text-right overflow-x-auto whitespace-nowrap flex justify-end items-center tabular-nums"
        >
          {renderResultNode()}
        </div>
      </div>

      {/* Keypads */}
      <div className="grid grid-cols-6 gap-1.5 sm:gap-2" dir="ltr">
        {TOP_KEYS.slice(0, 6).map(renderKeyButton)}
      </div>
      <div className="grid grid-cols-6 gap-1.5 sm:gap-2" dir="ltr">
        {TOP_KEYS.slice(6).map(renderKeyButton)}
      </div>
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2" dir="ltr">
        {NUM_KEYS.map(renderKeyButton)}
      </div>

      {/* MODE / SETUP Modal */}
      {modeOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModeOpen(false);
          }}
        >
          <div className="clay-card p-5 rounded-t-3xl sm:rounded-3xl w-full max-w-md space-y-4 pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] sm:pb-5">
            <h2 className="text-lg font-black font-mono text-slate-900" dir="ltr">
              MODE / SETUP
            </h2>
            <div className="space-y-2">
              <div className="text-xs font-black font-ios text-slate-600">وحدة الزاوية</div>
              <div className="grid grid-cols-3 gap-2">
                {(['D', 'R', 'G'] as CalcAngleMode[]).map((ang) => (
                  <button
                    key={ang}
                    type="button"
                    onClick={() => setSt((prev) => ({ ...prev, ang }))}
                    className={`min-h-[44px] rounded-xl font-bold text-sm cursor-pointer ${
                      st.ang === ang ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
                    }`}
                  >
                    {ang === 'D' ? 'Deg' : ang === 'R' ? 'Rad' : 'Gra'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-black font-ios text-slate-600">شكل النتيجة</div>
              <div className="grid grid-cols-3 gap-2">
                {(['norm', 'fix', 'sci'] as CalcNumberFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setSt((prev) => ({ ...prev, fmt }))}
                    className={`min-h-[44px] rounded-xl font-bold text-sm cursor-pointer ${
                      st.fmt === fmt ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
                    }`}
                  >
                    {fmt === 'norm' ? 'Norm' : fmt === 'fix' ? 'Fix' : 'Sci'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-black font-ios text-slate-600">
                عدد الخانات (Fix / Sci)
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {Array.from({ length: 10 }, (_, d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSt((prev) => ({ ...prev, dig: d }))}
                    className={`min-h-[40px] rounded-xl font-mono font-bold text-sm cursor-pointer ${
                      st.dig === d ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSt((prev) => {
                  if (prev.justEq && prev.lastExpr) {
                    try {
                      const v = calcEvalTokens(prev.lastExpr, prev.ang, prev.ans, prev.mem);
                      return { ...prev, lastRes: { v, err: null } };
                    } catch {
                      return prev;
                    }
                  }
                  return prev;
                });
                setModeOpen(false);
              }}
              className="w-full min-h-[46px] clay-apple-blue rounded-2xl text-sm font-black font-ios text-white cursor-pointer"
            >
              تم
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
