import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Check,
  Code,
  Copy,
  Download,
  FileText,
  Layers,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { AcademicGrade, Chapter, SectionType } from '../types';
import {
  buildChapterStudySheetData,
  buildStudySheetHtml,
  buildStudySheetMarkdown,
  getTrackReferenceCards,
  getVisibleReviewQuestionCount,
  hasSharedArabicCurriculum,
} from '../utils/sharedCurriculumView';
import type { IdrisContextPayload } from './IdrisTutorModal';

interface CurriculumResourcesPanelProps {
  isOpen: boolean;
  onClose: () => void;
  chapters: Chapter[];
  currentChapter: Chapter | undefined;
  currentChapterIdx: number;
  academicGrade: AcademicGrade;
  activeSection: SectionType;
  onSelectChapter: (idx: number) => void;
  onAskIdris?: (ctx: IdrisContextPayload) => void;
}

type ResourceTab = 'active_sheet' | 'syllabus_index' | 'quick_reference';

function copyTextFallback(text: string): void {
  const manualCopy = () => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch {
      // Ignore if blocked
    }
  };
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(text).catch(manualCopy);
  } else {
    manualCopy();
  }
}

function triggerBlobDownload(filename: string, content: string, mimeType: string): void {
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // Ignore blocked downloads
  }
}

export const CurriculumResourcesPanel: React.FC<CurriculumResourcesPanelProps> = ({
  isOpen,
  onClose,
  chapters,
  currentChapter,
  currentChapterIdx,
  academicGrade,
  activeSection,
  onSelectChapter,
  onAskIdris,
}) => {
  const [activeTab, setActiveTab] = useState<ResourceTab>('active_sheet');
  const [syllabusQuery, setSyllabusQuery] = useState('');
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);

  const studySheet = useMemo(() => {
    if (!currentChapter) return null;
    return buildChapterStudySheetData({
      ch: currentChapter,
      grade: academicGrade,
      section: activeSection,
      chapterIdx: currentChapterIdx,
    });
  }, [currentChapter, academicGrade, activeSection, currentChapterIdx]);

  const referenceCards = useMemo(
    () => getTrackReferenceCards(activeSection, academicGrade),
    [activeSection, academicGrade]
  );

  const filteredSyllabus = useMemo(() => {
    const q = syllabusQuery.trim().toLowerCase();
    return chapters
      .map((ch, idx) => ({ ch, idx }))
      .filter(({ ch }) => {
        if (!q) return true;
        const unitLabel = activeSection === 'js' ? `المستوى ${ch.num}` : `الفصل ${ch.num}`;
        const lessonsText = (ch.lessons || []).map((l) => l.title).join(' ');
        const hay = `${unitLabel} ${ch.num} ${ch.title || ''} ${lessonsText}`.toLowerCase();
        return hay.includes(q);
      });
  }, [chapters, syllabusQuery, activeSection]);

  if (!isOpen) return null;

  const unitWord = activeSection === 'js' ? 'المستوى' : 'الفصل';
  const gradeLabel = academicGrade === 'bac1' ? 'أولى بكالوريا' : 'تانية بكالوريا';
  const subjectLabel =
    activeSection === 'js'
      ? 'Java (QUREO)'
      : activeSection === 'py'
      ? 'Python (QUREO)'
      : 'الثقافة المالية';

  const handleCopySheet = () => {
    if (!studySheet) return;
    copyTextFallback(buildStudySheetMarkdown(studySheet));
    setCopiedMarkdown(true);
    window.setTimeout(() => setCopiedMarkdown(false), 1600);
  };

  const handleDownloadHtml = () => {
    if (!studySheet) return;
    const html = buildStudySheetHtml(studySheet);
    triggerBlobDownload(
      `crovo-${academicGrade}-${activeSection}-level-${studySheet.chapterNum}.html`,
      html,
      'text/html;charset=utf-8'
    );
  };

  const handleDownloadMarkdown = () => {
    if (!studySheet) return;
    const md = buildStudySheetMarkdown(studySheet);
    triggerBlobDownload(
      `crovo-${academicGrade}-${activeSection}-level-${studySheet.chapterNum}.md`,
      md,
      'text/markdown;charset=utf-8'
    );
  };

  return (
    <div
      data-testid="curriculum-resources-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/45"
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-3xl bg-[#EEF2F7] rounded-t-3xl sm:rounded-3xl clay-card border border-white/90 flex flex-col h-[90dvh] sm:h-auto sm:max-h-[88vh] overflow-hidden animate-modal-pop">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#F1F5FA] border-b border-white/85 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl clay-inset flex items-center justify-center text-indigo-600 shrink-0">
              <BookMarked className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black font-ios text-slate-900 truncate">
                الكتب والمذكرات الدراسية
              </h3>
              <p className="text-[11px] text-slate-600 font-ios truncate">
                {gradeLabel} · {subjectLabel} ({chapters.length} {unitWord})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الكتب والمذكرات"
            className="p-2 rounded-xl clay-btn text-slate-500 hover:text-rose-600 cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Navigation Pill Track */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#E9EFF7] border-b border-white/80 shrink-0">
          <div className="clay-pill-track grid grid-cols-3 gap-1 p-1">
            <button
              type="button"
              data-testid="resources-tab-sheet"
              onClick={() => setActiveTab('active_sheet')}
              className={`py-2 px-2 rounded-full text-[11px] sm:text-xs font-bold font-ios transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'active_sheet' ? 'clay-pill-active' : 'text-slate-600 hover:text-indigo-600'
              }`}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">مذكرة {unitWord} {currentChapter?.num || 1}</span>
            </button>

            <button
              type="button"
              data-testid="resources-tab-syllabus"
              onClick={() => setActiveTab('syllabus_index')}
              className={`py-2 px-2 rounded-full text-[11px] sm:text-xs font-bold font-ios transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'syllabus_index' ? 'clay-pill-active' : 'text-slate-600 hover:text-indigo-600'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">فهرس المنهج ({chapters.length})</span>
            </button>

            <button
              type="button"
              data-testid="resources-tab-reference"
              onClick={() => setActiveTab('quick_reference')}
              className={`py-2 px-2 rounded-full text-[11px] sm:text-xs font-bold font-ios transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'quick_reference' ? 'clay-pill-active' : 'text-slate-600 hover:text-indigo-600'
              }`}
            >
              <Code className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">ملخص القواعد</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {activeTab === 'active_sheet' && studySheet && (
            <div className="space-y-4">
              {/* Export / Copy Actions */}
              <div className="clay-card p-3.5 sm:p-4 border border-white/85 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="text-sm font-black font-ios text-slate-900 truncate">
                    {studySheet.chapterTitle}
                  </h4>
                  <p className="text-[11px] text-slate-600 font-ios mt-0.5">
                    {studySheet.lessons.length > 0
                      ? `${studySheet.lessons.length} دروس · ${studySheet.reviewItems.length} أسئلة مراجعة`
                      : `${studySheet.reviewItems.length} أسئلة وإجابات نموذجية`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopySheet}
                    className="clay-btn px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-indigo-700 font-ios flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedMarkdown ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-600">تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ الملخص</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadHtml}
                    className="clay-apple-blue px-3.5 py-2 rounded-xl text-xs font-bold text-white font-ios flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>حفظ مذكرة قابلة للطباعة</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadMarkdown}
                    className="clay-purple-soft px-3 py-2 rounded-xl text-xs font-bold font-ios flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Markdown</span>
                  </button>
                </div>
              </div>

              {/* Lessons Summary */}
              {studySheet.lessons.length > 0 && (
                <div className="space-y-2.5">
                  <h5 className="text-xs sm:text-sm font-black font-decorative text-slate-800 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-indigo-600" />
                    <span>دروس وشروحات {unitWord} {studySheet.chapterNum}</span>
                  </h5>
                  {studySheet.lessons.map((lesson) => (
                    <div
                      key={lesson.order}
                      className="clay-card p-3.5 border border-white/85 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black font-ios text-indigo-700">
                          {lesson.order}. {lesson.title}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          {lesson.exercises.length} تمرين
                        </span>
                      </div>
                      <div className="space-y-2">
                        {lesson.exercises.map((ex, idx) => (
                          <div key={`${lesson.order}-${idx}`} className="clay-inset p-2.5 rounded-xl space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-slate-800 font-ios">
                                {ex.title}
                              </span>
                              {onAskIdris && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onAskIdris({
                                      grade: gradeLabel,
                                      subject: subjectLabel,
                                      levelNumber: studySheet.chapterNum,
                                      levelName: currentChapter?.title,
                                      lessonTitle: lesson.title,
                                      questionText: ex.prompt || ex.title,
                                      correctAnswer: ex.answer,
                                      codeSnippet: ex.code ? ex.answer : undefined,
                                      explanation: ex.explanation,
                                    });
                                  }}
                                  className="text-[10px] font-bold text-indigo-700 hover:underline font-ios cursor-pointer"
                                >
                                  اسأل إدريس
                                </button>
                              )}
                            </div>
                            {ex.prompt && (
                              <p className="text-[11px] text-slate-600 font-ios whitespace-pre-line">
                                {ex.prompt}
                              </p>
                            )}
                            {ex.answer &&
                              (ex.code ? (
                                <pre
                                  dir="ltr"
                                  className="text-[11px] font-['JetBrains_Mono'] bg-white/80 p-2 rounded-lg text-indigo-800 whitespace-pre-wrap break-words text-left"
                                >
                                  {ex.answer}
                                </pre>
                              ) : (
                                <p className="text-[11px] font-bold text-slate-800 font-ios">
                                  {ex.answer}
                                </p>
                              ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Review / Answers Summary */}
              <div className="space-y-2.5">
                <h5 className="text-xs sm:text-sm font-black font-decorative text-slate-800 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>{studySheet.reviewTitle}</span>
                </h5>
                <div className="space-y-2">
                  {studySheet.reviewItems.map((item) => (
                    <div key={item.order} className="clay-card p-3.5 border border-white/85 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 font-ios">
                          {item.order}. {item.label}
                        </span>
                        {onAskIdris && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onAskIdris({
                                grade: gradeLabel,
                                subject: subjectLabel,
                                levelNumber: studySheet.chapterNum,
                                levelName: currentChapter?.title,
                                lessonTitle: studySheet.reviewTitle,
                                questionText: item.prompt,
                                correctAnswer: item.answer,
                                codeSnippet: item.isCode ? item.answer : undefined,
                                explanation: item.explanation,
                              });
                            }}
                            className="text-[10px] font-bold text-indigo-700 hover:underline font-ios cursor-pointer shrink-0"
                          >
                            اسأل إدريس
                          </button>
                        )}
                      </div>
                      {item.prompt && item.prompt !== item.label && (
                        <p className="text-[11px] text-slate-600 font-ios whitespace-pre-line">
                          {item.prompt}
                        </p>
                      )}
                      {item.isCode ? (
                        <pre
                          dir="ltr"
                          className="clay-inset p-2.5 rounded-xl text-[11px] font-['JetBrains_Mono'] text-indigo-800 whitespace-pre-wrap break-words text-left"
                        >
                          {item.answer}
                        </pre>
                      ) : (
                        <div className="clay-inset p-2.5 rounded-xl text-xs font-bold text-slate-800 font-ios whitespace-pre-line">
                          {item.answer}
                        </div>
                      )}
                      {item.explanation && (
                        <p className="text-[11px] text-amber-900 bg-amber-50/80 border border-amber-200/70 rounded-xl p-2 font-ios">
                          {item.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'syllabus_index' && (
            <div className="space-y-3">
              <div className="relative">
                <input
                  type="text"
                  value={syllabusQuery}
                  onChange={(e) => setSyllabusQuery(e.target.value)}
                  placeholder={`ابحث في فهرس ${subjectLabel} باسم ${unitWord} أو الدرس...`}
                  className="w-full pr-9 pl-4 py-2.5 rounded-full clay-inset text-xs font-ios text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
                <Search className="w-3.5 h-3.5 absolute right-3.5 top-1/2 -translate-y-1/2 text-indigo-400 pointer-events-none" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredSyllabus.map(({ ch, idx }) => {
                  const isActive = idx === currentChapterIdx;
                  const reviewCount = getVisibleReviewQuestionCount(ch, activeSection);
                  const shared = hasSharedArabicCurriculum(ch, activeSection);
                  return (
                    <button
                      key={`${ch.num}-${idx}`}
                      type="button"
                      onClick={() => {
                        onSelectChapter(idx);
                        onClose();
                      }}
                      className={`p-3.5 rounded-2xl text-right flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        isActive ? 'clay-purple-soft' : 'clay-card border border-white/85 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-xl clay-inset text-indigo-700 font-mono text-xs font-black flex items-center justify-center shrink-0">
                          {ch.num}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 font-ios truncate">
                            {ch.title || `${unitWord} ${ch.num}`}
                          </div>
                          <div className="text-[10px] text-slate-500 font-ios">
                            {shared && ch.lessons?.length
                              ? `${ch.lessons.length} دروس · ${reviewCount} أسئلة`
                              : `${reviewCount} أسئلة معتمدة`}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-indigo-600 font-ios shrink-0">
                        فتح
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'quick_reference' && (
            <div className="space-y-3">
              <div className="clay-inset p-3 rounded-2xl text-xs text-slate-700 font-ios leading-relaxed">
                ملخص سريع لأهم المفاهيم والأوامر في مسار <strong>{subjectLabel}</strong> ({gradeLabel})، ويمكنك الانتقال للمستوى أو سؤال إدريس عن أي قاعدة.
              </div>

              {referenceCards.map((card) => {
                const targetIdx = chapters.findIndex((c) => c.num === card.suggestedLevelNum);
                return (
                  <div key={card.id} className="clay-card p-4 border border-white/85 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs sm:text-sm font-black font-ios text-slate-900">
                        {card.title}
                      </h4>
                      <div className="flex items-center gap-2">
                        {targetIdx >= 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectChapter(targetIdx);
                              onClose();
                            }}
                            className="clay-btn px-2.5 py-1 rounded-xl text-[11px] font-bold text-indigo-700 font-ios cursor-pointer"
                          >
                            اذهب إلى {unitWord} {card.suggestedLevelNum}
                          </button>
                        )}
                        {onAskIdris && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onAskIdris({
                                grade: gradeLabel,
                                subject: subjectLabel,
                                levelNumber: card.suggestedLevelNum,
                                lessonTitle: card.title,
                                codeSnippet: card.syntax,
                                explanation: card.summary,
                              });
                            }}
                            className="clay-purple-soft px-2.5 py-1 rounded-xl text-[11px] font-bold font-ios cursor-pointer"
                          >
                            اسأل إدريس
                          </button>
                        )}
                      </div>
                    </div>

                    {card.syntax && (
                      <pre
                        dir="ltr"
                        className="clay-inset p-3 rounded-xl text-xs font-['JetBrains_Mono'] text-indigo-800 whitespace-pre-wrap break-words text-left"
                      >
                        {card.syntax}
                      </pre>
                    )}

                    <p className="text-xs text-slate-700 font-ios leading-relaxed">
                      {card.summary}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
