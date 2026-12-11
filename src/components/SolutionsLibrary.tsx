import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Flame,
  Layers,
  Search,
  X,
  Zap,
} from 'lucide-react';
import { WhatsAppIcon } from './SocialIcons';
import { Chapter, AcademicGrade, SectionType } from '../types';
import { QuestionCard } from './QuestionCard';
import { CurriculumExerciseCard } from './CurriculumExerciseCard';
import { CurriculumResourcesPanel } from './CurriculumResourcesPanel';
import type { IdrisContextPayload } from './IdrisTutorModal';
import { ChapterSidebar } from './ChapterSidebar';
import { CommentsSection } from './CommentsSection';
import { enrichSharedJavaChapters } from '../data/qureoJavaSharedAr';
import { getPublishedCurriculumStats } from '../utils/curriculumStats';
import { api, QuestionStatsResponse } from '../utils/api';
import {
  fetchQuestionStatsCloud,
  incrementQuestionCopyCloud,
} from '../utils/cloudStore';
import {
  getCachedQuestionStats,
  hasCompletedInitialBootstrap,
  setFastQuestionStats,
  subscribeFastStore,
} from '../utils/fastStore';
import {
  buildQuestionKey,
  filterAndSortLibraryQuestions,
  getLibrarySectionTotals,
} from '../utils/rules';
import {
  LibraryContentMode,
  buildChapterDeduplicatedLessons,
  buildOrderedReviewFeed,
  getItemKindMeta,
  getVisibleReviewQuestionCount,
  hasSharedArabicCurriculum,
  isChapterLegacyQsHidden,
  searchSharedJavaCatalog,
} from '../utils/sharedCurriculumView';
import { recordDailyActivity } from '../utils/streak';
import { useAuth } from '../context/AuthContext';

interface SolutionsLibraryProps {
  chapters: Chapter[];
  loadingChapters?: boolean;
  academicGrade: AcademicGrade;
  onSelectGrade: (grade: AcademicGrade) => void;
  activeSection: SectionType;
  onSelectSection: (sec: SectionType) => void;
  completedQuestions: Record<string, boolean>;
  onCompleteQuestion: (key: string) => void;
  onCopyTrigger?: () => void;
  onOpenToolDetails: () => void;
  onOpenSubscription: () => void;
  onAskIdris?: (ctx: IdrisContextPayload) => void;
  competitionMode?: boolean;
}

export const SolutionsLibrary: React.FC<SolutionsLibraryProps> = ({
  chapters,
  loadingChapters = false,
  academicGrade,
  onSelectGrade,
  activeSection,
  onSelectSection,
  completedQuestions,
  onCompleteQuestion,
  onCopyTrigger,
  onOpenToolDetails,
  onOpenSubscription,
  onAskIdris,
  competitionMode = false,
}) => {
  const { user } = useAuth();
  const [currentChapterIdx, setCurrentChapterIdx] = useState(0);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [questionSearch, setQuestionSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [searchAllChapters, setSearchAllChapters] = useState(false);
  const [contentMode, setContentMode] = useState<LibraryContentMode>('all');
  const [expandedLessons, setExpandedLessons] = useState<Record<number, boolean>>({});
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isQuickGridOpen, setIsQuickGridOpen] = useState(false);
  const [isResourcesOpen, setIsResourcesOpen] = useState(false);
  const [levelBtnBurst, setLevelBtnBurst] = useState(false);
  const lastLoggedLevelRef = useRef<string>('');
  const lastLoggedSearchRef = useRef<string>('');

  const publishedStats = useMemo(() => getPublishedCurriculumStats(), []);
  const gradeLabel = academicGrade === 'bac1' ? 'أولى بكالوريا' : 'تانية بكالوريا';
  const subjectLabel =
    activeSection === 'js'
      ? 'Java (QUREO)'
      : activeSection === 'py'
      ? 'Python (QUREO)'
      : 'الثقافة المالية';

  const resolvedChapters = useMemo(
    () => (activeSection === 'js' ? enrichSharedJavaChapters(chapters) : chapters),
    [chapters, activeSection]
  );

  // Debounce search input by 180ms for silky responsiveness across 600+ questions
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(questionSearch);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [questionSearch]);

  // Real DB stats (total copy counts per question + top copied questions)
  const [stats, setStats] = useState<QuestionStatsResponse>(
    () =>
      getCachedQuestionStats() || {
        totalCopies: 0,
        copyCounts: {},
        topQuestions: [],
      }
  );
  const statsRef = useRef<QuestionStatsResponse>(stats);

  const applyStats = useCallback((nextStats: QuestionStatsResponse) => {
    statsRef.current = nextStats;
    setStats(nextStats);
  }, []);

  const [isAdExpanded, setIsAdExpanded] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const statsData = await api.getQuestionStats().catch(() => fetchQuestionStatsCloud());
      if (statsData) {
        const prev = statsRef.current;
        const merged = { ...statsData.copyCounts };
        for (const [k, v] of Object.entries(prev.copyCounts)) {
          merged[k] = Math.max(Number(v || 0), Number(merged[k] || 0));
        }
        const finalTotal = Math.max(prev.totalCopies, statsData.totalCopies);
        const finalStats: QuestionStatsResponse = {
          ...statsData,
          totalCopies: finalTotal,
          copyCounts: merged,
        };
        applyStats(finalStats);
        setFastQuestionStats(finalStats);
      }
    } catch {
      // Keep previous stats safely
    }
  }, [applyStats]);

  useEffect(() => {
    const unsubFast = subscribeFastStore(() => {
      const cached = getCachedQuestionStats();
      if (cached && cached !== statsRef.current) {
        applyStats(cached);
      }
    });
    if (hasCompletedInitialBootstrap() && !getCachedQuestionStats()) {
      void loadStats();
    }
    return unsubFast;
  }, [applyStats, loadStats]);

  // Finite attention highlight on Choose Level button when entering or switching grade/section
  useEffect(() => {
    setLevelBtnBurst(true);
    const timer = window.setTimeout(() => {
      setLevelBtnBurst(false);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [academicGrade, activeSection]);

  const safeIdx = currentChapterIdx >= resolvedChapters.length ? 0 : currentChapterIdx;
  const currentChapter = resolvedChapters[safeIdx] || resolvedChapters[0];

  // Track real level view cleanly without duplicate spam
  useEffect(() => {
    if (!currentChapter) return;
    const key = `${academicGrade}:${activeSection}:${currentChapter.num}`;
    if (lastLoggedLevelRef.current !== key) {
      lastLoggedLevelRef.current = key;
      api.trackEvent({
        eventType: 'level_view',
        grade: academicGrade,
        section: activeSection,
        chapterNum: currentChapter.num,
      });
    }
  }, [academicGrade, activeSection, currentChapter]);

  const sectionTotals = useMemo(() => getLibrarySectionTotals(resolvedChapters), [resolvedChapters]);

  const isSharedLevel = useMemo(
    () => hasSharedArabicCurriculum(currentChapter, activeSection),
    [currentChapter, activeSection]
  );

  const lessonView = useMemo(() => {
    if (!currentChapter || !isSharedLevel) {
      return { lessons: [], totalExercises: 0 };
    }
    return buildChapterDeduplicatedLessons(currentChapter, debouncedSearch);
  }, [currentChapter, isSharedLevel, debouncedSearch]);

  const reviewFeed = useMemo(() => {
    if (!currentChapter || !isSharedLevel) {
      return null;
    }
    return buildOrderedReviewFeed({
      ch: currentChapter,
      grade: academicGrade,
      section: activeSection,
      chapterIdx: safeIdx,
      copyCounts: stats.copyCounts,
      completedQuestions,
      searchQuery: debouncedSearch,
    });
  }, [
    currentChapter,
    isSharedLevel,
    academicGrade,
    activeSection,
    safeIdx,
    stats.copyCounts,
    completedQuestions,
    debouncedSearch,
  ]);

  const rawQsLen = currentChapter ? currentChapter.qs.length : 0;
  const legacyHidden = isChapterLegacyQsHidden(currentChapter, activeSection);
  const totalQs = currentChapter ? getVisibleReviewQuestionCount(currentChapter, activeSection) : 0;
  let solvedCount = 0;
  if (currentChapter) {
    for (let q = 0; q < rawQsLen; q++) {
      if (completedQuestions[buildQuestionKey(academicGrade, activeSection, safeIdx, q)]) {
        solvedCount++;
      }
    }
  }
  const progressDenom = legacyHidden ? Math.max(totalQs, rawQsLen) : rawQsLen;
  const chapterProgress = progressDenom > 0 ? Math.min(100, Math.round((solvedCount / progressDenom) * 100)) : 0;

  const displayedQuestions = useMemo(
    () =>
      filterAndSortLibraryQuestions({
        chapters: resolvedChapters,
        grade: academicGrade,
        section: activeSection,
        activeChapterIdx: safeIdx,
        searchQuery: debouncedSearch,
        searchAllChapters,
        filterMode: 'all',
        sortMode: 'original',
        copyCounts: stats.copyCounts,
        completedQuestions,
      }),
    [
      resolvedChapters,
      academicGrade,
      activeSection,
      safeIdx,
      debouncedSearch,
      searchAllChapters,
      stats.copyCounts,
      completedQuestions,
    ]
  );

  const crossLevelJavaHits = useMemo(() => {
    if (!searchAllChapters || activeSection !== 'js' || !debouncedSearch.trim()) {
      return [];
    }
    return searchSharedJavaCatalog({
      chapters: resolvedChapters,
      searchQuery: debouncedSearch,
      limit: 50,
    });
  }, [searchAllChapters, activeSection, debouncedSearch, resolvedChapters]);

  const totalCrossSearchCount = displayedQuestions.length + crossLevelJavaHits.length;

  // Track real search term & zero-result analytics after debounce
  useEffect(() => {
    const clean = debouncedSearch.trim();
    if (clean.length < 2) return;
    const searchSig = `${academicGrade}:${activeSection}:${clean}:${totalCrossSearchCount}`;
    if (lastLoggedSearchRef.current === searchSig) return;
    lastLoggedSearchRef.current = searchSig;
    api.trackEvent({
      eventType: 'library_search',
      grade: academicGrade,
      section: activeSection,
      query: clean,
      resultsCount: totalCrossSearchCount,
    });
  }, [debouncedSearch, totalCrossSearchCount, academicGrade, activeSection]);

  const scrollToActiveChapter = () => {
    window.setTimeout(() => {
      const el = document.getElementById('questions-list-top');
      if (el) {
        const yOffset = -80;
        const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    }, 40);
  };

  const handleChapterNav = (newIdx: number) => {
    setCurrentChapterIdx(newIdx);
    setExpandedLessons({});
    setIsQuickGridOpen(false);
    scrollToActiveChapter();
  };

  const toggleLessonExpanded = (order: number) => {
    setExpandedLessons((prev) => ({
      ...prev,
      [order]: !prev[order],
    }));
  };

  const areAllLessonsExpanded =
    lessonView.lessons.length > 0 &&
    lessonView.lessons.every((l) => Boolean(expandedLessons[l.order]));

  const toggleExpandAllLessons = () => {
    if (areAllLessonsExpanded) {
      setExpandedLessons({});
      return;
    }
    const next: Record<number, boolean> = {};
    for (const l of lessonView.lessons) {
      next[l.order] = true;
    }
    setExpandedLessons(next);
  };

  const handleOpenLevelSelector = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsOpenMobile(true);
    } else {
      setIsQuickGridOpen((prev) => !prev);
    }
  };

  const handleCopyRecorded = useCallback(
    async (
      questionKey: string,
      questionTitle: string,
      chapterNum: number,
      qIndex: number
    ) => {
      const prev = statsRef.current;
      applyStats({
        ...prev,
        totalCopies: prev.totalCopies + 1,
        copyCounts: {
          ...prev.copyCounts,
          [questionKey]: (prev.copyCounts[questionKey] || 0) + 1,
        },
      });

      if (onCopyTrigger) {
        onCopyTrigger();
      }
      recordDailyActivity(user?.id);
      void api.trackEvent({
        eventType: 'question_open',
        grade: academicGrade,
        section: activeSection,
        chapterNum,
        query: questionTitle.slice(0, 60),
      });

      try {
        const saved = await api.recordQuestionCopy({
          questionKey,
          grade: academicGrade,
          section: activeSection,
          chapterNum,
          qIndex,
          questionTitle,
        });
        const current = statsRef.current;
        const confirmedStats: QuestionStatsResponse = {
          ...current,
          copyCounts: {
            ...current.copyCounts,
            [saved.questionKey]: Math.max(current.copyCounts[saved.questionKey] || 0, saved.copyCount),
          },
        };
        applyStats(confirmedStats);
        setFastQuestionStats(confirmedStats);
        void loadStats();
      } catch {
        void incrementQuestionCopyCloud({
          questionKey,
          grade: academicGrade,
          section: activeSection,
          chapterNum,
          qIndex,
          questionTitle,
        });
      }
    },
    [academicGrade, activeSection, applyStats, onCopyTrigger, loadStats, user?.id]
  );

  const handleJumpToPopularQuestion = (item: QuestionStatsResponse['topQuestions'][number]) => {
    if (item.grade !== academicGrade) {
      onSelectGrade(item.grade);
    }
    if (item.grade === 'bac2' && item.section !== activeSection) {
      onSelectSection(item.section);
    }
    setQuestionSearch('');
    setDebouncedSearch('');
    const targetIdx = Math.max(0, item.chapterNum - 1);
    setCurrentChapterIdx(targetIdx);
    scrollToActiveChapter();
  };

  const getSectionTitle = () => {
    if (academicGrade === 'bac1') {
      return `أولى بكالوريا — جافا (${sectionTotals.totalChapters} مستوى · ${sectionTotals.totalQuestions} سؤال)`;
    }
    if (activeSection === 'js') {
      return `تانية بكالوريا — جافا المتقدمة (${sectionTotals.totalChapters} مستوى · ${sectionTotals.totalQuestions} سؤال)`;
    }
    if (activeSection === 'py') {
      return `تانية بكالوريا — بايثون Python (${sectionTotals.totalChapters} فصل · ${sectionTotals.totalQuestions} سؤال)`;
    }
    return `تانية بكالوريا — الثقافة المالية (${sectionTotals.totalChapters} فصول · ${sectionTotals.totalQuestions} سؤال)`;
  };

  const levelUnitLabel = activeSection === 'js' ? 'المستوى' : 'الفصل';

  return (
    <section id="solutions-library" className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
      {/* 1. Academic Grade & Subject Header Banner — Subtle Rose Ambient Blur */}
      <div className="clay-card ambient-rose p-4 sm:p-6 mb-4 sm:mb-6 text-right relative overflow-hidden border border-white/85">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 w-72 h-72 rounded-full bg-rose-300/14 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-10 w-64 h-64 rounded-full bg-pink-200/14 blur-3xl"
        />
        <div className="relative z-10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3.5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-2xl font-black font-ios text-slate-900">
                مكتبة الحلول المعتمدة
              </h2>

              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full clay-inset text-[11px] sm:text-xs font-bold text-indigo-700 font-decorative w-fit">
                <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>
                  {sectionTotals.totalQuestions} سؤال ({sectionTotals.totalChapters} {levelUnitLabel})
                </span>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 font-ios font-medium leading-relaxed">
              تصفح جميع المستويات وحلول الأكواد النموذجية الجاهزة للنسخ بنقرة واحدة.
            </p>
          </div>

          {/* Curved White & Purple Pill Grade Switcher */}
          <div className="clay-pill-track flex items-center gap-1 p-1 w-full md:w-auto shrink-0">
            <button
              type="button"
              data-testid="grade-bac1-btn"
              onClick={() => {
                onSelectGrade('bac1');
                setCurrentChapterIdx(0);
                setExpandedLessons({});
              }}
              className={`flex-1 md:flex-initial px-3 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-bold font-decorative transition-transform duration-150 flex items-center justify-center gap-1.5 ${
                academicGrade === 'bac1'
                  ? 'clay-pill-active'
                  : 'text-slate-600 hover:text-indigo-600'
              }`}
            >
              <span>أولى بكالوريا</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                  academicGrade === 'bac1' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-300/60 text-slate-600'
                }`}
              >
                ({publishedStats.bac1JavaChapters})
              </span>
            </button>

            <button
              type="button"
              data-testid="grade-bac2-btn"
              onClick={() => {
                onSelectGrade('bac2');
                setCurrentChapterIdx(0);
                setExpandedLessons({});
              }}
              className={`flex-1 md:flex-initial px-3 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-bold font-decorative transition-transform duration-150 flex items-center justify-center gap-1.5 ${
                academicGrade === 'bac2'
                  ? 'clay-pill-active'
                  : 'text-slate-600 hover:text-indigo-600'
              }`}
            >
              <span>تانية بكالوريا</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                  academicGrade === 'bac2' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-300/60 text-slate-600'
                }`}
              >
                ({publishedStats.bac2JavaChapters}+)
              </span>
            </button>
          </div>
        </div>

        {/* Bac2 Secondary Subject Switcher */}
        {academicGrade === 'bac2' && (
          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-2 pt-3 mt-3 border-t border-slate-200/70">
            <span className="text-xs font-bold text-slate-500 font-decorative shrink-0">
              المادة الدراسية:
            </span>

            <div className="clay-pill-track grid grid-cols-3 gap-1 p-1 w-full sm:w-auto flex-1">
              <button
                type="button"
                data-testid="section-js-btn"
                onClick={() => {
                  onSelectSection('js');
                  setCurrentChapterIdx(0);
                  setExpandedLessons({});
                }}
                className={`py-1.5 px-2.5 rounded-full text-xs font-bold transition-transform duration-150 font-ios text-center ${
                  activeSection === 'js'
                    ? 'clay-pill-active'
                    : 'text-slate-600 hover:text-indigo-600'
                }`}
              >
                جافا ({publishedStats.bac2JavaChapters} مستوى)
              </button>

              <button
                type="button"
                data-testid="section-py-btn"
                onClick={() => {
                  onSelectSection('py');
                  setCurrentChapterIdx(0);
                }}
                className={`py-1.5 px-2.5 rounded-full text-xs font-bold transition-transform duration-150 font-ios text-center ${
                  activeSection === 'py'
                    ? 'clay-pill-active'
                    : 'text-slate-600 hover:text-indigo-600'
                }`}
              >
                بايثون ({publishedStats.bac2PythonChapters})
              </button>

              <button
                type="button"
                data-testid="section-fin-btn"
                onClick={() => {
                  onSelectSection('fin');
                  setCurrentChapterIdx(0);
                }}
                className={`py-1.5 px-2.5 rounded-full text-xs font-bold transition-transform duration-150 font-ios text-center ${
                  activeSection === 'fin'
                    ? 'clay-pill-active'
                    : 'text-slate-600 hover:text-indigo-600'
                }`}
              >
                المالية ({publishedStats.bac2FinancialChapters})
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 2. Main Grid: Questions Area + Chapter Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 items-start">
        <div className="lg:col-span-8 flex flex-col gap-4 order-1">
          <div
            id="active-chapter-container"
            className="clay-card ambient-ice p-3.5 sm:p-5 text-right border border-white/85 scroll-mt-20 space-y-3"
          >
            {/* Prominent Choose Level Row */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  data-testid="choose-level-btn"
                  onClick={handleOpenLevelSelector}
                  className={`clay-purple-soft px-3.5 sm:px-4 py-2 rounded-2xl text-xs sm:text-sm font-black flex items-center gap-2 shrink-0 font-ios ${
                    levelBtnBurst ? 'is-attention-burst ring-2 ring-indigo-400/50' : ''
                  }`}
                >
                  <Layers className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>اختر {levelUnitLabel}</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-mono text-[11px] font-black">
                    {currentChapter?.num || 1}
                  </span>
                </button>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2
                      data-testid="active-level-title"
                      className="text-sm sm:text-xl font-black font-ios text-slate-900 truncate"
                    >
                      {activeSection === 'js' && currentChapter?.title
                        ? `المستوى ${currentChapter.num}: ${currentChapter.title}`
                        : `حلول ${levelUnitLabel} ${currentChapter?.num || 1} (${totalQs} أسئلة)`}
                    </h2>
                    {isSharedLevel && currentChapter?.chapterKind && (
                      <span
                        className={`text-[10px] font-bold font-decorative px-2 py-0.5 rounded-lg ${
                          currentChapter.chapterKind === 'comprehension_check'
                            ? 'bg-amber-100/90 text-amber-800 border border-amber-200/80'
                            : 'bg-indigo-100/90 text-indigo-700 border border-indigo-200/80'
                        }`}
                      >
                        {currentChapter.chapterKind === 'comprehension_check'
                          ? 'مراجعة فهم'
                          : `${currentChapter.lessons?.length || 0} دروس`}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-indigo-600 font-bold font-decorative block truncate">
                    {getSectionTitle()}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto justify-between sm:justify-end">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="open-study-guides-btn"
                    onClick={() => setIsResourcesOpen(true)}
                    className="clay-btn px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold text-indigo-700 hover:text-indigo-800 flex items-center gap-1.5 font-ios cursor-pointer min-h-[34px]"
                  >
                    <BookMarked className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span>الكتب والمذكرات</span>
                  </button>

                  <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-full clay-inset text-[11px] font-bold text-slate-700 font-ios">
                    <span>إنجاز:</span>
                    <span className="text-indigo-700 font-mono">
                      {solvedCount}/{totalQs}
                    </span>
                    <span className="text-indigo-600 font-mono">({chapterProgress}%)</span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safeIdx === 0}
                    onClick={() => handleChapterNav(Math.max(0, safeIdx - 1))}
                    aria-label="المستوى السابق"
                    className="clay-btn p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-xs font-bold text-slate-700 disabled:opacity-40 flex items-center gap-0.5 font-ios cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">السابق</span>
                  </button>
                  <button
                    type="button"
                    disabled={safeIdx >= resolvedChapters.length - 1}
                    onClick={() => handleChapterNav(Math.min(Math.max(0, resolvedChapters.length - 1), safeIdx + 1))}
                    aria-label="المستوى القادم"
                    className="clay-btn p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-xs font-bold text-slate-700 disabled:opacity-40 flex items-center gap-0.5 font-ios cursor-pointer"
                  >
                    <span className="hidden sm:inline">التالي</span>
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {isQuickGridOpen && (
              <div
                data-testid="desktop-quick-level-grid"
                className={`clay-inset p-3 rounded-2xl gap-1.5 max-h-64 overflow-y-auto ${
                  activeSection === 'js'
                    ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
                    : 'grid grid-cols-6 sm:grid-cols-9'
                }`}
              >
                {resolvedChapters.map((ch, idx) => (
                  <button
                    key={ch.num}
                    type="button"
                    onClick={() => handleChapterNav(idx)}
                    title={ch.title || `${levelUnitLabel} ${ch.num}`}
                    className={`py-1.5 px-2.5 rounded-2xl text-xs font-bold transition-transform text-right truncate ${
                      idx === safeIdx
                        ? 'clay-pill-active'
                        : 'clay-btn text-slate-700 hover:text-indigo-600'
                    }`}
                  >
                    {activeSection === 'js' ? (
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono shrink-0">{ch.num}.</span>
                        <span className="font-ios truncate">
                          {ch.title || `المستوى ${ch.num}`}
                        </span>
                      </span>
                    ) : (
                      <span className="font-mono">{ch.num}</span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Brand Indigo/Purple Progress Bar (GPU-friendly scaleX) */}
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden clay-inset">
              <div
                className="h-full w-full bg-gradient-to-r from-indigo-600 via-purple-500 to-indigo-400 rounded-full origin-right transition-transform duration-300"
                style={{ transform: `scaleX(${chapterProgress / 100})` }}
              />
            </div>

            {/* Clean Classic Single-Row Search Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
              <div className="relative flex-1">
                <input
                  type="text"
                  data-testid="question-search-input"
                  value={questionSearch}
                  onChange={(e) => setQuestionSearch(e.target.value)}
                  placeholder="ابحث عن أي سؤال، درس، كود، أو رقم مستوى..."
                  className="w-full pl-9 pr-9 py-2 rounded-full text-xs font-semibold text-slate-800 clay-inset border-none outline-none placeholder:text-slate-400 font-ios"
                />
                <Search className="w-3.5 h-3.5 absolute right-3.5 top-1/2 -translate-y-1/2 text-indigo-400 pointer-events-none" />
                {questionSearch && (
                  <button
                    type="button"
                    aria-label="مسح البحث"
                    onClick={() => {
                      setQuestionSearch('');
                      setDebouncedSearch('');
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-rose-500"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="clay-pill-track flex items-center gap-0.5 p-0.5 shrink-0 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setSearchAllChapters(false)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold font-ios transition-transform ${
                    !searchAllChapters ? 'clay-pill-active' : 'text-slate-600 hover:text-indigo-600'
                  }`}
                >
                  {levelUnitLabel} {currentChapter?.num || 1}
                </button>
                <button
                  type="button"
                  data-testid="search-all-chapters-toggle"
                  onClick={() => setSearchAllChapters(true)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold font-ios transition-transform ${
                    searchAllChapters ? 'clay-pill-active' : 'text-slate-600 hover:text-indigo-600'
                  }`}
                >
                  المادة كلها
                </button>
              </div>
            </div>

            {/* Content Mode Tabs (Lessons vs Review/Exam) for Shared Java 1-42 */}
            {isSharedLevel && !(searchAllChapters && debouncedSearch.trim()) && reviewFeed && (
              <div
                data-testid="shared-content-mode-tabs"
                className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/60"
              >
                <div className="clay-pill-track flex items-center gap-1 p-1 w-full sm:w-auto">
                  <button
                    type="button"
                    data-testid="mode-all-btn"
                    onClick={() => setContentMode('all')}
                    className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-full text-xs font-bold font-ios transition-transform ${
                      contentMode === 'all' ? 'clay-pill-active' : 'text-slate-600 hover:text-indigo-600'
                    }`}
                  >
                    الكل
                  </button>
                  <button
                    type="button"
                    data-testid="mode-lessons-btn"
                    onClick={() => setContentMode('lessons')}
                    className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-full text-xs font-bold font-ios transition-transform flex items-center justify-center gap-1 ${
                      contentMode === 'lessons' ? 'clay-pill-active' : 'text-slate-600 hover:text-indigo-600'
                    }`}
                  >
                    <span>الدروس</span>
                    <span className="text-[10px] font-mono opacity-80">({lessonView.lessons.length})</span>
                  </button>
                  <button
                    type="button"
                    data-testid="mode-reviews-btn"
                    onClick={() => setContentMode('reviews')}
                    className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-full text-xs font-bold font-ios transition-transform flex items-center justify-center gap-1 ${
                      contentMode === 'reviews' ? 'clay-pill-active' : 'text-slate-600 hover:text-indigo-600'
                    }`}
                  >
                    <span>{reviewFeed.sectionKind === 'exam' ? 'الاختبار' : 'المراجعة'}</span>
                    <span className="text-[10px] font-mono opacity-80">
                      ({reviewFeed.primaryItems.length})
                    </span>
                  </button>
                </div>

                <span className="text-[11px] text-slate-500 font-ios">
                  {lessonView.totalExercises} تمرين بالدروس · {reviewFeed.primaryItems.length}{' '}
                  {reviewFeed.sectionKind === 'exam' ? 'أسئلة اختبار' : 'أسئلة مراجعة'}
                </span>
              </div>
            )}
          </div>

          {/* 3. Direct Questions & Lessons List */}
          <div id="questions-list-top" className="flex flex-col gap-3 sm:gap-3.5 min-h-[260px]">
            {loadingChapters && resolvedChapters.length === 0 ? (
              <div className="space-y-3">
                {[1, 2, 3].map((k) => (
                  <div key={k} className="clay-card p-5 h-36 animate-pulse bg-white/70" />
                ))}
              </div>
            ) : isSharedLevel && !(searchAllChapters && debouncedSearch.trim()) && reviewFeed ? (
              <>
                {lessonView.lessons.length === 0 &&
                reviewFeed.primaryItems.length === 0 ? (
                  <div className="clay-card p-6 text-center space-y-2">
                    <p className="text-sm font-bold font-ios text-slate-700">
                      مفيش دروس أو أسئلة مطابقة لبحثك في المستوى ده.
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      {debouncedSearch.trim() && (
                        <button
                          type="button"
                          onClick={() => setSearchAllChapters(true)}
                          className="clay-purple-soft px-3.5 py-1.5 rounded-full text-xs font-bold font-ios"
                        >
                          ابحث في المادة كلها
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setQuestionSearch('');
                          setDebouncedSearch('');
                        }}
                        className="clay-btn px-3.5 py-1.5 rounded-full text-xs font-bold text-slate-700 font-ios"
                      >
                        إظهار كل المحتوى
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* A. Official Lessons Section (1..N in official order) */}
                    {(contentMode === 'all' || contentMode === 'lessons') &&
                      lessonView.lessons.length > 0 && (
                        <div data-testid="level-lessons-section" className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-xl clay-inset flex items-center justify-center text-indigo-600">
                                <BookOpen className="w-3.5 h-3.5" />
                              </div>
                              <h3 className="text-xs sm:text-sm font-black font-decorative text-slate-900">
                                دروس المستوى الرسمية ({lessonView.lessons.length})
                              </h3>
                            </div>

                            {lessonView.lessons.length > 1 && (
                              <button
                                type="button"
                                onClick={toggleExpandAllLessons}
                                className="clay-btn px-3 py-1 rounded-full text-[11px] font-bold text-indigo-700 font-ios"
                              >
                                {areAllLessonsExpanded ? 'طي كل الدروس' : 'فتح كل الدروس'}
                              </button>
                            )}
                          </div>

                          <div className="space-y-2.5">
                            {lessonView.lessons.map((lesson) => {
                              const lessonMeta = getItemKindMeta(lesson.kind);
                              const isExpanded =
                                Boolean(debouncedSearch.trim()) ||
                                Boolean(expandedLessons[lesson.order]) ||
                                (contentMode === 'lessons' &&
                                  Object.keys(expandedLessons).length === 0 &&
                                  lesson.order === lessonView.lessons[0]?.order);

                              return (
                                <div
                                  key={`${currentChapter?.num}-lesson-${lesson.order}`}
                                  data-testid={`lesson-block-${currentChapter?.num}-${lesson.order}`}
                                  className="clay-card p-3 sm:p-4 border border-white/85 space-y-2.5 text-right"
                                >
                                  <button
                                    type="button"
                                    onClick={() => toggleLessonExpanded(lesson.order)}
                                    className="w-full flex items-center justify-between gap-2.5 text-right"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span className="w-7 h-7 rounded-xl clay-inset text-indigo-700 font-mono text-xs font-black flex items-center justify-center shrink-0">
                                        {lesson.order}
                                      </span>
                                      <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span
                                            className={`text-[10px] font-bold font-decorative px-2 py-0.5 rounded-lg ${lessonMeta.badgeClass}`}
                                          >
                                            {lessonMeta.label}
                                          </span>
                                          <span className="text-[11px] font-bold text-slate-900 font-ios truncate">
                                            {lesson.title}
                                          </span>
                                        </div>
                                        <span className="text-[10px] text-slate-500 font-ios block mt-0.5">
                                          {lesson.exercises.length} تمارين وأسئلة
                                        </span>
                                      </div>
                                    </div>

                                    <div className="p-1.5 rounded-lg clay-btn text-slate-500 shrink-0">
                                      {isExpanded ? (
                                        <ChevronUp className="w-3.5 h-3.5" />
                                      ) : (
                                        <ChevronDown className="w-3.5 h-3.5" />
                                      )}
                                    </div>
                                  </button>

                                  {isExpanded && lesson.exercises.length > 0 && (
                                    <div className="pt-2 border-t border-slate-200/70 space-y-2.5">
                                      {lesson.exercises.map((ex, exIdx) => (
                                        <CurriculumExerciseCard
                                          key={`${currentChapter?.num}-l${lesson.order}-ex${ex.order}-${exIdx}`}
                                          exercise={ex}
                                          displayOrder={ex.order}
                                          grade={gradeLabel}
                                          subject={subjectLabel}
                                          levelNumber={currentChapter?.num}
                                          levelName={currentChapter?.title}
                                          lessonTitle={lesson.title}
                                          testId={`lesson-ex-${currentChapter?.num}-${lesson.order}-${ex.order}`}
                                          onAskIdris={onAskIdris}
                                        />
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                    {/* B. Review / Exam Section (Ordered & Deduplicated with extraExercises) */}
                    {(contentMode === 'all' || contentMode === 'reviews') && (
                      <div data-testid="level-review-section" className="space-y-3 pt-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-7 h-7 rounded-xl clay-inset flex items-center justify-center ${
                                reviewFeed.sectionKind === 'exam' ? 'text-rose-600' : 'text-amber-600'
                              }`}
                            >
                              <ClipboardCheck className="w-4 h-4" />
                            </div>
                            <div>
                              <h3 className="text-xs sm:text-sm font-black font-decorative text-slate-900">
                                {reviewFeed.sectionTitle}
                              </h3>
                            </div>
                          </div>

                          <span
                            className={`text-[10px] font-bold font-decorative px-2.5 py-0.5 rounded-full ${
                              getItemKindMeta(reviewFeed.sectionKind).badgeClass
                            }`}
                          >
                            {reviewFeed.sectionKind === 'exam' ? 'اختبار المستوى' : 'مراجعة المستوى'} ·{' '}
                            {reviewFeed.primaryItems.length} أسئلة
                          </span>
                        </div>

                        {reviewFeed.primaryItems.map((entry, idx) => (
                          <React.Fragment
                            key={entry.type === 'existing' ? entry.questionKey : entry.extraKey}
                          >
                            {entry.type === 'existing' ? (
                              <QuestionCard
                                question={entry.question}
                                index={entry.qIdx}
                                displayNumber={entry.displayOrder}
                                chapterIndex={safeIdx}
                                chapterNum={currentChapter.num}
                                levelName={currentChapter.title}
                                lessonTitle={reviewFeed.sectionTitle}
                                grade={academicGrade}
                                section={activeSection}
                                questionKey={entry.questionKey}
                                copyCount={entry.copyCount}
                                isCompleted={entry.isCompleted}
                                onCompleteKey={onCompleteQuestion}
                                onCopyRecorded={handleCopyRecorded}
                                onAskIdris={onAskIdris}
                              />
                            ) : (
                              <CurriculumExerciseCard
                                exercise={entry.exercise}
                                displayOrder={entry.displayOrder}
                                grade={gradeLabel}
                                subject={subjectLabel}
                                levelNumber={currentChapter.num}
                                levelName={currentChapter.title}
                                lessonTitle={reviewFeed.sectionTitle}
                                isExtraReference={true}
                                testId={`extra-review-card-${currentChapter.num}-${entry.displayOrder}`}
                                onAskIdris={onAskIdris}
                              />
                            )}

                            {idx === 0 && !competitionMode && (
                              <div className="clay-card p-3.5 sm:p-4 bg-gradient-to-r from-indigo-50/90 via-sky-50/80 to-purple-50/90 border border-indigo-200/70 text-right space-y-2">
                                <button
                                  type="button"
                                  onClick={() => setIsAdExpanded(!isAdExpanded)}
                                  className="w-full flex items-center justify-between gap-2 text-right focus:outline-none"
                                >
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl clay-apple-blue flex items-center justify-center shrink-0 shadow-sm">
                                      <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 fill-amber-300" />
                                    </div>
                                    <span className="text-xs sm:text-sm font-bold font-ios text-slate-900">
                                      إعلان ترويجي للأداة (اضغط للعرض)
                                    </span>
                                  </div>
                                  <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 font-ios px-2 py-0.5 rounded-lg clay-inset">
                                    <span>{isAdExpanded ? 'إخفاء' : 'عرض'}</span>
                                    {isAdExpanded ? (
                                      <ChevronUp className="w-3.5 h-3.5" />
                                    ) : (
                                      <ChevronDown className="w-3.5 h-3.5" />
                                    )}
                                  </span>
                                </button>

                                {isAdExpanded && (
                                  <div className="pt-2 border-t border-indigo-200/50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-right">
                                    <div>
                                      <div className="text-xs sm:text-sm font-bold font-ios text-slate-900">
                                        عايز توفر وقتك وتنجز الفصول دي بمحاكاة بشرية هادئة؟
                                      </div>
                                      <p className="text-[11px] sm:text-xs text-slate-600 font-ios mt-0.5 leading-relaxed">
                                        أداتي بتسجل وتجاوب بسلاسة وبأسلوب طبيعي يختصر عليك مجهود الحل اليدوي.
                                      </p>
                                    </div>
                                    <div className="flex flex-row items-center gap-2 shrink-0 w-full sm:w-auto">
                                      <button
                                        type="button"
                                        onClick={onOpenToolDetails}
                                        className="clay-btn flex-1 sm:flex-initial py-1.5 px-3 text-xs font-bold text-indigo-600 font-ios text-center whitespace-nowrap"
                                      >
                                        شرح الميكانيزم
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onOpenSubscription()}
                                        className="clay-whatsapp flex-1 sm:flex-initial px-3.5 py-1.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 font-ios whitespace-nowrap"
                                      >
                                        <WhatsAppIcon className="w-4 h-4" />
                                        <span>عاوز اشترك يخوياااا</span>
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </>
            ) : displayedQuestions.length === 0 && crossLevelJavaHits.length === 0 ? (
              <div className="clay-card p-6 text-center space-y-2">
                <p className="text-sm font-bold font-ios text-slate-700">
                  مفيش أسئلة أو دروس مطابقة لبحثك في{' '}
                  {searchAllChapters && debouncedSearch.trim() ? 'المادة' : 'المستوى ده'}.
                </p>
                <div className="flex items-center justify-center gap-2">
                  {!searchAllChapters && debouncedSearch.trim() && (
                    <button
                      type="button"
                      onClick={() => setSearchAllChapters(true)}
                      className="clay-purple-soft px-3.5 py-1.5 rounded-full text-xs font-bold font-ios"
                    >
                      ابحث في المادة كلها
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setQuestionSearch('');
                      setDebouncedSearch('');
                    }}
                    className="clay-btn px-3.5 py-1.5 rounded-full text-xs font-bold text-slate-700 font-ios"
                  >
                    إظهار جميع الأسئلة
                  </button>
                </div>
              </div>
            ) : (
              <>
                {crossLevelJavaHits.length > 0 && (
                  <div data-testid="cross-level-lesson-hits" className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-xl clay-inset flex items-center justify-center text-indigo-600">
                          <BookOpen className="w-3.5 h-3.5" />
                        </div>
                        <h3 className="text-xs sm:text-sm font-black font-decorative text-slate-900">
                          نتائج الدروس والتمارين عبر المستويات ({crossLevelJavaHits.length})
                        </h3>
                      </div>
                    </div>

                    {crossLevelJavaHits.map((hit) => (
                      <div key={hit.uniqueKey} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 px-1">
                          <span className="text-[11px] font-bold text-indigo-700 font-ios truncate">
                            المستوى {hit.chapterNum}
                            {hit.levelName ? ` — ${hit.levelName}` : ''} · {hit.lessonTitle}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchAllChapters(false);
                              handleChapterNav(hit.chapterIdx);
                            }}
                            className="clay-btn px-2.5 py-1 rounded-full text-[10px] font-bold text-indigo-700 font-ios shrink-0 cursor-pointer"
                          >
                            فتح المستوى {hit.chapterNum}
                          </button>
                        </div>

                        <CurriculumExerciseCard
                          exercise={hit.exercise}
                          displayOrder={hit.exercise.order}
                          grade={gradeLabel}
                          subject={subjectLabel}
                          levelNumber={hit.chapterNum}
                          levelName={hit.levelName}
                          lessonTitle={hit.lessonTitle}
                          isExtraReference={hit.source === 'extra'}
                          onAskIdris={onAskIdris}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {displayedQuestions.map((entry, idx) => {
                  const matchedChapter = resolvedChapters[entry.chapterIdx];
                  const matchedChapterTitle = matchedChapter?.title;
                  return (
                    <React.Fragment key={entry.questionKey}>
                    <QuestionCard
                      question={entry.question}
                      index={entry.qIdx}
                      chapterIndex={entry.chapterIdx}
                      chapterNum={entry.chapterNum}
                      levelName={matchedChapterTitle}
                      grade={academicGrade}
                      section={activeSection}
                      questionKey={entry.questionKey}
                      copyCount={entry.copyCount}
                      chapterBadge={
                        searchAllChapters && debouncedSearch.trim()
                          ? `${activeSection === 'js' ? 'المستوى' : 'الفصل'} ${entry.chapterNum}${
                              matchedChapterTitle ? ` — ${matchedChapterTitle}` : ''
                            }`
                          : undefined
                      }
                      isCompleted={entry.isCompleted}
                      onCompleteKey={onCompleteQuestion}
                      onCopyRecorded={handleCopyRecorded}
                      onAskIdris={onAskIdris}
                    />

                  {idx === 0 && !competitionMode && (
                    <div className="clay-card p-3.5 sm:p-4 bg-gradient-to-r from-indigo-50/90 via-sky-50/80 to-purple-50/90 border border-indigo-200/70 text-right space-y-2">
                      <button
                        type="button"
                        onClick={() => setIsAdExpanded(!isAdExpanded)}
                        className="w-full flex items-center justify-between gap-2 text-right focus:outline-none"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl clay-apple-blue flex items-center justify-center shrink-0 shadow-sm">
                            <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 fill-amber-300" />
                          </div>
                          <span className="text-xs sm:text-sm font-bold font-ios text-slate-900">
                            إعلان ترويجي للأداة (اضغط للعرض)
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 font-ios px-2 py-0.5 rounded-lg clay-inset">
                          <span>{isAdExpanded ? 'إخفاء' : 'عرض'}</span>
                          {isAdExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </button>

                      {isAdExpanded && (
                        <div className="pt-2 border-t border-indigo-200/50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-right">
                          <div>
                            <div className="text-xs sm:text-sm font-bold font-ios text-slate-900">
                              عايز توفر وقتك وتنجز الفصول دي بمحاكاة بشرية هادئة؟
                            </div>
                            <p className="text-[11px] sm:text-xs text-slate-600 font-ios mt-0.5 leading-relaxed">
                              أداتي بتسجل وتجاوب بسلاسة وبأسلوب طبيعي يختصر عليك مجهود الحل اليدوي.
                            </p>
                          </div>
                          <div className="flex flex-row items-center gap-2 shrink-0 w-full sm:w-auto">
                            <button
                              type="button"
                              onClick={onOpenToolDetails}
                              className="clay-btn flex-1 sm:flex-initial py-1.5 px-3 text-xs font-bold text-indigo-600 font-ios text-center whitespace-nowrap"
                            >
                              شرح الميكانيزم
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenSubscription()}
                              className="clay-whatsapp flex-1 sm:flex-initial px-3.5 py-1.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 font-ios whitespace-nowrap"
                            >
                              <WhatsAppIcon className="w-4 h-4" />
                              <span>عاوز اشترك يخوياااا</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </React.Fragment>
                );
              })}
              </>
            )}
          </div>

          {/* 4. Bottom Chapter Navigation Bar */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => handleChapterNav(Math.max(0, safeIdx - 1))}
              className="clay-btn px-3 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed font-ios whitespace-nowrap"
            >
              المستوى السابق
            </button>

            <span className="text-[11px] sm:text-xs font-bold font-decorative text-slate-500 text-center px-1">
              {resolvedChapters.length > 0 ? `${safeIdx + 1} / ${resolvedChapters.length}` : '—'}
            </span>

            <button
              type="button"
              disabled={safeIdx >= resolvedChapters.length - 1}
              onClick={() => handleChapterNav(Math.min(Math.max(0, resolvedChapters.length - 1), safeIdx + 1))}
              className="clay-btn px-3 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed font-ios whitespace-nowrap"
            >
              المستوى القادم
            </button>
          </div>

          {/* 6. Real Most Copied Questions Strip */}
          <div
            data-testid="most-copied-section"
            className="clay-card ambient-gold p-3.5 sm:p-4 text-right border border-white/80"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl clay-inset flex items-center justify-center text-amber-500">
                  <Flame className="w-4 h-4 fill-amber-500" />
                </div>
                <h3 className="text-xs sm:text-sm font-black font-decorative text-slate-900">
                  الأسئلة الأكثر نسخاً دلوقتي
                </h3>
              </div>
              <span className="text-[11px] font-mono font-bold text-indigo-600 clay-inset px-2.5 py-1 rounded-xl">
                إجمالي النسخ بالمكتبة: {stats.totalCopies}
              </span>
            </div>

            {stats.topQuestions.length === 0 ? (
              <p className="text-[11px] text-slate-500 font-ios">
                أول ما الطلاب ينسخوا أسئلة من المكتبة، الأسئلة الأكثر طلباً هتظهر هنا بالأرقام الحقيقية.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {stats.topQuestions.slice(0, 5).map((item) => (
                  <button
                    key={item.questionKey}
                    type="button"
                    onClick={() => handleJumpToPopularQuestion(item)}
                    className="clay-inset hover:ring-1 hover:ring-indigo-400 px-3 py-1.5 rounded-xl text-[11px] font-ios flex items-center gap-2 text-right max-w-full"
                  >
                    <span className="font-mono font-black text-indigo-600 shrink-0">
                      {item.copyCount}×
                    </span>
                    <span className="text-slate-800 font-bold truncate max-w-[210px] sm:max-w-[260px]">
                      {item.questionTitle}
                    </span>
                    <span className="text-[10px] text-slate-500 shrink-0 font-mono">
                      (ف{item.chapterNum})
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 7. Lesson / Level Linked Student Comments */}
          {currentChapter && (
            <div data-testid="lesson-comments-panel">
              <CommentsSection
                compactLessonMode
                lessonContext={{
                  grade: academicGrade,
                  section: activeSection,
                  chapterNum: currentChapter.num,
                  chapterTitle: currentChapter.title,
                }}
              />
            </div>
          )}
        </div>

        {/* Left Column: Chapter Sidebar */}
        <div className="lg:col-span-4 order-2">
          <ChapterSidebar
            chapters={resolvedChapters}
            currentChapterIdx={safeIdx}
            onSelectChapter={(idx) => handleChapterNav(idx)}
            searchQuery={sidebarSearch}
            onSearchChange={(q) => setSidebarSearch(q)}
            academicGrade={academicGrade}
            onSelectGrade={onSelectGrade}
            activeSection={activeSection}
            onSelectSection={(sec) => {
              onSelectSection(sec);
              setCurrentChapterIdx(0);
              setExpandedLessons({});
            }}
            completedQuestions={completedQuestions}
            isOpenMobile={isOpenMobile}
            onCloseMobile={() => setIsOpenMobile(false)}
            onOpenSubscription={onOpenSubscription}
            competitionMode={competitionMode}
          />
        </div>
      </div>

      <CurriculumResourcesPanel
        isOpen={isResourcesOpen}
        onClose={() => setIsResourcesOpen(false)}
        chapters={resolvedChapters}
        currentChapter={currentChapter}
        currentChapterIdx={safeIdx}
        academicGrade={academicGrade}
        activeSection={activeSection}
        onSelectChapter={(idx) => handleChapterNav(idx)}
        onAskIdris={onAskIdris}
      />
    </section>
  );
};
