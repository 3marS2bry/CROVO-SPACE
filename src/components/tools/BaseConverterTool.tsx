import React, { useMemo, useState } from 'react';
import {
  BitwiseOp,
  computeBitwiseOp,
  formatBitGroups,
  parseBigIntBase,
} from '../../utils/studentToolsLogic';
import { ToolAlert, useCopyState } from './ToolShell';

const BASES = Array.from({ length: 35 }, (_, i) => i + 2);

function baseLabel(b: number): string {
  if (b === 10) return '10 (Decimal)';
  if (b === 2) return '2 (Binary)';
  if (b === 8) return '8 (Octal)';
  if (b === 16) return '16 (Hex)';
  return String(b);
}

export const BaseConverterTool: React.FC = () => {
  const [inputValue, setInputValue] = useState('255');
  const [fromBase, setFromBase] = useState(10);
  const [customBase, setCustomBase] = useState(36);
  const [secondInput, setSecondInput] = useState('15');
  const [bitwiseOp, setBitwiseOp] = useState<BitwiseOp>('AND');
  const { copiedKey, triggerCopy } = useCopyState();

  const parsed = useMemo(() => {
    try {
      const value = parseBigIntBase(inputValue, fromBase);
      return { value, error: null as string | null };
    } catch (err) {
      return {
        value: null,
        error: err instanceof Error ? err.message : 'رقم غير صحيح',
      };
    }
  }, [inputValue, fromBase]);

  const bitwiseResult = useMemo(() => {
    if (parsed.value === null || !secondInput.trim()) return null;
    try {
      const second = parseBigIntBase(secondInput, fromBase);
      if (second === null) return null;
      const r = computeBitwiseOp(parsed.value, second, bitwiseOp);
      return {
        text: `DEC ${r.toString(10)}\nHEX ${r.toString(16).toUpperCase()}\nBIN ${r.toString(2)}`,
        error: false,
      };
    } catch (err) {
      return {
        text: err instanceof Error ? err.message : 'قيمة غير صالحة',
        error: true,
      };
    }
  }, [parsed.value, secondInput, fromBase, bitwiseOp]);

  const standardBases: Array<[string, number]> = [
    ['Binary (2)', 2],
    ['Octal (8)', 8],
    ['Decimal (10)', 10],
    ['Hex (16)', 16],
  ];

  return (
    <div className="clay-card p-3.5 sm:p-6 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="sm:col-span-2 space-y-1 min-w-0">
          <label className="text-xs font-bold font-ios text-slate-600 block">
            الرقم (يدعم بادئات 0x و 0b و 0o)
          </label>
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="255"
            dir="ltr"
            spellCheck={false}
            className="w-full min-h-[48px] px-4 rounded-2xl clay-inset font-mono text-base font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </div>

        <div className="space-y-1 min-w-0">
          <label className="text-xs font-bold font-ios text-slate-600 block">النظام المدخل</label>
          <select
            value={fromBase}
            onChange={(e) => setFromBase(Number(e.target.value))}
            dir="ltr"
            className="w-full min-h-[48px] px-3 rounded-2xl clay-inset font-mono text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400"
          >
            {BASES.map((b) => (
              <option key={b} value={b}>
                {baseLabel(b)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {parsed.error && <ToolAlert tone="error">{parsed.error}</ToolAlert>}

      {parsed.value !== null && (
        <div className="space-y-4">
          <div className="space-y-2">
            <span className="text-xs font-bold font-ios text-slate-600 block">
              النتائج (اضغط على أي نتيجة للنسخ)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {standardBases.map(([label, base]) => {
                const formatted = parsed.value!.toString(base).toUpperCase();
                return (
                  <button
                    key={base}
                    type="button"
                    onClick={() => void triggerCopy(formatted, `base-${base}`)}
                    className="clay-inset p-3 rounded-2xl text-left flex flex-col gap-1 cursor-pointer hover:ring-1 hover:ring-indigo-300 transition min-w-0"
                  >
                    <div className="flex items-center justify-between w-full text-[11px] font-bold text-slate-500 font-mono">
                      <span>{label}</span>
                      <span className="text-indigo-600 font-ios">
                        {copiedKey === `base-${base}` ? 'تم النسخ' : 'نسخ'}
                      </span>
                    </div>
                    <span dir="ltr" className="font-mono text-xs sm:text-sm font-black text-slate-900 break-all">
                      {formatted}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2 min-w-0">
              <div className="space-y-1.5">
                <label className="text-xs font-bold font-ios text-slate-600 block">نظام مخصص</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={customBase}
                    onChange={(e) => setCustomBase(Number(e.target.value))}
                    dir="ltr"
                    className="sm:w-24 min-h-[46px] px-3 rounded-2xl clay-inset font-mono text-sm font-bold text-slate-900 outline-none"
                  >
                    {BASES.map((b) => (
                      <option key={b} value={b}>
                        Base {b}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    dir="ltr"
                    onClick={() =>
                      void triggerCopy(parsed.value!.toString(customBase).toUpperCase(), 'custom')
                    }
                    className="flex-1 min-w-0 min-h-[46px] clay-inset px-4 py-2.5 rounded-2xl font-mono text-xs sm:text-sm font-bold text-slate-900 text-left break-all cursor-pointer"
                  >
                    {parsed.value.toString(customBase).toUpperCase()}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-bold font-ios text-slate-600 block">
                  تجميع البتات (4-bit groups)
                </span>
                <div
                  dir="ltr"
                  className="clay-inset px-4 py-3 rounded-2xl font-mono text-xs text-slate-900 break-all"
                >
                  {formatBitGroups(parsed.value)}
                </div>
              </div>
            </div>

            <div className="space-y-2 min-w-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-200/70">
              <label className="text-xs font-bold font-ios text-slate-600 block">
                عمليات Bitwise مع الرقم المدخل
              </label>
              <div className="flex flex-col sm:flex-row gap-2" dir="ltr">
                <input
                  type="text"
                  value={secondInput}
                  onChange={(e) => setSecondInput(e.target.value)}
                  placeholder="15"
                  className="flex-1 min-w-0 min-h-[46px] px-4 rounded-2xl clay-inset font-mono text-sm font-bold text-slate-900 outline-none"
                />
                <select
                  value={bitwiseOp}
                  onChange={(e) => setBitwiseOp(e.target.value as BitwiseOp)}
                  className="sm:w-28 min-h-[46px] px-3 rounded-2xl clay-inset font-mono text-sm font-bold text-slate-900 outline-none"
                >
                  <option value="AND">AND</option>
                  <option value="OR">OR</option>
                  <option value="XOR">XOR</option>
                  <option value="<<">&lt;&lt;</option>
                  <option value=">>">&gt;&gt;</option>
                </select>
              </div>
              {bitwiseResult && (
                <pre
                  dir="ltr"
                  className={`clay-inset p-3.5 rounded-2xl font-mono text-xs whitespace-pre-wrap break-all ${
                    bitwiseResult.error ? 'text-rose-700' : 'text-slate-900'
                  }`}
                >
                  {bitwiseResult.text}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
