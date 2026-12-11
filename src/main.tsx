import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initVersionSynchronization } from './utils/versionCheck';
import { initVitePreloadRecovery } from './utils/chunkRecovery';

if (typeof window !== 'undefined') {
  initVitePreloadRecovery();

  try {
    const desc = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (!desc || (desc.configurable && !desc.set)) {
      const currentFetch = window.fetch;
      let customFetch: typeof window.fetch | null = null;
      Object.defineProperty(window, 'fetch', {
        get: () => customFetch || currentFetch,
        set: (fn) => {
          if (typeof fn === 'function') {
            customFetch = fn;
          }
        },
        configurable: true,
        enumerable: true,
      });
    }
  } catch {
    // Ignore read-only environments
  }

  window.addEventListener(
    'error',
    (event) => {
      const src = typeof event.filename === 'string' ? event.filename : '';
      const stack =
        event.error && typeof (event.error as Error).stack === 'string'
          ? (event.error as Error).stack!
          : '';
      if (
        src.startsWith('chrome-extension://') ||
        src.startsWith('moz-extension://') ||
        stack.includes('chrome-extension://') ||
        stack.includes('moz-extension://')
      ) {
        event.preventDefault();
      }
    },
    true
  );

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    if (
      reason &&
      (reason.name === 'AbortError' ||
        String(reason).includes('AbortError') ||
        String(reason).includes('aborted without reason'))
    ) {
      event.preventDefault();
    }
  });

  void initVersionSynchronization();
}

createRoot(document.getElementById('root')!).render(<App />);
