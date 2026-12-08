import React, { useMemo, useState } from 'react';
import { Check, Copy, Eraser } from 'lucide-react';
import { inspectJwtToken } from '../../utils/studentToolsLogic';
import { useCopyState } from './ToolShell';

const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIyMDI2MDMxNSIsIm5hbWUiOiJDcm92byBTdHVkZW50Iiwicm9sZSI6InN0dWRlbnQiLCJpYXQiOjE3NTE2MjQwMDB9.crovo-local-preview-signature';

export const JwtTool: React.FC = () => {
  const [token, setToken] = useState('');
  const { copiedKey, triggerCopy } = useCopyState();

  const inspected = useMemo(() => inspectJwtToken(token), [token]);

  return (
    <div className="clay-card p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs sm:text-sm font-bold font-ios text-slate-700">
          رمز التوكن (JWT)
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setToken(SAMPLE_JWT)}
            className="min-h-[36px] px-3 rounded-full clay-btn text-[11px] font-bold font-ios text-indigo-700 cursor-pointer"
          >
            نموذج تجريبي
          </button>
          <button
            type="button"
            onClick={() => setToken('')}
            className="min-h-[36px] px-3 rounded-full clay-btn text-[11px] font-bold font-ios text-slate-600 inline-flex items-center gap-1 cursor-pointer"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>مسح</span>
          </button>
        </div>
      </div>

      <textarea
        value={token}
        onChange={(e) => setToken(e.target.value)}
        placeholder="eyJhbGciOi..."
        dir="ltr"
        spellCheck={false}
        rows={4}
        className="w-full p-4 rounded-2xl clay-inset font-mono text-xs sm:text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400 resize-y"
      />

      {inspected.statusMessage && (
        <div
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold font-ios ${
            inspected.statusKind === 'bad'
              ? 'bg-rose-50 text-rose-700 border border-rose-200'
              : inspected.statusKind === 'good'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'clay-inset text-slate-700'
          }`}
        >
          {inspected.statusMessage}
        </div>
      )}

      {(
        [
          ['header', 'Header', inspected.header],
          ['payload', 'Payload', inspected.payload],
          ['signature', 'Signature', inspected.signature],
        ] as const
      ).map(([key, label, value]) => (
        <div key={key} className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold font-mono text-slate-600">{label}</span>
            {value && (
              <button
                type="button"
                onClick={() => void triggerCopy(value, key)}
                className="text-xs font-bold font-ios text-indigo-600 inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === key ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === key ? 'تم النسخ' : 'نسخ'}</span>
              </button>
            )}
          </div>
          <pre
            dir="ltr"
            onClick={() => value && void triggerCopy(value, key)}
            className="clay-inset p-3.5 rounded-2xl font-mono text-xs text-slate-900 whitespace-pre-wrap break-all min-h-[46px] max-h-60 overflow-auto cursor-pointer"
          >
            {value || '—'}
          </pre>
        </div>
      ))}

      <p className="text-xs text-slate-500 font-ios">
        الفك هنا للقراءة والتحليل محليًا فقط؛ لا يتم التحقق من صحة التوقيع السري على الخادم.
      </p>
    </div>
  );
};
