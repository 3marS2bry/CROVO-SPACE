import React, { useEffect, useState } from 'react';
import { ArrowDown, Zap, CheckCircle2, ShieldCheck, Sparkles, BookOpen, ThumbsUp } from 'lucide-react';
import { api, ApiError, notifyLikesUpdated } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { getFirebaseUid, logCloudActivity, toggleToolLikeCloud } from '../utils/cloudStore';
import { getCachedToolLikes, hasCompletedInitialBootstrap, setFastToolLikes, subscribeFastStore } from '../utils/fastStore';
import { getPublishedCurriculumStats } from '../utils/curriculumStats';

interface HeroSectionProps {
  onScrollToLibrary: () => void;
  onOpenToolDetails: () => void;
  onOpenSubscription: (channel?: 'whatsapp' | 'telegram') => void;
  onOpenBooks?: () => void;
  competitionMode?: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onScrollToLibrary,
  onOpenToolDetails,
  onOpenSubscription,
  onOpenBooks,
  competitionMode = false,
}) => {
  const { user, isCloudUser, openAuthModal } = useAuth();
  const [cloudLikesCount, setCloudLikesCount] = useState(() => getCachedToolLikes().count);
  const [cloudHasLiked, setCloudHasLiked] = useState(false);
  const [apiLikesCount, setApiLikesCount] = useState(() => getCachedToolLikes().count);
  const [apiHasLiked, setApiHasLiked] = useState(() => getCachedToolLikes().liked);
  const [likesResolved, setLikesResolved] = useState(() => getCachedToolLikes().resolved);
  const [liking, setLiking] = useState(false);
  const [browseBurst, setBrowseBurst] = useState(false);

  const likesCount = Math.max(apiLikesCount, cloudLikesCount);
  const hasLiked = isCloudUser ? (apiHasLiked || cloudHasLiked) : apiHasLiked;

  useEffect(() => {
    let mounted = true;

    const unsubFast = subscribeFastStore(() => {
      if (!mounted) return;
      const cached = getCachedToolLikes();
      if (cached.resolved) {
        setApiLikesCount(cached.count);
        setApiHasLiked(cached.liked);
        setLikesResolved(true);
      }
    });

    if (user?.id || (hasCompletedInitialBootstrap() && !getCachedToolLikes().resolved)) {
      api
        .getLikes('tool')
        .then((res) => {
          if (!mounted) return;
          if (res.quotaDegraded && res.count === 0 && getCachedToolLikes().count > 0) {
            setApiHasLiked(res.liked);
            setLikesResolved(true);
            return;
          }
          setApiLikesCount(res.count);
          setApiHasLiked(res.liked);
          setLikesResolved(true);
          if (!res.quotaDegraded || res.count > 0) {
            setFastToolLikes(res);
          }
        })
        .catch(() => {});
    }

    const onLikesUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<{ itemKey: string; count: number; liked: boolean }>).detail;
      if (detail?.itemKey === 'tool') {
        setApiLikesCount(detail.count);
        setApiHasLiked(detail.liked);
        setLikesResolved(true);
      }
    };
    window.addEventListener('crovo:likes-updated', onLikesUpdated);
    return () => {
      mounted = false;
      unsubFast();
      window.removeEventListener('crovo:likes-updated', onLikesUpdated);
    };
  }, [user?.id]);

  useEffect(() => {
    let burstCount = 0;
    const maxBursts = 4;
    let hideTimer: number | undefined;
    let intervalTimer: number | undefined;

    const triggerBurst = () => {
      if (burstCount >= maxBursts) {
        if (intervalTimer) window.clearInterval(intervalTimer);
        return;
      }
      burstCount += 1;
      setBrowseBurst(true);
      hideTimer = window.setTimeout(() => {
        setBrowseBurst(false);
      }, 1250);
    };

    const startTimer = window.setTimeout(() => {
      triggerBurst();
      intervalTimer = window.setInterval(triggerBurst, 8000);
    }, 1200);

    return () => {
      window.clearTimeout(startTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
      if (intervalTimer) window.clearInterval(intervalTimer);
    };
  }, []);

  const handleToggleLike = async () => {
    if (liking) return;
    setLiking(true);
    const nextDesired = !hasLiked;
    try {
      const res = await api.toggleLike('tool', nextDesired);
      setApiLikesCount(res.count);
      setApiHasLiked(res.liked);
      setCloudLikesCount(res.count);
      setCloudHasLiked(res.liked);
      setLikesResolved(true);
      setFastToolLikes(res);
      notifyLikesUpdated(res);
      const fbUid = getFirebaseUid();
      if (fbUid) {
        void logCloudActivity(fbUid, {
          eventType: res.liked ? 'tool_like' : 'tool_unlike',
          label: competitionMode
            ? res.liked
              ? 'إعجاب بالمنصة'
              : 'إلغاء الإعجاب بالمنصة'
            : res.liked
              ? 'إعجاب بالأداة'
              : 'إلغاء الإعجاب بالأداة',
          path: '/',
        });
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        openAuthModal(
          competitionMode
            ? 'سجّل دخولك الأول عشان تضيف إعجابك بالمنصة ويُحسب باسمك.'
            : 'سجّل دخولك الأول عشان تضيف إعجابك بالأداة ويُحسب باسمك.'
        );
        return;
      }
      const fbUid = getFirebaseUid();
      if (fbUid) {
        try {
          const cloudRes = await toggleToolLikeCloud(fbUid, nextDesired);
          setCloudLikesCount(cloudRes.count);
          setCloudHasLiked(cloudRes.liked);
          setLikesResolved(true);
          setFastToolLikes({ itemKey: 'tool', count: cloudRes.count, liked: cloudRes.liked });
        } catch {}
      }
    } finally {
      setLiking(false);
    }
  };

  return (
    <section className="relative overflow-hidden py-4 sm:py-8 px-3 sm:px-6">
      <div className="max-w-4xl mx-auto clay-card ambient-violet p-5 sm:p-8 relative overflow-hidden text-right border border-white/80 space-y-5 sm:space-y-6">
        {/* Subtle Ambient Soft Diffused Light */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -top-14 -left-14 w-80 h-80 rounded-full bg-indigo-300/12 blur-3xl pointer-events-none"
        />

        {/* Info Area First (Above Image) */}
        <div className="space-y-3.5 sm:space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-2xl clay-inset text-xs font-bold text-indigo-700 font-decorative">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>صلي على النبي بقى 🤍</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-2xl clay-inset text-xs font-bold text-indigo-600 font-decorative">
              <span>𝕯𝖊𝖛 : عُـمـر صَـبـري</span>
            </div>
            <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-2xl clay-inset text-xs font-bold text-indigo-700 font-decorative">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span>حلول منظمة ومراجعة</span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black font-decorative text-slate-900 leading-[1.3] tracking-tight">
            {competitionMode ? (
              <>
                منصة CROVO SPACE التعليمية
                <span className="block mt-1 text-lg sm:text-2xl text-indigo-700">
                  مكتبتك الشاملة للحلول والكتب والملخصات الذكية ✨
                </span>
              </>
            ) : (
              <>
                بص يا مدير.. إحنا عارفين الحوار وما فيه،
                <span className="block mt-1 text-lg sm:text-2xl text-indigo-700">
                  عملتلك أداة بتوفّر وقتك وتنجز المنصة بسلاسة! ✨
                </span>
              </>
            )}
          </h1>

          {(() => {
            const curriculumStats = getPublishedCurriculumStats();
            return (
              <p className="text-xs sm:text-sm text-slate-700 font-medium leading-relaxed font-ios max-w-3xl">
                {competitionMode
                  ? `قدامك ${curriculumStats.chaptersLabel} و${curriculumStats.questionsLabel} وكود منظمين لطلاب أولى وتانية بكالوريا؛ تصفح الدروس والشروحات، حمّل الكتب والمذكرات الدراسية PDF، واسأل إدريس المساعد الذكي لفهم أي مسألة خطوة بخطوة.`
                  : `قدامك ${curriculumStats.chaptersLabel} و${curriculumStats.questionsLabel} وكود مطلوبين منك في أولى وتانية بكالوريا؛ بدل ما تقضي ساعات في النسخ والبحث، جهزتلك مكتبة حلول نموذجية مجانية بالكامل، وأداة ذكية مصممة بمحاكاة بشرية هادئة لتسهيل إنجاز المهام بسرعة وأمان.`}
              </p>
            );
          })()}
        </div>

        {/* Pixel Art Illustration Banner Below Info */}
        <div className="max-w-md mx-auto w-full clay-card ambient-ice p-2 rounded-3xl overflow-hidden shadow-md border border-white/90 group">
          <div className="relative rounded-2xl overflow-hidden clay-inset aspect-[16/9] sm:aspect-[21/9]">
            <picture>
              <source srcSet="/media/crovo-pixel-art.avif" type="image/avif" />
              <source srcSet="/media/crovo-pixel-art.webp" type="image/webp" />
              <img
                src="/media/crovo-pixel-art.png"
                alt="تصميم فني بطابع البكسل آرت لمنصة ومكتبة حلول CROVO SPACE"
                width={1272}
                height={1236}
                decoding="async"
                fetchPriority="high"
                loading="eager"
                className="w-full h-full object-cover rounded-xl group-hover:scale-105 transition-transform duration-300"
              />
            </picture>
          </div>
          <div className="mt-1.5 py-1.5 px-3 rounded-xl clay-inset ambient-violet flex items-center justify-center gap-2 text-center border border-white/70">
            <span className="crovo-emblem-wordmark text-xs font-black uppercase leading-none select-none">
              CROVO SPACE · كروفو سبيس
            </span>
          </div>
        </div>

        {/* Action Buttons Below Image - Compact, Balanced & Elegant */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onScrollToLibrary}
            data-testid="hero-browse-library-btn"
            className={`${
              competitionMode ? 'clay-apple-blue text-white shadow-md' : 'clay-purple-soft'
            } py-2.5 px-4 rounded-2xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 font-ios cursor-pointer ${
              browseBurst ? 'is-attention-burst ring-2 ring-indigo-400/50' : ''
            }`}
          >
            <BookOpen className={`w-4 h-4 shrink-0 ${competitionMode ? 'text-white' : 'text-indigo-600'}`} />
            <span>تصفح مكتبة الحلول المجانية</span>
            <ArrowDown className={`w-3.5 h-3.5 shrink-0 ${competitionMode ? 'text-white/90' : 'text-indigo-500'}`} />
          </button>

          {onOpenBooks && (
            <button
              type="button"
              onClick={onOpenBooks}
              data-testid="hero-books-library-btn"
              className="clay-btn py-2.5 px-4 rounded-2xl text-xs sm:text-sm font-black text-indigo-700 flex items-center justify-center gap-2 font-ios cursor-pointer"
            >
              <BookOpen className="w-4 h-4 shrink-0 text-indigo-600" />
              <span>مكتبة كتب البرمجة PDF</span>
            </button>
          )}

          {!competitionMode && (
            <button
              type="button"
              onClick={onOpenToolDetails}
              className="clay-apple-blue py-2.5 px-4 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md text-white font-ios cursor-pointer"
            >
              <Zap className="w-4 h-4 fill-amber-300 text-amber-300" />
              <span>إزاي الأداة بتشتغل؟</span>
            </button>
          )}

          <button
            type="button"
            disabled={liking}
            onClick={handleToggleLike}
            data-testid="hero-like-btn"
            title={hasLiked ? 'إلغاء الإعجاب' : 'أعجبني CROVO SPACE'}
            className={`py-2.5 px-4 rounded-2xl text-xs font-bold flex items-center gap-1.5 font-ios transition-all cursor-pointer ${
              hasLiked
                ? 'clay-apple-blue text-white shadow-sm'
                : 'clay-btn text-slate-700 hover:text-indigo-600'
            }`}
          >
            <ThumbsUp className={`w-3.5 h-3.5 ${hasLiked ? 'fill-white text-white' : ''}`} />
            <span>إعجاب بالمنصة</span>
            <span data-testid="hero-likes-count" className="font-mono tabular-nums min-w-[1ch] text-center">
              {likesResolved || likesCount > 0 ? likesCount : '···'}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};
