import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Clipboard, ClipboardPaste, Check } from 'lucide-react';
import {
  CALC_TOKEN_DISPLAY,
  CALC_VARS,
  CalcAngleMode,
  CalcNumberFormat,
  CalcSynErr,
  ComplexVal,
  calcSurd,
  calcToFrac,
  computeDefiniteIntegral,
  computeNumericalDerivative,
  computeStatsSummary,
  complexAdd,
  complexArg,
  complexDiv,
  complexMag,
  complexMul,
  complexSub,
  extractFormulaVariables,
  matrixAdd,
  matrixDet,
  matrixInverse,
  matrixMul,
  matrixSub,
  matrixTranspose,
  sciEvalString,
  vectorAngle,
  vectorCross,
  vectorDot,
  vectorMag,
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
        | 'rcl'
        | 'calc'
        | 'int'
        | 'deriv';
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

type CalcTheme = 'slate' | 'ivory' | 'midnight';

const CALC_THEME_STYLES: Record<
  CalcTheme,
  { label: string; shell: string; lcd: string; headerText: string }
> = {
  slate: {
    label: 'رمادي كلاسيكي',
    shell: 'bg-[#EEF2F7] text-slate-900',
    lcd: 'bg-gradient-to-b from-[#DCE8D2] to-[#CFDDC4] text-[#14532D]',
    headerText: 'text-slate-600',
  },
  ivory: {
    label: 'عاجي هادئ',
    shell: 'bg-[#F8F6F0] text-slate-900',
    lcd: 'bg-gradient-to-b from-[#E9F1E4] to-[#DCE7D6] text-[#1E3A2F]',
    headerText: 'text-stone-600',
  },
  midnight: {
    label: 'ليلي داكن',
    shell: 'bg-slate-800 text-white border border-slate-700',
    lcd: 'bg-gradient-to-b from-[#D7E6DF] to-[#C8DBD2] text-[#0F3D2E]',
    headerText: 'text-slate-300',
  },
};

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
  ['√', '∛', '∫dx', '', T('√('), T('∛('), { f: 'int' }],
  ['x²', 'x³', 'd/dx', '', T('²'), T('³'), { f: 'deriv' }],
  ['x□', '', 'CALC', '', { t: ['^(', ')'], back: 1 }, null, { f: 'calc' }],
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
  mode: 'COMP' | 'CMPLX' | 'MATRIX' | 'VECTOR' | 'STAT';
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
  mode: 'COMP',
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
  const [theme, setTheme] = useState<CalcTheme>('slate');
  const [copiedNotice, setCopiedNotice] = useState(false);

  const [modeOpen, setModeOpen] = useState(false);
  const [calcModalOpen, setCalcModalOpen] = useState(false);
  const [calcVarValues, setCalcVarValues] = useState<Record<string, string>>({ X: '2' });
  const [intModalOpen, setIntModalOpen] = useState(false);
  const [intExpr, setIntExpr] = useState('x^2');
  const [intLower, setIntLower] = useState('0');
  const [intUpper, setIntUpper] = useState('3');
  const [derivModalOpen, setDerivModalOpen] = useState(false);
  const [derivExpr, setDerivExpr] = useState('x^3');
  const [derivX, setDerivX] = useState('2');
  const [historyOpen, setHistoryOpen] = useState(false);

  // Specialized MODE states
  const [cmplxA, setCmplxA] = useState({ re: '3', im: '4' });
  const [cmplxB, setCmplxB] = useState({ re: '1', im: '-2' });
  const [cmplxOp, setCmplxOp] = useState<'add' | 'sub' | 'mul' | 'div' | 'magA' | 'argA'>('add');

  const [matSize, setMatSize] = useState<2 | 3>(2);
  const [matA, setMatA] = useState<string[][]>([
    ['1', '2', '0'],
    ['3', '4', '0'],
    ['0', '0', '1'],
  ]);
  const [matB, setMatB] = useState<string[][]>([
    ['5', '6', '0'],
    ['7', '8', '0'],
    ['0', '0', '1'],
  ]);
  const [matOp, setMatOp] = useState<'add' | 'sub' | 'mul' | 'detA' | 'invA' | 'transA'>('add');

  const [vecA, setVecA] = useState<[string, string, string]>(['1', '2', '3']);
  const [vecB, setVecB] = useState<[string, string, string]>(['4', '5', '6']);
  const [vecOp, setVecOp] = useState<'dot' | 'cross' | 'magA' | 'angle'>('dot');

  const [statInput, setStatInput] = useState('12, 15, 18, 22, 25, 30');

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
    if (!('t' in act) && act.f === 'calc') {
      setCalcModalOpen(true);
      return;
    }
    if (!('t' in act) && act.f === 'int') {
      setIntModalOpen(true);
      return;
    }
    if (!('t' in act) && act.f === 'deriv') {
      setDerivModalOpen(true);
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
            const exprStr = next.toks.join('');
            const v = sciEvalString(exprStr, { angleMode: next.ang, ans: next.ans, vars: next.mem });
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
        default:
          return next;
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
      if (
        modeOpen ||
        calcModalOpen ||
        intModalOpen ||
        derivModalOpen ||
        historyOpen ||
        st.mode !== 'COMP' ||
        !rootRef.current ||
        rootRef.current.offsetParent === null
      ) {
        return;
      }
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
  }, [modeOpen, calcModalOpen, intModalOpen, derivModalOpen, historyOpen, st.mode, runAction]);

  const handleCopyResult = async () => {
    const text = st.lastRes?.err || (st.lastRes?.v !== undefined ? String(st.lastRes.v) : st.toks.join(''));
    if (!text) return;
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 1400);
    } catch {}
  };

  const handlePasteExpression = async () => {
    try {
      const txt = await navigator.clipboard?.readText();
      if (!txt) return;
      const cleaned = txt.trim().slice(0, 80);
      if (!cleaned) return;
      setSt((prev) => ({
        ...prev,
        toks: cleaned.split(''),
        cur: cleaned.length,
        justEq: false,
      }));
    } catch {}
  };

  const detectedCalcVars = React.useMemo(() => {
    const vars = extractFormulaVariables(st.toks.join(''));
    return vars.length > 0 ? vars : ['X'];
  }, [st.toks]);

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
      'bg-gradient-to-br from-[#6577A3] to-[#3A4670] text-white shadow-[4px_5px_10px_rgba(58,70,112,0.34),-2px_-2px_6px_rgba(255,255,255,0.45)] pt-2.5 text-[10.5px] sm:text-[13px]';
    if (kind === 'n') {
      bgClass =
        'bg-gradient-to-br from-white to-[#E6EBF6] text-[#1E2A3B] text-[18px] sm:text-[20px] shadow-[4px_4px_10px_rgba(94,110,150,0.18)]';
    } else if (kind === 'op') {
      bgClass =
        'bg-gradient-to-br from-[#E8EEFF] to-[#C9D4F3] text-[#312E81] text-[18px] sm:text-[20px] shadow-[4px_4px_10px_rgba(94,110,150,0.18)]';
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
        className={`relative border-none rounded-[12px] sm:rounded-[14px] min-h-[44px] h-[46px] sm:h-[50px] px-0.5 font-ios font-bold select-none active:translate-y-0.5 transition-transform cursor-pointer ${bgClass} ${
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

  // Compute live outputs for extra modes
  const computeComplexOutput = (): string => {
    const a: ComplexVal = { re: Number(cmplxA.re) || 0, im: Number(cmplxA.im) || 0 };
    const b: ComplexVal = { re: Number(cmplxB.re) || 0, im: Number(cmplxB.im) || 0 };
    try {
      if (cmplxOp === 'magA') return `|z₁| = ${complexMag(a).toFixed(4)}`;
      if (cmplxOp === 'argA') return `arg(z₁) = ${complexArg(a, st.ang).toFixed(4)} (${st.ang})`;
      const res =
        cmplxOp === 'add'
          ? complexAdd(a, b)
          : cmplxOp === 'sub'
            ? complexSub(a, b)
            : cmplxOp === 'mul'
              ? complexMul(a, b)
              : complexDiv(a, b);
      const sign = res.im >= 0 ? '+' : '−';
      return `${Number(res.re.toFixed(4))} ${sign} ${Number(Math.abs(res.im).toFixed(4))}i`;
    } catch {
      return 'Math ERROR';
    }
  };

  const computeMatrixOutput = (): string => {
    const a = matA.slice(0, matSize).map((r) => r.slice(0, matSize).map((x) => Number(x) || 0));
    const b = matB.slice(0, matSize).map((r) => r.slice(0, matSize).map((x) => Number(x) || 0));
    try {
      if (matOp === 'detA') return `det(A) = ${Number(matrixDet(a).toFixed(4))}`;
      const res =
        matOp === 'add'
          ? matrixAdd(a, b)
          : matOp === 'sub'
            ? matrixSub(a, b)
            : matOp === 'mul'
              ? matrixMul(a, b)
              : matOp === 'transA'
                ? matrixTranspose(a)
                : matrixInverse(a);
      return res.map((row) => `[ ${row.map((n) => Number(n.toFixed(3))).join(' , ')} ]`).join('\n');
    } catch {
      return 'Math ERROR (المصفوفة غير قابلة للعكس)';
    }
  };

  const computeVectorOutput = (): string => {
    const a = vecA.map((x) => Number(x) || 0);
    const b = vecB.map((x) => Number(x) || 0);
    try {
      if (vecOp === 'dot') return `A · B = ${Number(vectorDot(a, b).toFixed(4))}`;
      if (vecOp === 'magA') return `|A| = ${Number(vectorMag(a).toFixed(4))}`;
      if (vecOp === 'angle') return `∠(A, B) = ${Number(vectorAngle(a, b, st.ang).toFixed(4))} (${st.ang})`;
      const c = vectorCross(a, b);
      return `A × B = (${c.map((n) => Number(n.toFixed(3))).join(', ')})`;
    } catch {
      return 'Math ERROR';
    }
  };

  const statValues = statInput
    .split(/[\s,;،]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
  const statSummary = computeStatsSummary(statValues);

  const themeStyle = CALC_THEME_STYLES[theme];

  return (
    <div
      ref={rootRef}
      className={`clay-card p-3 sm:p-5 rounded-[26px] sm:rounded-[34px] space-y-3 sm:space-y-3.5 max-w-[460px] mx-auto ${themeStyle.shell}`}
    >
      <div
        className={`flex items-center justify-between gap-2 px-1 text-[11px] font-extrabold tracking-wider ${themeStyle.headerText}`}
        dir="ltr"
      >
        <span>
          CROVO <b className="text-indigo-500">SCIENTIFIC</b>
        </span>
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-md font-bold">
            {st.mode}
          </span>
          <button
            type="button"
            onClick={() => setModeOpen(true)}
            className="text-[10px] underline cursor-pointer font-bold"
          >
            MODE
          </button>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="text-[10px] underline cursor-pointer font-bold"
          >
            السجل ({st.hist.length})
          </button>
        </div>
      </div>

      {/* Mode Switcher Strip */}
      <div className="grid grid-cols-5 gap-1" dir="ltr">
        {(['COMP', 'CMPLX', 'MATRIX', 'VECTOR', 'STAT'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setSt((prev) => ({ ...prev, mode: m }))}
            className={`min-h-[34px] rounded-xl text-[10px] font-mono font-black cursor-pointer transition ${
              st.mode === m ? 'clay-apple-blue text-white' : 'clay-btn text-slate-700'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {st.mode === 'COMP' ? (
        <>
          {/* LCD Screen */}
          <div
            data-testid="calc-lcd"
            dir="ltr"
            className={`rounded-2xl ${themeStyle.lcd} shadow-[inset_3px_4px_10px_rgba(60,70,40,0.42),inset_-2px_-2px_6px_rgba(255,255,240,0.5)] px-3 py-2 font-mono`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-2 text-[10px] font-extrabold h-4 items-center">
                <span className={st.shift ? 'opacity-100' : 'opacity-20'}>S</span>
                <span className={st.alpha ? 'opacity-100' : 'opacity-20'}>A</span>
                <span className={(st.mem.M || 0) !== 0 ? 'opacity-100' : 'opacity-20'}>M</span>
                <span className="opacity-100">{st.ang}</span>
                <span className={st.fmt === 'fix' ? 'opacity-100' : 'opacity-20'}>FIX</span>
                <span className={st.fmt === 'sci' ? 'opacity-100' : 'opacity-20'}>SCI</span>
                <span className={st.hyp ? 'opacity-100' : 'opacity-20'}>hyp</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handlePasteExpression()}
                  aria-label="لصق معادلة"
                  className="p-1 rounded hover:bg-black/10 cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyResult()}
                  aria-label="نسخ النتيجة"
                  className="p-1 rounded hover:bg-black/10 cursor-pointer"
                >
                  {copiedNotice ? <Check className="w-3.5 h-3.5" /> : <Clipboard className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="min-h-[34px] text-[19px] sm:text-[22px] font-semibold overflow-x-auto whitespace-nowrap leading-[34px] text-left">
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
              className="min-h-[46px] text-[26px] sm:text-[32px] font-bold text-right overflow-x-auto whitespace-nowrap flex justify-end items-center tabular-nums"
            >
              {renderResultNode()}
            </div>
          </div>

          {/* Standard Scientific Keypads */}
          <div className="grid grid-cols-6 gap-1 sm:gap-2" dir="ltr">
            {TOP_KEYS.slice(0, 6).map(renderKeyButton)}
          </div>
          <div className="grid grid-cols-6 gap-1 sm:gap-2" dir="ltr">
            {TOP_KEYS.slice(6).map(renderKeyButton)}
          </div>
          <div className="grid grid-cols-5 gap-1 sm:gap-2" dir="ltr">
            {NUM_KEYS.map(renderKeyButton)}
          </div>
        </>
      ) : st.mode === 'CMPLX' ? (
        <div className="space-y-3 bg-white/95 text-slate-900 rounded-2xl p-3.5" dir="rtl">
          <div className="text-xs font-black font-ios text-slate-900">الأعداد المركبة (a + bi)</div>
          <div className="grid grid-cols-2 gap-2" dir="ltr">
            <div className="clay-inset p-2 rounded-xl space-y-1">
              <div className="text-[10px] font-bold text-slate-500">z₁ = Re + Im·i</div>
              <div className="flex gap-1">
                <input
                  type="number"
                  value={cmplxA.re}
                  onChange={(e) => setCmplxA((p) => ({ ...p, re: e.target.value }))}
                  className="w-full p-1.5 rounded bg-white text-xs font-mono"
                />
                <input
                  type="number"
                  value={cmplxA.im}
                  onChange={(e) => setCmplxA((p) => ({ ...p, im: e.target.value }))}
                  className="w-full p-1.5 rounded bg-white text-xs font-mono"
                />
              </div>
            </div>
            <div className="clay-inset p-2 rounded-xl space-y-1">
              <div className="text-[10px] font-bold text-slate-500">z₂ = Re + Im·i</div>
              <div className="flex gap-1">
                <input
                  type="number"
                  value={cmplxB.re}
                  onChange={(e) => setCmplxB((p) => ({ ...p, re: e.target.value }))}
                  className="w-full p-1.5 rounded bg-white text-xs font-mono"
                />
                <input
                  type="number"
                  value={cmplxB.im}
                  onChange={(e) => setCmplxB((p) => ({ ...p, im: e.target.value }))}
                  className="w-full p-1.5 rounded bg-white text-xs font-mono"
                />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['add', 'z₁ + z₂'],
                ['sub', 'z₁ − z₂'],
                ['mul', 'z₁ × z₂'],
                ['div', 'z₁ ÷ z₂'],
                ['magA', '|z₁|'],
                ['argA', 'arg(z₁)'],
              ] as const
            ).map(([opId, lbl]) => (
              <button
                key={opId}
                type="button"
                onClick={() => setCmplxOp(opId)}
                className={`min-h-[38px] rounded-xl text-xs font-mono font-bold cursor-pointer ${
                  cmplxOp === opId ? 'clay-apple-blue text-white' : 'clay-btn text-slate-700'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <div className={`p-3 rounded-xl font-mono text-base font-bold text-right ${themeStyle.lcd}`} dir="ltr">
            {computeComplexOutput()}
          </div>
        </div>
      ) : st.mode === 'MATRIX' ? (
        <div className="space-y-3 bg-white/95 text-slate-900 rounded-2xl p-3.5" dir="rtl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black font-ios text-slate-900">المصفوفات</span>
            <div className="flex gap-1">
              {([2, 3] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setMatSize(sz)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold cursor-pointer ${
                    matSize === sz ? 'clay-apple-blue text-white' : 'clay-btn text-slate-700'
                  }`}
                >
                  {sz}×{sz}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" dir="ltr">
            {(['A', 'B'] as const).map((which) => {
              const grid = which === 'A' ? matA : matB;
              const setter = which === 'A' ? setMatA : setMatB;
              return (
                <div key={which} className="clay-inset p-2 rounded-xl space-y-1">
                  <div className="text-[10px] font-bold text-slate-500">Matrix {which}</div>
                  {Array.from({ length: matSize }).map((_, r) => (
                    <div key={r} className="grid gap-1" style={{ gridTemplateColumns: `repeat(${matSize}, 1fr)` }}>
                      {Array.from({ length: matSize }).map((__, c) => (
                        <input
                          key={c}
                          type="number"
                          value={grid[r][c]}
                          onChange={(e) => {
                            const val = e.target.value;
                            setter((prev) =>
                              prev.map((row, ri) =>
                                ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : row
                              )
                            );
                          }}
                          className="w-full p-1 rounded bg-white text-center text-xs font-mono"
                        />
                      ))}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-3 gap-1.5" dir="ltr">
            {(
              [
                ['add', 'A + B'],
                ['sub', 'A − B'],
                ['mul', 'A × B'],
                ['detA', 'det(A)'],
                ['invA', 'A⁻¹'],
                ['transA', 'Aᵀ'],
              ] as const
            ).map(([opId, lbl]) => (
              <button
                key={opId}
                type="button"
                onClick={() => setMatOp(opId)}
                className={`min-h-[38px] rounded-xl text-xs font-mono font-bold cursor-pointer ${
                  matOp === opId ? 'clay-apple-blue text-white' : 'clay-btn text-slate-700'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <pre className={`p-3 rounded-xl font-mono text-xs font-bold text-left whitespace-pre-wrap ${themeStyle.lcd}`} dir="ltr">
            {computeMatrixOutput()}
          </pre>
        </div>
      ) : st.mode === 'VECTOR' ? (
        <div className="space-y-3 bg-white/95 text-slate-900 rounded-2xl p-3.5" dir="rtl">
          <div className="text-xs font-black font-ios text-slate-900">المتجهات الثلاثية (x, y, z)</div>
          <div className="space-y-2" dir="ltr">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-mono font-bold w-6">A:</span>
              {vecA.map((val, idx) => (
                <input
                  key={idx}
                  type="number"
                  value={val}
                  onChange={(e) => {
                    const copy = [...vecA] as [string, string, string];
                    copy[idx] = e.target.value;
                    setVecA(copy);
                  }}
                  className="w-full clay-inset p-1.5 rounded-lg text-center text-xs font-mono"
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-mono font-bold w-6">B:</span>
              {vecB.map((val, idx) => (
                <input
                  key={idx}
                  type="number"
                  value={val}
                  onChange={(e) => {
                    const copy = [...vecB] as [string, string, string];
                    copy[idx] = e.target.value;
                    setVecB(copy);
                  }}
                  className="w-full clay-inset p-1.5 rounded-lg text-center text-xs font-mono"
                />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-4 gap-1.5" dir="ltr">
            {(
              [
                ['dot', 'A · B'],
                ['cross', 'A × B'],
                ['magA', '|A|'],
                ['angle', 'Angle'],
              ] as const
            ).map(([opId, lbl]) => (
              <button
                key={opId}
                type="button"
                onClick={() => setVecOp(opId)}
                className={`min-h-[38px] rounded-xl text-xs font-mono font-bold cursor-pointer ${
                  vecOp === opId ? 'clay-apple-blue text-white' : 'clay-btn text-slate-700'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <div className={`p-3 rounded-xl font-mono text-sm font-bold text-right ${themeStyle.lcd}`} dir="ltr">
            {computeVectorOutput()}
          </div>
        </div>
      ) : (
        <div className="space-y-3 bg-white/95 text-slate-900 rounded-2xl p-3.5" dir="rtl">
          <div className="text-xs font-black font-ios text-slate-900">الإحصاء الوصفي (1-Var)</div>
          <textarea
            rows={2}
            value={statInput}
            onChange={(e) => setStatInput(e.target.value)}
            placeholder="أدخل الأرقام مفصولة بفاصلة أو مسافة"
            dir="ltr"
            className="w-full clay-inset p-2.5 rounded-xl font-mono text-xs text-slate-900 outline-none"
          />
          {statSummary ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono" dir="ltr">
              <div className="clay-inset p-2 rounded-xl">
                <div className="text-[10px] text-slate-500">n</div>
                <b>{statSummary.count}</b>
              </div>
              <div className="clay-inset p-2 rounded-xl">
                <div className="text-[10px] text-slate-500">Mean (x̄)</div>
                <b>{Number(statSummary.mean.toFixed(4))}</b>
              </div>
              <div className="clay-inset p-2 rounded-xl">
                <div className="text-[10px] text-slate-500">Median</div>
                <b>{Number(statSummary.median.toFixed(4))}</b>
              </div>
              <div className="clay-inset p-2 rounded-xl">
                <div className="text-[10px] text-slate-500">Sum (Σx)</div>
                <b>{Number(statSummary.sum.toFixed(4))}</b>
              </div>
              <div className="clay-inset p-2 rounded-xl">
                <div className="text-[10px] text-slate-500">σ (Pop SD)</div>
                <b>{Number(statSummary.popStdDev.toFixed(4))}</b>
              </div>
              <div className="clay-inset p-2 rounded-xl">
                <div className="text-[10px] text-slate-500">s (Sample SD)</div>
                <b>{Number(statSummary.sampleStdDev.toFixed(4))}</b>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">أدخل رقمًا واحدًا على الأقل.</p>
          )}
        </div>
      )}

      {/* MODE / SETUP Modal */}
      {modeOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModeOpen(false);
          }}
        >
          <div className="clay-card p-5 rounded-t-3xl sm:rounded-3xl w-full max-w-md space-y-4 bg-[#EEF2F7] text-slate-900 pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] sm:pb-5">
            <h2 className="text-lg font-black font-mono text-slate-900" dir="ltr">
              MODE &amp; SETUP
            </h2>

            <div className="space-y-2">
              <div className="text-xs font-black font-ios text-slate-600">مظهر الحاسبة</div>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(CALC_THEME_STYLES) as CalcTheme[]).map((tId) => (
                  <button
                    key={tId}
                    type="button"
                    onClick={() => setTheme(tId)}
                    className={`min-h-[42px] rounded-xl font-bold text-xs cursor-pointer ${
                      theme === tId ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
                    }`}
                  >
                    {CALC_THEME_STYLES[tId].label}
                  </button>
                ))}
              </div>
            </div>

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

            <button
              type="button"
              onClick={() => setModeOpen(false)}
              className="w-full min-h-[46px] clay-apple-blue rounded-2xl text-sm font-black font-ios text-white cursor-pointer"
            >
              تم
            </button>
          </div>
        </div>
      )}

      {/* CALC Multi-Variable Modal */}
      {calcModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="clay-card p-5 rounded-3xl w-full max-w-sm space-y-4 bg-[#EEF2F7] text-slate-900">
            <h3 className="text-sm font-black font-ios text-slate-900">تقييم الصيغة بالمتغيرات (CALC)</h3>
            <div className="space-y-2.5">
              {detectedCalcVars.map((varName) => (
                <div key={varName} className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 font-mono">{varName}:</label>
                  <input
                    type="number"
                    value={calcVarValues[varName] ?? '0'}
                    onChange={(e) =>
                      setCalcVarValues((prev) => ({ ...prev, [varName]: e.target.value }))
                    }
                    className="w-full clay-inset p-2.5 rounded-xl font-mono text-sm text-slate-900 outline-none"
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  try {
                    const exprStr = st.toks.join('');
                    const varsPayload: Record<string, number> = { ...st.mem };
                    for (const vName of detectedCalcVars) {
                      varsPayload[vName] = Number(calcVarValues[vName] ?? 0);
                    }
                    const v = sciEvalString(exprStr, {
                      angleMode: st.ang,
                      ans: st.ans,
                      vars: varsPayload,
                    });
                    setSt((prev) => ({
                      ...prev,
                      mem: varsPayload,
                      ans: v,
                      lastRes: { v, err: null },
                      justEq: true,
                    }));
                  } catch (err) {
                    setSt((prev) => ({
                      ...prev,
                      lastRes: { err: err instanceof CalcSynErr ? 'Syntax ERROR' : 'Math ERROR' },
                    }));
                  }
                  setCalcModalOpen(false);
                }}
                className="flex-1 min-h-[42px] clay-apple-blue text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                احسب
              </button>
              <button
                type="button"
                onClick={() => setCalcModalOpen(false)}
                className="min-h-[42px] px-4 clay-btn text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Definite Integral Modal */}
      {intModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="clay-card p-5 rounded-3xl w-full max-w-sm space-y-3 bg-[#EEF2F7] text-slate-900">
            <h3 className="text-sm font-black font-ios text-slate-900">تكامل محدد (∫dx)</h3>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-600">الدالة f(x):</label>
              <input
                type="text"
                value={intExpr}
                onChange={(e) => setIntExpr(e.target.value)}
                className="w-full clay-inset p-2.5 rounded-xl font-mono text-sm text-slate-900 outline-none"
                dir="ltr"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-600">الحد الأدنى:</label>
                  <input
                    type="number"
                    value={intLower}
                    onChange={(e) => setIntLower(e.target.value)}
                    className="w-full clay-inset p-2 rounded-xl font-mono text-sm text-slate-900 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600">الحد الأعلى:</label>
                  <input
                    type="number"
                    value={intUpper}
                    onChange={(e) => setIntUpper(e.target.value)}
                    className="w-full clay-inset p-2 rounded-xl font-mono text-sm text-slate-900 outline-none"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  try {
                    const v = computeDefiniteIntegral(intExpr, Number(intLower), Number(intUpper), {
                      angleMode: st.ang,
                      ans: st.ans,
                    });
                    setSt((prev) => ({ ...prev, ans: v, lastRes: { v, err: null }, justEq: true }));
                  } catch (err) {
                    setSt((prev) => ({
                      ...prev,
                      lastRes: { err: err instanceof CalcSynErr ? 'Syntax ERROR' : 'Math ERROR' },
                    }));
                  }
                  setIntModalOpen(false);
                }}
                className="flex-1 min-h-[42px] clay-apple-blue text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                احسب التكامل
              </button>
              <button
                type="button"
                onClick={() => setIntModalOpen(false)}
                className="min-h-[42px] px-4 clay-btn text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Derivative Modal */}
      {derivModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="clay-card p-5 rounded-3xl w-full max-w-sm space-y-3 bg-[#EEF2F7] text-slate-900">
            <h3 className="text-sm font-black font-ios text-slate-900">المشتقة العددية (d/dx)</h3>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-600">الدالة f(x):</label>
              <input
                type="text"
                value={derivExpr}
                onChange={(e) => setDerivExpr(e.target.value)}
                className="w-full clay-inset p-2.5 rounded-xl font-mono text-sm text-slate-900 outline-none"
                dir="ltr"
              />
              <label className="text-xs font-bold text-slate-600">عند النقطة x:</label>
              <input
                type="number"
                value={derivX}
                onChange={(e) => setDerivX(e.target.value)}
                className="w-full clay-inset p-2.5 rounded-xl font-mono text-sm text-slate-900 outline-none"
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  try {
                    const v = computeNumericalDerivative(derivExpr, Number(derivX), {
                      angleMode: st.ang,
                      ans: st.ans,
                    });
                    setSt((prev) => ({ ...prev, ans: v, lastRes: { v, err: null }, justEq: true }));
                  } catch (err) {
                    setSt((prev) => ({
                      ...prev,
                      lastRes: { err: err instanceof CalcSynErr ? 'Syntax ERROR' : 'Math ERROR' },
                    }));
                  }
                  setDerivModalOpen(false);
                }}
                className="flex-1 min-h-[42px] clay-apple-blue text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                احسب المشتقة
              </button>
              <button
                type="button"
                onClick={() => setDerivModalOpen(false)}
                className="min-h-[42px] px-4 clay-btn text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="clay-card p-5 rounded-3xl w-full max-w-md space-y-3 max-h-[80vh] flex flex-col bg-[#EEF2F7] text-slate-900">
            <h3 className="text-sm font-black font-ios text-slate-900">سجل العمليات الحسابية</h3>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {st.hist.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">لا توجد عمليات سابقة.</p>
              ) : (
                st.hist
                  .slice()
                  .reverse()
                  .map((h, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setSt((prev) => ({ ...prev, toks: [...h.toks], cur: h.toks.length }));
                        setHistoryOpen(false);
                      }}
                      className="w-full clay-inset p-2.5 rounded-xl text-left font-mono text-xs flex justify-between items-center cursor-pointer hover:bg-white/80"
                      dir="ltr"
                    >
                      <span className="text-slate-800">{h.toks.join('')}</span>
                      <span className="text-indigo-700 font-bold">= {h.v}</span>
                    </button>
                  ))
              )}
            </div>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="w-full min-h-[42px] clay-apple-blue text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
