import type { ClientPricingConfig, OrderGrade, PlatformChoice, QureoSectionChoice } from './rules';
import type { AcademicGrade, BookItem, Chapter, NewsColor, NewsItemRecord, NewsSize, SectionType } from '../types';
import type { AdUnitConfig } from './adSystem';
import { getFirebaseIdToken, getFirebaseIdTokenIfReady } from './cloudStore';
import { classifyApiError, type ApiErrorKind } from './errorClassifier';

export type { AdUnitConfig };

const DEFAULT_REQUEST_TIMEOUT_MS = 12000;

const VISITOR_TOKEN_STORAGE_KEY = 'crovo_visitor_token';
const OFFLINE_QUEUE_STORAGE_KEY = 'crovo_offline_queue';

export type DbStatusState = 'ok' | 'auth_required' | 'quota_exceeded' | 'error';

export interface AuthUser {
  id: string;
  serialNumber?: string | null;
  name: string;
  email: string;
  grade: 'bac1' | 'bac2';
  role: 'user' | 'admin';
  isOwnerAdmin?: boolean;
  status: 'active' | 'suspended';
  suspendReason?: string | null;
}

export interface ToolVideoConfig {
  id: string;
  tag: string;
  title: string;
  description: string;
  src: string;
  visible: boolean;
}

export interface ToolServiceConfig {
  key: string;
  name: string;
  grade: string;
  description: string;
  isVisible: boolean;
}

export type AdWorkflowStatus = 'draft' | 'preview' | 'approved' | 'published' | 'archived';

export interface LibraryAdDraftConfig {
  title: string;
  subtitle: string;
  priceText: string;
  ctaText: string;
  ctaLink?: string;
  imageUrl?: string;
  delaySeconds?: number;
  cooldownHours?: number;
  templateMode?: 'classic' | 'rich_crovo';
  workflowStatus: AdWorkflowStatus;
  updatedAt?: string;
}

export interface PublicConfig extends ClientPricingConfig {
  ordersEnabled: boolean;
  pollClosed: boolean;
  competitionMode?: boolean;
  offerActive: boolean;
  serverTime: string;
  libraryAd: {
    enabled: boolean;
    title: string;
    subtitle: string;
    priceText: string;
    ctaText: string;
    ctaLink?: string;
    imageUrl?: string;
    delaySeconds?: number;
    cooldownHours?: number;
    templateMode?: 'classic' | 'rich_crovo';
    workflowStatus?: AdWorkflowStatus;
    draft?: LibraryAdDraftConfig | null;
  };
  heroPromo: {
    enabled: boolean;
    title: string;
    subtitle: string;
  };
  promoBanner?: {
    enabled: boolean;
    text: string;
  };
  ads?: AdUnitConfig[];
  notificationsEnabled: boolean;
  notificationsIntervalDays: number;
  adminWhatsappDisplay: string;
  paymentWalletNumber?: string;
  backupWhatsappNumber?: string;
  backupWhatsappEnabled?: boolean;
  telegramChannelUrl?: string;
  telegramContactUrl?: string;
  telegramGroupUrl?: string;
  toolVideos?: ToolVideoConfig[];
  toolServices?: ToolServiceConfig[];
  quotaDegraded?: boolean;
}

export interface CommentItem {
  id: string;
  authorName: string;
  grade: string;
  rating: number;
  content: string;
  avatarUrl: string | null;
  attachmentUrl: string | null;
  attachmentBeforeUrl?: string | null;
  attachmentAfterUrl?: string | null;
  contactPhone: string | null;
  showContactPublicly: boolean;
  isVerified: boolean;
  isOwner: boolean;
  likesCount: number;
  hasLiked: boolean;
  targetType?: 'general' | 'lesson';
  targetGrade?: 'bac1' | 'bac2' | null;
  targetSection?: 'js' | 'py' | 'fin' | null;
  chapterNum?: number | null;
  lessonOrder?: number | null;
  lessonTitle?: string | null;
  questionKey?: string | null;
  createdAt: string;
  updatedAt: string | null;
  source?: 'cloud' | 'api';
}

export interface PollOptionState {
  key: string;
  label: string;
  count: number;
  percent: number;
}

export interface PollState {
  pollId?: string;
  question?: string;
  closed: boolean;
  upcoming?: boolean;
  allowMessage?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  requiresAuth?: boolean;
  totalVotes: number;
  extendCount: number;
  enoughCount: number;
  extendPercent: number;
  enoughPercent: number;
  userChoice: string | null;
  options?: PollOptionState[];
  quotaDegraded?: boolean;
}

export interface LikesState {
  itemKey: string;
  count: number;
  liked: boolean;
  quotaDegraded?: boolean;
}

export interface QuestionStatsResponse {
  totalCopies: number;
  copyCounts: Record<string, number>;
  topQuestions: Array<{
    questionKey: string;
    grade: 'bac1' | 'bac2';
    section: 'js' | 'py' | 'fin';
    chapterNum: number;
    qIndex: number;
    questionTitle: string;
    copyCount: number;
  }>;
  quotaDegraded?: boolean;
}

export type OrderPaymentStatus = 'pending_verification' | 'paid' | 'unpaid' | 'refunded';
export type OrderSubscriptionStatus = 'pending_confirmation' | 'active' | 'expired' | 'cancelled';

export interface OrderChangeLogEntry {
  at: string;
  by: string;
  fromStatus: string | null;
  toStatus: string;
  paymentStatus?: string;
  subscriptionStatus?: string;
  note?: string;
}

export interface OrderReceipt {
  id: string;
  orderCode: string;
  fullName: string;
  grade: OrderGrade;
  platformLabel: string;
  sectionDetails: string;
  oldPrice: number;
  finalPrice: number;
  offerApplied: boolean;
  paymentMethod: string;
  status: 'new' | 'reviewing' | 'completed' | 'cancelled';
  paymentStatus?: OrderPaymentStatus;
  subscriptionStatus?: OrderSubscriptionStatus;
  serverRecorded?: boolean;
  createdAt: string;
}

export interface CreateOrderResponse {
  deduplicated: boolean;
  savedToServer?: boolean;
  pendingManualConfirmation?: boolean;
  dbSaveStatus?: 'saved' | 'quota_exceeded' | 'db_error' | 'timeout' | 'offline';
  order: OrderReceipt;
}

export interface AdminAnalyticsResponse {
  range: string;
  from: string;
  to: string;
  trackingStartedAt: string;
  lastUpdatedAt?: string;
  visitors: {
    uniqueVisitors: number;
    prevUniqueVisitors: number;
    totalVisits: number;
    prevTotalVisits: number;
    sessions: number;
    explicitSessions?: number;
    avgSessionDurationMs?: number | null;
  };
  users: {
    totalRegistered: number;
    newInPeriod: number;
    prevNewInPeriod: number;
    activeUsers: number;
    dau?: number;
    wau?: number;
    mau?: number;
    completedSubscribers: number;
    totalOrders: number;
  };
  library: {
    opens: number;
    questionOpens?: number;
    searches: number;
    zeroResultSearches: number;
    totalCopies: number;
    topLevels: Array<{ grade: string; section: string; chapterNum: number; views: number }>;
    topSearchTerms: Array<{ query: string; count: number; zeroResults: number }>;
  };
  studentTools?: {
    totalUses: number;
    breakdown: Array<{ toolKey: string; count: number }>;
  };
  idris?: {
    totalChats: number;
  };
  booksActivity?: {
    views: number;
    downloads: number;
  };
  contentSummary?: {
    publishedBooksCount: number;
    totalBooksCount: number;
    totalBookDownloads: number;
    publishedNewsCount: number;
    totalNewsCount: number;
    activePushSubscribers: number;
    notificationsSent: number;
  };
  gradeDistribution?: {
    bac1: number;
    bac2: number;
    unclassified: number;
  };
  sectionDistribution?: Array<{ sectionKey: string; count: number }>;
  tool: {
    totalRuns: number;
    succeededRuns: number;
    failedRuns: number;
    avgDurationMs: number;
    recentErrors: Array<{
      id: string;
      serviceKey: string;
      errorMessage: string | null;
      createdAt: string;
    }>;
  };
  engagement: {
    totalLikes: number;
    totalComments: number;
    totalPollVotes: number;
  };
  recentEvents?: Array<{
    eventType: string;
    path: string | null;
    query: string | null;
    grade: string | null;
    section: string | null;
    createdAt: string;
  }>;
  timeline: Array<{
    day: string;
    visits: number;
    uniqueVisitors: number;
    sessions?: number;
    activeUsers?: number;
    libraryOpens: number;
    searches: number;
    toolUses?: number;
    idrisChats?: number;
    newUsers?: number;
  }>;
  dbStatus?: DbStatusState;
  dbError?: string | null;
  staleSnapshot?: boolean;
  requiresFirebaseLink?: boolean;
}

export interface BootstrapResponse {
  config: PublicConfig;
  likes: LikesState;
  library: { grade: AcademicGrade; section: SectionType; chapters: Chapter[] };
  poll: PollState;
  comments: CommentItem[];
  questionStats: QuestionStatsResponse;
  quotaDegraded?: boolean;
}

export interface AdminUserItem {
  id: string;
  serialNumber?: string | null;
  name: string;
  email: string;
  grade: 'bac1' | 'bac2' | 'unclassified';
  rawGrade?: string | null;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  suspendReason: string | null;
  lastActiveAt: string | null;
  createdAt: string;
  reviewsCount: number;
  votesCount: number;
  completedOrdersCount: number;
}

export interface AdminPollItem {
  id: string;
  slug: string;
  question: string;
  isOpen: boolean;
  allowMessage?: boolean;
  upcoming?: boolean;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  updatedAt: string | null;
  totalVotes: number;
  options: Array<{ key: string; label: string; sortOrder: number; votes: number; percent: number }>;
}

export interface AdminPollVoteItem {
  userId: string;
  choice: string;
  choiceLabel: string;
  message: string | null;
  createdAt: string;
}

export interface AdminAuditLogItem {
  id: string;
  actorUsername: string;
  action: string;
  targetType: string;
  targetId: string | null;
  detailsJson: string | null;
  createdAt: string;
}

export interface LiveMigrationResponse {
  ok: boolean;
  dryRun: boolean;
  mode: 'pull_remote' | 'import_snapshot';
  sourceLabel: string;
  remoteCounts: {
    users: number;
    orders: number;
    comments: number;
    questionStats: number;
    questionReports: number;
    polls: number;
    toolLikes: number;
    totalQuestionCopies: number;
    totalVisits: number;
    uniqueVisitors: number;
    dailyAnalyticsDays: number;
    analyticsEvents: number;
    pushSubscriptions: number;
    notificationLogs: number;
    toolRuns: number;
  };
  currentFirestoreCounts: {
    users: number;
    orders: number;
    comments: number;
    questionStats: number;
    toolLikes: number;
    totalQuestionCopies: number;
    pollVotes: number;
    dailyAnalyticsDays: number;
    pushSubscriptions: number;
  };
  applied: {
    created: number;
    mergedOrUpdated: number;
    skippedExisting: number;
    errors: number;
    errorSamples: string[];
  };
  exportedSnapshot?: Record<string, unknown>;
}

function readStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (value) {
      window.localStorage.setItem(key, value);
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

export function getStoredVisitorToken(): string | null {
  return readStorage(VISITOR_TOKEN_STORAGE_KEY);
}

interface QueuedTelemetryEvent {
  url: string;
  body: string;
  queuedAt: number;
  dedupeKey?: string;
}

function readOfflineQueue(): QueuedTelemetryEvent[] {
  const raw = readStorage(OFFLINE_QUEUE_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-30) : [];
  } catch {
    return [];
  }
}

function enqueueOfflineEvent(url: string, body: string, dedupeKey?: string): void {
  const queue = readOfflineQueue();
  const now = Date.now();
  const alreadyQueued = queue.some((item) =>
    dedupeKey
      ? item.dedupeKey === dedupeKey && now - item.queuedAt < 30 * 60_000
      : item.url === url && item.body === body && now - item.queuedAt < 5 * 60_000
  );
  if (alreadyQueued) return;
  queue.push({ url, body, queuedAt: now, ...(dedupeKey ? { dedupeKey } : {}) });
  writeStorage(OFFLINE_QUEUE_STORAGE_KEY, JSON.stringify(queue.slice(-30)));
}

let flushingQueue = false;
async function flushOfflineQueue(): Promise<void> {
  if (flushingQueue || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
  const queue = readOfflineQueue();
  if (queue.length === 0) return;
  flushingQueue = true;
  try {
    const remaining: QueuedTelemetryEvent[] = [];
    const idToken = await getFirebaseIdToken();
    const visitorToken = readStorage(VISITOR_TOKEN_STORAGE_KEY);
    for (let i = 0; i < queue.length; i += 1) {
      const item = queue[i];
      if (Date.now() - item.queuedAt > 7 * 86_400_000) continue;
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (visitorToken) headers['X-Crovo-Visitor'] = visitorToken;
        if (idToken) headers['Authorization'] = `Bearer ${idToken}`;
        const res = await fetch(item.url, {
          method: 'POST',
          credentials: 'include',
          headers,
          body: item.body,
        });
        if (!res.ok && res.status >= 500) {
          remaining.push(item);
        }
      } catch {
        remaining.push(...queue.slice(i));
        break;
      }
    }
    writeStorage(
      OFFLINE_QUEUE_STORAGE_KEY,
      remaining.length > 0 ? JSON.stringify(remaining.slice(-30)) : null
    );
  } finally {
    flushingQueue = false;
  }
}

if (typeof window !== 'undefined') {
  try {
    window.localStorage.removeItem('crovo_user_token');
    window.localStorage.removeItem('crovo_admin_token');
  } catch {
    // ignore storage errors
  }
  window.addEventListener('online', () => {
    void flushOfflineQueue();
  });
}

export class ApiError extends Error {
  status: number;
  requiresAuth?: boolean;
  kind: ApiErrorKind;
  retryable: boolean;
  readonly isCancelled: boolean;
  constructor(message: string, status: number, requiresAuth?: boolean, kind?: ApiErrorKind, retryable = false) {
    super(message);
    this.status = status;
    this.requiresAuth = requiresAuth;
    this.kind = kind || classifyApiError(status, message).kind;
    this.retryable = retryable;
    this.isCancelled = status === 499;
  }
}

const inflightGets = new Map<string, Promise<unknown>>();

export function notifyLikesUpdated(detail: LikesState): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('crovo:likes-updated', { detail }));
  }
}

export function notifyAuthUpdated(user: AuthUser | null): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('crovo:auth-updated', { detail: user }));
  }
}

function isPublicFastEndpoint(url: string): boolean {
  const path = url.split('?')[0];
  return (
    path === '/api/bootstrap' ||
    path === '/api/news' ||
    path === '/api/books' ||
    path.startsWith('/api/books/') ||
    path === '/api/config' ||
    path === '/api/library' ||
    path === '/api/questions/stats' ||
    path === '/api/questions/copy' ||
    path === '/api/comments' ||
    path === '/api/poll' ||
    path === '/api/likes' ||
    path === '/api/push/vapid-public-key' ||
    path === '/api/push/status' ||
    path === '/api/analytics/event' ||
    path === '/api/ads/track' ||
    path === '/api/push/log-error' ||
    path === '/api/tutor/chat'
  );
}

async function apiFetch<T>(url: string, init?: RequestInit & { timeoutMs?: number }): Promise<T> {
  const method = (init?.method || 'GET').toUpperCase();
  const canDedupe = method === 'GET' && !init?.signal;

  if (canDedupe && inflightGets.has(url)) {
    return inflightGets.get(url) as Promise<T>;
  }

  const execute = async (): Promise<T> => {
    const extraHeaders: Record<string, string> = {};
    const visitorToken = readStorage(VISITOR_TOKEN_STORAGE_KEY);
    const hasCustomAuthHeader = Boolean(
      init?.headers &&
        typeof init.headers === 'object' &&
        !Array.isArray(init.headers) &&
        ('Authorization' in init.headers || 'authorization' in init.headers)
    );
    const idToken = hasCustomAuthHeader
      ? null
      : isPublicFastEndpoint(url) && method === 'GET'
      ? await getFirebaseIdTokenIfReady()
      : isPublicFastEndpoint(url) &&
        (url.startsWith('/api/analytics/') ||
          url === '/api/ads/track' ||
          url.startsWith('/api/push/') ||
          url === '/api/questions/copy' ||
          url === '/api/tutor/chat')
      ? await getFirebaseIdTokenIfReady()
      : await getFirebaseIdToken();

    if (visitorToken) extraHeaders['X-Crovo-Visitor'] = visitorToken;
    if (idToken) extraHeaders['Authorization'] = `Bearer ${idToken}`;

    const timeoutMs = typeof init?.timeoutMs === 'number' ? init.timeoutMs : DEFAULT_REQUEST_TIMEOUT_MS;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let timedOut = false;
    let externalAborted = false;

    const onExternalAbort = () => {
      externalAborted = true;
      if (controller && !controller.signal.aborted) {
        controller.abort(init?.signal?.reason ?? 'user_cancelled');
      }
    };

    if (init?.signal) {
      if (init.signal.aborted) {
        externalAborted = true;
        controller?.abort(init.signal.reason ?? 'user_cancelled');
      } else {
        init.signal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    const timer =
      controller && timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            if (!controller.signal.aborted) {
              controller.abort('request_timeout');
            }
          }, timeoutMs)
        : null;

    let response: Response;
    try {
      const { timeoutMs: _t, ...fetchInit } = init || {};
      response = await fetch(url, {
        credentials: 'include',
        ...fetchInit,
        signal: controller?.signal ?? init?.signal,
        headers: {
          'Content-Type': 'application/json',
          ...extraHeaders,
          ...(init?.headers || {}),
        },
      });
    } catch (err) {
      if (externalAborted || (init?.signal?.aborted && !timedOut) || err === 'user_cancelled') {
        throw new ApiError('تم إلغاء الطلب بناءً على طلبك.', 499, false, 'timeout_error', false);
      }
      if (
        timedOut ||
        err === 'request_timeout' ||
        (err instanceof DOMException && (err.name === 'AbortError' || err.name === 'TimeoutError'))
      ) {
        const classified = classifyApiError(408, 'Request timed out');
        throw new ApiError(classified.userMessage, 408, false, 'timeout_error', true);
      }
      const classified = classifyApiError(0, err instanceof Error ? err.message : 'Network error');
      throw new ApiError(classified.userMessage, 0, false, classified.kind, classified.retryable);
    } finally {
      if (timer) clearTimeout(timer);
      if (init?.signal) {
        init.signal.removeEventListener('abort', onExternalAbort);
      }
    }

    const returnedVisitorToken = response.headers.get('X-Crovo-Visitor-Token');
    if (returnedVisitorToken) {
      writeStorage(VISITOR_TOKEN_STORAGE_KEY, returnedVisitorToken);
    }

    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      // Non-JSON response
    }

    if (!response.ok) {
      const obj = data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
      const errCode = obj && typeof obj.code === 'string' ? obj.code : '';
      const rawErrMsg =
        obj && typeof obj.reply === 'string'
          ? obj.reply
          : obj && typeof obj.error === 'string'
          ? obj.error
          : `حدث خطأ غير متوقع (${response.status}).`;
      const classified = classifyApiError({ status: response.status, code: errCode, message: rawErrMsg });
      const userFriendly =
        obj && typeof obj.reply === 'string'
          ? obj.reply
          : obj && typeof obj.error === 'string' && response.status < 500 && classified.kind !== 'quota_exceeded'
          ? obj.error
          : classified.userMessage;
      throw new ApiError(
        userFriendly,
        response.status,
        Boolean(obj?.requiresAuth),
        classified.kind,
        classified.retryable
      );
    }

    return data as T;
  };

  if (canDedupe) {
    const promise = execute().finally(() => {
      inflightGets.delete(url);
    });
    inflightGets.set(url, promise);
    return promise;
  }

  return execute();
}

export const api = {
  // User Account Auth (Firebase Authentication Only)
  authMe: () => apiFetch<{ authenticated: boolean; user: AuthUser | null }>('/api/auth/me'),

  authCloudSync: async (payload: {
    idToken: string;
    name?: string;
    grade?: 'bac1' | 'bac2';
    serialNumber?: string | null;
  }) => {
    const res = await apiFetch<{ ok: boolean; token?: string; user: AuthUser }>('/api/auth/cloud-sync', {
      method: 'POST',
      headers: payload.idToken ? { Authorization: `Bearer ${payload.idToken}` } : undefined,
      body: JSON.stringify(payload),
    });
    notifyAuthUpdated(res.user);
    return res;
  },

  authLogout: async () => {
    try {
      await apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
    } finally {
      notifyAuthUpdated(null);
    }
  },

  // Public Config, Dynamic Library & Batched Bootstrap
  getBootstrap: (grade: AcademicGrade, section: SectionType) =>
    apiFetch<BootstrapResponse>(
      `/api/bootstrap?grade=${encodeURIComponent(grade)}&section=${encodeURIComponent(section)}`
    ),

  getConfig: () => apiFetch<PublicConfig>('/api/config'),

  getNews: () =>
    apiFetch<{ news: NewsItemRecord[]; serverTime: string; quotaDegraded?: boolean }>('/api/news'),

  getBooks: () =>
    apiFetch<{ books: BookItem[]; quotaDegraded?: boolean }>('/api/books'),

  trackBookDownload: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/books/${encodeURIComponent(id)}/download`, {
      method: 'POST',
    }),

  getLibrary: (grade: AcademicGrade, section: SectionType, signal?: AbortSignal) =>
    apiFetch<{ grade: AcademicGrade; section: SectionType; chapters: Chapter[] }>(
      `/api/library?grade=${encodeURIComponent(grade)}&section=${encodeURIComponent(section)}`,
      signal ? { signal } : undefined
    ),

  trackEvent: (() => {
    const recentEvents = new Map<string, number>();
    const ANALYTICS_DEDUPE_STORAGE_KEY = 'crovo_recent_events_v1';

    const getWindowMs = (eventType: string): number => {
      if (eventType === 'page_view' || eventType === 'library_open' || eventType === 'tool_view' || eventType === 'session_start') {
        return 30 * 60_000;
      }
      if (eventType === 'level_view' || eventType === 'student_tool_use') return 5 * 60_000;
      if (eventType === 'library_search' || eventType === 'session_heartbeat') return 2 * 60_000;
      if (eventType === 'question_open' || eventType === 'idris_chat' || eventType === 'book_view' || eventType === 'book_download') {
        return 15_000;
      }
      return 60_000;
    };

    const wasRecentlyTracked = (dedupeKey: string, windowMs: number): boolean => {
      const now = Date.now();
      const memTs = recentEvents.get(dedupeKey);
      if (memTs && now - memTs < windowMs) return true;
      if (typeof window !== 'undefined') {
        try {
          const raw = window.sessionStorage.getItem(ANALYTICS_DEDUPE_STORAGE_KEY);
          const parsed = raw ? (JSON.parse(raw) as Record<string, number>) : {};
          const storedTs = Number(parsed[dedupeKey] || 0);
          if (storedTs && now - storedTs < windowMs) {
            recentEvents.set(dedupeKey, storedTs);
            return true;
          }
          parsed[dedupeKey] = now;
          const entries = Object.entries(parsed).filter(([, ts]) => now - Number(ts) < 60 * 60_000).slice(-60);
          window.sessionStorage.setItem(ANALYTICS_DEDUPE_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
        } catch {
          // Ignore sessionStorage errors
        }
      }
      recentEvents.set(dedupeKey, now);
      if (recentEvents.size > 120) {
        const oldest = recentEvents.keys().next().value;
        if (oldest) recentEvents.delete(oldest);
      }
      return false;
    };

    return async (payload: {
      eventType:
        | 'page_view'
        | 'library_open'
        | 'level_view'
        | 'library_search'
        | 'tool_view'
        | 'session_start'
        | 'session_heartbeat'
        | 'question_open'
        | 'student_tool_use'
        | 'idris_chat'
        | 'book_view'
        | 'book_download';
      sessionId?: string;
      path?: string;
      grade?: AcademicGrade;
      section?: SectionType;
      chapterNum?: number;
      query?: string;
      resultsCount?: number;
      durationMs?: number;
    }) => {
      const windowMs = getWindowMs(payload.eventType);
      const bucket = Math.floor(Date.now() / windowMs);
      const dedupeKey = [
        payload.eventType,
        payload.path || '',
        payload.grade || '',
        payload.section || '',
        payload.chapterNum ?? '',
        (payload.query || '').trim().toLowerCase().slice(0, 60),
      ].join(':');

      if (wasRecentlyTracked(dedupeKey, windowMs)) {
        return { ok: true, deduplicated: true };
      }

      const eventId = `${dedupeKey}:${bucket}`;
      const body = JSON.stringify({ ...payload, eventId });
      try {
        return await apiFetch<{ ok: boolean }>('/api/analytics/event', {
          method: 'POST',
          body,
        });
      } catch (err) {
        if (err instanceof ApiError && (err.status === 0 || err.status >= 500)) {
          enqueueOfflineEvent('/api/analytics/event', body, eventId);
        }
        return { ok: false };
      }
    };
  })(),

  getQuestionStats: () => apiFetch<QuestionStatsResponse>('/api/questions/stats'),

  recordQuestionCopy: (payload: {
    questionKey: string;
    grade: 'bac1' | 'bac2';
    section: 'js' | 'py' | 'fin';
    chapterNum: number;
    qIndex: number;
    questionTitle: string;
  }) =>
    apiFetch<{ ok: boolean; questionKey: string; copyCount: number }>('/api/questions/copy', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reportQuestionIssue: (payload: {
    questionKey: string;
    grade: 'bac1' | 'bac2';
    section: 'js' | 'py' | 'fin';
    chapterNum: number;
    qIndex: number;
    questionTitle: string;
    description: string;
    reason?: string;
    suggestedSolution?: string;
  }) =>
    apiFetch<{ ok: boolean; reportId: string; message: string }>('/api/questions/report', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getVapidPublicKey: () =>
    apiFetch<{ publicKey: string; enabled: boolean; intervalDays: number; error?: string }>(
      '/api/push/vapid-public-key'
    ),

  getPushStatus: (endpoint?: string) =>
    apiFetch<{ subscribed: boolean; notificationsEnabled: boolean; intervalDays: number }>(
      '/api/push/status',
      endpoint ? { headers: { 'X-Crovo-Push-Endpoint': endpoint } } : undefined
    ),

  subscribePush: (subscription: { endpoint: string; keys: { p256dh: string; auth: string } }) =>
    apiFetch<{ ok: boolean; subscribed: boolean }>('/api/push/subscribe', {
      method: 'POST',
      body: JSON.stringify(subscription),
    }),

  unsubscribePush: (endpoint?: string) =>
    apiFetch<{ ok: boolean; subscribed: boolean }>('/api/push/unsubscribe', {
      method: 'POST',
      body: JSON.stringify({ endpoint }),
    }),

  logPushError: async (payload: { stage: string; errorCode: string; detail?: string }) => {
    const body = JSON.stringify(payload);
    try {
      return await apiFetch<{ ok: boolean }>('/api/push/log-error', {
        method: 'POST',
        body,
      });
    } catch (err) {
      if (err instanceof ApiError && (err.status === 0 || err.status >= 500)) {
        enqueueOfflineEvent('/api/push/log-error', body);
      }
      return { ok: false };
    }
  },

  getComments: () => apiFetch<{ comments: CommentItem[]; quotaDegraded?: boolean }>('/api/comments'),

  createComment: (payload: {
    authorName: string;
    grade: string;
    rating: number;
    content: string;
    contactPhone?: string;
    showContactPublicly?: boolean;
    moderationPending?: boolean;
    orderCode?: string;
    source?: 'standard' | 'post_whatsapp';
    targetType?: 'general' | 'lesson';
    targetGrade?: 'bac1' | 'bac2';
    targetSection?: 'js' | 'py' | 'fin';
    chapterNum?: number;
    lessonOrder?: number;
    lessonTitle?: string;
    questionKey?: string;
    avatarDataUrl?: string | null;
    attachmentDataUrl?: string | null;
    attachmentBeforeDataUrl?: string | null;
    attachmentAfterDataUrl?: string | null;
  }) =>
    apiFetch<{ comment: CommentItem; moderationPending?: boolean; message?: string }>('/api/comments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateComment: (
    id: string,
    payload: {
      authorName?: string;
      grade?: string;
      rating?: number;
      content?: string;
      contactPhone?: string;
      showContactPublicly?: boolean;
    }
  ) =>
    apiFetch<{ ok: boolean; updatedAt: string }>(`/api/comments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteComment: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/comments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  reportComment: (id: string, reason: string) =>
    apiFetch<{ ok: boolean; flaggedForReview: boolean; message: string }>(
      `/api/comments/${encodeURIComponent(id)}/report`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }
    ),

  getLikes: (itemKey = 'tool') =>
    apiFetch<LikesState>(`/api/likes?itemKey=${encodeURIComponent(itemKey)}`),

  toggleLike: async (itemKey = 'tool', desiredLiked?: boolean) => {
    const res = await apiFetch<LikesState>('/api/likes/toggle', {
      method: 'POST',
      body: JSON.stringify(
        typeof desiredLiked === 'boolean' ? { itemKey, desiredLiked } : { itemKey }
      ),
    });
    notifyLikesUpdated(res);
    return res;
  },

  getPoll: (pollId?: string) =>
    apiFetch<PollState>(pollId ? `/api/poll?pollId=${encodeURIComponent(pollId)}` : '/api/poll'),

  votePoll: (choice: string, pollId?: string, message?: string) =>
    apiFetch<PollState>('/api/poll/vote', {
      method: 'POST',
      body: JSON.stringify({
        choice,
        ...(pollId ? { pollId } : {}),
        ...(typeof message === 'string' && message.trim() ? { message: message.trim() } : {}),
      }),
    }),

  createOrder: (payload: {
    fullName: string;
    grade: OrderGrade;
    platforms: PlatformChoice[];
    qureoSection?: QureoSectionChoice;
    platformUsername: string;
    platformPassword: string;
    paymentMethod: string;
    clientRequestId: string;
  }) =>
    apiFetch<CreateOrderResponse>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
      timeoutMs: DEFAULT_REQUEST_TIMEOUT_MS,
    }),

  // Admin Session (Username/Password + Google/Firebase Auth)
  adminLogin: (username: string, password: string) =>
    apiFetch<{ ok: boolean; username: string; hasFirebaseToken?: boolean }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  adminFirebaseLogin: async (idToken: string) => {
    const res = await apiFetch<{
      ok: boolean;
      username: string;
      user?: AuthUser;
      hasFirebaseToken?: boolean;
      quotaDegraded?: boolean;
    }>(
      '/api/admin/firebase-login',
      {
        method: 'POST',
        headers: idToken ? { Authorization: `Bearer ${idToken}` } : undefined,
        body: JSON.stringify({ idToken }),
      }
    );
    if (res.user) notifyAuthUpdated(res.user);
    return res;
  },

  adminLogout: async () => {
    await apiFetch<{ ok: boolean }>('/api/admin/logout', { method: 'POST' });
  },

  adminMe: () => apiFetch<{ authenticated: boolean; username?: string; hasFirebaseToken?: boolean }>('/api/admin/me'),

  adminOverview: () =>
    apiFetch<{
      dbStatus?: DbStatusState;
      dbError?: string | null;
      staleSnapshot?: boolean;
      orders: Array<{
        id: string;
        orderCode: string;
        userId?: string | null;
        userSerialNumber?: string | null;
        userEmail?: string | null;
        fullName: string;
        grade: OrderGrade;
        platformLabel: string;
        sectionDetails: string;
        platformUsername: string;
        platformPassword: string | null;
        credentialsPurged: boolean;
        oldPrice: number;
        finalPrice: number;
        offerApplied: boolean;
        paymentMethod: string;
        status: 'new' | 'reviewing' | 'completed' | 'cancelled';
        paymentStatus?: OrderPaymentStatus;
        subscriptionStatus?: OrderSubscriptionStatus;
        source?: string;
        adminNote?: string | null;
        changeLog?: OrderChangeLogEntry[];
        createdAt: string;
        updatedAt: string | null;
      }>;
      comments: Array<{
        id: string;
        authorName: string;
        grade: string;
        rating: number;
        content: string;
        avatarUrl: string | null;
        attachmentUrl: string | null;
        attachmentBeforeUrl?: string | null;
        attachmentAfterUrl?: string | null;
        contactPhone: string | null;
        showContactPublicly: boolean;
        isVerified: boolean;
        status: 'approved' | 'pending' | 'hidden' | 'flagged';
        orderCode?: string | null;
        source?: string;
        targetType?: 'general' | 'lesson';
        targetGrade?: 'bac1' | 'bac2' | null;
        targetSection?: 'js' | 'py' | 'fin' | null;
        chapterNum?: number | null;
        lessonOrder?: number | null;
        lessonTitle?: string | null;
        questionKey?: string | null;
        likesCount?: number;
        reportsCount: number;
        reports: Array<{ reason: string; createdAt: string }>;
        createdAt: string;
      }>;
      questionReports: Array<{
        id: string;
        questionKey: string;
        grade: 'bac1' | 'bac2';
        section: 'js' | 'py' | 'fin';
        chapterNum: number;
        qIndex: number;
        questionTitle: string;
        description: string;
        reason?: string | null;
        suggestedSolution?: string | null;
        status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
        adminNote: string | null;
        createdAt: string;
        updatedAt: string | null;
      }>;
      poll: PollState;
      likes: Array<{ itemKey: string; count: number }>;
      config: PublicConfig;
      analytics?: AdminAnalyticsResponse;
      stats: {
        totalCopies: number;
        topQuestions: Array<{
          questionKey: string;
          grade: string;
          section: string;
          chapterNum: number;
          qIndex: number;
          questionTitle: string;
          copyCount: number;
          lastCopiedAt: string;
        }>;
        pendingQuestionReports: number;
        pushActiveCount: number;
        pushTotalCount: number;
        dbIntegrity: { ok: boolean; detail: string; counts?: Record<string, number> };
        backups: Array<{
          filename: string;
          reason?: string;
          actor?: string;
          sizeBytes: number;
          createdAt: string;
        }>;
        migrations?: Array<{
          id: string;
          version: string;
          status: string;
          actor: string;
          appliedAt: string;
        }>;
        isEphemeralStorageNotice: string;
        requiresFirebaseLink?: boolean;
      };
      notifications: {
        enabled: boolean;
        intervalDays: number;
        templates: Array<{
          id: string;
          category: 'offer' | 'service' | 'update';
          title: string;
          body: string;
          url: string;
        }>;
        logs: Array<{
          id: string;
          messageId: string;
          category: string;
          title: string;
          body: string;
          sentCount: number;
          failedCount: number;
          triggerType: string;
          errorDetail?: string | null;
          createdAt: string;
        }>;
      };
    }>('/api/admin/overview'),

  adminAnalytics: (range = '7d', from?: string, to?: string, activityType?: string, refresh = false) => {
    const params = new URLSearchParams({ range });
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (activityType) params.set('activityType', activityType);
    if (refresh) params.set('refresh', '1');
    return apiFetch<AdminAnalyticsResponse>(`/api/admin/analytics?${params.toString()}`);
  },

  adminUsers: (params?: {
    q?: string;
    role?: string;
    status?: string;
    grade?: string;
    sort?: 'newest' | 'oldest';
    page?: number;
    pageSize?: number;
    all?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.role) qs.set('role', params.role);
    if (params?.status) qs.set('status', params.status);
    if (params?.grade) qs.set('grade', params.grade);
    if (params?.sort) qs.set('sort', params.sort);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.pageSize) qs.set('pageSize', String(params.pageSize));
    if (params?.all) qs.set('all', '1');
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<{
      users: AdminUserItem[];
      page?: number;
      pageSize?: number;
      totalMatching?: number;
      totalPages?: number;
      counts?: { total: number; bac1: number; bac2: number; unclassified: number };
      dbStatus?: DbStatusState;
      dbError?: string | null;
      staleSnapshot?: boolean;
      requiresFirebaseLink?: boolean;
    }>(`/api/admin/users${suffix}`);
  },

  adminUpdateUser: (
    id: string,
    payload: {
      role?: 'user' | 'admin';
      status?: 'active' | 'suspended';
      grade?: 'bac1' | 'bac2';
      suspendReason?: string;
    }
  ) =>
    apiFetch<{ ok: boolean; user: Partial<AdminUserItem> }>(
      `/api/admin/users/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    ),

  adminUserActivity: (id: string) =>
    apiFetch<{
      user: AdminUserItem;
      summary?: {
        sessionCount: number;
        idrisActivityCount: number;
        toolsUsed: string[];
        recentLessonsCount: number;
        lastSeenAt: string | null;
      };
      reviews: Array<{ id: string; content: string; rating: number; status: string; createdAt: string }>;
      votes: Array<{ pollId: string; question: string; optionKey: string; createdAt: string }>;
      orders: Array<{ id: string; orderCode: string; platformLabel: string; finalPrice: number; status: string; createdAt: string }>;
      toolRuns: Array<{ id: string; serviceKey: string; status: string; durationMs: number; errorMessage: string | null; createdAt: string }>;
      activities: Array<{
        id: string;
        eventType: string;
        path: string | null;
        grade: string | null;
        section: string | null;
        chapterNum: number | null;
        query: string | null;
        resultsCount: number | null;
        metaJson: string | null;
        createdAt: string;
      }>;
    }>(`/api/admin/users/${encodeURIComponent(id)}/activity`),

  adminLibrary: (params?: { grade?: string; section?: string; q?: string; incomplete?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.grade) qs.set('grade', params.grade);
    if (params?.section) qs.set('section', params.section);
    if (params?.q) qs.set('q', params.q);
    if (params?.incomplete) qs.set('incomplete', '1');
    return apiFetch<{
      chapters: Array<{
        id: string;
        grade: string;
        section: string;
        chapterNum: number;
        title: string;
        sortOrder: number;
        updatedAt: string;
        updatedBy: string | null;
      }>;
      questions: Array<{
        id: string;
        chapterId: string;
        grade: 'bac1' | 'bac2';
        section: 'js' | 'py' | 'fin';
        chapterNum: number;
        qIndex: number;
        qText: string;
        aText: string;
        isCode: boolean;
        isIncomplete: boolean;
        updatedAt: string;
        updatedBy: string | null;
      }>;
      totalMatching: number;
    }>(`/api/admin/library?${qs.toString()}`);
  },

  adminCreateLibraryQuestion: (payload: {
    grade: 'bac1' | 'bac2';
    section: 'js' | 'py' | 'fin';
    chapterNum: number;
    qText: string;
    aText: string;
    isCode: boolean;
  }) =>
    apiFetch<{ ok: boolean; id: string }>('/api/admin/library/questions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminUpdateLibraryQuestion: (
    id: string,
    payload: { qText?: string; aText?: string; isCode?: boolean; qIndex?: number }
  ) =>
    apiFetch<{ ok: boolean; updatedAt: string }>(
      `/api/admin/library/questions/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    ),

  adminDeleteLibraryQuestion: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/admin/library/questions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  adminExportLibrary: () => apiFetch<Record<string, unknown>>('/api/admin/library/export'),

  adminImportLibrary: (questions: Array<Record<string, unknown>>) =>
    apiFetch<{ ok: boolean; importedCount: number }>('/api/admin/library/import', {
      method: 'POST',
      body: JSON.stringify({ questions }),
    }),

  adminToolOverview: () =>
    apiFetch<{
      services: ToolServiceConfig[];
      videos: ToolVideoConfig[];
      summary: { totalRuns: number; succeededRuns: number; failedRuns: number; avgDurationMs: number };
      recentRuns: Array<{
        id: string;
        userId: string | null;
        serviceKey: string;
        status: string;
        durationMs: number;
        errorMessage: string | null;
        createdAt: string;
      }>;
    }>('/api/admin/tool'),

  adminUpdateToolService: (
    key: string,
    payload: { name?: string; description?: string; isVisible?: boolean }
  ) =>
    apiFetch<{ ok: boolean }>(`/api/admin/tool/services/${encodeURIComponent(key)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  adminUpdateToolVideos: (videos: ToolVideoConfig[]) =>
    apiFetch<{ ok: boolean; videos: ToolVideoConfig[] }>('/api/admin/tool/videos', {
      method: 'PUT',
      body: JSON.stringify({ videos }),
    }),

  adminUploadAdImage: (imageDataUrl: string) =>
    apiFetch<{ ok: boolean; imageUrl: string }>('/api/admin/ad-image', {
      method: 'POST',
      body: JSON.stringify({ imageDataUrl }),
    }),

  adminNews: () =>
    apiFetch<{
      news: NewsItemRecord[];
      quotaDegraded?: boolean;
      dbStatus?: DbStatusState;
      dbError?: string | null;
      staleSnapshot?: boolean;
    }>('/api/admin/news'),

  adminCreateNews: (payload: {
    title: string;
    content: string;
    color: NewsColor;
    size: NewsSize;
    isUrgent: boolean;
    displaySeconds: number;
    startsAt?: string | null;
    endsAt?: string | null;
    publishedAt?: string | null;
    isActive: boolean;
    isDraft?: boolean;
    showInTicker?: boolean;
    sortOrder?: number;
  }) =>
    apiFetch<{ ok: boolean; item: NewsItemRecord }>('/api/admin/news', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminUpdateNews: (
    id: string,
    payload: Partial<{
      title: string;
      content: string;
      color: NewsColor;
      size: NewsSize;
      isUrgent: boolean;
      displaySeconds: number;
      startsAt: string | null;
      endsAt: string | null;
      publishedAt: string | null;
      isActive: boolean;
      isDraft: boolean;
      showInTicker: boolean;
      sortOrder: number;
    }>
  ) =>
    apiFetch<{ ok: boolean; item: NewsItemRecord }>(`/api/admin/news/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  adminDeleteNews: (id: string) =>
    apiFetch<{ ok: boolean; id: string }>(`/api/admin/news/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  adminBooks: () =>
    apiFetch<{
      books: BookItem[];
      r2Configured?: boolean;
      quotaDegraded?: boolean;
      dbStatus?: DbStatusState;
      dbError?: string | null;
      staleSnapshot?: boolean;
    }>('/api/admin/books'),

  adminUploadBookPdf: async (
    file: File,
    onProgress?: (pct: number) => void,
    signal?: AbortSignal
  ): Promise<{ ok: boolean; pdfUrl: string; r2Key: string; sizeBytes: number }> => {
    const idToken = await getFirebaseIdToken();
    const visitorToken = readStorage(VISITOR_TOKEN_STORAGE_KEY);

    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(new ApiError('تم إلغاء رفع الملف.', 499, false, 'timeout_error', false));
        return;
      }

      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/admin/books/upload-pdf', true);
      xhr.withCredentials = true;
      xhr.timeout = 180_000;
      xhr.setRequestHeader('Content-Type', 'application/pdf');
      if (visitorToken) xhr.setRequestHeader('X-Crovo-Visitor', visitorToken);
      if (idToken) xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);

      const cleanupAbort = () => {
        if (signal) signal.removeEventListener('abort', onAbort);
      };
      const onAbort = () => {
        xhr.abort();
      };
      if (signal) {
        signal.addEventListener('abort', onAbort, { once: true });
      }

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && ev.total > 0) {
          const pct = Math.max(0, Math.min(100, Math.round((ev.loaded / ev.total) * 100)));
          onProgress?.(pct);
        }
      };

      xhr.onload = () => {
        cleanupAbort();
        let data: Record<string, unknown> | null = null;
        try {
          data = JSON.parse(xhr.responseText || '{}') as Record<string, unknown>;
        } catch {
          data = null;
        }
        if (xhr.status >= 200 && xhr.status < 300 && data && typeof data.pdfUrl === 'string') {
          onProgress?.(100);
          resolve({
            ok: true,
            pdfUrl: data.pdfUrl,
            r2Key: typeof data.r2Key === 'string' ? data.r2Key : '',
            sizeBytes: typeof data.sizeBytes === 'number' ? data.sizeBytes : file.size,
          });
          return;
        }
        const rawMsg =
          (data && typeof data.error === 'string' && data.error) ||
          (xhr.status === 413
            ? 'حجم ملف PDF يتجاوز الحد المسموح على الخادم.'
            : `تعذر رفع ملف PDF إلى الخادم (${xhr.status}).`);
        const classified = classifyApiError({
          status: xhr.status || 500,
          code: data && typeof data.code === 'string' ? data.code : '',
          message: rawMsg,
        });
        reject(
          new ApiError(
            rawMsg || classified.userMessage,
            xhr.status || 500,
            Boolean(data?.requiresAuth),
            classified.kind,
            classified.retryable
          )
        );
      };

      xhr.onerror = () => {
        cleanupAbort();
        const classified = classifyApiError(0, 'Network error while uploading PDF');
        reject(new ApiError(classified.userMessage, 0, false, classified.kind, true));
      };

      xhr.ontimeout = () => {
        cleanupAbort();
        reject(
          new ApiError(
            'انتهت مهلة رفع ملف PDF. تحقّق من سرعة الاتصال وحاول مرة أخرى.',
            408,
            false,
            'timeout_error',
            true
          )
        );
      };

      xhr.onabort = () => {
        cleanupAbort();
        reject(new ApiError('تم إلغاء رفع الملف.', 499, false, 'timeout_error', false));
      };

      xhr.send(file);
    });
  },

  adminCreateBook: (payload: {
    title: string;
    description: string;
    grade: 'bac1' | 'bac2' | 'all';
    subject: 'js' | 'py' | 'fin' | 'general';
    category?: string;
    coverUrl?: string;
    pdfUrl: string;
    fileSize?: string;
    isPublished: boolean;
    sortOrder?: number;
  }) =>
    apiFetch<{ ok: boolean; item: BookItem }>('/api/admin/books', {
      method: 'POST',
      timeoutMs: 60000,
      body: JSON.stringify(payload),
    }),

  adminUpdateBook: (
    id: string,
    payload: Partial<{
      title: string;
      description: string;
      grade: 'bac1' | 'bac2' | 'all';
      subject: 'js' | 'py' | 'fin' | 'general';
      category: string;
      coverUrl: string;
      pdfUrl: string;
      fileSize: string;
      isPublished: boolean;
      sortOrder: number;
    }>
  ) =>
    apiFetch<{ ok: boolean; item: BookItem }>(`/api/admin/books/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      timeoutMs: 60000,
      body: JSON.stringify(payload),
    }),

  adminDeleteBook: (id: string) =>
    apiFetch<{ ok: boolean; id: string }>(`/api/admin/books/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  adminPolls: () =>
    apiFetch<{
      polls: AdminPollItem[];
      quotaDegraded?: boolean;
      staleSnapshot?: boolean;
      dbStatus?: DbStatusState;
    }>('/api/admin/polls'),

  adminCreatePoll: (payload: {
    question: string;
    options: string[];
    startsAt?: string | null;
    endsAt?: string | null;
    allowMessage?: boolean;
  }) =>
    apiFetch<{ ok: boolean; id: string }>('/api/admin/polls', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminUpdatePoll: (
    id: string,
    payload: {
      question?: string;
      isOpen?: boolean;
      allowMessage?: boolean;
      startsAt?: string | null;
      endsAt?: string | null;
      options?: Array<{ key: string; label: string }>;
    }
  ) =>
    apiFetch<{ ok: boolean }>(`/api/admin/polls/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  adminDeletePoll: (id: string) =>
    apiFetch<{ ok: boolean; id: string }>(`/api/admin/polls/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  adminGetPollVotes: (id: string) =>
    apiFetch<{ pollId: string; allowMessage: boolean; votes: AdminPollVoteItem[] }>(
      `/api/admin/polls/${encodeURIComponent(id)}/votes`
    ),

  adminExportPollJson: (id: string) =>
    apiFetch<Record<string, unknown>>(`/api/admin/polls/${encodeURIComponent(id)}/export`),

  adminAuditLogs: () => apiFetch<{ logs: AdminAuditLogItem[] }>('/api/admin/audit-logs'),

  adminCreateManualOrder: (payload: {
    orderCode?: string;
    fullName: string;
    grade: OrderGrade;
    platforms: PlatformChoice[];
    platformUsername: string;
    paymentMethod?: string;
    finalPrice?: number;
    status?: 'new' | 'reviewing' | 'completed' | 'cancelled';
    paymentStatus?: OrderPaymentStatus;
    subscriptionStatus?: OrderSubscriptionStatus;
    adminNote?: string;
  }) =>
    apiFetch<{ ok: boolean; order: OrderReceipt }>('/api/admin/orders/manual', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminUpdateOrder: (
    id: string,
    payload: {
      status?: 'new' | 'reviewing' | 'completed' | 'cancelled';
      expectedCurrentStatus?: string;
      paymentStatus?: OrderPaymentStatus;
      subscriptionStatus?: OrderSubscriptionStatus;
      adminNote?: string;
      purgeCredentials?: boolean;
    }
  ) =>
    apiFetch<{
      ok: boolean;
      status: string;
      paymentStatus?: OrderPaymentStatus;
      subscriptionStatus?: OrderSubscriptionStatus;
      adminNote?: string | null;
      changeLog?: OrderChangeLogEntry[];
      credentialsPurged: boolean;
    }>(
      `/api/admin/orders/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    ),

  adminDeleteOrder: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/admin/orders/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  adminUpdateComment: (
    id: string,
    payload: { isVerified?: boolean; status?: 'approved' | 'pending' | 'hidden' | 'flagged'; clearReports?: boolean }
  ) =>
    apiFetch<{ ok: boolean }>(`/api/admin/comments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  adminDeleteComment: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/admin/comments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  adminUpdateQuestionReport: (
    id: string,
    payload: { status?: 'pending' | 'reviewed' | 'resolved' | 'dismissed'; adminNote?: string }
  ) =>
    apiFetch<{ ok: boolean; status: string }>(
      `/api/admin/question-reports/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    ),

  adminSendPush: (payload: {
    mode: 'due' | 'broadcast_next' | 'broadcast_custom';
    title?: string;
    body?: string;
    category?: 'offer' | 'service' | 'update';
  }) =>
    apiFetch<{
      ok: boolean;
      result: {
        skippedDisabled?: boolean;
        eligibleCount: number;
        sentCount: number;
        failedCount: number;
        removedExpired: number;
      };
    }>('/api/admin/push/send', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminCreateBackup: () =>
    apiFetch<{
      ok: boolean;
      backup: { filename: string; sizeBytes: number; createdAt: string };
      backups: Array<{ filename: string; sizeBytes: number; createdAt: string }>;
      snapshot?: Record<string, unknown>;
    }>('/api/admin/backup', {
      method: 'POST',
    }),

  adminMigrateLegacy: () =>
    apiFetch<{ ok: boolean; seeded: Record<string, number>; backupId?: string | null }>(
      '/api/admin/migrate-legacy',
      {
        method: 'POST',
      }
    ),

  adminImportLiveMigration: (payload: {
    mode: 'pull_remote' | 'import_snapshot';
    dryRun: boolean;
    remoteUrl?: string;
    remoteUsername?: string;
    remotePassword?: string;
    snapshot?: Record<string, unknown>;
    sourceLabel?: string;
  }) =>
    apiFetch<LiveMigrationResponse>('/api/admin/import-live-migration', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminResetPoll: (pollId = 'poll_extend_offer') =>
    apiFetch<{ ok: boolean; poll: PollState }>('/api/admin/poll/reset', {
      method: 'POST',
      body: JSON.stringify({ pollId }),
    }),

  trackAdEvent: (adId: string, event: 'impression' | 'click') =>
    apiFetch<{ ok: boolean; adId?: string; stats?: { impressions: number; clicks: number; updatedAt: string } }>(
      '/api/ads/track',
      {
        method: 'POST',
        body: JSON.stringify({ adId, event }),
      }
    ),

  adminVerifySecret: (secretCode: string) =>
    apiFetch<{ ok: boolean }>('/api/admin/verify-secret', {
      method: 'POST',
      body: JSON.stringify({ secretCode }),
    }),

  adminSwitchModeSilently: (secretCode: string, competitionMode?: boolean) =>
    apiFetch<{
      ok: boolean;
      competitionMode: boolean;
      savedToFirestore?: boolean;
      config: PublicConfig;
    }>('/api/admin/mode-switch', {
      method: 'POST',
      body: JSON.stringify(
        typeof competitionMode === 'boolean' ? { secretCode, competitionMode } : { secretCode }
      ),
    }),

  adminUpdateSettings: (payload: Record<string, unknown> & { resetToRegularPrices?: boolean }) =>
    apiFetch<{
      ok: boolean;
      config: PublicConfig;
      savedViaEmergencyFallback?: boolean;
      dbStatus?: DbStatusState;
    }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  adminAdCenterAction: (payload: {
    adCenterAction: 'save_draft' | 'publish' | 'toggle' | 'duplicate' | 'delete' | 'restore_default';
    adId?: string;
    adUnit?: AdUnitConfig;
  }) =>
    apiFetch<{ ok: boolean; config: PublicConfig }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  tutorChat: (
    payload: {
      message: string;
      history?: Array<{ role: 'user' | 'model'; content: string }>;
      context?: {
        grade?: string;
        subject?: string;
        levelNumber?: number;
        levelName?: string;
        lessonTitle?: string;
        questionText?: string;
        correctAnswer?: string;
        codeSnippet?: string;
        explanation?: string;
      };
    },
    options?: { signal?: AbortSignal }
  ) =>
    apiFetch<{ ok: boolean; reply: string; modelUsed?: string }>('/api/tutor/chat', {
      method: 'POST',
      timeoutMs: 35000,
      signal: options?.signal,
      body: JSON.stringify(payload),
    }),

  tutorChatStream: async (
    payload: {
      message: string;
      history?: Array<{ role: 'user' | 'model'; content: string }>;
      context?: {
        grade?: string;
        subject?: string;
        levelNumber?: number;
        levelName?: string;
        lessonTitle?: string;
        questionText?: string;
        correctAnswer?: string;
        codeSnippet?: string;
        explanation?: string;
      };
    },
    callbacks: {
      onStart?: () => void;
      onDelta: (chunkText: string, accumulatedText: string) => void;
    },
    options?: { signal?: AbortSignal; timeoutMs?: number }
  ): Promise<{ ok: boolean; reply: string; modelUsed?: string }> => {
    const extraHeaders: Record<string, string> = {};
    const visitorToken = readStorage(VISITOR_TOKEN_STORAGE_KEY);
    const idToken = await getFirebaseIdTokenIfReady();
    if (visitorToken) extraHeaders['X-Crovo-Visitor'] = visitorToken;
    if (idToken) extraHeaders['Authorization'] = `Bearer ${idToken}`;

    const timeoutMs = typeof options?.timeoutMs === 'number' ? options.timeoutMs : 45000;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let timedOut = false;
    let externalAborted = false;

    const onExternalAbort = () => {
      externalAborted = true;
      if (controller && !controller.signal.aborted) {
        controller.abort(options?.signal?.reason ?? 'user_cancelled');
      }
    };

    if (options?.signal) {
      if (options.signal.aborted) {
        externalAborted = true;
        controller?.abort(options.signal.reason ?? 'user_cancelled');
      } else {
        options.signal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    let timer: ReturnType<typeof setTimeout> | null = null;
    const resetInactivityTimer = () => {
      if (timer) clearTimeout(timer);
      if (controller && timeoutMs > 0) {
        timer = setTimeout(() => {
          timedOut = true;
          if (!controller.signal.aborted) {
            controller.abort('request_timeout');
          }
        }, timeoutMs);
      }
    };

    resetInactivityTimer();

    let response: Response;
    try {
      response = await fetch('/api/tutor/chat', {
        method: 'POST',
        credentials: 'include',
        signal: controller?.signal ?? options?.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          ...extraHeaders,
        },
        body: JSON.stringify({ ...payload, stream: true }),
      });
    } catch (err) {
      if (timer) clearTimeout(timer);
      if (options?.signal) options.signal.removeEventListener('abort', onExternalAbort);
      if (externalAborted || (options?.signal?.aborted && !timedOut) || err === 'user_cancelled') {
        throw new ApiError('تم إلغاء الطلب بناءً على طلبك.', 499, false, 'timeout_error', false);
      }
      if (
        timedOut ||
        err === 'request_timeout' ||
        (err instanceof DOMException && (err.name === 'AbortError' || err.name === 'TimeoutError'))
      ) {
        const classified = classifyApiError(408, 'Request timed out');
        throw new ApiError(classified.userMessage, 408, false, 'timeout_error', true);
      }
      const classified = classifyApiError(0, err instanceof Error ? err.message : 'Network error');
      throw new ApiError(classified.userMessage, 0, false, classified.kind, classified.retryable);
    }

    const returnedVisitorToken = response.headers.get('X-Crovo-Visitor-Token');
    if (returnedVisitorToken) {
      writeStorage(VISITOR_TOKEN_STORAGE_KEY, returnedVisitorToken);
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (!response.ok || !contentType.includes('text/event-stream') || !response.body) {
      if (timer) clearTimeout(timer);
      if (options?.signal) options.signal.removeEventListener('abort', onExternalAbort);

      let data: unknown = null;
      try {
        data = await response.json();
      } catch {
        // Non-JSON response
      }
      const obj = data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
      if (response.ok && obj && typeof obj.reply === 'string') {
        callbacks.onDelta(obj.reply, obj.reply);
        return {
          ok: true,
          reply: obj.reply,
          modelUsed: typeof obj.modelUsed === 'string' ? obj.modelUsed : undefined,
        };
      }
      const errCode = obj && typeof obj.code === 'string' ? obj.code : '';
      const rawErrMsg =
        obj && typeof obj.reply === 'string'
          ? obj.reply
          : obj && typeof obj.error === 'string'
          ? obj.error
          : `حدث خطأ غير متوقع (${response.status}).`;
      const classified = classifyApiError({ status: response.status, code: errCode, message: rawErrMsg });
      const userFriendly =
        obj && typeof obj.reply === 'string'
          ? obj.reply
          : obj && typeof obj.error === 'string' && response.status < 500 && classified.kind !== 'quota_exceeded'
          ? obj.error
          : classified.userMessage;
      throw new ApiError(
        userFriendly,
        response.status,
        Boolean(obj?.requiresAuth),
        classified.kind,
        classified.retryable
      );
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let accumulated = '';
    let modelUsed: string | undefined;

    const processEventBlock = (block: string) => {
      const normalized = block.replace(/\r\n/g, '\n').trim();
      if (!normalized) return;
      let eventName = 'message';
      const dataLines: string[] = [];
      for (const line of normalized.split('\n')) {
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataLines.push(line.slice(5).trimStart());
        }
      }
      if (dataLines.length === 0) return;
      const rawData = dataLines.join('\n');
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(rawData) as Record<string, unknown>;
      } catch {
        return;
      }

      if (eventName === 'start') {
        callbacks.onStart?.();
        return;
      }
      if (eventName === 'delta') {
        const text = typeof parsed.text === 'string' ? parsed.text : '';
        if (text) {
          accumulated += text;
          callbacks.onDelta(text, accumulated);
        }
        return;
      }
      if (eventName === 'done') {
        if (typeof parsed.modelUsed === 'string') {
          modelUsed = parsed.modelUsed;
        }
        return;
      }
      if (eventName === 'error') {
        const errStatus = typeof parsed.status === 'number' ? parsed.status : 503;
        const errCode = typeof parsed.code === 'string' ? parsed.code : '';
        const msg =
          (typeof parsed.reply === 'string' && parsed.reply) ||
          (typeof parsed.error === 'string' && parsed.error) ||
          'تعذر الحصول على رد من المدرس الذكي حالياً.';
        const classified = classifyApiError({ status: errStatus, code: errCode, message: msg });
        throw new ApiError(msg, errStatus, false, classified.kind, classified.retryable);
      }
    };

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        resetInactivityTimer();
        buffer += decoder.decode(value, { stream: true });
        buffer = buffer.replace(/\r\n/g, '\n');

        let sepIndex = buffer.indexOf('\n\n');
        while (sepIndex !== -1) {
          const eventBlock = buffer.slice(0, sepIndex);
          buffer = buffer.slice(sepIndex + 2);
          processEventBlock(eventBlock);
          sepIndex = buffer.indexOf('\n\n');
        }
      }
      if (buffer.trim()) {
        processEventBlock(buffer);
      }
      return { ok: true, reply: accumulated, modelUsed };
    } catch (err) {
      if (err instanceof ApiError) throw err;
      if (externalAborted || (options?.signal?.aborted && !timedOut) || err === 'user_cancelled') {
        throw new ApiError('تم إلغاء الطلب بناءً على طلبك.', 499, false, 'timeout_error', false);
      }
      if (
        timedOut ||
        err === 'request_timeout' ||
        (err instanceof DOMException && (err.name === 'AbortError' || err.name === 'TimeoutError'))
      ) {
        const classified = classifyApiError(408, 'Request timed out');
        throw new ApiError(classified.userMessage, 408, false, 'timeout_error', true);
      }
      const classified = classifyApiError(0, err instanceof Error ? err.message : 'Stream interrupted');
      throw new ApiError(classified.userMessage, 0, false, classified.kind, classified.retryable);
    } finally {
      if (timer) clearTimeout(timer);
      if (options?.signal) {
        options.signal.removeEventListener('abort', onExternalAbort);
      }
      reader.cancel().catch(() => {});
    }
  },
};
