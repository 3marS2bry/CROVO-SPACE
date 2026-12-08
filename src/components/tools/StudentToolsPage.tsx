import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Code2, FileText, GraduationCap, Lock, Search, Wrench, X } from 'lucide-react';
import {
  STUDENT_TOOLS,
  TOOL_CATEGORIES,
  getToolMeta,
  isValidToolId,
} from '../../utils/studentToolsCatalog';
import type { StudentToolMeta, ToolCategory, ToolId } from './toolTypes';
import { ToolIcon } from './toolIcons';
import { ToolShell } from './ToolShell';

function lazyWithRetry<T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  devModulePath?: string
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        if (attempt > 0 && import.meta.env.DEV && devModulePath) {
          const bustUrl = `${devModulePath}?retry=${Date.now()}_${attempt}`;
          const mod = (await import(/* @vite-ignore */ bustUrl)) as Record<string, unknown>;
          const exported = (mod.default ||
            Object.values(mod).find((v) => typeof v === 'function')) as T | undefined;
          if (exported) return { default: exported };
        }
        return await importer();
      } catch (err) {
        lastError = err;
        await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
      }
    }
    throw lastError;
  });
}

class ToolErrorBoundary extends React.Component<
  { children: React.ReactNode; onBack: () => void; onRetry: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onBack: () => void; onRetry: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="clay-card p-6 sm:p-8 text-center space-y-4">
          <p className="text-sm font-bold font-ios text-slate-800">
            حدث تعذر مؤقت أثناء تحميل الأداة. اضغط إعادة المحاولة أو أعد تحميل الصفحة.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                this.props.onRetry();
              }}
              className="min-h-[42px] px-5 rounded-full clay-apple-blue text-xs sm:text-sm font-black font-ios text-white cursor-pointer"
            >
              إعادة المحاولة
            </button>
            <button
              type="button"
              onClick={this.props.onBack}
              className="min-h-[42px] px-5 rounded-full clay-btn text-xs sm:text-sm font-bold font-ios text-slate-700 cursor-pointer"
            >
              العودة لكل الأدوات
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

type ToolImporter = () => Promise<{ default: React.ComponentType<any> }>;

const TOOL_LOADERS: Record<ToolId, ToolImporter> = {
  'pdf-editor': () => import('./PdfEditorTool').then((m) => ({ default: m.PdfEditorTool })),
  'pdf-merge': () => import('./PdfMergeTool').then((m) => ({ default: m.PdfMergeTool })),
  'pdf-split': () => import('./PdfSplitTool').then((m) => ({ default: m.PdfSplitTool })),
  'pdf-compress': () => import('./PdfCompressTool').then((m) => ({ default: m.PdfCompressTool })),
  'image-compress': () => import('./ImageCompressTool').then((m) => ({ default: m.ImageCompressTool })),
  'image-to-pdf': () => import('./ImageToPdfTool').then((m) => ({ default: m.ImageToPdfTool })),
  calculator: () => import('./CalculatorTool').then((m) => ({ default: m.CalculatorTool })),
  'unit-converter': () => import('./UnitConverterTool').then((m) => ({ default: m.UnitConverterTool })),
  gpa: () => import('./GpaCalculatorTool').then((m) => ({ default: m.GpaCalculatorTool })),
  'word-counter': () => import('./WordCounterTool').then((m) => ({ default: m.WordCounterTool })),
  pomodoro: () => import('./PomodoroTool').then((m) => ({ default: m.PomodoroTool })),
  markdown: () => import('./MarkdownTool').then((m) => ({ default: m.MarkdownTool })),
  text: () => import('./TextTools').then((m) => ({ default: m.TextTools })),
  json: () => import('./JsonTool').then((m) => ({ default: m.JsonTool })),
  regex: () => import('./RegexTool').then((m) => ({ default: m.RegexTool })),
  encode: () => import('./EncodeTool').then((m) => ({ default: m.EncodeTool })),
  hash: () => import('./HashTool').then((m) => ({ default: m.HashTool })),
  jwt: () => import('./JwtTool').then((m) => ({ default: m.JwtTool })),
  diff: () => import('./DiffTool').then((m) => ({ default: m.DiffTool })),
  base: () => import('./BaseConverterTool').then((m) => ({ default: m.BaseConverterTool })),
  time: () => import('./TimestampTool').then((m) => ({ default: m.TimestampTool })),
  color: () => import('./ColorTool').then((m) => ({ default: m.ColorTool })),
};

const TOOL_DEV_MODULES: Record<ToolId, string> = {
  'pdf-editor': '/src/components/tools/PdfEditorTool.tsx',
  'pdf-merge': '/src/components/tools/PdfMergeTool.tsx',
  'pdf-split': '/src/components/tools/PdfSplitTool.tsx',
  'pdf-compress': '/src/components/tools/PdfCompressTool.tsx',
  'image-compress': '/src/components/tools/ImageCompressTool.tsx',
  'image-to-pdf': '/src/components/tools/ImageToPdfTool.tsx',
  calculator: '/src/components/tools/CalculatorTool.tsx',
  'unit-converter': '/src/components/tools/UnitConverterTool.tsx',
  gpa: '/src/components/tools/GpaCalculatorTool.tsx',
  'word-counter': '/src/components/tools/WordCounterTool.tsx',
  pomodoro: '/src/components/tools/PomodoroTool.tsx',
  markdown: '/src/components/tools/MarkdownTool.tsx',
  text: '/src/components/tools/TextTools.tsx',
  json: '/src/components/tools/JsonTool.tsx',
  regex: '/src/components/tools/RegexTool.tsx',
  encode: '/src/components/tools/EncodeTool.tsx',
  hash: '/src/components/tools/HashTool.tsx',
  jwt: '/src/components/tools/JwtTool.tsx',
  diff: '/src/components/tools/DiffTool.tsx',
  base: '/src/components/tools/BaseConverterTool.tsx',
  time: '/src/components/tools/TimestampTool.tsx',
  color: '/src/components/tools/ColorTool.tsx',
};

const LAZY_TOOLS: Record<ToolId, React.LazyExoticComponent<React.ComponentType<any>>> = {
  'pdf-editor': lazyWithRetry(TOOL_LOADERS['pdf-editor'], TOOL_DEV_MODULES['pdf-editor']),
  'pdf-merge': lazyWithRetry(TOOL_LOADERS['pdf-merge'], TOOL_DEV_MODULES['pdf-merge']),
  'pdf-split': lazyWithRetry(TOOL_LOADERS['pdf-split'], TOOL_DEV_MODULES['pdf-split']),
  'pdf-compress': lazyWithRetry(TOOL_LOADERS['pdf-compress'], TOOL_DEV_MODULES['pdf-compress']),
  'image-compress': lazyWithRetry(TOOL_LOADERS['image-compress'], TOOL_DEV_MODULES['image-compress']),
  'image-to-pdf': lazyWithRetry(TOOL_LOADERS['image-to-pdf'], TOOL_DEV_MODULES['image-to-pdf']),
  calculator: lazyWithRetry(TOOL_LOADERS.calculator, TOOL_DEV_MODULES.calculator),
  'unit-converter': lazyWithRetry(TOOL_LOADERS['unit-converter'], TOOL_DEV_MODULES['unit-converter']),
  gpa: lazyWithRetry(TOOL_LOADERS.gpa, TOOL_DEV_MODULES.gpa),
  'word-counter': lazyWithRetry(TOOL_LOADERS['word-counter'], TOOL_DEV_MODULES['word-counter']),
  pomodoro: lazyWithRetry(TOOL_LOADERS.pomodoro, TOOL_DEV_MODULES.pomodoro),
  markdown: lazyWithRetry(TOOL_LOADERS.markdown, TOOL_DEV_MODULES.markdown),
  text: lazyWithRetry(TOOL_LOADERS.text, TOOL_DEV_MODULES.text),
  json: lazyWithRetry(TOOL_LOADERS.json, TOOL_DEV_MODULES.json),
  regex: lazyWithRetry(TOOL_LOADERS.regex, TOOL_DEV_MODULES.regex),
  encode: lazyWithRetry(TOOL_LOADERS.encode, TOOL_DEV_MODULES.encode),
  hash: lazyWithRetry(TOOL_LOADERS.hash, TOOL_DEV_MODULES.hash),
  jwt: lazyWithRetry(TOOL_LOADERS.jwt, TOOL_DEV_MODULES.jwt),
  diff: lazyWithRetry(TOOL_LOADERS.diff, TOOL_DEV_MODULES.diff),
  base: lazyWithRetry(TOOL_LOADERS.base, TOOL_DEV_MODULES.base),
  time: lazyWithRetry(TOOL_LOADERS.time, TOOL_DEV_MODULES.time),
  color: lazyWithRetry(TOOL_LOADERS.color, TOOL_DEV_MODULES.color),
};

const ORDERED_SECTION_META: Array<{
  id: ToolCategory;
  title: string;
  subtitle: string;
  accentClass: string;
  iconBgClass: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'pdf',
    title: 'PDF والملفات',
    subtitle: 'تحرير، دمج، تقسيم، وضغط مستندات PDF والصور محليًا',
    accentClass: 'text-sky-700',
    iconBgClass: 'bg-sky-100 text-sky-700',
    icon: <FileText className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'study',
    title: 'المذاكرة والإنتاجية',
    subtitle: 'آلة حاسبة علمية، وحدات، معدل، بومودورو، ونصوص',
    accentClass: 'text-indigo-700',
    iconBgClass: 'bg-indigo-100 text-indigo-700',
    icon: <GraduationCap className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'dev',
    title: 'أدوات المبرمجين',
    subtitle: 'تنسيق JSON، اختبار Regex، تشفير، ترميز، ومقارنة الأكواد',
    accentClass: 'text-emerald-700',
    iconBgClass: 'bg-emerald-100 text-emerald-700',
    icon: <Code2 className="w-4 h-4 shrink-0" />,
  },
];

const HEAVY_MEMORY_TOOLS = new Set<ToolId>([
  'pdf-editor',
  'pdf-merge',
  'pdf-split',
  'pdf-compress',
  'image-to-pdf',
  'image-compress',
]);

function parseToolFromLocation(): ToolId | null {
  if (typeof window === 'undefined') return null;
  const match = window.location.pathname.match(/^\/tools\/([a-z0-9-]+)\/?$/i);
  if (!match) return null;
  const slug = match[1].toLowerCase();
  return isValidToolId(slug) ? slug : null;
}

const ToolLoadingFallback: React.FC<{ isHeavy?: boolean }> = ({ isHeavy }) => (
  <div className="clay-card p-6 text-center space-y-2">
    <div className="w-8 h-8 rounded-xl clay-apple-blue mx-auto animate-pulse" />
    <p className="text-xs sm:text-sm font-bold font-ios text-slate-600">
      {isHeavy ? 'جاري تحميل محرك معالجة الملفات محليًا...' : 'جاري فتح الأداة...'}
    </p>
  </div>
);

interface StudentToolsPageProps {
  onBackToLibrary: () => void;
  resetNonce?: number;
}

export const StudentToolsPage: React.FC<StudentToolsPageProps> = ({
  onBackToLibrary,
  resetNonce = 0,
}) => {
  const [activeToolId, setActiveToolId] = useState<ToolId | null>(parseToolFromLocation);
  const [selectedCategory, setSelectedCategory] = useState<'all' | ToolCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toolRetryKey, setToolRetryKey] = useState(0);
  const lastResetNonceRef = useRef<number>(resetNonce);
  const prefetchedToolsRef = useRef<Set<ToolId>>(new Set());

  useEffect(() => {
    if (resetNonce !== lastResetNonceRef.current) {
      lastResetNonceRef.current = resetNonce;
      setActiveToolId(null);
    }
  }, [resetNonce]);

  useEffect(() => {
    const syncFromUrl = () => {
      setActiveToolId(parseToolFromLocation());
    };
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  useEffect(() => {
    const popularTools: ToolId[] = ['pdf-editor', 'calculator', 'word-counter', 'pomodoro', 'markdown'];
    const doPreload = () => {
      for (const id of popularTools) {
        if (!prefetchedToolsRef.current.has(id)) {
          prefetchedToolsRef.current.add(id);
          void TOOL_LOADERS[id]().catch(() => {
            prefetchedToolsRef.current.delete(id);
          });
        }
      }
    };
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      (window as any).requestIdleCallback(doPreload, { timeout: 1200 });
    } else {
      const timer = setTimeout(doPreload, 800);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (activeToolId) {
      const meta = getToolMeta(activeToolId);
      document.title = `${meta.name} | أدوات الطالب — CROVO SPACE`;
    } else {
      document.title = 'أدوات الطالب المجانية — PDF وآلة حاسبة ومبرمجين | CROVO SPACE';
    }
  }, [activeToolId]);

  const preloadToolModule = useCallback((id: ToolId) => {
    if (prefetchedToolsRef.current.has(id)) return;
    prefetchedToolsRef.current.add(id);
    void TOOL_LOADERS[id]().catch(() => {
      prefetchedToolsRef.current.delete(id);
    });
  }, []);

  const openTool = useCallback(
    (id: ToolId) => {
      if (activeToolId === id) return;
      preloadToolModule(id);
      setActiveToolId(id);

      if (typeof window !== 'undefined') {
        const nextPath = `/tools/${id}`;
        if (window.location.pathname !== nextPath) {
          window.history.pushState(null, '', nextPath);
        }
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [activeToolId, preloadToolModule]
  );

  const goBackToHub = useCallback(() => {
    setActiveToolId(null);
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== '/tools') {
        window.history.pushState(null, '', '/tools');
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<'all' | ToolCategory, number> = {
      all: STUDENT_TOOLS.length,
      pdf: 0,
      study: 0,
      dev: 0,
    };
    for (const tool of STUDENT_TOOLS) {
      counts[tool.category]++;
    }
    return counts;
  }, []);

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return STUDENT_TOOLS.filter((tool) => {
      const catOk = selectedCategory === 'all' || tool.category === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.id.toLowerCase().includes(q) ||
        tool.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [selectedCategory, searchQuery]);

  const groupedSections = useMemo(() => {
    const visibleCategories =
      selectedCategory === 'all'
        ? ORDERED_SECTION_META
        : ORDERED_SECTION_META.filter((s) => s.id === selectedCategory);
    return visibleCategories
      .map((sec) => ({
        ...sec,
        tools: filteredTools.filter((t) => t.category === sec.id),
      }))
      .filter((sec) => sec.tools.length > 0);
  }, [filteredTools, selectedCategory]);

  const renderToolCard = (tool: StudentToolMeta) => {
    const iconTone =
      tool.category === 'pdf'
        ? 'bg-sky-600'
        : tool.category === 'study'
        ? 'bg-indigo-600'
        : 'bg-slate-800';

    return (
      <button
        key={tool.id}
        type="button"
        onClick={() => openTool(tool.id)}
        onMouseEnter={() => preloadToolModule(tool.id)}
        onFocus={() => preloadToolModule(tool.id)}
        onTouchStart={() => preloadToolModule(tool.id)}
        data-testid={`tool-card-${tool.id}`}
        className="clay-tool-card p-3 rounded-2xl text-right flex flex-col justify-between gap-2 h-full min-h-[112px] cursor-pointer group"
      >
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-xl ${iconTone} text-white flex items-center justify-center shrink-0 shadow-xs`}
            >
              <ToolIcon id={tool.id} className="w-4 h-4" />
            </div>
            <h3 className="text-xs sm:text-sm font-black font-ios text-slate-900 group-hover:text-indigo-700 transition-colors leading-snug line-clamp-1 flex-1 min-w-0">
              {tool.name}
            </h3>
          </div>

          <p className="text-[11px] font-ios text-slate-600 leading-snug line-clamp-2">
            {tool.description}
          </p>
        </div>

        <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/60">
          <span className="text-[10.5px] font-bold font-ios text-indigo-700">فتح الأداة</span>
          <ArrowLeft className="w-3.5 h-3.5 text-indigo-600 group-hover:-translate-x-0.5 transition-transform shrink-0" />
        </div>
      </button>
    );
  };

  if (activeToolId) {
    const ActiveToolComponent = LAZY_TOOLS[activeToolId];
    const isHeavy = HEAVY_MEMORY_TOOLS.has(activeToolId);
    return (
      <ToolShell
        meta={getToolMeta(activeToolId)}
        onBack={goBackToHub}
        compactWidth={activeToolId === 'calculator'}
      >
        <ToolErrorBoundary
          key={`${activeToolId}-${toolRetryKey}`}
          onBack={goBackToHub}
          onRetry={() => setToolRetryKey((k) => k + 1)}
        >
          <Suspense fallback={<ToolLoadingFallback isHeavy={isHeavy} />}>
            <ActiveToolComponent />
          </Suspense>
        </ToolErrorBoundary>
      </ToolShell>
    );
  }

  return (
    <section
      data-testid="student-tools-hub"
      className="max-w-6xl mx-auto px-3 sm:px-6 pt-3 pb-24 space-y-4"
      dir="rtl"
    >
      {/* Compact Top Utility Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToLibrary}
          className="clay-btn px-3.5 py-2 min-h-[40px] rounded-full text-xs font-black font-ios text-slate-700 hover:text-indigo-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          <span>العودة للمكتبة</span>
        </button>

        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold font-ios text-emerald-700">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>22 أداة مجانية · معالجة محلية 100%</span>
        </div>
      </div>

      {/* Compact Header + Search */}
      <div className="clay-card ambient-ice p-4 sm:p-5 space-y-3 border border-white/90">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl clay-apple-blue text-white flex items-center justify-center shrink-0 shadow-xs">
            <Wrench className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-black font-decorative text-slate-900 leading-tight">
              أدوات الطالب
            </h1>
            <p className="text-[11px] sm:text-xs font-ios text-slate-600 leading-snug">
              22 أداة للدراسة والملفات والبرمجة تعمل فورًا داخل المتصفح دون رفع ملفاتك.
            </p>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث عن أداة (PDF، حاسبة، GPA، JSON، Regex...)"
            data-testid="student-tools-search"
            className="w-full clay-inset rounded-full py-2 pr-10 pl-9 text-xs sm:text-sm font-bold font-ios text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 min-h-[40px]"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="مسح البحث"
              onClick={() => setSearchQuery('')}
              className="w-7 h-7 rounded-full clay-btn flex items-center justify-center absolute left-1.5 top-1/2 -translate-y-1/2 text-slate-500 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Row */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1">
        {TOOL_CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              data-testid={`tools-filter-${cat.id}`}
              className={`shrink-0 min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-black font-ios inline-flex items-center gap-1.5 cursor-pointer ${
                isActive
                  ? 'clay-apple-blue text-white shadow-xs'
                  : 'clay-btn text-slate-700 hover:text-indigo-700'
              }`}
            >
              <span>{cat.label}</span>
              <span
                className={`text-[11px] font-mono ${isActive ? 'text-white/90' : 'text-indigo-600'}`}
              >
                ({categoryCounts[cat.id]})
              </span>
            </button>
          );
        })}
      </div>

      {/* Grouped 3-Category Calm Grid */}
      {groupedSections.length === 0 ? (
        <div className="clay-card p-6 text-center space-y-3">
          <p className="text-xs sm:text-sm font-bold font-ios text-slate-700">
            لا توجد أدوات مطابقة لعبارة البحث "{searchQuery}".
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
            }}
            className="min-h-[40px] px-5 rounded-full clay-purple-soft text-xs font-black font-ios cursor-pointer"
          >
            عرض جميع الأدوات ({STUDENT_TOOLS.length})
          </button>
        </div>
      ) : (
        <div data-testid="student-tools-grid" className="space-y-5">
          {groupedSections.map((group) => (
            <div key={group.id} data-testid={`tools-group-${group.id}`} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${group.iconBgClass}`}
                  >
                    {group.icon}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-black font-decorative text-slate-900 leading-tight">
                      {group.title}
                    </h2>
                    <p className="text-[11px] font-ios text-slate-500 leading-tight hidden sm:block">
                      {group.subtitle}
                    </p>
                  </div>
                </div>
                <span className={`text-xs font-black font-mono shrink-0 ${group.accentClass}`}>
                  {group.tools.length} أدوات
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
                {group.tools.map(renderToolCard)}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
