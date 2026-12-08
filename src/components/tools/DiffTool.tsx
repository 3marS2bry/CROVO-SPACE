import React, { useDeferredValue, useEffect, useState } from 'react';
import { GitCompare } from 'lucide-react';
import type { DiffLineItem } from '../../utils/studentToolsLogic';
import { runLineDiffSmart } from '../../utils/toolsWorkerClient';

const MAX_RENDERED_DIFF_LINES = 500;

export const DiffTool: React.FC = () => {
  const [originalText, setOriginalText] = useState('');
  const [updatedText, setUpdatedText] = useState('');
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [hasCompared, setHasCompared] = useState(false);
  const [showAllLines, setShowAllLines] = useState(false);
  const [diff, setDiff] = useState<{
    lines: DiffLineItem[];
    added: number;
    removed: number;
    error?: string;
  } | null>(null);

  const deferredA = useDeferredValue(originalText);
  const deferredB = useDeferredValue(updatedText);

  useEffect(() => {
    if (!hasCompared) return;
    let cancelled = false;
    void runLineDiffSmart(deferredA, deferredB, ignoreWhitespace).then((res) => {
      if (!cancelled) {
        setDiff(res);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [hasCompared, deferredA, deferredB, ignoreWhitespace]);

  const visibleLines =
    diff && !showAllLines && diff.lines.length > MAX_RENDERED_DIFF_LINES
      ? diff.lines.slice(0, MAX_RENDERED_DIFF_LINES)
      : diff?.lines || [];

  return (
    <div className="clay-card p-4 sm:p-6 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-bold font-ios text-slate-600 block">النص الأصلي</label>
          <textarea
            value={originalText}
            onChange={(e) => {
              setOriginalText(e.target.value);
              setHasCompared(true);
            }}
            placeholder="الصق النص أو الكود القديم..."
            dir="ltr"
            spellCheck={false}
            rows={6}
            className="w-full p-3.5 rounded-2xl clay-inset font-mono text-xs sm:text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400 resize-y"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold font-ios text-slate-600 block">النص الجديد</label>
          <textarea
            value={updatedText}
            onChange={(e) => {
              setUpdatedText(e.target.value);
              setHasCompared(true);
            }}
            placeholder="الصق النص أو الكود المعدّل..."
            dir="ltr"
            spellCheck={false}
            rows={6}
            className="w-full p-3.5 rounded-2xl clay-inset font-mono text-xs sm:text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400 resize-y"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => setHasCompared(true)}
          className="min-h-[44px] flex-1 clay-apple-blue rounded-2xl px-5 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <GitCompare className="w-4 h-4" />
          <span>مقارنة النصوص</span>
        </button>

        <label className="min-h-[44px] px-4 rounded-2xl clay-btn text-xs sm:text-sm font-bold font-ios text-slate-700 inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={ignoreWhitespace}
            onChange={(e) => {
              setIgnoreWhitespace(e.target.checked);
              setHasCompared(true);
            }}
            className="accent-indigo-600 w-4 h-4"
          />
          <span>تجاهل المسافات الزائدة</span>
        </label>
      </div>

      {diff && (
        <div className="space-y-2.5">
          {diff.error ? (
            <div className="bg-rose-50 text-rose-700 px-3.5 py-2.5 rounded-xl text-xs font-bold font-ios">
              {diff.error}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold font-ios">
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">
                  +{diff.added} سطر مضاف
                </span>
                <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-800">
                  −{diff.removed} سطر محذوف
                </span>
                {diff.added === 0 && diff.removed === 0 && (
                  <span className="px-3 py-1 rounded-full clay-inset text-slate-700">
                    النصّان متطابقان تمامًا
                  </span>
                )}
              </div>

              <div
                dir="ltr"
                className="clay-inset p-3 rounded-2xl font-mono text-xs overflow-auto max-h-80 space-y-0.5 text-left"
              >
                {visibleLines.map((line, idx) => (
                  <div
                    key={idx}
                    className={`px-2 py-0.5 rounded whitespace-pre-wrap break-all ${
                      line.kind === '+'
                        ? 'bg-emerald-500/15 text-emerald-950'
                        : line.kind === '-'
                        ? 'bg-rose-500/15 text-rose-950'
                        : 'text-slate-700'
                    }`}
                  >
                    <span className="inline-block w-5 font-bold select-none opacity-75">
                      {line.kind === '=' ? ' ' : line.kind}
                    </span>
                    {line.text || ' '}
                  </div>
                ))}
              </div>

              {!showAllLines && diff.lines.length > MAX_RENDERED_DIFF_LINES && (
                <button
                  type="button"
                  onClick={() => setShowAllLines(true)}
                  className="w-full min-h-[38px] clay-btn rounded-xl text-xs font-black font-ios text-indigo-700 cursor-pointer"
                >
                  عرض جميع الأسطر ({diff.lines.length} سطر)
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
