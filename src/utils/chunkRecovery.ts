import React, { lazy } from 'react';

export interface ChunkDiagnosticEntry {
  key: string;
  phase: 'tool' | 'route' | 'pdf-engine' | 'preload';
  status: 'attempt' | 'recovered' | 'failed' | 'reload-suppressed' | 'reload-triggered';
  attempt: number;
  durationMs?: number;
  errorMessage?: string;
  timestamp: number;
}

const MAX_DIAGNOSTIC_ENTRIES = 60;
const RELOAD_GUARD_KEY = 'crovo_chunk_reload_guard_v1';
const RELOAD_COOLDOWN_MS = 30_000;

const diagnosticLog: ChunkDiagnosticEntry[] = [];
const inFlightImports = new Map<string, Promise<unknown>>();
const resolvedModules = new Map<string, unknown>();

let vitePreloadListenerAttached = false;

export function recordChunkDiagnostic(entry: Omit<ChunkDiagnosticEntry, 'timestamp'>): void {
  const fullEntry: ChunkDiagnosticEntry = {
    ...entry,
    timestamp: Date.now(),
  };
  diagnosticLog.push(fullEntry);
  if (diagnosticLog.length > MAX_DIAGNOSTIC_ENTRIES) {
    diagnosticLog.shift();
  }
}

export function getChunkDiagnosticLog(): ChunkDiagnosticEntry[] {
  return diagnosticLog.slice();
}

export function clearChunkDiagnosticLog(): void {
  diagnosticLog.length = 0;
}

export function isChunkLoadError(err: unknown): boolean {
  if (!err) return false;
  const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  return (
    /failed to fetch dynamically imported module/i.test(msg) ||
    /importing a module script failed/i.test(msg) ||
    /error loading dynamically imported module/i.test(msg) ||
    /loading chunk [\w-]+ failed/i.test(msg) ||
    /loading css chunk/i.test(msg) ||
    /mime type.*text\/html/i.test(msg) ||
    /unexpected token ['"]?<['"]?/i.test(msg) ||
    /networkerror when attempting to fetch resource/i.test(msg) ||
    /load failed/i.test(msg)
  );
}

export function canTriggerSafeChunkReload(nowMs = Date.now()): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  try {
    const raw = window.sessionStorage.getItem(RELOAD_GUARD_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { ts?: number; count?: number };
      if (typeof parsed.ts === 'number' && nowMs - parsed.ts < RELOAD_COOLDOWN_MS) {
        return false;
      }
      if (typeof parsed.count === 'number' && parsed.count >= 2 && typeof parsed.ts === 'number' && nowMs - parsed.ts < 300_000) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function markSafeChunkReload(nowMs = Date.now()): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.sessionStorage.getItem(RELOAD_GUARD_KEY);
    let prevCount = 0;
    if (raw) {
      const parsed = JSON.parse(raw) as { ts?: number; count?: number };
      if (typeof parsed.ts === 'number' && nowMs - parsed.ts < 300_000) {
        prevCount = Number(parsed.count || 0);
      }
    }
    window.sessionStorage.setItem(
      RELOAD_GUARD_KEY,
      JSON.stringify({ ts: nowMs, count: prevCount + 1 })
    );
  } catch {
    // ignore storage restriction
  }
}

async function clearRuntimeCachesBeforeReload(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const keys = await window.caches.keys();
    await Promise.all(keys.map((k) => window.caches.delete(k)));
  } catch {
    // ignore Cache API errors
  }
}

export async function attemptStaleAssetRecoveryReload(key: string): Promise<boolean> {
  if (!canTriggerSafeChunkReload()) {
    recordChunkDiagnostic({
      key,
      phase: 'preload',
      status: 'reload-suppressed',
      attempt: 0,
      errorMessage: 'Reload cooldown or offline guard prevented loop',
    });
    return false;
  }
  markSafeChunkReload();
  recordChunkDiagnostic({
    key,
    phase: 'preload',
    status: 'reload-triggered',
    attempt: 0,
  });
  await clearRuntimeCachesBeforeReload();
  if (typeof window !== 'undefined' && typeof window.location?.reload === 'function') {
    window.location.reload();
  }
  return true;
}

export function initVitePreloadRecovery(): void {
  if (typeof window === 'undefined' || vitePreloadListenerAttached) return;
  vitePreloadListenerAttached = true;

  window.addEventListener('vite:preloadError', (event: Event) => {
    event.preventDefault();
    const payload = (event as CustomEvent<{ payload?: unknown }>).detail?.payload ?? (event as unknown as { payload?: unknown }).payload;
    const msg = payload instanceof Error ? payload.message : String(payload || 'vite:preloadError');
    recordChunkDiagnostic({
      key: 'vite:preloadError',
      phase: 'preload',
      status: 'failed',
      attempt: 0,
      errorMessage: msg,
    });
    void attemptStaleAssetRecoveryReload('vite:preloadError');
  });
}

export interface LoadModuleRetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  devModulePath?: string;
  phase?: ChunkDiagnosticEntry['phase'];
  allowStaleReload?: boolean;
  onSleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function loadModuleWithRetry<T>(
  key: string,
  importer: () => Promise<T>,
  options: LoadModuleRetryOptions = {}
): Promise<T> {
  if (resolvedModules.has(key)) {
    return resolvedModules.get(key) as T;
  }

  const existingInFlight = inFlightImports.get(key);
  if (existingInFlight) {
    return existingInFlight as Promise<T>;
  }

  const {
    maxAttempts = 3,
    baseDelayMs = 180,
    devModulePath,
    phase = 'tool',
    allowStaleReload = false,
    onSleep = defaultSleep,
  } = options;

  const startMs = Date.now();

  const run = (async (): Promise<T> => {
    let lastError: unknown;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        let mod: T;
        if (
          attempt > 0 &&
          typeof import.meta !== 'undefined' &&
          (import.meta as { env?: { DEV?: boolean } }).env?.DEV &&
          devModulePath
        ) {
          const bustUrl = `${devModulePath}?retry=${Date.now()}_${attempt}`;
          const rawMod = (await import(/* @vite-ignore */ bustUrl)) as Record<string, unknown>;
          const exported = (rawMod.default ||
            Object.values(rawMod).find((v) => typeof v === 'function')) as
            | React.ComponentType<any>
            | undefined;
          if (exported) {
            mod = { default: exported } as unknown as T;
          } else {
            mod = await importer();
          }
        } else {
          mod = await importer();
        }
        resolvedModules.set(key, mod);
        if (attempt > 0) {
          recordChunkDiagnostic({
            key,
            phase,
            status: 'recovered',
            attempt: attempt + 1,
            durationMs: Date.now() - startMs,
          });
        }
        return mod;
      } catch (err) {
        lastError = err;
        recordChunkDiagnostic({
          key,
          phase,
          status: 'attempt',
          attempt: attempt + 1,
          durationMs: Date.now() - startMs,
          errorMessage: err instanceof Error ? err.message : String(err),
        });
        if (attempt + 1 < maxAttempts) {
          await onSleep(baseDelayMs * (attempt + 1));
        }
      }
    }

    recordChunkDiagnostic({
      key,
      phase,
      status: 'failed',
      attempt: maxAttempts,
      durationMs: Date.now() - startMs,
      errorMessage: lastError instanceof Error ? lastError.message : String(lastError),
    });

    if (allowStaleReload && isChunkLoadError(lastError) && canTriggerSafeChunkReload()) {
      await attemptStaleAssetRecoveryReload(key);
    }

    throw lastError;
  })();

  inFlightImports.set(key, run);
  try {
    return await run;
  } finally {
    inFlightImports.delete(key);
  }
}

export function getResolvedModule<T>(key: string): T | null {
  return resolvedModules.has(key) ? (resolvedModules.get(key) as T) : null;
}

export function hasInFlightModule(key: string): boolean {
  return inFlightImports.has(key);
}

export function clearResolvedModuleForTest(key?: string): void {
  if (key) {
    resolvedModules.delete(key);
    inFlightImports.delete(key);
  } else {
    resolvedModules.clear();
    inFlightImports.clear();
  }
}

/**
 * Creates a React.lazy wrapper that NEVER stays permanently poisoned after a failure.
 * Because `retryKey` creates a fresh React.lazy instance, clicking Retry genuinely re-executes the import.
 */
export function createFreshLazyComponent<T extends React.ComponentType<any>>(
  key: string,
  importer: () => Promise<{ default: T }>,
  options: Omit<LoadModuleRetryOptions, 'phase'> = {}
): React.LazyExoticComponent<T> {
  return lazy(() =>
    loadModuleWithRetry(key, importer, {
      ...options,
      phase: 'tool',
    })
  );
}

export function isLowBandwidthOrConstrainedDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as unknown as {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  if (conn?.saveData) return true;
  if (conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') return true;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  if (typeof mem === 'number' && mem > 0 && mem <= 2) return true;
  return false;
}
