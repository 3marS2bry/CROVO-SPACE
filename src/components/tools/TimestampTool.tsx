import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  computeDateDiff,
  formatDateTimeInput,
  parseTimestampInput,
} from '../../utils/studentToolsLogic';
import { useCopyState } from './ToolShell';

export const TimestampTool: React.FC = () => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [tsInput, setTsInput] = useState('');
  const [dateTimeInput, setDateTimeInput] = useState('');
  const [date1, setDate1] = useState('');
  const [date2, setDate2] = useState('');
  const { copiedKey, triggerCopy } = useCopyState();

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  const nowSec = Math.floor(nowMs / 1000);
  const parsedTs = useMemo(() => parseTimestampInput(tsInput), [tsInput]);
  const parsedDt = useMemo(() => formatDateTimeInput(dateTimeInput), [dateTimeInput]);
  const diffText = useMemo(() => computeDateDiff(date1, date2), [date1, date2]);

  return (
    <div className="clay-card p-3.5 sm:p-6 space-y-5">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold font-ios text-slate-600">الوقت الحالي (Unix)</span>
          <button
            type="button"
            onClick={() => void triggerCopy(String(nowSec), 'now')}
            className="min-h-[36px] px-3 rounded-full clay-btn text-xs font-bold font-ios text-indigo-600 inline-flex items-center gap-1 cursor-pointer"
          >
            {copiedKey === 'now' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedKey === 'now' ? 'تم النسخ' : 'نسخ الثواني'}</span>
          </button>
        </div>
        <div
          dir="ltr"
          className="grid grid-cols-1 sm:grid-cols-2 gap-2"
        >
          <button
            type="button"
            onClick={() => void triggerCopy(String(nowSec), 'now')}
            className="clay-inset px-3.5 py-2.5 rounded-2xl font-mono text-sm font-black text-indigo-700 text-center tabular-nums cursor-pointer"
          >
            {nowSec} s
          </button>
          <button
            type="button"
            onClick={() => void triggerCopy(String(nowMs), 'now-ms')}
            className="clay-inset px-3.5 py-2.5 rounded-2xl font-mono text-sm font-black text-slate-700 text-center tabular-nums cursor-pointer"
          >
            {copiedKey === 'now-ms' ? 'Copied ms' : `${nowMs} ms`}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2 min-w-0">
          <label className="text-xs font-bold font-ios text-slate-600 block">
            من Unix Timestamp إلى تاريخ (ثواني أو ملي ثانية)
          </label>
          <input
            type="text"
            inputMode="numeric"
            dir="ltr"
            value={tsInput}
            onChange={(e) => setTsInput(e.target.value)}
            placeholder="1765200000"
            className="w-full min-h-[46px] px-4 rounded-2xl clay-inset font-mono text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400"
          />
          {parsedTs && (
            <pre
              dir="ltr"
              className="clay-inset p-3.5 rounded-2xl font-mono text-xs text-slate-900 whitespace-pre-wrap break-all"
            >
              {parsedTs}
            </pre>
          )}
        </div>

        <div className="space-y-2 min-w-0">
          <label className="text-xs font-bold font-ios text-slate-600 block">
            من تاريخ ووقت إلى Unix Timestamp
          </label>
          <input
            type="datetime-local"
            dir="ltr"
            value={dateTimeInput}
            onChange={(e) => setDateTimeInput(e.target.value)}
            className="w-full min-h-[46px] px-4 rounded-2xl clay-inset font-mono text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400"
          />
          {parsedDt && (
            <pre
              dir="ltr"
              className="clay-inset p-3.5 rounded-2xl font-mono text-xs text-slate-900 whitespace-pre-wrap break-all"
            >
              {parsedDt}
            </pre>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-bold font-ios text-slate-600 block">
          حساب الفرق بين تاريخين
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="date"
            dir="ltr"
            value={date1}
            onChange={(e) => setDate1(e.target.value)}
            className="w-full min-h-[46px] px-4 rounded-2xl clay-inset font-mono text-sm font-bold text-slate-900 outline-none"
          />
          <input
            type="date"
            dir="ltr"
            value={date2}
            onChange={(e) => setDate2(e.target.value)}
            className="w-full min-h-[46px] px-4 rounded-2xl clay-inset font-mono text-sm font-bold text-slate-900 outline-none"
          />
        </div>
        {diffText && (
          <pre className="clay-inset p-3.5 rounded-2xl font-ios text-xs sm:text-sm font-bold text-slate-900 whitespace-pre-wrap">
            {diffText}
          </pre>
        )}
      </div>
    </div>
  );
};
