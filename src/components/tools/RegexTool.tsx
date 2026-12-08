import React, { useDeferredValue, useEffect, useState } from 'react';
import type { RegexEvalResult } from '../../utils/studentToolsLogic';
import { runRegexSmart } from '../../utils/toolsWorkerClient';

const MAX_RENDERED_CHUNKS = 600;

export const RegexTool: React.FC = () => {
  const [pattern, setPattern] = useState('\\b[A-Za-z]+\\b');
  const [flags, setFlags] = useState('g');
  const [text, setText] = useState('Welcome to CROVO SPACE 2026!');
  const [replaceStr, setReplaceStr] = useState('');
  const [result, setResult] = useState<RegexEvalResult>({
    count: 0,
    chunks: [{ text: 'Welcome to CROVO SPACE 2026!', matched: false }],
    details: [],
    replaced: '',
  });

  const defPattern = useDeferredValue(pattern);
  const defFlags = useDeferredValue(flags);
  const defText = useDeferredValue(text);
  const defReplace = useDeferredValue(replaceStr);

  useEffect(() => {
    let cancelled = false;
    void runRegexSmart(defPattern, defFlags, defText, defReplace).then((res) => {
      if (!cancelled) setResult(res);
    });
    return () => {
      cancelled = true;
    };
  }, [defPattern, defFlags, defText, defReplace]);

  const visibleChunks =
    result.chunks.length > MAX_RENDERED_CHUNKS
      ? result.chunks.slice(0, MAX_RENDERED_CHUNKS)
      : result.chunks;

  return (
    <div className="clay-card p-4 sm:p-6 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-2.5" dir="ltr">
        <div className="clay-inset rounded-2xl px-3.5 py-2 flex items-center gap-2">
          <span className="font-mono font-black text-indigo-600">/</span>
          <input
            type="text"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="التعبير النمطي (pattern)"
            aria-label="النمط"
            className="flex-1 min-w-0 bg-transparent font-mono text-sm text-slate-900 outline-none"
          />
          <span className="font-mono font-black text-indigo-600">/{flags}</span>
        </div>
        <input
          type="text"
          value={flags}
          onChange={(e) => setFlags(e.target.value)}
          placeholder="gmi"
          aria-label="الأعلام"
          className="min-h-[46px] px-3.5 rounded-2xl clay-inset font-mono text-sm text-slate-900 text-center outline-none focus:ring-2 focus:ring-indigo-400"
        />
      </div>

      {result.error && (
        <div className="bg-rose-50 text-rose-700 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold font-ios">
          {result.error}
        </div>
      )}

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="النص المراد اختباره..."
        dir="auto"
        rows={5}
        className="w-full p-4 rounded-2xl clay-inset text-sm font-mono text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400 resize-y"
      />

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold font-ios text-slate-600">
          <span>معاينة التطابق:</span>
          <span className="font-mono text-indigo-700">{result.count} تطابق</span>
        </div>
        <div
          dir="auto"
          className="clay-inset p-4 rounded-2xl min-h-[76px] font-mono text-xs sm:text-sm whitespace-pre-wrap break-words leading-relaxed"
        >
          {visibleChunks.map((ch, idx) =>
            ch.matched ? (
              <mark
                key={idx}
                className={`px-1 rounded ${
                  (ch.index || 0) % 2 === 1
                    ? 'bg-amber-200 text-slate-900'
                    : 'bg-indigo-200 text-indigo-950'
                }`}
              >
                {ch.text}
              </mark>
            ) : (
              <React.Fragment key={idx}>{ch.text}</React.Fragment>
            )
          )}
          {result.chunks.length > MAX_RENDERED_CHUNKS && (
            <span className="block mt-2 text-[11px] font-ios text-indigo-600">
              تم عرض أول جزء من التطابقات للحفاظ على سرعة العرض...
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-bold font-ios text-slate-600">تفاصيل التطابق والمجموعات:</div>
        <pre
          dir="ltr"
          className="clay-inset p-3.5 rounded-2xl min-h-[70px] max-h-48 overflow-auto text-xs font-mono text-slate-800 whitespace-pre-wrap"
        >
          {result.details.length > 0 ? result.details.join('\n') : 'لا يوجد تطابق'}
        </pre>
      </div>

      <div className="space-y-2">
        <input
          type="text"
          value={replaceStr}
          onChange={(e) => setReplaceStr(e.target.value)}
          placeholder="استبدال بـ (اختياري، يدعم $1)"
          dir="auto"
          className="w-full min-h-[46px] px-4 rounded-2xl clay-inset text-sm font-mono text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400"
        />
        {replaceStr && (
          <pre
            dir="auto"
            className="clay-inset p-3.5 rounded-2xl text-xs sm:text-sm font-mono text-slate-800 whitespace-pre-wrap"
          >
            {result.replaced}
          </pre>
        )}
      </div>
    </div>
  );
};
