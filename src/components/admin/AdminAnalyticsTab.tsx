import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Bot,
  Calendar,
  Clock,
  Eye,
  Heart,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { AdminAnalyticsResponse, AdminUserItem, api } from '../../utils/api';
import { readAdminSnapshot, writeAdminSnapshot } from '../../utils/adminSnapshotCache';

interface AdminAnalyticsTabProps {
  initialData?: AdminAnalyticsResponse;
}

type AnalyticsRangeKey = 'today' | '7d' | '30d' | '90d' | 'year' | 'custom';

function formatAvgSessionDuration(ms?: number | null): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) {
    return 'غير متاح';
  }
  const totalSec = Math.round(ms / 1000);
  if (totalSec < 60) {
    return `${totalSec} ثانية`;
  }
  const mins = Math.floor(totalSec / 60);
  const remSec = totalSec % 60;
  return remSec > 0 ? `${mins} د ${remSec} ث` : `${mins} دقيقة`;
}

function formatDateTimeAr(iso?: string | null): string {
  if (!iso) return 'غير متاح';
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso.replace('T', ' ').slice(0, 16);
  }
}

const EVENT_TYPE_LABELS: Record<string, string> = {
  page_view: 'تصفح صفحة',
  session_start: 'بدء جلسة',
  session_heartbeat: 'استمرار جلسة',
  library_open: 'فتح المكتبة',
  level_view: 'فتح مستوى',
  library_search: 'بحث بالمكتبة',
  question_open: 'فتح سؤال',
  question_copy: 'نسخ إجابة',
  student_tool_use: 'أداة طالب',
  idris_chat: 'إدريس',
  book_view: 'معاينة كتاب',
  book_download: 'تحميل كتاب',
  tool_view: 'صفحة الأداة',
  user_register: 'تسجيل حساب',
  user_login: 'تسجيل دخول',
};

const TOOL_KEY_LABELS: Record<string, string> = {
  calculator: 'الآلة الحاسبة العلمية',
  'pdf-editor': 'محرر ملفات PDF',
  'image-compress': 'محرر وضغط الصور',
  'pdf-merge': 'دمج PDF',
  'pdf-split': 'تقسيم PDF',
  'img-to-pdf': 'صور إلى PDF',
  'word-counter': 'عداد الكلمات',
  'qr-gen': 'مولد QR',
  timer: 'مؤقت بومودورو',
  'gpa-calc': 'حاسبة المعدل',
};

function DeltaMetric({ current, prev }: { current: number; prev: number }) {
  if (prev === 0 && current === 0) {
    return <span className="text-[11px] font-mono tabular-nums text-slate-500">0% عن الفترة السابقة</span>;
  }
  if (prev === 0) {
    return (
      <span className="text-[11px] font-mono tabular-nums font-bold text-indigo-700">
        +{current} جديد
      </span>
    );
  }
  const diffPct = Math.round(((current - prev) / prev) * 100);
  return (
    <span
      className={`text-[11px] font-mono tabular-nums font-bold ${
        diffPct >= 0 ? 'text-emerald-700' : 'text-rose-700'
      }`}
    >
      {diffPct >= 0 ? `+${diffPct}%` : `${diffPct}%`} عن الفترة السابقة
    </span>
  );
}

export const AdminAnalyticsTab: React.FC<AdminAnalyticsTabProps> = ({ initialData }) => {
  const [range, setRange] = useState<AnalyticsRangeKey>('7d');
  const [activityType, setActivityType] = useState<string>('');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(() => {
    if (initialData) return initialData;
    return readAdminSnapshot<AdminAnalyticsResponse>('analytics')?.data || null;
  });
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);

  // User Drilldown state
  const [usersList, setUsersList] = useState<AdminUserItem[]>([]);
  const [usersSearch, setUsersSearch] = useState('');
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [drilldownLoadingId, setDrilldownLoadingId] = useState<string | null>(null);
  const [drilldownModal, setDrilldownModal] = useState<Awaited<
    ReturnType<typeof api.adminUserActivity>
  > | null>(null);

  const loadAnalytics = useCallback(
    async (
      nextRange: AnalyticsRangeKey = range,
      f = customFrom,
      t = customTo,
      nextActivityType = activityType,
      forceRefresh = false
    ) => {
      setLoading(true);
      setFetchError(null);
      try {
        const res = await api.adminAnalytics(
          nextRange,
          nextRange === 'custom' && f ? new Date(f).toISOString() : undefined,
          nextRange === 'custom' && t ? new Date(`${t}T23:59:59`).toISOString() : undefined,
          nextActivityType || undefined,
          forceRefresh
        );
        if ((res.dbStatus === 'quota_exceeded' || res.dbStatus === 'error') && !res.staleSnapshot) {
          const cached = readAdminSnapshot<AdminAnalyticsResponse>('analytics');
          if (cached && nextRange === '7d' && !nextActivityType) {
            setAnalytics({
              ...cached.data,
              dbStatus: res.dbStatus,
              dbError: res.dbError,
              staleSnapshot: true,
            });
            return;
          }
        }
        setAnalytics(res);
        if (
          nextRange === '7d' &&
          !nextActivityType &&
          res.dbStatus === 'ok' &&
          !res.staleSnapshot &&
          !res.requiresFirebaseLink
        ) {
          writeAdminSnapshot('analytics', res);
        }
      } catch (err) {
        const msg = err instanceof Error && err.message ? err.message : 'تعذر تحديث الإحصائيات حالياً.';
        setFetchError(msg);
        const cached = readAdminSnapshot<AdminAnalyticsResponse>('analytics');
        if (cached && nextRange === '7d' && !nextActivityType) {
          setAnalytics((prev) => prev || { ...cached.data, dbStatus: 'error', staleSnapshot: true });
        }
      } finally {
        setLoading(false);
      }
    },
    [range, customFrom, customTo, activityType]
  );

  const loadDrilldownUsers = useCallback(async (qStr: string) => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const res = await api.adminUsers({
        q: qStr.trim() || undefined,
        sort: 'newest',
        page: 1,
        pageSize: 15,
      });
      setUsersList(Array.isArray(res.users) ? res.users : []);
      if (res.dbError) setUsersError(res.dbError);
    } catch (err) {
      setUsersError(err instanceof Error && err.message ? err.message : 'تعذر تحميل قائمة الحسابات.');
    } finally {
      setUsersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialData) {
      setAnalytics((prev) => (range === '7d' && !activityType ? initialData : prev || initialData));
      if (
        initialData.dbStatus === 'ok' &&
        !initialData.staleSnapshot &&
        !initialData.requiresFirebaseLink
      ) {
        writeAdminSnapshot('analytics', initialData);
      }
    }
  }, [initialData, range, activityType]);

  useEffect(() => {
    if (!initialData && range === '7d' && !activityType) {
      void loadAnalytics('7d');
    }
  }, [initialData, range, activityType, loadAnalytics]);

  useEffect(() => {
    void loadDrilldownUsers('');
  }, [loadDrilldownUsers]);

  const handleOpenUserDrilldown = async (userId: string) => {
    if (drilldownLoadingId) return;
    setDrilldownLoadingId(userId);
    try {
      const res = await api.adminUserActivity(userId);
      setDrilldownModal(res);
    } catch (err) {
      setUsersError(err instanceof Error && err.message ? err.message : 'تعذر تحميل تفاصيل نشاط المستخدم.');
    } finally {
      setDrilldownLoadingId(null);
    }
  };

  const timeline = analytics?.timeline || [];
  const maxChartVal = useMemo(
    () =>
      Math.max(
        1,
        ...timeline.map((d) =>
          Math.max(d.visits || 0, (d.libraryOpens || 0) + (d.searches || 0), (d.toolUses || 0) + (d.idrisChats || 0))
        )
      ),
    [timeline]
  );

  const activePoint =
    hoveredDayIdx !== null && timeline[hoveredDayIdx] ? timeline[hoveredDayIdx] : null;

  const toolsBreakdown = analytics?.studentTools?.breakdown || [];
  const maxToolCount = Math.max(1, ...toolsBreakdown.map((t) => t.count));

  const gradeDist = analytics?.gradeDistribution || { bac1: 0, bac2: 0, unclassified: 0 };
  const totalGradeCount = Math.max(1, gradeDist.bac1 + gradeDist.bac2 + gradeDist.unclassified);
  const sectionDist = analytics?.sectionDistribution || [];

  return (
    <div className="space-y-5 text-xs font-ios" dir="rtl" data-testid="admin-analytics-tab">
      {/* Filter & Freshness Control Bar (Single Elevation) */}
      <div className="bg-white/95 border border-slate-200/80 rounded-2xl p-4 space-y-3 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['today', 'اليوم'],
                ['7d', '7 أيام'],
                ['30d', '30 يوماً'],
                ['90d', '90 يوماً'],
                ['year', 'سنة'],
                ['custom', 'مخصص'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                data-testid={`analytics-range-${key}`}
                onClick={() => {
                  setRange(key);
                  if (key !== 'custom') {
                    void loadAnalytics(key, customFrom, customTo, activityType);
                  }
                }}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  range === key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="تصفية حسب نوع النشاط"
              data-testid="analytics-activity-filter"
              value={activityType}
              onChange={(e) => {
                const nextType = e.target.value;
                setActivityType(nextType);
                void loadAnalytics(range, customFrom, customTo, nextType);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-bold outline-none"
            >
              <option value="">كل الأنشطة</option>
              <option value="page_view">زيارات الصفحات</option>
              <option value="library_open">فتح المكتبة</option>
              <option value="question_open">فتح الأسئلة</option>
              <option value="student_tool_use">أدوات الطالب</option>
              <option value="idris_chat">المدرس الذكي إدريس</option>
              <option value="book_download">تحميل الكتب</option>
            </select>

            <button
              type="button"
              data-testid="analytics-refresh-btn"
              disabled={loading}
              onClick={() => void loadAnalytics(range, customFrom, customTo, activityType, true)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-indigo-600 ${loading ? 'animate-spin' : ''}`} />
              <span>تحديث البيانات</span>
            </button>
          </div>
        </div>

        {range === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
            />
            <span className="text-slate-400">إلى</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
            />
            <button
              type="button"
              onClick={() => void loadAnalytics('custom', customFrom, customTo, activityType)}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer"
            >
              تطبيق الفترة
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>
              أرقام فعلية من السجلات فقط بتوقيت القاهرة (<span className="font-mono" dir="ltr">Africa/Cairo</span>). القيم غير المقاسة تظهر كـ «غير متاح».
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums" dir="ltr">
            {analytics?.trackingStartedAt && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3 text-slate-400" />
                Start: {analytics.trackingStartedAt.slice(0, 10)}
              </span>
            )}
            <span data-testid="analytics-last-updated" className="inline-flex items-center gap-1 text-slate-700 font-semibold">
              <Clock className="w-3 h-3 text-indigo-500" />
              Last updated: {formatDateTimeAr(analytics?.lastUpdatedAt)}
            </span>
          </div>
        </div>
      </div>

      {/* Explicit Errors / Quota Warning */}
      {(fetchError || analytics?.dbStatus === 'quota_exceeded' || analytics?.dbStatus === 'error') && (
        <div
          data-testid="analytics-error-banner"
          className="p-3.5 rounded-2xl border border-rose-200 bg-rose-50 text-rose-900 font-bold"
        >
          {fetchError ||
            analytics?.dbError ||
            'تعذر تحديث الإحصائيات لحظياً — يتم عرض آخر لقطة متوفرة أو الأصفار المسجلة دون تخمين.'}
        </div>
      )}

      {/* Primary KPI Grid (Single Elevation, Tabular Numerals) */}
      <div className={`grid grid-cols-2 lg:grid-cols-4 gap-3 ${loading ? 'opacity-70' : ''}`}>
        <div className="bg-white/95 border border-slate-200/80 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-600 font-bold">
            <span>إجمالي المستخدمين</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-slate-900">
            {analytics?.users?.totalRegistered ?? 0}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500">
            <span className="tabular-nums">جدد بالفترة: {analytics?.users?.newInPeriod ?? 0}</span>
            {analytics?.users && (
              <DeltaMetric
                current={analytics.users.newInPeriod ?? 0}
                prev={analytics.users.prevNewInPeriod ?? 0}
              />
            )}
          </div>
        </div>

        <div className="bg-white/95 border border-slate-200/80 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-600 font-bold">
            <span>النشطون (DAU / WAU / MAU)</span>
            <Activity className="w-4 h-4 text-emerald-600" />
          </div>
          <div
            data-testid="analytics-dau-wau-mau"
            className="text-xl sm:text-2xl font-black font-mono tabular-nums text-indigo-700"
          >
            {analytics?.users?.dau ?? 0} / {analytics?.users?.wau ?? 0} / {analytics?.users?.mau ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            نشط بالفترة: {analytics?.users?.activeUsers ?? 0}
          </div>
        </div>

        <div className="bg-white/95 border border-slate-200/80 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-600 font-bold">
            <span>الزيارات والجلسات</span>
            <Eye className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-slate-900">
            {analytics?.visitors?.totalVisits ?? 0}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500 tabular-nums">
            <span>
              فريد: {analytics?.visitors?.uniqueVisitors ?? 0} · جلسات: {analytics?.visitors?.sessions ?? 0}
            </span>
          </div>
        </div>

        <div className="bg-white/95 border border-slate-200/80 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-600 font-bold">
            <span>متوسط مدة الجلسة</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div
            data-testid="analytics-avg-session"
            className="text-xl sm:text-2xl font-black font-mono tabular-nums text-slate-900"
          >
            {formatAvgSessionDuration(analytics?.visitors?.avgSessionDurationMs)}
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            جلسات صريحة مسجّلة: {analytics?.visitors?.explicitSessions ?? 0}
          </div>
        </div>
      </div>

      {/* Learning, Tools, Idris & Content Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white/95 border border-slate-200/80 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-slate-600 font-bold">
            <span>المكتبة والأسئلة</span>
            <BookOpen className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-xl font-black font-mono tabular-nums text-slate-900">
            {analytics?.library?.opens ?? 0} فتح · {analytics?.library?.questionOpens ?? 0} سؤال
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            نسخ الحلول: {analytics?.library?.totalCopies ?? 0} · بحث: {analytics?.library?.searches ?? 0}
          </div>
        </div>

        <div className="bg-white/95 border border-slate-200/80 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-slate-600 font-bold">
            <span>أدوات الطالب الـ22</span>
            <Wrench className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl font-black font-mono tabular-nums text-slate-900">
            {analytics?.studentTools?.totalUses ?? 0} استخدام
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            الأدوات النشطة: {toolsBreakdown.length}
          </div>
        </div>

        <div className="bg-white/95 border border-slate-200/80 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-slate-600 font-bold">
            <span>المدرس الذكي إدريس</span>
            <Bot className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-xl font-black font-mono tabular-nums text-slate-900">
            {analytics?.idris?.totalChats ?? 0} محادثة
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            في الفترة المختارة
          </div>
        </div>

        <div className="bg-white/95 border border-slate-200/80 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-slate-600 font-bold">
            <span>الكتب والأخبار والإشعارات</span>
            <Sparkles className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-sm font-black font-mono tabular-nums text-slate-900">
            {analytics?.contentSummary?.publishedBooksCount ?? 0} كتاب · {analytics?.contentSummary?.publishedNewsCount ?? 0} خبر
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            تحميل الكتب: {analytics?.contentSummary?.totalBookDownloads ?? 0} · إشعارات: {analytics?.contentSummary?.notificationsSent ?? 0} ({analytics?.contentSummary?.activePushSubscribers ?? 0} مشترك)
          </div>
        </div>
      </div>

      {/* Interactive Daily Timeline SVG Chart */}
      <div className="bg-white/95 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              النمو والنشاط اليومي (الزيارات · المكتبة والبحث · الأدوات وإدريس)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-indigo-600 inline-block" /> الزيارات
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-violet-500 inline-block" /> المكتبة
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" /> الأدوات وإدريس
            </span>
          </div>
        </div>

        {activePoint && (
          <div
            data-testid="analytics-chart-tooltip"
            className="px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50/70 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums"
          >
            <span className="font-bold text-indigo-900">{activePoint.day}</span>
            <span className="text-slate-700">
              زيارات: {activePoint.visits} · فريد: {activePoint.uniqueVisitors} · مكتبة: {activePoint.libraryOpens} · أدوات: {activePoint.toolUses ?? 0} · إدريس: {activePoint.idrisChats ?? 0} · مستخدمون جدد: {activePoint.newUsers ?? 0}
            </span>
          </div>
        )}

        {timeline.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-slate-200 text-center text-slate-500 font-bold">
            لا توجد أحداث مسجّلة في هذه الفترة الزمنية بعد.
          </div>
        ) : (
          <div className="overflow-x-auto pb-1">
            <svg
              viewBox={`0 0 ${Math.max(360, timeline.length * 52)} 165`}
              className="w-full h-44 min-w-[320px]"
              role="img"
              aria-label="مخطط النشاط اليومي"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                const y = 128 - Math.round(step * 105);
                return (
                  <line
                    key={step}
                    x1={0}
                    y1={y}
                    x2={Math.max(360, timeline.length * 52)}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeWidth="1"
                    strokeDasharray={step > 0 ? '3 3' : undefined}
                  />
                );
              })}
              {timeline.map((pt, idx) => {
                const x = idx * 52 + 12;
                const vH = Math.max(3, Math.round((pt.visits / maxChartVal) * 105));
                const lH = Math.max(
                  3,
                  Math.round((((pt.libraryOpens || 0) + (pt.searches || 0)) / maxChartVal) * 105)
                );
                const tH = Math.max(
                  3,
                  Math.round((((pt.toolUses || 0) + (pt.idrisChats || 0)) / maxChartVal) * 105)
                );
                const isSelected = hoveredDayIdx === idx;
                return (
                  <g
                    key={pt.day}
                    tabIndex={0}
                    role="button"
                    aria-label={`${pt.day}: ${pt.visits} زيارة`}
                    onMouseEnter={() => setHoveredDayIdx(idx)}
                    onFocus={() => setHoveredDayIdx(idx)}
                    onClick={() => setHoveredDayIdx(idx)}
                    className="cursor-pointer outline-none"
                  >
                    <rect
                      x={x - 3}
                      y={16}
                      width={38}
                      height={120}
                      rx={6}
                      fill={isSelected ? 'rgba(79,70,229,0.08)' : 'transparent'}
                    />
                    <rect x={x} y={128 - vH} width={10} height={vH} rx={3} fill="#4F46E5" />
                    <rect x={x + 12} y={128 - lH} width={10} height={lH} rx={3} fill="#8B5CF6" />
                    <rect x={x + 24} y={128 - tH} width={10} height={tH} rx={3} fill="#10B981" />
                    <text x={x + 17} y={146} textAnchor="middle" fontSize="9" fill="#64748B">
                      {pt.day.slice(5)}
                    </text>
                    <text x={x + 5} y={123 - vH} textAnchor="middle" fontSize="8" fill="#312E81">
                      {pt.visits}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      {/* Distribution & Tools Breakdown Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Student Tools Breakdown */}
        <div className="bg-white/95 border border-slate-200/80 rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
            <Wrench className="w-4 h-4 text-purple-600" />
            <span>توزيع استخدام أدوات الطالب</span>
          </h3>
          {toolsBreakdown.length === 0 ? (
            <div className="py-6 text-center text-slate-500">لا توجد بيانات استخدام أدوات في هذه الفترة.</div>
          ) : (
            <div className="space-y-2.5">
              {toolsBreakdown.slice(0, 8).map((tool) => {
                const pct = Math.max(6, Math.round((tool.count / maxToolCount) * 100));
                return (
                  <div key={tool.toolKey} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-800 truncate">
                        {TOOL_KEY_LABELS[tool.toolKey] || tool.toolKey}
                      </span>
                      <span className="font-mono tabular-nums text-indigo-700 font-bold">
                        {tool.count}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Grade & Section Distribution */}
        <div className="bg-white/95 border border-slate-200/80 rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-black text-slate-900">توزيع المراحل والأقسام</h3>
          <div className="space-y-2.5">
            {[
              { label: 'أولى بكالوريا', count: gradeDist.bac1, bar: 'bg-indigo-600' },
              { label: 'تانية بكالوريا', count: gradeDist.bac2, bar: 'bg-emerald-600' },
              { label: 'غير مصنّف', count: gradeDist.unclassified, bar: 'bg-slate-400' },
            ].map((row) => {
              const pct = Math.round((row.count / totalGradeCount) * 100);
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-700">{row.label}</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          {sectionDist.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-1.5">
              <div className="text-[11px] font-bold text-slate-600">تصفح الأقسام في الفترة</div>
              {sectionDist.map((sec) => (
                <div key={sec.sectionKey} className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-800">
                    {sec.sectionKey === 'js'
                      ? 'JavaScript / Java'
                      : sec.sectionKey === 'py'
                        ? 'Python'
                        : sec.sectionKey === 'fin'
                          ? 'الثقافة المالية'
                          : sec.sectionKey}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-indigo-700">{sec.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Search Terms & Community */}
        <div className="bg-white/95 border border-slate-200/80 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <Search className="w-4 h-4 text-indigo-600" />
              <span>أكثر كلمات البحث</span>
            </h3>
            <span className="text-[11px] font-mono tabular-nums text-rose-600 font-bold">
              بلا نتائج: {analytics?.library?.zeroResultSearches ?? 0}
            </span>
          </div>
          {(analytics?.library?.topSearchTerms || []).length === 0 ? (
            <div className="py-4 text-center text-slate-500">لم تُسجّل عمليات بحث بعد.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {analytics!.library.topSearchTerms.slice(0, 5).map((term) => (
                <div key={term.query} className="py-2 flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800 truncate">{term.query}</span>
                  <span className="font-mono tabular-nums text-indigo-700 font-bold shrink-0">
                    {term.count}×
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1 font-bold">
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> المجتمع:
            </span>
            <span className="font-mono tabular-nums">
              {analytics?.engagement?.totalLikes ?? 0} إعجاب · {analytics?.engagement?.totalComments ?? 0} تعليق · {analytics?.engagement?.totalPollVotes ?? 0} تصويت
            </span>
          </div>
        </div>
      </div>

      {/* User Drilldown Directory + Recent Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Clickable Users List */}
        <div className="bg-white/95 border border-slate-200/80 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black text-slate-900">فحص نشاط المستخدمين (اضغط على مستخدم)</h3>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={usersSearch}
                onChange={(e) => setUsersSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void loadDrilldownUsers(usersSearch);
                  }
                }}
                placeholder="بحث بالاسم أو البريد أو الكود..."
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-[11px] outline-none"
              />
              <button
                type="button"
                onClick={() => void loadDrilldownUsers(usersSearch)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-bold cursor-pointer"
              >
                بحث
              </button>
            </div>
          </div>

          {usersError && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-bold">
              {usersError}
            </div>
          )}

          {usersLoading && usersList.length === 0 ? (
            <div className="py-6 text-center text-slate-500">جاري تحميل الحسابات...</div>
          ) : usersList.length === 0 ? (
            <div className="py-6 text-center text-slate-500">لا توجد حسابات مطابقة للبحث.</div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {usersList.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  data-testid={`analytics-user-row-${u.id}`}
                  onClick={() => void handleOpenUserDrilldown(u.id)}
                  className="w-full py-2.5 px-2 hover:bg-slate-50 flex items-center justify-between gap-2 text-right transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{u.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono truncate" dir="ltr">
                      {u.serialNumber ? `${u.serialNumber} · ` : ''}
                      {u.email}
                    </div>
                  </div>
                  <div className="shrink-0 text-left">
                    <div className="text-[11px] font-bold text-indigo-700">
                      {drilldownLoadingId === u.id ? 'جاري التحميل...' : 'عرض السجل'}
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-slate-500" dir="ltr">
                      {u.lastActiveAt ? u.lastActiveAt.slice(0, 10) : '—'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recent Real Events Stream */}
        <div className="bg-white/95 border border-slate-200/80 rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-black text-slate-900">أحدث الأحداث المسجّلة</h3>
          {(analytics?.recentEvents || []).length === 0 ? (
            <div className="py-6 text-center text-slate-500">لا توجد أحداث حديثة مسجّلة في هذه الفترة.</div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {analytics!.recentEvents!.map((ev, i) => (
                <div key={`${ev.createdAt}-${i}`} className="py-2 flex items-center justify-between gap-2 text-[11px]">
                  <div className="min-w-0 truncate">
                    <span className="font-bold text-slate-900">
                      {EVENT_TYPE_LABELS[ev.eventType] || ev.eventType}
                    </span>
                    {ev.query && <span className="text-slate-600 mr-1.5">· {ev.query}</span>}
                    {ev.grade && <span className="text-slate-500 mr-1.5">· {ev.grade}</span>}
                    {ev.section && <span className="text-slate-500 mr-1.5">· {ev.section}</span>}
                  </div>
                  <span className="font-mono tabular-nums text-[10px] text-slate-500 shrink-0" dir="ltr">
                    {formatDateTimeAr(ev.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* User Drilldown Modal */}
      {drilldownModal && (
        <div
          onClick={() => setDrilldownModal(null)}
          className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            data-testid="analytics-user-drilldown-modal"
            className="w-full max-w-2xl max-h-[86vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900">{drilldownModal.user.name}</h3>
                <div className="text-[11px] font-mono text-slate-500" dir="ltr">
                  {drilldownModal.user.serialNumber ? `${drilldownModal.user.serialNumber} · ` : ''}
                  {drilldownModal.user.email}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrilldownModal(null)}
                aria-label="إغلاق سجل المستخدم"
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {drilldownModal.summary && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="text-slate-500">آخر ظهور</div>
                  <div className="font-mono tabular-nums font-bold text-slate-900 mt-0.5" dir="ltr">
                    {formatDateTimeAr(drilldownModal.summary.lastSeenAt)}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="text-slate-500">عدد الجلسات</div>
                  <div className="font-mono tabular-nums font-bold text-indigo-700 mt-0.5">
                    {drilldownModal.summary.sessionCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="text-slate-500">دروس وأسئلة</div>
                  <div className="font-mono tabular-nums font-bold text-slate-900 mt-0.5">
                    {drilldownModal.summary.recentLessonsCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="text-slate-500">نشاط إدريس</div>
                  <div className="font-mono tabular-nums font-bold text-indigo-700 mt-0.5">
                    {drilldownModal.summary.idrisActivityCount}
                  </div>
                </div>
                {drilldownModal.summary.toolsUsed.length > 0 && (
                  <div className="col-span-2 sm:col-span-4 p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                    <span className="text-slate-500 ml-1">الأدوات المستخدمة:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {drilldownModal.summary.toolsUsed
                        .map((k) => TOOL_KEY_LABELS[k] || k)
                        .join(' · ')}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <div className="font-bold text-slate-900">
                الخط الزمني للأنشطة ({drilldownModal.activities?.length || 0})
              </div>
              {(drilldownModal.activities || []).length === 0 ? (
                <div className="p-4 rounded-xl border border-slate-200 text-center text-slate-500">
                  لا توجد أحداث مسجّلة لهذا المستخدم حتى الآن.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto border border-slate-200 rounded-xl">
                  {drilldownModal.activities.map((act) => (
                    <div key={act.id} className="p-2.5 flex items-center justify-between gap-2 text-[11px]">
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900">
                          {EVENT_TYPE_LABELS[act.eventType] || act.eventType}
                        </span>
                        {act.query && <span className="text-slate-600 mr-1.5">· {act.query}</span>}
                        {act.grade && <span className="text-slate-500 mr-1.5">· {act.grade}</span>}
                        {act.chapterNum ? <span className="text-slate-500 mr-1.5">· فصل {act.chapterNum}</span> : null}
                      </div>
                      <span className="font-mono tabular-nums text-[10px] text-slate-500 shrink-0" dir="ltr">
                        {formatDateTimeAr(act.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
