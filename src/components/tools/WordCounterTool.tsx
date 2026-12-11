import React, { useDeferredValue, useMemo, useState } from 'react';
import { Check, Copy, Eraser } from 'lucide-react';
import { analyzeTextStats } from '../../utils/studentToolsLogic';
import { useCopyState } from './ToolShell';

export const WordCounterTool: React.FC = () => {
  const [text, setText] = useState('');
  const deferredText = useDeferredValue(text);
  const { copiedKey, triggerCopy } = useCopyState();
  const stats = useMemo(() => analyzeTextStats(deferredText), [deferredText]);

  const cards = [
    { label: 'كلمة', val: stats.words },
    { label: 'حرف', val: stats.chars },
    { label: 'بدون مسافات', val: stats.charsNoSpaces },
    { label: 'جملة', val: stats.sentences },
    { label: 'فقرة', val: stats.paragraphs },
    { label: 'دقيقة قراءة', val: stats.readingMinutes },
  ];

  return (
    <div className="clay-card p-3.5 sm:p-6 space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-4 items-start">
        <div className="space-y-3 min-w-0">
          <label className="block space-y-2">
            <span className="text-xs sm:text-sm font-black font-ios text-slate-700 block">
              اكتب أو الصق النص هنا
            </span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="ابدأ الكتابة أو الصق النص للعد الفوري..."
              rows={8}
              className="w-full p-3.5 sm:p-4 rounded-2xl clay-inset text-sm sm:text-base font-semibold font-ios text-slate-800 outline-none focus:ring-2 focus:ring-indigo-400 resize-y"
            />
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void triggerCopy(text, 'wc')}
              disabled={!text}
              className="flex-1 min-w-[130px] min-h-[44px] clay-purple-soft rounded-2xl px-4 text-xs sm:text-sm font-black font-ios inline-flex items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer"
            >
              {copiedKey === 'wc' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedKey === 'wc' ? 'تم النسخ' : 'نسخ النص'}</span>
            </button>
            <button
              type="button"
              onClick={() => setText('')}
              disabled={!text}
              className="min-h-[44px] clay-btn rounded-2xl px-4 text-xs sm:text-sm font-bold font-ios text-slate-700 inline-flex items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer"
            >
              <Eraser className="w-4 h-4" />
              <span>مسح</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5 min-w-0">
          {cards.map((item) => (
            <div key={item.label} className="clay-inset p-3 rounded-2xl text-center">
              <div className="text-xl sm:text-2xl font-black font-mono text-indigo-700 tabular-nums">
                {item.val}
              </div>
              <div className="text-[11px] sm:text-xs font-bold font-ios text-slate-600 mt-0.5">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
