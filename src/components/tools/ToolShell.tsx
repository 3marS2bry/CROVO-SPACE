import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Lock } from 'lucide-react';
import type { StudentToolMeta } from './toolTypes';
import { ToolIcon } from './toolIcons';

export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function useCopyState() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const triggerCopy = useCallback(async (text: string, key = 'default') => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopiedKey(null), 1300);
    }
    return ok;
  }, []);

  return { copiedKey, triggerCopy };
}

interface ToolShellProps {
  meta: StudentToolMeta;
  onBack: () => void;
  compactWidth?: boolean;
  children: React.ReactNode;
}

export const ToolShell: React.FC<ToolShellProps> = ({
  meta,
  onBack,
  compactWidth = false,
  children,
}) => {
  return (
    <section
      data-testid={`student-tool-workspace-${meta.id}`}
      className={`mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-24 space-y-3.5 ${
        compactWidth ? 'max-w-xl' : 'max-w-4xl'
      }`}
      dir="rtl"
    >
      {/* Top Action & Back Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          data-testid="tool-back-to-hub-btn"
          onClick={onBack}
          className="clay-btn px-3.5 py-2 min-h-[40px] rounded-full text-xs sm:text-sm font-black font-ios text-indigo-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4 shrink-0" />
          <span>كل الأدوات</span>
        </button>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full clay-inset text-[11px] font-bold font-ios text-emerald-700">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>معالجة محلية على جهازك 100%</span>
        </div>
      </div>

      {/* Compact Tool Header Card */}
      <div className="clay-card ambient-ice px-4 py-3.5 sm:px-5 sm:py-4 border border-white/90 flex items-center gap-3 sm:gap-4 text-right">
        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl clay-apple-blue flex items-center justify-center shrink-0 shadow-xs">
          <ToolIcon id={meta.id} className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg sm:text-xl font-bold font-decorative text-slate-900 leading-snug">
            {meta.name}
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-600 font-ios font-medium mt-0.5 leading-relaxed">
            {meta.description}
          </p>
        </div>
      </div>

      {/* Tool Body */}
      <div>{children}</div>

      {/* Privacy & Attribution Footer */}
      <div className="clay-inset px-3.5 py-2.5 rounded-2xl text-center text-[11px] sm:text-xs font-ios text-slate-600 flex flex-wrap items-center justify-center gap-1.5">
        <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>كل المعالجة تتم محليًا داخل متصفحك، ولا يُرفع أي ملف أو نص إلى أي خادم.</span>
        </span>
        {meta.usesPdfEngine && (
          <span className="text-slate-500">
            · محرك PDF يعمل محليًا عبر (pdf-lib / PDF.js).
          </span>
        )}
      </div>
    </section>
  );
};
