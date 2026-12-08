import type { AcademicGrade, BookItem, Chapter, NewsItemRecord, SectionType } from '../types';
import {
  api,
  type BootstrapResponse,
  type CommentItem,
  type LikesState,
  type PollState,
  type PublicConfig,
  type QuestionStatsResponse,
} from './api';

const FAST_CACHE_KEY = 'crovo_fast_boot_v1';
const CACHE_MAX_AGE_MS = 12 * 60 * 60 * 1000;

export const FAST_CACHE_TTLS = {
  config: 15 * 60 * 1000,       // 15 minutes
  library: 60 * 60 * 1000,      // 60 minutes
  poll: 3 * 60 * 1000,          // 3 minutes
  comments: 5 * 60 * 1000,      // 5 minutes
  questionStats: 5 * 60 * 1000, // 5 minutes
  toolLikes: 5 * 60 * 1000,     // 5 minutes
  news: 60 * 1000,              // 1 minute
  books: 10 * 60 * 1000,        // 10 minutes
} as const;

interface ResourceTimestamps {
  config: number;
  toolLikes: number;
  poll: number;
  comments: number;
  questionStats: number;
  news: number;
  books: number;
  library: Record<string, number>;
}

interface FastStoreState {
  config: PublicConfig | null;
  toolLikes: { count: number; liked: boolean; resolved: boolean };
  library: Record<string, Chapter[]>;
  poll: PollState | null;
  comments: CommentItem[] | null;
  questionStats: QuestionStatsResponse | null;
  news: NewsItemRecord[] | null;
  books: BookItem[] | null;
  updatedAt: number;
  timestamps: ResourceTimestamps;
}

const memoryState: FastStoreState = {
  config: null,
  toolLikes: { count: 0, liked: false, resolved: false },
  library: {},
  poll: null,
  comments: null,
  questionStats: null,
  news: null,
  books: null,
  updatedAt: 0,
  timestamps: {
    config: 0,
    toolLikes: 0,
    poll: 0,
    comments: 0,
    questionStats: 0,
    news: 0,
    books: 0,
    library: {},
  },
};

let hydratedFromStorage = false;

function hydrateFromStorage(): void {
  if (hydratedFromStorage || typeof window === 'undefined') return;
  hydratedFromStorage = true;
  try {
    const raw = window.localStorage.getItem(FAST_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<FastStoreState>;
    if (!parsed || typeof parsed !== 'object') return;
    const parsedUpdatedAt = Number(parsed.updatedAt || 0);
    const age = Date.now() - parsedUpdatedAt;
    if (age > CACHE_MAX_AGE_MS) return;

    const rawTs = parsed.timestamps;
    if (rawTs && typeof rawTs === 'object') {
      memoryState.timestamps = {
        config: Number(rawTs.config || parsedUpdatedAt || 0),
        toolLikes: Number(rawTs.toolLikes || parsedUpdatedAt || 0),
        poll: Number(rawTs.poll || parsedUpdatedAt || 0),
        comments: Number(rawTs.comments || parsedUpdatedAt || 0),
        questionStats: Number(rawTs.questionStats || parsedUpdatedAt || 0),
        news: Number(rawTs.news || parsedUpdatedAt || 0),
        books: Number(rawTs.books || parsedUpdatedAt || 0),
        library:
          rawTs.library && typeof rawTs.library === 'object' ? { ...rawTs.library } : {},
      };
    }

    if (
      parsed.config &&
      typeof parsed.config === 'object' &&
      parsed.config.libraryAd &&
      typeof parsed.config.libraryAd === 'object' &&
      parsed.config.heroPromo &&
      typeof parsed.config.heroPromo === 'object' &&
      parsed.config.promoBanner &&
      typeof parsed.config.promoBanner === 'object'
    ) {
      memoryState.config = parsed.config;
      if (!memoryState.timestamps.config) memoryState.timestamps.config = parsedUpdatedAt;
    }
    if (parsed.toolLikes && typeof parsed.toolLikes.count === 'number') {
      memoryState.toolLikes = {
        count: Math.max(0, parsed.toolLikes.count),
        liked: Boolean(parsed.toolLikes.liked),
        resolved: true,
      };
      if (!memoryState.timestamps.toolLikes) memoryState.timestamps.toolLikes = parsedUpdatedAt;
    }
    if (parsed.library && typeof parsed.library === 'object') {
      memoryState.library = parsed.library;
      for (const libKey of Object.keys(parsed.library)) {
        if (!memoryState.timestamps.library[libKey]) {
          memoryState.timestamps.library[libKey] = parsedUpdatedAt;
        }
      }
    }
    if (parsed.poll && typeof parsed.poll === 'object' && parsed.poll.totalVotes > 0) {
      memoryState.poll = parsed.poll;
      if (!memoryState.timestamps.poll) memoryState.timestamps.poll = parsedUpdatedAt;
    }
    if (Array.isArray(parsed.comments) && parsed.comments.length > 0) {
      memoryState.comments = parsed.comments;
      if (!memoryState.timestamps.comments) memoryState.timestamps.comments = parsedUpdatedAt;
    }
    if (parsed.questionStats && typeof parsed.questionStats === 'object') {
      memoryState.questionStats = parsed.questionStats;
      if (!memoryState.timestamps.questionStats) memoryState.timestamps.questionStats = parsedUpdatedAt;
    }
    if (Array.isArray(parsed.news)) {
      memoryState.news = parsed.news;
      if (!memoryState.timestamps.news) memoryState.timestamps.news = parsedUpdatedAt;
    }
    if (Array.isArray(parsed.books)) {
      memoryState.books = parsed.books;
      if (!memoryState.timestamps.books) memoryState.timestamps.books = parsedUpdatedAt;
    }
    memoryState.updatedAt = parsedUpdatedAt || Date.now();
  } catch {
    // Ignore corrupt localStorage cache cleanly
  }
}

let persistTimer: number | null = null;
function schedulePersist(): void {
  if (typeof window === 'undefined') return;
  if (persistTimer !== null) return;
  persistTimer = window.setTimeout(() => {
    persistTimer = null;
    try {
      // Keep persisted comments compact (strip large base64 attachments from localStorage cache if over quota)
      const compactComments = memoryState.comments
        ? memoryState.comments.slice(0, 40).map((c) => ({
            ...c,
            avatarUrl: c.avatarUrl && c.avatarUrl.length < 4096 ? c.avatarUrl : null,
            attachmentUrl: null,
            attachmentBeforeUrl: null,
            attachmentAfterUrl: null,
          }))
        : null;

      window.localStorage.setItem(
        FAST_CACHE_KEY,
        JSON.stringify({
          config: memoryState.config,
          toolLikes: memoryState.toolLikes,
          library: memoryState.library,
          poll: memoryState.poll,
          comments: compactComments,
          questionStats: memoryState.questionStats,
          news: memoryState.news ? memoryState.news.slice(0, 30) : null,
          books: memoryState.books
            ? memoryState.books.slice(0, 60).map((b) => ({
                ...b,
                coverUrl: b.coverUrl && b.coverUrl.length < 4096 ? b.coverUrl : '',
              }))
            : null,
          updatedAt: Date.now(),
          timestamps: memoryState.timestamps,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, 150);
}

type FastStoreListener = () => void;
const listeners = new Set<FastStoreListener>();

function emitStoreChange(): void {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      // Ignore subscriber error
    }
  }
}

export function subscribeFastStore(listener: FastStoreListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isConfigFresh(): boolean {
  hydrateFromStorage();
  if (!memoryState.config || !memoryState.timestamps.config) return false;
  return Date.now() - memoryState.timestamps.config < FAST_CACHE_TTLS.config;
}

export function isLibraryFresh(grade: AcademicGrade, section: SectionType): boolean {
  hydrateFromStorage();
  const key = `${grade}:${section}`;
  const chapters = memoryState.library[key];
  const ts = memoryState.timestamps.library[key] || 0;
  return Boolean(chapters && chapters.length > 0 && ts > 0 && Date.now() - ts < FAST_CACHE_TTLS.library);
}

export function getCachedConfig(): PublicConfig | null {
  hydrateFromStorage();
  return memoryState.config;
}

export function getCachedToolLikes(): { count: number; liked: boolean; resolved: boolean } {
  hydrateFromStorage();
  return memoryState.toolLikes;
}

export function getCachedLibrary(grade: AcademicGrade, section: SectionType): Chapter[] | null {
  hydrateFromStorage();
  const key = `${grade}:${section}`;
  return memoryState.library[key] || null;
}

export function getCachedPoll(): PollState | null {
  hydrateFromStorage();
  return memoryState.poll;
}

export function getCachedComments(): CommentItem[] | null {
  hydrateFromStorage();
  return memoryState.comments;
}

export function getCachedQuestionStats(): QuestionStatsResponse | null {
  hydrateFromStorage();
  return memoryState.questionStats;
}

export function getCachedNews(): NewsItemRecord[] | null {
  hydrateFromStorage();
  return memoryState.news;
}

export function isNewsFresh(): boolean {
  hydrateFromStorage();
  if (!memoryState.news || !memoryState.timestamps.news) return false;
  return Date.now() - memoryState.timestamps.news < FAST_CACHE_TTLS.news;
}

export function setFastNews(news: NewsItemRecord[]): void {
  hydrateFromStorage();
  const now = Date.now();
  memoryState.news = news;
  memoryState.timestamps.news = now;
  memoryState.updatedAt = now;
  schedulePersist();
  emitStoreChange();
}

export function getCachedBooks(): BookItem[] | null {
  hydrateFromStorage();
  return memoryState.books;
}

export function isBooksFresh(): boolean {
  hydrateFromStorage();
  if (!memoryState.books || !memoryState.timestamps.books) return false;
  return Date.now() - memoryState.timestamps.books < FAST_CACHE_TTLS.books;
}

export function setFastBooks(books: BookItem[]): void {
  hydrateFromStorage();
  const now = Date.now();
  memoryState.books = books;
  memoryState.timestamps.books = now;
  memoryState.updatedAt = now;
  schedulePersist();
  emitStoreChange();
}

export function setFastConfig(cfg: PublicConfig): void {
  hydrateFromStorage();
  const now = Date.now();
  memoryState.config = cfg;
  memoryState.timestamps.config = now;
  memoryState.updatedAt = now;
  schedulePersist();
  emitStoreChange();
}

export function setFastToolLikes(next: Partial<LikesState> & { count: number }): void {
  hydrateFromStorage();
  const now = Date.now();
  memoryState.toolLikes = {
    count: Math.max(0, Number(next.count || 0)),
    liked: typeof next.liked === 'boolean' ? next.liked : memoryState.toolLikes.liked,
    resolved: true,
  };
  memoryState.timestamps.toolLikes = now;
  memoryState.updatedAt = now;
  schedulePersist();
  emitStoreChange();
}

export function setFastLibrary(grade: AcademicGrade, section: SectionType, chapters: Chapter[]): void {
  hydrateFromStorage();
  const now = Date.now();
  const key = `${grade}:${section}`;
  memoryState.library[key] = chapters;
  memoryState.timestamps.library[key] = now;
  memoryState.updatedAt = now;
  schedulePersist();
  emitStoreChange();
}

export function setFastPoll(poll: PollState): void {
  hydrateFromStorage();
  const now = Date.now();
  memoryState.poll = poll;
  memoryState.timestamps.poll = now;
  memoryState.updatedAt = now;
  schedulePersist();
  emitStoreChange();
}

export function setFastComments(comments: CommentItem[]): void {
  hydrateFromStorage();
  const now = Date.now();
  memoryState.comments = comments;
  memoryState.timestamps.comments = now;
  memoryState.updatedAt = now;
  schedulePersist();
  emitStoreChange();
}

export function setFastQuestionStats(stats: QuestionStatsResponse): void {
  hydrateFromStorage();
  const now = Date.now();
  const prevCopyCounts = memoryState.questionStats?.copyCounts || {};
  const mergedCopyCounts = { ...stats.copyCounts };
  for (const [k, v] of Object.entries(prevCopyCounts)) {
    mergedCopyCounts[k] = Math.max(Number(v || 0), Number(mergedCopyCounts[k] || 0));
  }
  const mergedTotalCopies = Math.max(
    Number(memoryState.questionStats?.totalCopies || 0),
    Number(stats.totalCopies || 0)
  );
  memoryState.questionStats = {
    ...stats,
    totalCopies: mergedTotalCopies,
    copyCounts: mergedCopyCounts,
  };
  memoryState.timestamps.questionStats = now;
  memoryState.updatedAt = now;
  schedulePersist();
  emitStoreChange();
}

export function applyBootstrapPayload(data: BootstrapResponse): void {
  hydrateFromStorage();
  const isDegraded = Boolean(data.quotaDegraded);
  const now = Date.now();
  let mutated = false;

  if (data.config && (!isDegraded || !memoryState.config)) {
    memoryState.config = data.config;
    if (!isDegraded) memoryState.timestamps.config = now;
    mutated = true;
  }
  if (data.likes && data.likes.itemKey === 'tool' && (!isDegraded || !memoryState.toolLikes.resolved)) {
    memoryState.toolLikes = {
      count: Math.max(0, Number(data.likes.count || 0)),
      liked: Boolean(data.likes.liked),
      resolved: true,
    };
    if (!isDegraded) memoryState.timestamps.toolLikes = now;
    mutated = true;
  }
  if (data.library && Array.isArray(data.library.chapters)) {
    const libKey = `${data.library.grade}:${data.library.section}`;
    const existingChapters = memoryState.library[libKey];
    if (!isDegraded || !existingChapters || existingChapters.length === 0) {
      memoryState.library[libKey] = data.library.chapters;
      if (!isDegraded) memoryState.timestamps.library[libKey] = now;
      mutated = true;
    }
  }
  if (data.poll && (!isDegraded || (!memoryState.poll && data.poll.totalVotes > 0))) {
    memoryState.poll = data.poll;
    if (!isDegraded) memoryState.timestamps.poll = now;
    mutated = true;
  }
  if (
    Array.isArray(data.comments) &&
    (!isDegraded || data.comments.length > 0)
  ) {
    memoryState.comments = data.comments.map((c) => ({ ...c, source: 'api' as const }));
    if (!isDegraded) memoryState.timestamps.comments = now;
    mutated = true;
  }
  if (
    data.questionStats &&
    (!isDegraded || !memoryState.questionStats || data.questionStats.totalCopies > 0)
  ) {
    memoryState.questionStats = data.questionStats;
    if (!isDegraded) memoryState.timestamps.questionStats = now;
    mutated = true;
  }

  if (!isDegraded && mutated) {
    memoryState.updatedAt = now;
    schedulePersist();
  } else if (mutated && (data.comments?.length > 0 || (data.library?.chapters?.length ?? 0) > 0)) {
    memoryState.updatedAt = now;
    schedulePersist();
  }
  if (mutated) {
    emitStoreChange();
  }
}

const inflightBootstrap = new Map<string, Promise<BootstrapResponse>>();
let completedInitialBootstrap = false;

export function hasCompletedInitialBootstrap(): boolean {
  return completedInitialBootstrap;
}

export function ensureBootstrap(
  grade: AcademicGrade,
  section: SectionType,
  force = false
): Promise<BootstrapResponse> {
  const key = `${grade}:${section}:${force ? 'force' : 'normal'}`;
  const existing = inflightBootstrap.get(key);
  if (existing) return existing;

  const task = api
    .getBootstrap(grade, section)
    .then((res) => {
      completedInitialBootstrap = true;
      applyBootstrapPayload(res);
      return res;
    })
    .finally(() => {
      inflightBootstrap.delete(key);
    });

  inflightBootstrap.set(key, task);
  return task;
}

// Phase 1B: Disabled speculative cross-section preloading to avoid unnecessary Firestore reads
// on sections the visitor has not opened yet. Library sections are fetched on demand and cached with TTL.
export function prefetchOtherLibrarySections(_currentGrade: AcademicGrade, _currentSection: SectionType): void {
  // Intentionally disabled in Phase 1B for Firestore quota stability.
}
