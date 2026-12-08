const VERSION_STORAGE_KEY = 'crovo_app_build_timestamp_v1';

export async function initVersionSynchronization(): Promise<void> {
  if (typeof window === 'undefined') return;

  // Preserve the active push notification service worker (/sw.js); only remove unknown legacy workers
  if ('serviceWorker' in navigator) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const reg of registrations) {
        const scriptUrl = reg.active?.scriptURL || reg.installing?.scriptURL || reg.waiting?.scriptURL || '';
        if (scriptUrl && !scriptUrl.endsWith('/sw.js')) {
          await reg.unregister();
        }
      }
    } catch {
      // ignore
    }
  }

  // Fetch version.json to detect deployments without interrupting initial boot requests
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const data = (await res.json()) as { version?: string; buildTimestamp?: number };
    if (!data || typeof data.buildTimestamp !== 'number') return;

    const storedTimestampStr = window.localStorage.getItem(VERSION_STORAGE_KEY);
    const storedTimestamp = storedTimestampStr ? parseInt(storedTimestampStr, 10) : 0;

    if (!storedTimestamp) {
      window.localStorage.setItem(VERSION_STORAGE_KEY, String(data.buildTimestamp));
      return;
    }

    if (data.buildTimestamp > storedTimestamp) {
      window.localStorage.setItem(VERSION_STORAGE_KEY, String(data.buildTimestamp));
      if ('caches' in window) {
        try {
          const keys = await caches.keys();
          for (const key of keys) {
            await caches.delete(key);
          }
        } catch {
          // ignore
        }
      }
    }
  } catch {
    // ignore network errors on version check
  }
}
