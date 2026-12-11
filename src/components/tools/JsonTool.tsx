import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Eraser } from 'lucide-react';
import { parseJsonSafely } from '../../utils/studentToolsLogic';
import { runFormatJsonSmart } from '../../utils/toolsWorkerClient';
import { ToolAlert, useCopyState } from './ToolShell';

const LIVE_JSON_PARSE_LIMIT = 120_000;

export const JsonTool: React.FC = () => {
  const [source, setSource] = useState('');
  const [indent, setIndent] = useState<'2' | '4' | 't'>('2');
  const [isBusy, setIsBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; isError: boolean } | null>(null);
  const { copiedKey, triggerCopy } = useCopyState();
  const deferredSource = useDeferredValue(source);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const liveStatus = useMemo(() => {
    if (statusMsg) return statusMsg;
    if (!deferredSource.trim()) return null;
    if (deferredSource.length > LIVE_JSON_PARSE_LIMIT) {
      return {
        text: 'الملف كبير للمعاينة الفورية — اضغط «تنسيق» أو «ضغط» للمعالجة في الخلفية',
        isError: false,
      };
    }
    const res = parseJsonSafely(deferredSource);
    return res.error
      ? { text: `غير صحيح: ${res.error}`, isError: true }
      : { text: 'JSON صحيح', isError: false };
  }, [deferredSource, statusMsg]);

  const handleRun = async (mode: 'format' | 'minify' | 'sort') => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      const res = await runFormatJsonSmart(source, mode, indent);
      if (!mountedRef.current) return;
      if (res.error || res.output === undefined) {
        setStatusMsg({ text: res.error || 'JSON غير صحيح', isError: true });
        return;
      }
      setSource(res.output);
      setStatusMsg({ text: res.summary || 'JSON صحيح', isError: false });
    } finally {
      if (mountedRef.current) {
        setIsBusy(false);
      }
    }
  };

  return (
    <div className="clay-card p-3.5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleRun('format')}
            className="min-h-[44px] px-4 rounded-full clay-apple-blue text-xs sm:text-sm font-black font-ios text-white cursor-pointer disabled:opacity-50"
          >
            تنسيق
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleRun('minify')}
            className="min-h-[44px] px-4 rounded-full clay-btn text-xs sm:text-sm font-bold font-ios text-slate-700 cursor-pointer disabled:opacity-50"
          >
            ضغط
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleRun('sort')}
            className="min-h-[44px] px-3.5 rounded-full clay-btn text-xs sm:text-sm font-bold font-ios text-slate-700 cursor-pointer disabled:opacity-50"
          >
            ترتيب المفاتيح
          </button>
        </div>

        <select
          value={indent}
          onChange={(e) => setIndent(e.target.value as '2' | '4' | 't')}
          aria-label="المسافة البادئة"
          className="min-h-[44px] px-3 rounded-full clay-inset text-xs sm:text-sm font-bold font-ios text-slate-800 outline-none"
        >
          <option value="2">مسافتين</option>
          <option value="4">4 مسافات</option>
          <option value="t">Tab</option>
        </select>
      </div>

      <textarea
        value={source}
        onChange={(e) => {
          setSource(e.target.value);
          setStatusMsg(null);
        }}
        placeholder='{"name":"CROVO","ok":true}'
        dir="ltr"
        rows={11}
        spellCheck={false}
        className="w-full p-3.5 sm:p-4 rounded-2xl clay-inset text-xs sm:text-sm font-mono text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400 resize-y"
      />

      {liveStatus && (
        <ToolAlert tone={liveStatus.isError ? 'error' : 'success'}>
          {liveStatus.text}
        </ToolAlert>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void triggerCopy(source, 'json')}
          disabled={!source}
          className="flex-1 min-w-[130px] min-h-[44px] clay-purple-soft rounded-2xl px-4 text-xs sm:text-sm font-black font-ios inline-flex items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer"
        >
          {copiedKey === 'json' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copiedKey === 'json' ? 'تم النسخ' : 'نسخ'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setSource('');
            setStatusMsg(null);
          }}
          disabled={!source}
          className="min-h-[44px] clay-btn rounded-2xl px-5 text-xs sm:text-sm font-bold font-ios text-slate-700 inline-flex items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer"
        >
          <Eraser className="w-4 h-4" />
          <span>مسح</span>
        </button>
      </div>
    </div>
  );
};
