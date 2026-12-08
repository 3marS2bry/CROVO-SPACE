import React, { useState } from 'react';
import { BookOpen, Check, Copy, Info, Sparkles } from 'lucide-react';
import { CurriculumExercise, CurriculumItemKind } from '../types';
import { getItemKindMeta } from '../utils/sharedCurriculumView';
import type { IdrisContextPayload } from './IdrisTutorModal';
import { AiStickerBadge, IdrisAvatar } from './IdrisBrandMark';

interface CurriculumExerciseCardProps {
  exercise: CurriculumExercise;
  displayOrder: number;
  grade?: string;
  subject?: string;
  levelNumber?: number;
  levelName?: string;
  lessonTitle?: string;
  isExtraReference?: boolean;
  testId?: string;
  onAskIdris?: (ctx: IdrisContextPayload) => void;
}

const CurriculumExerciseCardComponent: React.FC<CurriculumExerciseCardProps> = ({
  exercise,
  displayOrder,
  grade,
  subject,
  levelNumber,
  levelName,
  lessonTitle,
  isExtraReference = false,
  testId,
  onAskIdris,
}) => {
  const [copied, setCopied] = useState(false);

  const kind: CurriculumItemKind = exercise.kind || 'lesson';
  const kindMeta = getItemKindMeta(kind);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    const textToCopy = exercise.answer || exercise.prompt;
    if (!textToCopy) return;

    const fallbackCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = textToCopy;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        // Ignore if blocked completely
      }
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(textToCopy).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }

    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const isHtml = exercise.answer.includes('<') && exercise.answer.includes('>');
  const isCss = exercise.answer.includes('{') && exercise.answer.includes('color:');
  const langTag = exercise.code ? (isHtml ? 'HTML' : isCss ? 'CSS' : 'CODE') : 'TEXT';

  const headerText = exercise.prompt
    ? exercise.prompt.split('\n')[0].trim()
    : exercise.title;

  return (
    <div
      data-testid={testId}
      className="clay-card p-3.5 sm:p-4 text-right border border-white/85 space-y-2.5"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-xl clay-inset text-indigo-700 flex items-center justify-center text-xs font-bold font-mono shrink-0 mt-0.5 sm:mt-0">
            {displayOrder}
          </div>

          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`text-[10px] font-bold font-decorative px-2 py-0.5 rounded-lg ${kindMeta.badgeClass}`}>
                {kindMeta.label}
              </span>
              {isExtraReference && (
                <span className="text-[10px] font-bold font-decorative px-2 py-0.5 rounded-lg bg-emerald-100/90 text-emerald-700 border border-emerald-200/80">
                  مرجعي من المنهج
                </span>
              )}
              <span className="text-[10px] font-bold text-slate-500 font-ios">
                {exercise.title}
              </span>
              {lessonTitle && (
                <span className="text-[10px] text-indigo-600 font-semibold font-ios truncate max-w-[220px]">
                  · {lessonTitle}
                </span>
              )}
            </div>

            <h4 className="text-xs sm:text-sm font-bold font-ios text-slate-800 leading-snug line-clamp-2">
              {headerText}
            </h4>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 pt-1.5 sm:pt-0 border-t border-slate-200/50 sm:border-0 shrink-0">
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg clay-inset text-indigo-600">
            {langTag}
          </span>

          <div className="flex items-center gap-2">
            {onAskIdris && (
              <button
                type="button"
                data-testid={testId ? `${testId}-ask-idris` : undefined}
                onClick={(e) => {
                  e.stopPropagation();
                  onAskIdris({
                    grade,
                    subject,
                    levelNumber,
                    levelName,
                    lessonTitle: lessonTitle || exercise.title,
                    questionText: exercise.prompt || exercise.title,
                    correctAnswer: exercise.answer,
                    codeSnippet: exercise.code ? exercise.answer : undefined,
                    explanation: exercise.explanation,
                  });
                }}
                className="clay-purple-soft relative overflow-visible flex items-center gap-1.5 pl-3 pr-2.5 py-1.5 rounded-xl text-xs font-bold font-ios cursor-pointer whitespace-nowrap min-h-[34px]"
                title="اسأل إدريس عن هذا التمرين"
              >
                <IdrisAvatar size="xs" />
                <span>اسأل إدريس</span>
                <AiStickerBadge size="xs" className="absolute -top-2 -left-2" />
              </button>
            )}

            {exercise.answer && (
              <button
                type="button"
                onClick={handleCopy}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors shadow-sm font-ios ${
                  copied ? 'bg-indigo-600 text-white' : 'clay-apple-blue text-white'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ الحل</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Full Prompt Text */}
      {exercise.prompt && (
        <div className="clay-inset p-2.5 sm:p-3 rounded-xl space-y-1">
          <div className="text-[10px] font-bold font-decorative text-slate-500 flex items-center gap-1">
            <BookOpen className="w-3 h-3 text-indigo-500" />
            <span>نص التمرين:</span>
          </div>
          <p className="text-xs text-slate-700 font-ios leading-relaxed whitespace-pre-line">
            {exercise.prompt}
          </p>
        </div>
      )}

      {/* Answer / Code Box */}
      {exercise.answer && (
        <div className="space-y-1">
          <div className="text-[10px] font-bold font-decorative text-slate-500 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-500" />
            <span>الإجابة / الكود الصحيح:</span>
          </div>
          <div
            onClick={handleCopy}
            title="انقر لنسخ الإجابة"
            className="cursor-pointer clay-green-answer p-3 overflow-hidden"
          >
            {exercise.code ? (
              <pre
                className="font-['JetBrains_Mono'] text-xs sm:text-[13px] leading-relaxed text-indigo-700 whitespace-pre-wrap break-all overflow-x-auto text-left"
                dir="ltr"
              >
                {exercise.answer}
              </pre>
            ) : (
              <p className="text-xs sm:text-sm font-medium text-slate-800 leading-relaxed font-ios whitespace-pre-line">
                {exercise.answer}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Explanation / Note */}
      {exercise.explanation && (
        <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/70 text-right space-y-1">
          <div className="text-[10px] font-bold font-decorative text-amber-800 flex items-center gap-1">
            <Info className="w-3 h-3 text-amber-600 shrink-0" />
            <span>شرح وتوضيح:</span>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-700 font-ios leading-relaxed whitespace-pre-line">
            {exercise.explanation}
          </p>
        </div>
      )}
    </div>
  );
};

export const CurriculumExerciseCard = React.memo(CurriculumExerciseCardComponent);
