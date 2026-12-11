import React, { useDeferredValue, useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { renderMarkdownToSafeHtml } from '../../utils/studentToolsLogic';
import { useCopyState } from './ToolShell';

type MdTab = 'edit' | 'preview' | 'split' | 'html';

const DEFAULT_MD = `# عنوان الدرس
اكتب **ملاحظاتك** بسهولة باستخدام *Markdown*:

- نقطة أولى
- نقطة ثانية مع \`كود برمجي\`

> تلميح مهم للمراجعة قبل الامتحان`;

const PREVIEW_PROSE_CLS =
  'clay-inset p-4 sm:p-5 rounded-2xl min-h-[260px] text-sm sm:text-base font-ios text-slate-800 space-y-3 overflow-x-auto [&_h1]:text-xl sm:[&_h1]:text-2xl [&_h1]:font-black [&_h2]:text-lg sm:[&_h2]:text-xl [&_h2]:font-black [&_h3]:text-base sm:[&_h3]:text-lg [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pr-5 [&_ol]:list-decimal [&_ol]:pr-5 [&_blockquote]:border-r-4 [&_blockquote]:border-indigo-500 [&_blockquote]:pr-3 [&_blockquote]:text-slate-600 [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:p-3 [&_pre]:rounded-xl [&_pre]:overflow-x-auto [&_code]:font-mono [&_code]:bg-indigo-100/80 [&_code]:text-indigo-800 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_pre_code]:bg-transparent [&_pre_code]:text-slate-100 [&_a]:text-indigo-600 [&_a]:underline [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-slate-300 [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:bg-slate-100 [&_td]:border [&_td]:border-slate-300 [&_td]:px-2.5 [&_td]:py-1.5';

export const MarkdownTool: React.FC = () => {
  const [source, setSource] = useState(DEFAULT_MD);
  const deferredSource = useDeferredValue(source);
  const [tab, setTab] = useState<MdTab>('edit');
  const { copiedKey, triggerCopy } = useCopyState();

  const html = useMemo(
    () => (tab === 'edit' ? '' : renderMarkdownToSafeHtml(deferredSource)),
    [tab, deferredSource]
  );

  return (
    <div className="clay-card p-3.5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['edit', 'كتابة', false],
              ['preview', 'معاينة', false],
              ['split', 'معاينة مزدوجة', true],
              ['html', 'HTML', false],
            ] as Array<[MdTab, string, boolean]>
          ).map(([id, label, desktopOnly]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`${
                desktopOnly ? 'hidden lg:inline-flex' : 'inline-flex'
              } items-center justify-center min-h-[44px] px-3.5 sm:px-4 rounded-full text-xs sm:text-sm font-black font-ios cursor-pointer ${
                tab === id ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void triggerCopy(html || renderMarkdownToSafeHtml(source), 'md-html')}
          className="min-h-[44px] px-4 rounded-full clay-purple-soft text-xs sm:text-sm font-black font-ios inline-flex items-center gap-1.5 cursor-pointer"
        >
          {copiedKey === 'md-html' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copiedKey === 'md-html' ? 'تم نسخ HTML' : 'نسخ HTML'}</span>
        </button>
      </div>

      {tab === 'edit' && (
        <textarea
          value={source}
          onChange={(e) => setSource(e.target.value)}
          rows={11}
          placeholder="اكتب Markdown هنا..."
          className="w-full p-3.5 sm:p-4 rounded-2xl clay-inset text-sm sm:text-base font-mono text-slate-800 outline-none focus:ring-2 focus:ring-indigo-400 resize-y"
        />
      )}

      {tab === 'preview' && (
        <div className={PREVIEW_PROSE_CLS} dangerouslySetInnerHTML={{ __html: html }} />
      )}

      {tab === 'split' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          <textarea
            value={source}
            onChange={(e) => setSource(e.target.value)}
            rows={14}
            placeholder="اكتب Markdown هنا..."
            className="w-full p-4 rounded-2xl clay-inset text-sm font-mono text-slate-800 outline-none focus:ring-2 focus:ring-indigo-400 resize-y"
          />
          <div className={PREVIEW_PROSE_CLS} dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      )}

      {tab === 'html' && (
        <pre
          dir="ltr"
          className="clay-inset p-4 rounded-2xl min-h-[260px] text-xs sm:text-sm font-mono text-slate-800 whitespace-pre-wrap break-words overflow-x-auto"
        >
          {html}
        </pre>
      )}
    </div>
  );
};
