import React, { useState } from 'react';
import { ArrowLeftRight, Check, Copy } from 'lucide-react';
import { EncodeMode, encodeDecodeTransform } from '../../utils/studentToolsLogic';
import { ToolAlert, useCopyState } from './ToolShell';

const MODES: Array<{ id: EncodeMode; label: string }> = [
  { id: 'b64', label: 'Base64' },
  { id: 'b64u', label: 'Base64URL' },
  { id: 'url', label: 'URL' },
  { id: 'html', label: 'HTML' },
  { id: 'hex', label: 'Hex' },
];

export const EncodeTool: React.FC = () => {
  const [mode, setMode] = useState<EncodeMode>('b64');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { copiedKey, triggerCopy } = useCopyState();

  const run = (direction: 'encode' | 'decode') => {
    try {
      const next = encodeDecodeTransform(input, mode, direction);
      setOutput(next);
      setError(null);
    } catch {
      setOutput('');
      setError('تعذر التحويل: المدخل غير صالح للنوع المختار.');
    }
  };

  return (
    <div className="clay-card p-3.5 sm:p-6 space-y-4">
      <div className="flex flex-wrap gap-1.5 sm:gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`min-h-[44px] px-3.5 sm:px-4 rounded-full text-xs sm:text-sm font-black font-mono cursor-pointer ${
              mode === m.id ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <div className="space-y-3 min-w-0">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="النص المراد ترميزه أو فك ترميزه..."
            dir="auto"
            rows={6}
            className="w-full p-3.5 sm:p-4 rounded-2xl clay-inset text-sm font-mono text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400 resize-y"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => run('encode')}
              className="flex-1 min-w-[120px] min-h-[44px] clay-apple-blue rounded-2xl px-3.5 text-xs sm:text-sm font-black font-ios text-white cursor-pointer"
            >
              ترميز (Encode)
            </button>
            <button
              type="button"
              onClick={() => run('decode')}
              className="flex-1 min-w-[120px] min-h-[44px] clay-purple-soft rounded-2xl px-3.5 text-xs sm:text-sm font-black font-ios cursor-pointer"
            >
              فك الترميز (Decode)
            </button>
            <button
              type="button"
              onClick={() => {
                setInput(output);
                setOutput('');
                setError(null);
              }}
              className="min-h-[44px] clay-btn rounded-2xl px-4 text-xs sm:text-sm font-bold font-ios text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>تبديل</span>
            </button>
          </div>
        </div>

        <div className="space-y-3 min-w-0">
          {error && <ToolAlert tone="error">{error}</ToolAlert>}
          <pre
            dir="ltr"
            className="clay-inset p-3.5 sm:p-4 rounded-2xl min-h-[128px] lg:min-h-[172px] text-xs sm:text-sm font-mono text-slate-900 whitespace-pre-wrap break-all"
          >
            {output || 'ستظهر النتيجة هنا...'}
          </pre>
          <button
            type="button"
            onClick={() => void triggerCopy(output, 'encode')}
            disabled={!output}
            className="w-full sm:w-auto min-h-[44px] clay-purple-soft rounded-2xl px-5 text-xs sm:text-sm font-black font-ios inline-flex items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer"
          >
            {copiedKey === 'encode' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copiedKey === 'encode' ? 'تم النسخ' : 'نسخ النتيجة'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
