import React, { useState } from 'react';
import { Check, Copy, Eraser } from 'lucide-react';
import { TextTransformMode, applyTextTransform } from '../../utils/studentToolsLogic';
import { useCopyState } from './ToolShell';

const CASE_ACTIONS: Array<{ mode: TextTransformMode; label: string }> = [
  { mode: 'camel', label: 'camelCase' },
  { mode: 'pascal', label: 'PascalCase' },
  { mode: 'snake', label: 'snake_case' },
  { mode: 'kebab', label: 'kebab-case' },
  { mode: 'const', label: 'CONSTANT' },
  { mode: 'upper', label: 'UPPER' },
  { mode: 'lower', label: 'lower' },
  { mode: 'title', label: 'Title' },
];

const LINE_ACTIONS: Array<{ mode: TextTransformMode; label: string }> = [
  { mode: 'sort', label: 'ترتيب أ-ي' },
  { mode: 'rsort', label: 'ترتيب عكسي' },
  { mode: 'uniq', label: 'حذف المكرر' },
  { mode: 'rev', label: 'عكس الأسطر' },
  { mode: 'trim', label: 'إزالة الفراغات' },
  { mode: 'num', label: 'ترقيم' },
  { mode: 'slug', label: 'Slug' },
];

export const TextTools: React.FC = () => {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const { copiedKey, triggerCopy } = useCopyState();

  const runTransform = (mode: TextTransformMode) => {
    setOutput(applyTextTransform(input, mode));
  };

  return (
    <div className="clay-card p-3.5 sm:p-6 space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <div className="space-y-3 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold font-ios text-slate-600">النص المدخل</span>
            {input && (
              <button
                type="button"
                onClick={() => {
                  setInput('');
                  setOutput('');
                }}
                className="min-h-[36px] px-3 rounded-full clay-btn text-[11px] font-bold font-ios text-slate-600 inline-flex items-center gap-1 cursor-pointer"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>مسح</span>
              </button>
            )}
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="النص أو الأسطر..."
            rows={7}
            className="w-full p-3.5 sm:p-4 rounded-2xl clay-inset text-sm sm:text-base font-ios text-slate-800 outline-none focus:ring-2 focus:ring-indigo-400 resize-y"
          />

          <div className="space-y-2">
            <div className="text-xs font-bold font-ios text-slate-500">تحويل الحروف:</div>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {CASE_ACTIONS.map((a) => (
                <button
                  key={a.mode}
                  type="button"
                  onClick={() => runTransform(a.mode)}
                  className="min-h-[44px] px-3 rounded-full clay-btn text-xs sm:text-sm font-bold font-mono text-slate-700 hover:text-indigo-700 cursor-pointer"
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold font-ios text-slate-500">معالجة الأسطر:</div>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {LINE_ACTIONS.map((a) => (
                <button
                  key={a.mode}
                  type="button"
                  onClick={() => runTransform(a.mode)}
                  className="min-h-[44px] px-3 rounded-full clay-btn text-xs sm:text-sm font-bold font-ios text-slate-700 hover:text-indigo-700 cursor-pointer"
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-2.5 min-w-0">
          <span className="text-xs font-bold font-ios text-slate-600 block">النتيجة</span>
          <pre
            dir="auto"
            className="clay-inset p-3.5 sm:p-4 rounded-2xl min-h-[150px] lg:min-h-[260px] text-xs sm:text-sm font-mono text-slate-800 whitespace-pre-wrap break-words overflow-x-auto"
          >
            {output || 'ستظهر النتيجة هنا...'}
          </pre>
          <button
            type="button"
            onClick={() => void triggerCopy(output, 'text-out')}
            disabled={!output}
            className="w-full sm:w-auto min-h-[44px] clay-purple-soft rounded-2xl px-5 text-xs sm:text-sm font-black font-ios inline-flex items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer"
          >
            {copiedKey === 'text-out' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copiedKey === 'text-out' ? 'تم النسخ' : 'نسخ النتيجة'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
