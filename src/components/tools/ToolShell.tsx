import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Info,
  Lock,
  Plus,
  X,
} from 'lucide-react';
import type { StudentToolMeta, ToolId } from './toolTypes';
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

const PDF_QUICK_LINKS: Array<{ id: ToolId; label: string }> = [
  { id: 'pdf-editor', label: 'محرر PDF' },
  { id: 'pdf-merge', label: 'دمج PDF' },
  { id: 'pdf-split', label: 'تقسيم PDF' },
  { id: 'pdf-compress', label: 'ضغط PDF' },
  { id: 'image-to-pdf', label: 'صور إلى PDF' },
  { id: 'image-compress', label: 'ضغط الصور' },
];

export const ToolDropzone: React.FC<{
  accept: string;
  multiple?: boolean;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  compact?: boolean;
  onFiles: (files: FileList | null) => void;
}> = ({ accept, multiple = false, title, subtitle, icon, disabled = false, compact = false, onFiles }) => {
  const [isDragging, setIsDragging] = useState(false);

  return (
    <label
      onDragOver={(e) => {
        if (disabled) return;
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragEnter={(e) => {
        if (disabled) return;
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (!disabled) onFiles(e.dataTransfer.files);
      }}
      className={`flex flex-col items-center justify-center gap-2 ${
        compact ? 'min-h-[112px] p-4' : 'min-h-[145px] p-5'
      } rounded-3xl clay-inset text-center transition ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:ring-2 hover:ring-indigo-400/50'
      } ${isDragging ? 'ring-2 ring-indigo-500 bg-indigo-50/40' : ''}`}
    >
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          onFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <div className="w-11 h-11 rounded-2xl clay-purple-soft flex items-center justify-center shrink-0">
        {icon || <Plus className="w-5 h-5" />}
      </div>
      <div className="text-sm font-black font-ios text-slate-900 leading-snug">{title}</div>
      {subtitle && (
        <div className="text-xs font-ios text-slate-600 leading-relaxed max-w-md">{subtitle}</div>
      )}
    </label>
  );
};

export const ToolAlert: React.FC<{
  tone?: 'info' | 'error' | 'warning' | 'success';
  children: React.ReactNode;
  action?: React.ReactNode;
}> = ({ tone = 'info', children, action }) => {
  const styles = {
    info: 'bg-sky-50/85 border-sky-200 text-sky-900',
    error: 'bg-rose-50/90 border-rose-200 text-rose-800',
    warning: 'bg-amber-50/90 border-amber-200 text-amber-900',
    success: 'bg-emerald-50/90 border-emerald-200 text-emerald-800',
  }[tone];

  const IconComp = {
    info: Info,
    error: AlertCircle,
    warning: AlertTriangle,
    success: CheckCircle2,
  }[tone];

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`px-3.5 py-2.5 rounded-2xl border text-xs sm:text-sm font-bold font-ios flex flex-wrap items-center justify-between gap-2 ${styles}`}
    >
      <div className="flex items-start gap-2 min-w-0 flex-1">
        <IconComp className="w-4 h-4 shrink-0 mt-0.5" />
        <span className="leading-relaxed break-words">{children}</span>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};

export const ToolProgressBar: React.FC<{ value: number; label?: string }> = ({ value, label }) => {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="space-y-1.5" aria-live="polite">
      {label && (
        <div className="flex items-center justify-between text-xs font-bold font-ios text-slate-600">
          <span className="truncate">{label}</span>
          <span className="font-mono text-indigo-700 shrink-0">{pct}%</span>
        </div>
      )}
      <div className="h-2.5 rounded-full clay-inset overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#0A7AE8] to-[#4F46E5] transition-all duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export const ToolEmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description?: string;
}> = ({ icon, title, description }) => (
  <div className="clay-inset rounded-3xl p-6 text-center space-y-2">
    {icon && (
      <div className="w-11 h-11 rounded-2xl clay-purple-soft flex items-center justify-center mx-auto">
        {icon}
      </div>
    )}
    <div className="text-sm font-black font-ios text-slate-800">{title}</div>
    {description && <p className="text-xs font-ios text-slate-600 leading-relaxed">{description}</p>}
  </div>
);

export const ToolResultCard: React.FC<{
  title: string;
  subtitle?: string;
  openUrl?: string;
  downloadUrl: string;
  downloadFilename: string;
  downloadLabel?: string;
  children?: React.ReactNode;
}> = ({
  title,
  subtitle,
  openUrl,
  downloadUrl,
  downloadFilename,
  downloadLabel = 'تنزيل الملف',
  children,
}) => (
  <div className="clay-inset p-4 sm:p-5 rounded-3xl text-center space-y-3 border border-emerald-200/70">
    <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
      <CheckCircle2 className="w-6 h-6" />
    </div>
    <div>
      <h3 className="text-base font-black font-ios text-slate-900">{title}</h3>
      {subtitle && <p className="text-xs font-ios text-slate-600 mt-0.5">{subtitle}</p>}
    </div>
    {children}
    <div className="flex flex-col sm:flex-row flex-wrap gap-2 justify-center">
      {openUrl && (
        <a
          href={openUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 min-w-[130px] min-h-[44px] clay-apple-blue rounded-2xl px-4 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-1.5"
        >
          <ExternalLink className="w-4 h-4 shrink-0" />
          <span>فتح الملف</span>
        </a>
      )}
      <a
        href={downloadUrl}
        download={downloadFilename}
        className="flex-1 min-w-[130px] min-h-[44px] clay-btn rounded-2xl px-4 text-xs sm:text-sm font-black font-ios text-indigo-700 inline-flex items-center justify-center gap-1.5"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{downloadLabel}</span>
      </a>
    </div>
  </div>
);

export const ToolConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  description,
  confirmLabel = 'تأكيد',
  cancelLabel = 'إلغاء',
  danger = true,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="clay-card w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 bg-[#EEF2F7] animate-modal-pop pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] sm:pb-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                danger ? 'bg-rose-100 text-rose-600' : 'bg-indigo-100 text-indigo-700'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="text-base font-black font-ios text-slate-900">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full clay-btn flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm font-ios text-slate-600 leading-relaxed">{description}</p>

        <div className="flex flex-col-reverse sm:flex-row gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[44px] rounded-2xl clay-btn text-xs sm:text-sm font-black font-ios text-slate-700 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 min-h-[44px] rounded-2xl text-xs sm:text-sm font-black font-ios text-white cursor-pointer ${
              danger
                ? 'bg-gradient-to-br from-rose-500 to-rose-700 shadow-sm'
                : 'clay-apple-blue'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

interface ToolShellProps {
  meta: StudentToolMeta;
  onBack: () => void;
  onSelectTool?: (id: ToolId) => void;
  compactWidth?: boolean;
  children: React.ReactNode;
}

export const ToolShell: React.FC<ToolShellProps> = ({
  meta,
  onBack,
  onSelectTool,
  compactWidth = false,
  children,
}) => {
  const isPdfEditor = meta.id === 'pdf-editor';
  const maxWidthClass = isPdfEditor
    ? 'max-w-[1680px]'
    : compactWidth
    ? 'max-w-xl'
    : 'max-w-5xl';

  return (
    <section
      data-testid={`student-tool-workspace-${meta.id}`}
      className={`mx-auto w-full ${
        isPdfEditor ? 'px-1.5 sm:px-4' : 'px-2.5 sm:px-6'
      } pt-2.5 sm:pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] sm:pb-8 space-y-3 ${maxWidthClass}`}
      dir="rtl"
    >
      {/* Top Action & Back Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          data-testid="tool-back-to-hub-btn"
          onClick={onBack}
          className="clay-btn px-3.5 py-2 min-h-[44px] rounded-full text-xs sm:text-sm font-black font-ios text-indigo-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4 shrink-0" />
          <span>كل الأدوات</span>
        </button>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-full clay-inset text-[11px] font-bold font-ios text-emerald-700">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>معالجة محلية على جهازك 100%</span>
        </div>
      </div>

      {/* Quick PDF Suite Navigation */}
      {meta.category === 'pdf' && onSelectTool && (
        <div
          aria-label="أدوات PDF والملفات المرتبطة"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-0.5 px-0.5"
        >
          {PDF_QUICK_LINKS.map((item) => {
            const isCurrent = item.id === meta.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (!isCurrent) onSelectTool(item.id);
                }}
                aria-current={isCurrent ? 'page' : undefined}
                className={`shrink-0 min-h-[40px] px-3 py-1.5 rounded-full text-xs font-bold font-ios inline-flex items-center gap-1.5 transition cursor-pointer ${
                  isCurrent
                    ? 'clay-pill-active text-indigo-700 font-black'
                    : 'clay-btn text-slate-600 hover:text-indigo-700'
                }`}
              >
                <ToolIcon id={item.id} className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Tool Header Card */}
      <div
        className={`clay-card ambient-ice border border-white/90 flex items-center gap-3 sm:gap-4 text-right ${
          isPdfEditor ? 'px-4 py-3.5 sm:px-6 sm:py-4' : 'px-4 py-3.5 sm:px-5 sm:py-4'
        }`}
      >
        <div
          className={`${
            isPdfEditor ? 'w-12 h-12 sm:w-14 sm:h-14 rounded-2xl' : 'w-11 h-11 sm:w-12 sm:h-12 rounded-2xl'
          } clay-apple-blue flex items-center justify-center shrink-0 shadow-xs`}
        >
          <ToolIcon
            id={meta.id}
            className={`${isPdfEditor ? 'w-6 h-6 sm:w-7 sm:h-7' : 'w-5 h-5 sm:w-6 sm:h-6'} text-white`}
          />
        </div>
        <div className="min-w-0 flex-1">
          <h1
            className="text-lg sm:text-xl font-bold font-decorative text-slate-900 leading-snug"
          >
            {meta.name}
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-600 font-ios font-medium mt-0.5 leading-relaxed">
            {meta.description}
          </p>
        </div>
      </div>

      {/* Tool Body */}
      <div className="min-w-0">{children}</div>

      {/* Privacy & Attribution Footer */}
      <div className="clay-inset px-3.5 py-2.5 rounded-2xl text-center text-[11px] sm:text-xs font-ios text-slate-600 flex flex-wrap items-center justify-center gap-1.5">
        <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>كل المعالجة تتم محليًا داخل متصفحك، ولا يُرفع أي ملف أو نص إلى أي خادم.</span>
        </span>
        {meta.usesPdfEngine && (
          <span className="text-slate-500">· محرك PDF يعمل محليًا عبر (pdf-lib / PDF.js).</span>
        )}
      </div>
    </section>
  );
};
