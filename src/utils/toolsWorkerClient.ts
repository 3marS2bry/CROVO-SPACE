import {
  computeLineDiff,
  evaluateRegexMatches,
  formatJsonText,
  type DiffLineItem,
  type RegexEvalResult,
} from './studentToolsLogic';

let workerInstance: Worker | null = null;
let nextRequestId = 1;

const pending = new Map<
  number,
  { resolve: (val: unknown) => void; reject: (err: Error) => void }
>();

function getToolsWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') {
    return null;
  }
  if (!workerInstance) {
    try {
      workerInstance = new Worker(new URL('../workers/toolsWorker.ts', import.meta.url), {
        type: 'module',
      });
      workerInstance.onmessage = (event: MessageEvent<{ id: number; ok: boolean; result?: unknown; error?: string }>) => {
        const { id, ok, result, error } = event.data;
        const slot = pending.get(id);
        if (!slot) return;
        pending.delete(id);
        if (ok) {
          slot.resolve(result);
        } else {
          slot.reject(new Error(error || 'Worker task failed'));
        }
      };
      workerInstance.onerror = () => {
        for (const [, slot] of pending) {
          slot.reject(new Error('Worker error'));
        }
        pending.clear();
        workerInstance?.terminate();
        workerInstance = null;
      };
    } catch {
      workerInstance = null;
    }
  }
  return workerInstance;
}

function dispatchWorkerTask<T>(payload: Record<string, unknown>, syncFallback: () => T): Promise<T> {
  const worker = getToolsWorker();
  if (!worker) {
    return Promise.resolve(syncFallback());
  }
  const id = nextRequestId++;
  return new Promise<T>((resolve) => {
    pending.set(id, {
      resolve: (val) => resolve(val as T),
      reject: () => resolve(syncFallback()),
    });
    try {
      worker.postMessage({ id, ...payload });
    } catch {
      pending.delete(id);
      resolve(syncFallback());
    }
  });
}

export function runLineDiffSmart(
  aText: string,
  bText: string,
  ignoreWhitespace: boolean
): Promise<{ lines: DiffLineItem[]; added: number; removed: number; error?: string }> {
  // Fast synchronous path for small snippets; Web Worker for larger texts (> 6 KB)
  if (aText.length + bText.length < 6000) {
    return Promise.resolve(computeLineDiff(aText, bText, ignoreWhitespace));
  }
  return dispatchWorkerTask(
    { type: 'diff', aText, bText, ignoreWhitespace },
    () => computeLineDiff(aText, bText, ignoreWhitespace)
  );
}

export function runFormatJsonSmart(
  raw: string,
  mode: 'format' | 'minify' | 'sort',
  indent: '2' | '4' | 't'
): Promise<{ output?: string; summary?: string; error?: string }> {
  if (raw.length < 40000) {
    return Promise.resolve(formatJsonText(raw, mode, indent));
  }
  return dispatchWorkerTask(
    { type: 'json', raw, mode, indent },
    () => formatJsonText(raw, mode, indent)
  );
}

export function runRegexSmart(
  pattern: string,
  flags: string,
  text: string,
  replaceWith = ''
): Promise<RegexEvalResult> {
  if (text.length < 25000) {
    return Promise.resolve(evaluateRegexMatches(pattern, flags, text, replaceWith));
  }
  return dispatchWorkerTask(
    { type: 'regex', pattern, flags, text, replaceWith },
    () => evaluateRegexMatches(pattern, flags, text, replaceWith)
  );
}
