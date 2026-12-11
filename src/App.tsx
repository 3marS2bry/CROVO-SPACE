/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppView, Navbar } from './components/Navbar';
import { PromoTopBanner } from './components/PromoTopBanner';
import { HeroSection } from './components/HeroSection';
import { HeroPromoSection } from './components/HeroPromoSection';
import { SolutionsLibrary } from './components/SolutionsLibrary';
import { NotificationPrompt } from './components/NotificationPrompt';
import { CopyAdBanner } from './components/CopyAdBanner';
import { ContactFooter } from './components/ContactFooter';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TelegramModalProvider, useTelegramModal } from './context/TelegramModalContext';
import { AuthModal } from './components/AuthModal';
import { OptionalWelcomeBanner } from './components/OptionalWelcomeBanner';
import { CommunitySection } from './components/CommunitySection';
import { FirstVisitWelcomeModal } from './components/FirstVisitWelcomeModal';
import { TelegramInviteModal } from './components/TelegramInviteModal';
import { CommentsSection } from './components/CommentsSection';
import { HelpCenterSection } from './components/HelpCenterSection';
import type { IdrisContextPayload } from './components/IdrisTutorModal';
import { AdSlot } from './components/ads/AdSlot';
import { AdOverlayManager } from './components/ads/AdOverlayManager';
import type { AdActionHandlers } from './components/ads/AdUnitRenderer';
import { resolveAdEffectiveStatus } from './utils/adSystem';
import { NewsTickerBar } from './components/NewsTickerBar';
import { BreakingNewsAlert } from './components/BreakingNewsAlert';
import { NewsPage } from './components/NewsPage';
import { BooksLibraryPage } from './components/BooksLibraryPage';
import { NotificationCenterModal } from './components/NotificationCenterModal';
import { getUnreadNotificationCount } from './utils/notificationStore';
import { getUnreadNewsCount } from './utils/newsReadStore';
import { AcademicGrade, Chapter, NewsItemRecord, SectionType } from './types';
import { api, ApiError, PublicConfig } from './utils/api';
import {
  ensureBootstrap,
  getCachedConfig,
  getCachedLibrary,
  getCachedNews,
  isConfigFresh,
  isLibraryFresh,
  setFastConfig,
  setFastLibrary,
  setFastNews,
  subscribeFastStore,
} from './utils/fastStore';
import {
  isNewsItemValidClient,
  subscribeActiveNewsCloud,
  subscribeSiteConfigCloud,
} from './utils/cloudStore';
import {
  isOfferActiveClient,
  LIBRARY_AD_DELAY_MS,
  shouldShowTimedLibraryAd,
} from './utils/rules';
import { applyRouteSeo } from './utils/seo';
import { recordDailyActivity } from './utils/streak';
import {
  isEligibleForReturnReviewPrompt,
  loadPostWhatsAppReviewState,
  PostWhatsAppReviewState,
} from './utils/orderDraft';
import { OFFICIAL_WHATSAPP_DIGITS, resolveActiveWhatsappDigits } from './config/contact';
import { isValidToolId } from './utils/studentToolsCatalog';

import {
  attemptStaleAssetRecoveryReload,
  getResolvedModule,
  isLowBandwidthOrConstrainedDevice,
  loadModuleWithRetry,
} from './utils/chunkRecovery';

function lazyWithRetry<T extends React.ComponentType<any>>(
  key: string,
  importer: () => Promise<{ default: T }>,
  devModulePath?: string
): React.FC<React.ComponentProps<T>> {
  let innerLazy = lazy(() =>
    loadModuleWithRetry(key, importer, {
      devModulePath,
      phase: 'route',
      maxAttempts: 3,
      allowStaleReload: true,
    })
  );
  let lastRetryToken = 0;

  return function RetryableRouteComponent(props: React.ComponentProps<T>) {
    const [retryToken, setRetryToken] = useState(0);
    const cached = getResolvedModule<{ default: T }>(key);
    if (cached) {
      const Resolved = cached.default;
      return <Resolved {...props} />;
    }
    if (retryToken !== lastRetryToken) {
      lastRetryToken = retryToken;
      innerLazy = lazy(() =>
        loadModuleWithRetry(key, importer, {
          devModulePath,
          phase: 'route',
          maxAttempts: 3,
          allowStaleReload: true,
        })
      );
    }
    const Comp = innerLazy;
    return (
      <LazyErrorBoundary key={retryToken} onRetry={() => setRetryToken((t) => t + 1)}>
        <Comp {...props} />
      </LazyErrorBoundary>
    );
  };
}

class LazyErrorBoundary extends React.Component<
  { children: React.ReactNode; onRetry?: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onRetry?: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-3xl mx-auto px-4 my-8" dir="rtl">
          <div className="clay-card p-6 text-center space-y-3">
            <p className="text-sm font-bold text-slate-800">
              حدث انقطاع مؤقت أثناء تحميل هذا القسم.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false });
                  this.props.onRetry?.();
                }}
                className="clay-apple-blue px-5 py-2.5 rounded-2xl text-xs font-bold text-white cursor-pointer"
              >
                إعادة المحاولة
              </button>
              <button
                type="button"
                onClick={() => void attemptStaleAssetRecoveryReload('route-manual-reload')}
                className="clay-btn px-5 py-2.5 rounded-2xl text-xs font-bold text-indigo-600 cursor-pointer"
              >
                إعادة تحميل الصفحة
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Lazy-loaded secondary views and modals with automatic cache-busting & non-sticky retry
const loadToolDetailsPage = () =>
  import('./components/ToolDetailsPage').then((m) => ({ default: m.ToolDetailsPage }));
const loadStudentToolsPage = () =>
  import('./components/tools/StudentToolsPage').then((m) => ({ default: m.StudentToolsPage }));
const loadAdminDashboard = () =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }));
const loadSubscriptionModal = () =>
  import('./components/SubscriptionModal').then((m) => ({ default: m.SubscriptionModal }));
const loadQuranPlayer = () =>
  import('./components/QuranPlayer').then((m) => ({ default: m.QuranPlayer }));
const loadReturnReviewPrompt = () =>
  import('./components/ReturnReviewPrompt').then((m) => ({ default: m.ReturnReviewPrompt }));
const loadIdrisTutorModal = () =>
  import('./components/IdrisTutorModal').then((m) => ({ default: m.IdrisTutorModal }));

const ToolDetailsPage = lazyWithRetry(
  'route:toolDetails',
  loadToolDetailsPage,
  '/src/components/ToolDetailsPage.tsx'
);
const StudentToolsPage = lazyWithRetry(
  'route:tools',
  loadStudentToolsPage,
  '/src/components/tools/StudentToolsPage.tsx'
);
const AdminDashboard = lazyWithRetry(
  'route:admin',
  loadAdminDashboard,
  '/src/components/AdminDashboard.tsx'
);
const SubscriptionModal = lazyWithRetry(
  'modal:subscription',
  loadSubscriptionModal,
  '/src/components/SubscriptionModal.tsx'
);
const QuranPlayer = lazyWithRetry(
  'modal:quran',
  loadQuranPlayer,
  '/src/components/QuranPlayer.tsx'
);
const ReturnReviewPrompt = lazyWithRetry(
  'modal:review',
  loadReturnReviewPrompt,
  '/src/components/ReturnReviewPrompt.tsx'
);
const IdrisTutorModal = lazyWithRetry(
  'route:idris',
  loadIdrisTutorModal,
  '/src/components/IdrisTutorModal.tsx'
);

const LIBRARY_AD_DISMISSED_KEY = 'crovo_library_ad_dismissed_at';
const OWNER_ADMIN_EMAIL = '3mars7bry@gmail.com';

function resolveInitialView(): AppView {
  if (typeof window === 'undefined') return 'library';
  const path = window.location.pathname.toLowerCase();
  if (
    path === '/admin' ||
    path.startsWith('/admin/') ||
    window.location.hash === '#admin' ||
    window.location.search.includes('admin=1')
  ) {
    return 'admin';
  }
  if (path === '/reviews') return 'reviews';
  if (path === '/news') return 'news';
  if (path === '/books') return 'books';
  if (path === '/tools' || path.startsWith('/tools/')) return 'tools';
  if (path === '/idris' || path.startsWith('/idris/')) return 'idris';
  if (path === '/tool') return 'toolDetails';
  return 'library';
}

function resolveToolWorkspaceOpen(): boolean {
  if (typeof window === 'undefined') return false;
  const match = window.location.pathname.match(/^\/tools\/([a-z0-9-]+)\/?$/i);
  if (!match) return false;
  return isValidToolId(match[1].toLowerCase());
}

const SectionSkeleton: React.FC = () => (
  <div className="max-w-5xl mx-auto px-3 sm:px-6 my-6">
    <div className="clay-card p-6 h-40 animate-pulse bg-white/75" />
  </div>
);

function AppContent() {
  const { user, isAuthModalOpen, openAuthModal } = useAuth();
  const { isOpen: isTelegramModalOpen } = useTelegramModal();
  const [activeView, setActiveView] = useState<AppView>(resolveInitialView);
  const [isToolWorkspaceOpen, setIsToolWorkspaceOpen] = useState<boolean>(resolveToolWorkspaceOpen);
  const [toolsNavNonce, setToolsNavNonce] = useState(0);
  const [isWelcomeModalOpen, setIsWelcomeModalOpen] = useState(false);
  const [idrisContext, setIdrisContext] = useState<IdrisContextPayload | null>(null);
  const idrisReturnViewRef = useRef<AppView>(
    resolveInitialView() === 'idris' || resolveInitialView() === 'admin' ? 'library' : resolveInitialView()
  );

  const [siteConfig, setSiteConfig] = useState<PublicConfig | null>(() => getCachedConfig());
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadNotifCount, setUnreadNotifCount] = useState(() =>
    getUnreadNotificationCount(user?.id)
  );

  useEffect(() => {
    const handleNotifUpdate = () => setUnreadNotifCount(getUnreadNotificationCount(user?.id));
    handleNotifUpdate();
    window.addEventListener('crovo_notifications_updated', handleNotifUpdate);
    window.addEventListener('storage', handleNotifUpdate);
    return () => {
      window.removeEventListener('crovo_notifications_updated', handleNotifUpdate);
      window.removeEventListener('storage', handleNotifUpdate);
    };
  }, [user?.id]);
  const [serverOffsetMs, setServerOffsetMs] = useState<number>(() => {
    const cached = getCachedConfig();
    if (cached?.serverTime) {
      const ms = Date.parse(cached.serverTime);
      if (Number.isFinite(ms)) return ms - Date.now();
    }
    return 0;
  });

  const lastSyncedConfigRef = useRef<PublicConfig | null>(siteConfig);

  const loadSiteConfig = useCallback(async () => {
    try {
      const cfg = await api.getConfig();
      if (cfg.quotaDegraded && getCachedConfig()) {
        return;
      }
      lastSyncedConfigRef.current = cfg;
      setFastConfig(cfg);
      setSiteConfig(cfg);
      const serverMs = Date.parse(cfg.serverTime);
      if (Number.isFinite(serverMs)) {
        setServerOffsetMs(serverMs - Date.now());
      }
    } catch {
      // Keep previous config safely if transient fetch fails
    }
  }, []);

  useEffect(() => {
    const unsubFast = subscribeFastStore(() => {
      const cfg = getCachedConfig();
      if (cfg && cfg !== lastSyncedConfigRef.current) {
        lastSyncedConfigRef.current = cfg;
        setSiteConfig(cfg);
        const serverMs = Date.parse(cfg.serverTime);
        if (Number.isFinite(serverMs)) {
          setServerOffsetMs(serverMs - Date.now());
        }
      }
    });
    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (!isConfigFresh()) {
        void loadSiteConfig();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      unsubFast();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [loadSiteConfig]);

  // Idle-preload secondary lazy views (StudentToolsPage, ToolDetailsPage, SubscriptionModal) so switching pages is instantaneous
  useEffect(() => {
    if (typeof window === 'undefined' || isLowBandwidthOrConstrainedDevice()) return;
    let cancelled = false;
    const preloadPages = async () => {
      const jobs: Array<[string, () => Promise<{ default: React.ComponentType<any> }>, string]> = [
        ['route:tools', loadStudentToolsPage, '/src/components/tools/StudentToolsPage.tsx'],
        ['route:toolDetails', loadToolDetailsPage, '/src/components/ToolDetailsPage.tsx'],
        ['modal:subscription', loadSubscriptionModal, '/src/components/SubscriptionModal.tsx'],
      ];
      if (activeView === 'admin') {
        jobs.push(['route:admin', loadAdminDashboard, '/src/components/AdminDashboard.tsx']);
      }
      for (const [key, loader, devPath] of jobs) {
        if (cancelled) return;
        await loadModuleWithRetry(key, loader, {
          devModulePath: devPath,
          phase: 'preload',
          maxAttempts: 2,
        }).catch(() => {});
      }
    };
    const timer = window.setTimeout(() => void preloadPages(), 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeView]);

  useEffect(() => {
    const unsubCloudCfg = subscribeSiteConfigCloud((partial) => {
      setSiteConfig((prev) => (prev ? { ...prev, ...partial } : prev));
    });
    return () => {
      unsubCloudCfg();
    };
  }, []);

  const [newsItems, setNewsItems] = useState<NewsItemRecord[]>(() => getCachedNews() || []);
  const [newsClockMs, setNewsClockMs] = useState<number>(() => Date.now());
  const [newsReadTick, setNewsReadTick] = useState(0);
  const newsSeqRef = useRef(0);
  const gotCloudNewsRef = useRef(false);

  useEffect(() => {
    const onNewsReadUpdated = () => setNewsReadTick((t) => t + 1);
    window.addEventListener('crovo_news_read_updated', onNewsReadUpdated);
    window.addEventListener('storage', onNewsReadUpdated);
    return () => {
      window.removeEventListener('crovo_news_read_updated', onNewsReadUpdated);
      window.removeEventListener('storage', onNewsReadUpdated);
    };
  }, []);

  const refreshNewsFromApi = useCallback(async () => {
    const seq = ++newsSeqRef.current;
    try {
      const res = await api.getNews();
      if (seq !== newsSeqRef.current) return;
      const next = Array.isArray(res.news) ? res.news : [];
      if (res.quotaDegraded && next.length === 0 && (getCachedNews()?.length || 0) > 0) {
        return;
      }
      setNewsItems(next);
      setFastNews(next);
    } catch {
      // Keep existing cached news on transient errors
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    gotCloudNewsRef.current = false;

    const unsubNews = subscribeActiveNewsCloud(
      (items) => {
        if (cancelled) return;
        gotCloudNewsRef.current = true;
        newsSeqRef.current += 1;
        setNewsItems(items);
        setFastNews(items);
      },
      () => {
        if (!cancelled) void refreshNewsFromApi();
      }
    );

    if (!gotCloudNewsRef.current) {
      void refreshNewsFromApi();
    }
    const pollTimer = window.setInterval(() => {
      if (!gotCloudNewsRef.current) {
        void refreshNewsFromApi();
      }
    }, 45_000);

    const clockTimer = window.setInterval(() => {
      setNewsClockMs(Date.now());
    }, 15_000);

    return () => {
      cancelled = true;
      unsubNews();
      window.clearInterval(pollTimer);
      window.clearInterval(clockTimer);
    };
  }, [refreshNewsFromApi]);

  const activeValidNews = useMemo(
    () => newsItems.filter((item) => isNewsItemValidClient(item, newsClockMs + serverOffsetMs)),
    [newsItems, newsClockMs, serverOffsetMs]
  );

  const unreadNewsCount = useMemo(
    () => getUnreadNewsCount(activeValidNews, user?.id),
    [activeValidNews, newsReadTick, user?.id]
  );

  const effectiveConfig: PublicConfig | null = React.useMemo(() => {
    if (!siteConfig) return null;
    return {
      ...siteConfig,
      offerActive: isOfferActiveClient(siteConfig, Date.now() + serverOffsetMs),
    };
  }, [siteConfig, serverOffsetMs]);

  const competitionMode = Boolean(effectiveConfig?.competitionMode);

  useEffect(() => {
    if (competitionMode && (activeView === 'toolDetails' || activeView === 'reviews')) {
      setActiveView('library');
      if (typeof window !== 'undefined' && window.location.pathname !== '/') {
        window.history.replaceState(null, '', '/');
      }
    }
  }, [competitionMode, activeView]);

  useEffect(() => {
    if (
      activeView === 'books' &&
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).has('book')
    ) {
      return;
    }
    applyRouteSeo(activeView);
  }, [activeView]);

  // Real visit & session tracking (once per initial load & periodic duration heartbeat)
  const trackedInitialRef = useRef(false);
  const sessionStartMsRef = useRef<number>(Date.now());
  useEffect(() => {
    if (trackedInitialRef.current) return;
    trackedInitialRef.current = true;
    sessionStartMsRef.current = Date.now();
    const initialPath = typeof window !== 'undefined' ? window.location.pathname : '/';
    api.trackEvent({
      eventType: 'page_view',
      path: initialPath,
    });
    api.trackEvent({
      eventType: 'session_start',
      path: initialPath,
    });
    if (activeView === 'library') {
      api.trackEvent({ eventType: 'library_open' });
    } else if (activeView === 'toolDetails') {
      api.trackEvent({ eventType: 'tool_view' });
    }
  }, [activeView]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const sendHeartbeat = () => {
      if (document.visibilityState !== 'visible') return;
      const elapsed = Math.max(5_000, Math.min(4 * 3600_000, Date.now() - sessionStartMsRef.current));
      void api.trackEvent({
        eventType: 'session_heartbeat',
        path: window.location.pathname,
        durationMs: elapsed,
      });
    };
    const interval = window.setInterval(sendHeartbeat, 120_000);
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        const elapsed = Math.max(5_000, Math.min(4 * 3600_000, Date.now() - sessionStartMsRef.current));
        void api.trackEvent({
          eventType: 'session_heartbeat',
          path: window.location.pathname,
          durationMs: elapsed,
        });
      }
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, []);

  const navigateToView = useCallback((view: AppView) => {
    setActiveView((prev) => {
      if (view === 'idris' && prev !== 'idris' && prev !== 'admin') {
        idrisReturnViewRef.current = prev;
      }
      return view;
    });
    if (view === 'tools') {
      setToolsNavNonce((n) => n + 1);
      setIsToolWorkspaceOpen(false);
    } else {
      setIsToolWorkspaceOpen(false);
    }
    if (typeof window !== 'undefined') {
      const targetPath =
        view === 'admin'
          ? '/admin'
          : view === 'toolDetails'
          ? '/tool'
          : view === 'reviews'
          ? '/reviews'
          : view === 'news'
          ? '/news'
          : view === 'books'
          ? '/books'
          : view === 'tools'
          ? '/tools'
          : view === 'idris'
          ? '/idris'
          : '/';
      if (window.location.pathname !== targetPath || window.location.hash === '#admin') {
        window.history.pushState(null, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (view === 'toolDetails') {
        api.trackEvent({ eventType: 'tool_view', path: '/tool' });
      } else if (view === 'library') {
        api.trackEvent({ eventType: 'library_open', path: '/' });
      }
    }
  }, []);

  useEffect(() => {
    const syncFromBrowser = () => {
      setActiveView(resolveInitialView());
      setIsToolWorkspaceOpen(resolveToolWorkspaceOpen());
    };
    window.addEventListener('popstate', syncFromBrowser);
    window.addEventListener('hashchange', syncFromBrowser);
    return () => {
      window.removeEventListener('popstate', syncFromBrowser);
      window.removeEventListener('hashchange', syncFromBrowser);
    };
  }, []);

  const [academicGrade, setAcademicGrade] = useState<AcademicGrade>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('student_academic_grade') as AcademicGrade;
      return saved === 'bac2' ? 'bac2' : 'bac1';
    }
    return 'bac1';
  });

  const [activeSection, setActiveSection] = useState<SectionType>('js');

  // Dynamic Library Loader with SWR cache + memory cache + single-request initial bootstrap
  const effectiveSection: SectionType = academicGrade === 'bac1' ? 'js' : activeSection;
  const libraryCacheRef = useRef<Map<string, Chapter[]>>(new Map());
  const sessionSyncedSectionsRef = useRef<Set<string>>(new Set());
  const initialBootstrapRanRef = useRef<boolean>(false);

  const [chapters, setChapters] = useState<Chapter[]>(() => {
    return getCachedLibrary(academicGrade, effectiveSection) || [];
  });
  const [loadingChapters, setLoadingChapters] = useState<boolean>(() => {
    const cached = getCachedLibrary(academicGrade, effectiveSection);
    return !(cached && cached.length > 0);
  });

  const effectiveChapters = chapters;

  const loadLibrarySection = useCallback(
    async (
      grade: AcademicGrade,
      section: SectionType,
      isCancelled?: () => boolean,
      bypassCache = false
    ) => {
      const cacheKey = `${grade}:${section}`;
      const memHit = !bypassCache ? libraryCacheRef.current.get(cacheKey) : undefined;
      const swrHit = !bypassCache ? memHit || getCachedLibrary(grade, section) : undefined;

      if (swrHit && swrHit.length > 0) {
        libraryCacheRef.current.set(cacheKey, swrHit);
        setChapters(swrHit);
        setLoadingChapters(false);
        if (sessionSyncedSectionsRef.current.has(cacheKey) || (initialBootstrapRanRef.current && isLibraryFresh(grade, section))) {
          sessionSyncedSectionsRef.current.add(cacheKey);
          return;
        }
      } else {
        setLoadingChapters(true);
      }

      try {
        if (!bypassCache && !initialBootstrapRanRef.current) {
          initialBootstrapRanRef.current = true;
          const boot = await ensureBootstrap(grade, section);
          if (isCancelled?.()) return;
          libraryCacheRef.current.set(cacheKey, boot.library.chapters);
          sessionSyncedSectionsRef.current.add(cacheKey);
          setChapters(boot.library.chapters);
          setLoadingChapters(false);
          return;
        }

        const res = await api.getLibrary(grade, section);
        if (isCancelled?.()) return;
        libraryCacheRef.current.set(cacheKey, res.chapters);
        sessionSyncedSectionsRef.current.add(cacheKey);
        setFastLibrary(grade, section, res.chapters);
        setChapters(res.chapters);
        setLoadingChapters(false);
      } catch (err) {
        if ((err instanceof DOMException && err.name === 'AbortError') || (err instanceof ApiError && err.isCancelled)) return;
        if (swrHit && swrHit.length > 0) {
          if (!isCancelled?.()) setLoadingChapters(false);
          return;
        }
        // Fallback: lazily import static data module only if API unavailable
        try {
          const mod = await import('./data/chaptersData');
          if (isCancelled?.()) return;
          const fallback =
            grade === 'bac1'
              ? mod.chaptersBac1Js
              : section === 'js'
              ? mod.chaptersBac2Js
              : section === 'py'
              ? mod.chaptersPy
              : mod.chaptersFin;
          libraryCacheRef.current.set(cacheKey, fallback);
          setChapters(fallback);
        } catch {
          // ignore
        } finally {
          if (!isCancelled?.()) setLoadingChapters(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (activeView === 'admin' && !siteConfig) {
      void loadSiteConfig();
    }
  }, [activeView, siteConfig, loadSiteConfig]);

  useEffect(() => {
    if (activeView === 'admin') return;
    let cancelled = false;
    void loadLibrarySection(academicGrade, effectiveSection, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [academicGrade, effectiveSection, activeView, loadLibrarySection]);

  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [isQuranModalOpen, setIsQuranModalOpen] = useState(false);
  const [returnReviewState, setReturnReviewState] = useState<PostWhatsAppReviewState | null>(null);

  const isPreviewRichAd =
    typeof window !== 'undefined' && window.location.search.includes('adPreview=1');

  const [copyCount, setCopyCount] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('student_copy_count');
      return saved ? parseInt(saved, 10) : 0;
    }
    return 0;
  });
  const [showCopyAd, setShowCopyAd] = useState<boolean>(isPreviewRichAd);
  const [hasReachedAdDelay, setHasReachedAdDelay] = useState(false);
  const [hasShownAdThisVisit, setHasShownAdThisVisit] = useState(isPreviewRichAd);

  const libraryPopupUnit = useMemo(
    () =>
      effectiveConfig?.ads?.find(
        (a) => a.systemKey === 'library_popup' || a.id === 'ad_library_popup'
      ),
    [effectiveConfig?.ads]
  );

  const welcomeBannerUnit = useMemo(
    () =>
      effectiveConfig?.ads?.find(
        (a) => a.systemKey === 'welcome_banner' || a.id === 'ad_welcome_banner'
      ),
    [effectiveConfig?.ads]
  );

  const delayMs =
    typeof libraryPopupUnit?.behavior?.delaySeconds === 'number' &&
    libraryPopupUnit.behavior.delaySeconds >= 5
      ? libraryPopupUnit.behavior.delaySeconds * 1000
      : typeof effectiveConfig?.libraryAd?.delaySeconds === 'number' &&
        effectiveConfig.libraryAd.delaySeconds >= 5
      ? effectiveConfig.libraryAd.delaySeconds * 1000
      : LIBRARY_AD_DELAY_MS;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setHasReachedAdDelay(true);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  useEffect(() => {
    if (competitionMode || !hasReachedAdDelay || hasShownAdThisVisit) return;
    let lastDismissedAtMs: number | null = null;
    try {
      const raw = localStorage.getItem(LIBRARY_AD_DISMISSED_KEY);
      if (raw !== null) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed)) lastDismissedAtMs = parsed;
      }
    } catch {
      // Ignore storage read errors
    }

    const nowMs = Date.now() + serverOffsetMs;
    const isMobileNow = typeof window !== 'undefined' ? window.innerWidth < 640 : false;
    const unitLive = libraryPopupUnit ? resolveAdEffectiveStatus(libraryPopupUnit, nowMs).isLive : true;
    const unitDeviceOk = libraryPopupUnit
      ? libraryPopupUnit.behavior.deviceTarget === 'both' ||
        (libraryPopupUnit.behavior.deviceTarget === 'mobile' && isMobileNow) ||
        (libraryPopupUnit.behavior.deviceTarget === 'desktop' && !isMobileNow)
      : true;
    const unitPageOk = libraryPopupUnit
      ? libraryPopupUnit.behavior.pages.includes('all') ||
        libraryPopupUnit.behavior.pages.includes(
          activeView === 'admin' || activeView === 'news' || activeView === 'tools' || activeView === 'idris'
            ? 'library'
            : activeView
        )
      : true;

    const canShow =
      unitLive &&
      unitDeviceOk &&
      unitPageOk &&
      shouldShowTimedLibraryAd({
        enabled: effectiveConfig?.libraryAd?.enabled ?? true,
        isAdminView: activeView === 'admin',
        hasOtherModalOpen:
          isSubModalOpen || isQuranModalOpen || isAuthModalOpen || isWelcomeModalOpen || isTelegramModalOpen,
        lastDismissedAtMs,
        cooldownHours:
          libraryPopupUnit?.behavior?.cooldownHours ?? effectiveConfig?.libraryAd?.cooldownHours,
      });

    if (canShow) {
      setShowCopyAd(true);
      setHasShownAdThisVisit(true);
    }
  }, [
    competitionMode,
    hasReachedAdDelay,
    hasShownAdThisVisit,
    effectiveConfig?.libraryAd?.enabled,
    effectiveConfig?.libraryAd?.cooldownHours,
    libraryPopupUnit,
    serverOffsetMs,
    activeView,
    isSubModalOpen,
    isQuranModalOpen,
    isAuthModalOpen,
    isWelcomeModalOpen,
    isTelegramModalOpen,
  ]);

  const handleCloseTimedLibraryAd = useCallback(() => {
    setShowCopyAd(false);
    setHasShownAdThisVisit(true);
    try {
      localStorage.setItem(LIBRARY_AD_DISMISSED_KEY, String(Date.now()));
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const [xp, setXp] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('student_xp');
      return saved ? parseInt(saved, 10) : 50;
    }
    return 50;
  });

  const [completedQuestions, setCompletedQuestions] = useState<Record<string, boolean>>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('student_completed_qs');
      return saved ? JSON.parse(saved) : {};
    }
    return {};
  });
  const completedQuestionsRef = useRef<Record<string, boolean>>(completedQuestions);
  const xpRef = useRef<number>(xp);

  const currentLevel = Math.floor(xp / 100) + 1;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('dark');
      try {
        localStorage.removeItem('smart_theme');
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const checkReturnReviewEligibility = useCallback(() => {
    if (competitionMode || activeView === 'admin' || isSubModalOpen || isQuranModalOpen) return;
    const state = loadPostWhatsAppReviewState();
    if (isEligibleForReturnReviewPrompt(state)) {
      setReturnReviewState(state);
    }
  }, [competitionMode, activeView, isSubModalOpen, isQuranModalOpen]);

  useEffect(() => {
    checkReturnReviewEligibility();
    const onFocus = () => checkReturnReviewEligibility();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkReturnReviewEligibility();
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [checkReturnReviewEligibility]);

  const handleSelectGrade = useCallback((grade: AcademicGrade) => {
    setAcademicGrade(grade);
    localStorage.setItem('student_academic_grade', grade);
    if (grade === 'bac1') {
      setActiveSection('js');
    }
  }, []);

  const handleCompleteQuestion = useCallback((key: string) => {
    if (completedQuestionsRef.current[key]) return;
    const nextCompleted = { ...completedQuestionsRef.current, [key]: true };
    completedQuestionsRef.current = nextCompleted;
    localStorage.setItem('student_completed_qs', JSON.stringify(nextCompleted));
    setCompletedQuestions(nextCompleted);

    const nextXp = xpRef.current + 25;
    xpRef.current = nextXp;
    localStorage.setItem('student_xp', String(nextXp));
    setXp(nextXp);
    recordDailyActivity(user?.id);
  }, [user?.id]);

  const handleCopyTrigger = useCallback(() => {
    setCopyCount((prev) => {
      const nextCount = prev + 1;
      localStorage.setItem('student_copy_count', String(nextCount));
      return nextCount;
    });
  }, []);

  const scrollToLibrary = useCallback(() => {
    if (activeView !== 'library') {
      navigateToView('library');
    }
    window.setTimeout(() => {
      const el = document.getElementById('solutions-library');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }, [activeView, navigateToView]);

  const scrollToHelp = useCallback(() => {
    if (activeView !== 'library') {
      navigateToView('library');
    }
    window.setTimeout(() => {
      const el = document.getElementById('help-center');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  }, [activeView, navigateToView]);

  const openToolDetails = useCallback(() => navigateToView('toolDetails'), [navigateToView]);
  const openReviewsPage = useCallback(() => navigateToView('reviews'), [navigateToView]);
  const openAdminView = useCallback(() => navigateToView('admin'), [navigateToView]);
  const exitAdminView = useCallback(() => navigateToView('library'), [navigateToView]);
  const [subModalInitialChannel, setSubModalInitialChannel] = useState<'whatsapp' | 'telegram'>('whatsapp');
  const openSubscriptionModal = useCallback((channel: 'whatsapp' | 'telegram' = 'whatsapp') => {
    setSubModalInitialChannel(channel);
    setIsSubModalOpen(true);
  }, []);
  const closeSubModal = useCallback(() => setIsSubModalOpen(false), []);
  const openQuranModal = useCallback(() => setIsQuranModalOpen(true), []);
  const closeQuranModal = useCallback(() => setIsQuranModalOpen(false), []);
  const handleSelectSection = useCallback((sec: SectionType) => setActiveSection(sec), []);

  const handleAdminConfigUpdated = useCallback(() => {
    libraryCacheRef.current.clear();
    sessionSyncedSectionsRef.current.clear();
    loadSiteConfig();
    loadLibrarySection(academicGrade, effectiveSection, undefined, true);
    void refreshNewsFromApi();
  }, [loadSiteConfig, loadLibrarySection, academicGrade, effectiveSection, refreshNewsFromApi]);

  const adminWhatsappDisplay = useMemo(
    () => resolveActiveWhatsappDigits(effectiveConfig) || OFFICIAL_WHATSAPP_DIGITS,
    [effectiveConfig]
  );

  const adActions: AdActionHandlers = useMemo(
    () => ({
      onOpenSubscription: () => openSubscriptionModal('whatsapp'),
      onExploreTool: openToolDetails,
      onOpenReviews: openReviewsPage,
      onScrollToLibrary: scrollToLibrary,
      onScrollToHelp: scrollToHelp,
      onOpenAuth: () => openAuthModal('سجل دخولك لحفظ تقدمك ونقاطك'),
    }),
    [openSubscriptionModal, openToolDetails, openReviewsPage, scrollToLibrary, scrollToHelp, openAuthModal]
  );

  const hasBlockingModalOpen =
    isSubModalOpen ||
    isQuranModalOpen ||
    showCopyAd ||
    Boolean(returnReviewState) ||
    isAuthModalOpen ||
    isWelcomeModalOpen ||
    isTelegramModalOpen;

  return (
    <div
      className={`${
        activeView === 'idris' ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'
      } bg-[#EEF2F7] text-slate-800 font-['iOS15Arabic',_'Cairo',_sans-serif] flex flex-col relative selection:bg-indigo-500 selection:text-white`}
    >
      <div className="sticky top-0 z-40 w-full shrink-0">
        {activeView !== 'admin' && !competitionMode && (
          <div className="w-full shadow-xs">
            <PromoTopBanner
              config={effectiveConfig}
              serverOffsetMs={serverOffsetMs}
              onOpenSubscription={openSubscriptionModal}
              onExploreTool={openToolDetails}
              onOpenReviews={openReviewsPage}
              onScrollToLibrary={scrollToLibrary}
              onScrollToHelp={scrollToHelp}
              activeView={activeView === 'news' || activeView === 'tools' || activeView === 'idris' ? 'library' : activeView}
            />
          </div>
        )}

        <div className="w-full">
          <Navbar
            activeView={activeView}
            onSelectView={navigateToView}
            onOpenHelp={scrollToHelp}
            onOpenIdris={() => navigateToView('idris')}
            onOpenNotifications={() => setNotificationsOpen(true)}
            xp={xp}
            level={currentLevel}
            unreadNewsCount={unreadNewsCount}
            unreadNotificationCount={unreadNotifCount}
            competitionMode={competitionMode}
            hideBottomDock={activeView === 'idris' || (activeView === 'tools' && isToolWorkspaceOpen)}
          />
        </div>

        <NotificationCenterModal
          isOpen={notificationsOpen}
          onClose={() => setNotificationsOpen(false)}
          onNavigateView={(v) => navigateToView(v as AppView)}
        />

        {activeView !== 'admin' && (
          <NewsTickerBar items={activeValidNews} onOpenNewsPage={() => navigateToView('news')} />
        )}
      </div>

      <main className={activeView === 'idris' ? 'flex-1 min-h-0 flex flex-col overflow-hidden' : 'flex-1 flex flex-col'}>
        {activeView === 'admin' ? (
          <LazyErrorBoundary>
            <Suspense fallback={<SectionSkeleton />}>
              <AdminDashboard onBackToSite={exitAdminView} onConfigUpdated={handleAdminConfigUpdated} />
            </Suspense>
          </LazyErrorBoundary>
        ) : activeView === 'news' ? (
          <NewsPage items={activeValidNews} onBackToLibrary={() => navigateToView('library')} />
        ) : activeView === 'books' ? (
          <BooksLibraryPage onBackToLibrary={() => navigateToView('library')} />
        ) : activeView === 'tools' ? (
          <LazyErrorBoundary>
            <Suspense fallback={<SectionSkeleton />}>
              <StudentToolsPage
                onBackToLibrary={() => navigateToView('library')}
                resetNonce={toolsNavNonce}
                onActiveToolChange={setIsToolWorkspaceOpen}
              />
            </Suspense>
          </LazyErrorBoundary>
        ) : activeView === 'idris' ? (
          <LazyErrorBoundary>
            <Suspense fallback={<SectionSkeleton />}>
              <IdrisTutorModal
                isOpen
                pageMode
                initialContext={idrisContext}
                onClose={() => navigateToView(idrisReturnViewRef.current)}
                onClearContext={() => setIdrisContext(null)}
              />
            </Suspense>
          </LazyErrorBoundary>
        ) : activeView === 'reviews' && !competitionMode ? (
          <>
            <AdSlot
              placement="reviews_page"
              view="reviews"
              config={effectiveConfig}
              serverOffsetMs={serverOffsetMs}
              actions={adActions}
            />
            <CommentsSection fullPageMode onBackToLibrary={() => navigateToView('library')} />
          </>
        ) : (
          <>
            {activeView === 'toolDetails' && !competitionMode ? (
              <>
                <AdSlot
                  placement="tool_page"
                  view="toolDetails"
                  config={effectiveConfig}
                  serverOffsetMs={serverOffsetMs}
                  actions={adActions}
                />
                <LazyErrorBoundary>
                  <Suspense fallback={<SectionSkeleton />}>
                    <ToolDetailsPage
                      config={effectiveConfig}
                      onBackToLibrary={() => navigateToView('library')}
                      onOpenSubscription={openSubscriptionModal}
                    />
                  </Suspense>
                </LazyErrorBoundary>
              </>
            ) : (
              <>
                {!competitionMode && (
                  <>
                    <OptionalWelcomeBanner
                      adUnit={welcomeBannerUnit}
                      config={effectiveConfig}
                      onOpenSubscription={openSubscriptionModal}
                      onExploreTool={openToolDetails}
                      onOpenReviews={openReviewsPage}
                    />

                    <AdSlot
                      placement="hero_above"
                      view="library"
                      config={effectiveConfig}
                      serverOffsetMs={serverOffsetMs}
                      actions={adActions}
                    />
                  </>
                )}

                <HeroSection
                  onScrollToLibrary={scrollToLibrary}
                  onOpenToolDetails={openToolDetails}
                  onOpenSubscription={openSubscriptionModal}
                  onOpenBooks={() => navigateToView('books')}
                  competitionMode={competitionMode}
                />

                {!competitionMode && (
                  <>
                    <HeroPromoSection
                      config={effectiveConfig}
                      onExploreTool={openToolDetails}
                      onOpenSubscription={openSubscriptionModal}
                      onOpenReviews={openReviewsPage}
                      onScrollToLibrary={scrollToLibrary}
                      onScrollToHelp={scrollToHelp}
                    />

                    <AdSlot
                      placement="hero_below"
                      view="library"
                      config={effectiveConfig}
                      serverOffsetMs={serverOffsetMs}
                      actions={adActions}
                    />

                    <AdSlot
                      placement="library_top"
                      view="library"
                      config={effectiveConfig}
                      serverOffsetMs={serverOffsetMs}
                      actions={adActions}
                    />
                  </>
                )}

                <SolutionsLibrary
                  chapters={effectiveChapters}
                  loadingChapters={loadingChapters}
                  academicGrade={academicGrade}
                  onSelectGrade={handleSelectGrade}
                  activeSection={activeSection}
                  onSelectSection={handleSelectSection}
                  completedQuestions={completedQuestions}
                  onCompleteQuestion={handleCompleteQuestion}
                  onCopyTrigger={handleCopyTrigger}
                  onOpenToolDetails={openToolDetails}
                  onOpenSubscription={openSubscriptionModal}
                  competitionMode={competitionMode}
                  onAskIdris={(ctx) => {
                    const gradeLabel = academicGrade === 'bac1' ? 'أولى بكالوريا' : 'تانية بكالوريا';
                    const subjectLabel =
                      activeSection === 'js'
                        ? 'Java (QUREO)'
                        : activeSection === 'py'
                        ? 'Python (QUREO)'
                        : 'الثقافة المالية';
                    setIdrisContext({
                      grade: gradeLabel,
                      subject: subjectLabel,
                      ...ctx,
                    });
                    navigateToView('idris');
                  }}
                />

                {!competitionMode && (
                  <AdSlot
                    placement="library_bottom"
                    view="library"
                    config={effectiveConfig}
                    serverOffsetMs={serverOffsetMs}
                    actions={adActions}
                  />
                )}
              </>
            )}

            {!competitionMode && <CommentsSection onOpenAllReviews={openReviewsPage} />}

            <HelpCenterSection
              adminWhatsappDisplay={adminWhatsappDisplay}
              config={effectiveConfig}
              onOpenToolDetails={openToolDetails}
              onOpenSubscription={openSubscriptionModal}
              competitionMode={competitionMode}
            />

            <CommunitySection config={effectiveConfig} competitionMode={competitionMode} />

            {!competitionMode && (
              <AdSlot
                placement="footer_above"
                view={activeView}
                config={effectiveConfig}
                serverOffsetMs={serverOffsetMs}
                actions={adActions}
              />
            )}
          </>
        )}
      </main>

      {activeView !== 'idris' && !(activeView === 'tools' && isToolWorkspaceOpen) && (
        <ContactFooter
          config={effectiveConfig}
          onOpenQuran={openQuranModal}
          onOpenDemo={openToolDetails}
          onOpenReviews={openReviewsPage}
          onOpenHelp={scrollToHelp}
          onOpenSubscription={openSubscriptionModal}
          onOpenAdmin={openAdminView}
          canAccessAdmin={Boolean(
            user?.email?.toLowerCase() === OWNER_ADMIN_EMAIL &&
              user?.role === 'admin' &&
              user?.isOwnerAdmin === true
          )}
          competitionMode={competitionMode}
        />
      )}

      {activeView !== 'admin' && (
        <NotificationPrompt notificationsEnabled={effectiveConfig?.notificationsEnabled ?? true} />
      )}

      {activeView !== 'admin' && (
        <BreakingNewsAlert items={activeValidNews} onOpenNewsPage={() => navigateToView('news')} />
      )}

      {!competitionMode && (
        <>
          <CopyAdBanner
            isVisible={showCopyAd}
            onClose={handleCloseTimedLibraryAd}
            adConfig={effectiveConfig?.libraryAd}
            fullAdUnit={libraryPopupUnit}
            config={effectiveConfig}
            onLearnMore={openToolDetails}
            onOpenSubscription={openSubscriptionModal}
            actions={adActions}
            forceTemplateMode={isPreviewRichAd ? 'rich_crovo' : undefined}
          />

          <AdOverlayManager
            config={effectiveConfig}
            activeView={
              activeView === 'news' || activeView === 'tools' || activeView === 'idris'
                ? 'library'
                : activeView
            }
            serverOffsetMs={serverOffsetMs}
            hasBlockingModalOpen={hasBlockingModalOpen}
            actions={adActions}
          />
        </>
      )}

      <AuthModal />
      <FirstVisitWelcomeModal
        onVisibilityChange={setIsWelcomeModalOpen}
        competitionMode={competitionMode}
      />
      <TelegramInviteModal competitionMode={competitionMode} />

      {!competitionMode && returnReviewState && activeView !== 'admin' && !isSubModalOpen && !isQuranModalOpen && (
        <LazyErrorBoundary>
          <Suspense fallback={null}>
            <ReturnReviewPrompt
              reviewState={returnReviewState}
              onClose={() => setReturnReviewState(null)}
              onSubmitted={() => {
                setReturnReviewState((prev) =>
                  prev
                    ? {
                        ...prev,
                        submittedOrderCodes: [...prev.submittedOrderCodes, prev.lastOrderCode],
                      }
                    : null
                );
              }}
            />
          </Suspense>
        </LazyErrorBoundary>
      )}

      {!competitionMode && isSubModalOpen && (
        <LazyErrorBoundary>
          <Suspense fallback={null}>
            <SubscriptionModal
              isOpen={isSubModalOpen}
              onClose={closeSubModal}
              config={effectiveConfig}
              serverOffsetMs={serverOffsetMs}
              initialChannel={subModalInitialChannel}
            />
          </Suspense>
        </LazyErrorBoundary>
      )}

      {isQuranModalOpen && (
        <LazyErrorBoundary>
          <Suspense fallback={null}>
            <QuranPlayer
              isOpen={isQuranModalOpen}
              onClose={closeQuranModal}
            />
          </Suspense>
        </LazyErrorBoundary>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <TelegramModalProvider>
        <AppContent />
      </TelegramModalProvider>
    </AuthProvider>
  );
}
