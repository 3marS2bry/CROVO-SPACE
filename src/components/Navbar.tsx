import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookMarked,
  BookOpen,
  Flame,
  HelpCircle,
  LogOut,
  MessageSquare,
  Newspaper,
  User,
  Wrench,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getStreakState } from '../utils/streak';

export type AppView = 'library' | 'toolDetails' | 'reviews' | 'news' | 'books' | 'tools' | 'idris' | 'admin';

interface NavbarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onOpenHelp: () => void;
  onOpenIdris?: () => void;
  onOpenNotifications?: () => void;
  xp: number;
  level: number;
  unreadNewsCount?: number;
  unreadNotificationCount?: number;
  competitionMode?: boolean;
  hideBottomDock?: boolean;
}

const IdrisOutlineAiIcon: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"
    aria-hidden="true"
  >
    <path d="M12 3L14.3 8.7L20 11L14.3 13.3L12 19L9.7 13.3L4 11L9.7 8.7L12 3Z" />
    <path d="M19 3.5V6.5M17.5 5H20.5" />
  </svg>
);

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onSelectView,
  onOpenHelp,
  onOpenIdris,
  onOpenNotifications,
  xp,
  level,
  unreadNewsCount = 0,
  unreadNotificationCount = 0,
  competitionMode = false,
  hideBottomDock = false,
}) => {
  const { user, openAuthModal, logout } = useAuth();
  const [streakDays, setStreakDays] = useState<number>(() => getStreakState(user?.id).currentStreak);
  const [dockVisible, setDockVisible] = useState(true);
  const lastScrollYRef = useRef<number>(typeof window !== 'undefined' ? window.scrollY : 0);

  useEffect(() => {
    setStreakDays(getStreakState(user?.id).currentStreak);
  }, [user?.id]);

  useEffect(() => {
    const syncStreak = () => setStreakDays(getStreakState(user?.id).currentStreak);
    window.addEventListener('crovo:streak-updated', syncStreak);
    window.addEventListener('storage', syncStreak);
    return () => {
      window.removeEventListener('crovo:streak-updated', syncStreak);
      window.removeEventListener('storage', syncStreak);
    };
  }, [user?.id]);

  useEffect(() => {
    setDockVisible(true);
  }, [activeView]);

  useEffect(() => {
    if (typeof window === 'undefined' || activeView === 'admin' || hideBottomDock) return;
    let rafId = 0;

    const updateDockOnScroll = () => {
      rafId = 0;
      const currentY = Math.max(0, window.scrollY || window.pageYOffset || 0);
      const prevY = lastScrollYRef.current;
      const deltaY = currentY - prevY;
      lastScrollYRef.current = currentY;

      const docEl = document.documentElement;
      const nearBottom = docEl.scrollHeight - window.innerHeight - currentY < 80;

      if (currentY <= 24 || nearBottom) {
        setDockVisible(true);
        return;
      }
      if (deltaY > 8 && currentY > 80) {
        setDockVisible(false);
        return;
      }
      if (deltaY < -6) {
        setDockVisible(true);
      }
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateDockOnScroll);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [activeView, hideBottomDock]);

  type NavItemDef = {
    key: AppView;
    testId: string;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: boolean;
    onClick?: () => void;
  };

  const libraryItem: NavItemDef = {
    key: 'library',
    testId: 'nav-library-btn',
    label: 'المكتبة التعليمية',
    shortLabel: 'المكتبة',
    icon: <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />,
  };
  const booksItem: NavItemDef = {
    key: 'books',
    testId: 'nav-books-btn',
    label: 'الكتب والمذكرات',
    shortLabel: 'الكتب',
    icon: <BookMarked className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />,
  };
  const toolsItem: NavItemDef = {
    key: 'tools',
    testId: 'nav-tools-btn',
    label: 'أدوات الطالب',
    shortLabel: 'أدوات',
    icon: <Wrench className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />,
  };
  const idrisItem: NavItemDef = {
    key: 'idris',
    testId: 'nav-idris-btn',
    label: 'إدريس',
    shortLabel: 'إدريس',
    icon: <IdrisOutlineAiIcon />,
    onClick: onOpenIdris,
  };
  const toolDetailsItem: NavItemDef = {
    key: 'toolDetails',
    testId: 'nav-tool-btn',
    label: 'الأداة التجارية',
    shortLabel: 'الأداة',
    icon: <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-amber-500 fill-amber-400" />,
  };
  const reviewsItem: NavItemDef = {
    key: 'reviews',
    testId: 'nav-reviews-btn',
    label: 'الآراء والتقييمات',
    shortLabel: 'التقييمات',
    icon: <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />,
  };
  const newsItem: NavItemDef = {
    key: 'news',
    testId: 'nav-news-btn',
    label: 'الأخبار والتنبيهات',
    shortLabel: 'الأخبار',
    icon: <Newspaper className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />,
    badge: unreadNewsCount > 0,
  };

  const navItems: NavItemDef[] = competitionMode
    ? [libraryItem, booksItem, idrisItem, toolsItem, newsItem]
    : [libraryItem, booksItem, toolsItem, idrisItem, toolDetailsItem, reviewsItem, newsItem];

  return (
    <>
      <header className="relative w-full max-w-full overflow-x-clip bg-[#EEF2F7]/96 border-b border-white/80 shadow-xs backdrop-blur-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand: CROVO SPACE */}
          <button
            type="button"
            onClick={() => onSelectView('library')}
            className="cursor-pointer flex items-center gap-2 min-w-0 shrink-0 group select-none text-right"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl clay-card flex items-center justify-center p-1 transform group-hover:scale-105 transition-transform bg-white/95 shadow-sm shrink-0">
              <img
                src="/icon-192.png"
                alt="CROVO SPACE"
                width={36}
                height={36}
                className="w-full h-full object-contain rounded-lg"
                onError={(e) => {
                  (e.currentTarget as HTMLElement).style.display = 'none';
                }}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm sm:text-base font-black font-ios text-slate-900 tracking-tight leading-none whitespace-nowrap">
                  CROVO SPACE
                </span>
                <span className="text-[9px] px-1.5 py-0.5 rounded-full clay-inset text-indigo-600 font-bold font-decorative hidden lg:inline-block">
                  مكتبة الحلول
                </span>
              </div>
              <div className="text-[10px] sm:text-[11px] font-semibold text-indigo-600 font-decorative mt-0.5 leading-none tracking-wide whitespace-nowrap">
                𝕯𝖊𝖛 : عُـمـر صَـبـري
              </div>
            </div>
          </button>

          {/* Compact Header Utility Controls: Streak + XP/Level + Auth + Help */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div
              data-testid="nav-streak-pill"
              title={`سلسلة المواظبة اليومية: ${streakDays} أيام`}
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-full clay-inset text-xs font-bold text-amber-700 font-ios bg-amber-50/85 border border-amber-200/70 leading-none shrink-0 tabular-nums cursor-help"
            >
              <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
              <span className="font-mono font-black leading-none">{streakDays}</span>
              <span className="hidden sm:inline leading-none">أيام</span>
            </div>

            <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full clay-inset text-xs font-bold text-slate-700 font-ios">
              <span className="w-2 h-2 rounded-full bg-indigo-500" />
              <span>مستوى {level}</span>
              <span className="text-indigo-600 font-mono">({xp} XP)</span>
            </div>

            {user ? (
              <div className="flex items-center gap-1">
                <span
                  data-testid="nav-user-pill"
                  title={`${user.name}${user.serialNumber ? ` · ${user.serialNumber}` : ''}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full clay-inset text-xs font-bold text-indigo-700 font-ios max-w-[120px] sm:max-w-[180px] truncate"
                >
                  <User className="w-3.5 h-3.5 shrink-0 text-indigo-600" />
                  <span className="truncate">{user.name.split(' ')[0]}</span>
                  {user.serialNumber && (
                    <span
                      data-testid="nav-user-serial"
                      dir="ltr"
                      className="hidden sm:inline-block px-1.5 py-0.5 rounded-md bg-indigo-100/90 text-[10px] font-mono font-black text-indigo-700 shrink-0"
                    >
                      {user.serialNumber}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  title="تسجيل الخروج"
                  aria-label="تسجيل الخروج"
                  data-testid="nav-logout-btn"
                  className="p-2 rounded-full clay-btn text-slate-500 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-testid="nav-login-btn"
                onClick={() => openAuthModal()}
                aria-label="تسجيل الدخول أو إنشاء حساب"
                className="px-3 py-1.5 rounded-full clay-purple-soft text-xs font-bold font-ios flex items-center gap-1 justify-center whitespace-nowrap cursor-pointer"
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span>دخول</span>
              </button>
            )}

            {onOpenNotifications && (
              <button
                type="button"
                onClick={onOpenNotifications}
                title="مركز الإشعارات"
                aria-label="مركز الإشعارات"
                className="relative p-2 rounded-full clay-btn text-slate-600 hover:text-indigo-600 flex items-center justify-center cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-mono font-black flex items-center justify-center shadow-xs">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenHelp}
              title="مركز المساعدة"
              aria-label="مركز المساعدة"
              className="p-2 rounded-full clay-btn text-slate-600 hover:text-indigo-600 flex items-center justify-center cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Compact Floating Bottom Navigation Bar */}
      {activeView !== 'admin' && !hideBottomDock && (
        <div
          data-testid="floating-bottom-nav-wrap"
          className={`fixed bottom-[calc(env(safe-area-inset-bottom,0px)+10px)] sm:bottom-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-20px)] sm:w-[calc(100vw-40px)] max-w-2xl transition-[transform,opacity] duration-200 ease-out ${
            dockVisible
              ? 'translate-y-0 opacity-100 pointer-events-auto'
              : 'translate-y-24 opacity-0 pointer-events-none'
          }`}
        >
          <nav
            aria-label="التنقل الرئيسي"
            dir="rtl"
            className="grid grid-flow-col auto-cols-fr items-center gap-1.5 px-2 sm:px-4 py-1 sm:py-1.5 rounded-3xl sm:rounded-full bg-[#EEF2F7]/96 backdrop-blur-md border border-white/95 shadow-[0_10px_28px_rgba(79,70,229,0.16),0_4px_12px_rgba(148,163,184,0.24)] overflow-x-auto w-full"
          >
            {navItems.map((item) => {
              const isActive = activeView === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  data-testid={item.testId}
                  onClick={() => {
                    if (item.onClick) {
                      item.onClick();
                    } else {
                      onSelectView(item.key);
                    }
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.label}
                  className={`relative min-w-0 min-h-[40px] sm:min-h-[36px] px-1.5 sm:px-3 py-1 rounded-2xl sm:rounded-full transition-all duration-150 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 font-ios whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'clay-pill-active text-indigo-700 font-black shadow-sm scale-102'
                      : 'text-slate-600 hover:text-indigo-600 hover:bg-white/80 font-bold'
                  }`}
                >
                  {item.icon}
                  <span className="text-[10px] sm:text-xs leading-none">
                    {item.shortLabel}
                  </span>
                  {item.badge && (
                    <span
                      data-testid="nav-news-unread-dot"
                      aria-label={`${unreadNewsCount} أخبار غير مقروءة`}
                      className="absolute top-1 right-1 sm:static w-2 h-2 rounded-full bg-rose-600 shrink-0"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      )}
    </>
  );
};

