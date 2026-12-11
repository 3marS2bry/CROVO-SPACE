import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument } from 'pdf-lib';
import {
  canTriggerSafeChunkReload,
  clearChunkDiagnosticLog,
  clearResolvedModuleForTest,
  getChunkDiagnosticLog,
  getResolvedModule,
  hasInFlightModule,
  isChunkLoadError,
  loadModuleWithRetry,
  markSafeChunkReload,
} from '../src/utils/chunkRecovery';
import { computeBitwiseOp } from '../src/utils/studentToolsLogic';
import { STUDENT_TOOLS } from '../src/utils/studentToolsCatalog';

const ROOT = process.cwd();

test('loadModuleWithRetry recovers after transient chunk failures without sticky cache poisoning', async () => {
  clearResolvedModuleForTest('test:transient');
  clearChunkDiagnosticLog();

  let calls = 0;
  const mod = await loadModuleWithRetry(
    'test:transient',
    async () => {
      calls++;
      if (calls < 3) {
        throw new TypeError('Failed to fetch dynamically imported module: /assets/tool.js');
      }
      return { ok: true, attempt: calls };
    },
    {
      maxAttempts: 3,
      baseDelayMs: 1,
      onSleep: async () => {},
    }
  );

  assert.equal(calls, 3);
  assert.deepEqual(mod, { ok: true, attempt: 3 });
  assert.equal(getResolvedModule('test:transient'), mod);
  assert.equal(hasInFlightModule('test:transient'), false);

  const logs = getChunkDiagnosticLog();
  assert.equal(logs.filter((l) => l.key === 'test:transient' && l.status === 'attempt').length, 2);
  assert.equal(logs.filter((l) => l.key === 'test:transient' && l.status === 'recovered').length, 1);

  clearResolvedModuleForTest('test:transient');
});

test('loadModuleWithRetry clears failed promise so user manual Retry genuinely re-fetches', async () => {
  clearResolvedModuleForTest('test:retry-after-fail');
  clearChunkDiagnosticLog();

  let calls = 0;
  await assert.rejects(
    async () => {
      await loadModuleWithRetry(
        'test:retry-after-fail',
        async () => {
          calls++;
          throw new TypeError('Importing a module script failed.');
        },
        {
          maxAttempts: 2,
          baseDelayMs: 1,
          onSleep: async () => {},
        }
      );
    },
    /Importing a module script failed/
  );

  assert.equal(calls, 2);
  assert.equal(getResolvedModule('test:retry-after-fail'), null);
  assert.equal(hasInFlightModule('test:retry-after-fail'), false);

  // Subsequent call (e.g. clicking "إعادة المحاولة") must invoke importer fresh and succeed
  const recovered = await loadModuleWithRetry(
    'test:retry-after-fail',
    async () => {
      calls++;
      return { default: () => 'ok' };
    },
    {
      maxAttempts: 2,
      baseDelayMs: 1,
      onSleep: async () => {},
    }
  );

  assert.equal(calls, 3);
  assert.equal(typeof recovered.default, 'function');
  clearResolvedModuleForTest('test:retry-after-fail');
});

test('loadModuleWithRetry deduplicates concurrent hover/touch/click imports into one request', async () => {
  clearResolvedModuleForTest('test:dedupe');
  let calls = 0;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });

  const importer = async () => {
    calls++;
    await gate;
    return { tool: 'pdf-merge' };
  };

  const p1 = loadModuleWithRetry('test:dedupe', importer, { maxAttempts: 2, onSleep: async () => {} });
  const p2 = loadModuleWithRetry('test:dedupe', importer, { maxAttempts: 2, onSleep: async () => {} });

  assert.equal(hasInFlightModule('test:dedupe'), true);
  release();
  const [r1, r2] = await Promise.all([p1, p2]);
  assert.equal(calls, 1);
  assert.strictEqual(r1, r2);
  assert.equal(hasInFlightModule('test:dedupe'), false);
  clearResolvedModuleForTest('test:dedupe');
});

test('isChunkLoadError accurately matches stale SPA fallback / dynamic chunk errors only', () => {
  assert.equal(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module')), true);
  assert.equal(
    isChunkLoadError(new Error("Expected a JavaScript module script but the server responded with a MIME type of 'text/html'")),
    true
  );
  assert.equal(isChunkLoadError(new SyntaxError("Unexpected token '<'")), true);
  assert.equal(isChunkLoadError(new Error('Loading chunk 42 failed')), true);
  assert.equal(isChunkLoadError(new Error('NetworkError when attempting to fetch resource.')), true);
  assert.equal(isChunkLoadError(new Error('Invalid JSON input')), false);
});

test('Chunk reload loop protection enforces cooldown and max reloads within 5 minutes', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const prevNav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const store = new Map<string, string>();

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      sessionStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
    },
  });
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { onLine: true },
  });

  try {
    const t0 = 1_700_000_000_000;
    assert.equal(canTriggerSafeChunkReload(t0), true);
    markSafeChunkReload(t0);

    // Immediate cooldown blocks reload
    assert.equal(canTriggerSafeChunkReload(t0 + 5_000), false);
    // After 30s cooldown, second reload is allowed
    assert.equal(canTriggerSafeChunkReload(t0 + 35_000), true);
    markSafeChunkReload(t0 + 35_000);

    // 3rd reload within 5min is blocked even after 30s cooldown
    assert.equal(canTriggerSafeChunkReload(t0 + 80_000), false);
    // After 5min window expires, reload is allowed again
    assert.equal(canTriggerSafeChunkReload(t0 + 360_000), true);

    // Offline guard blocks reload
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { onLine: false },
    });
    assert.equal(canTriggerSafeChunkReload(t0 + 360_000), false);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      Object.defineProperty(globalThis, 'window', { configurable: true, value: prevWindow });
    }
    if (prevNav) {
      Object.defineProperty(globalThis, 'navigator', prevNav);
    }
  }
});

test('computeBitwiseOp rejects extreme shift widths without stalling browser', () => {
  assert.equal(computeBitwiseOp(4n, 3n, '<<'), 32n);
  assert.throws(() => computeBitwiseOp(1n, 50_000n, '<<'), /الإزاحة/);
  assert.throws(() => computeBitwiseOp(1n, -1n, '>>'), /الإزاحة/);
});

test('All 22 tools follow safe lazy-loading architecture with zero upfront PDF preloading', () => {
  const hubSrc = fs.readFileSync(path.join(ROOT, 'src/components/tools/StudentToolsPage.tsx'), 'utf-8');
  const pdfLoaderSrc = fs.readFileSync(path.join(ROOT, 'src/components/tools/pdfLoader.ts'), 'utf-8');
  const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.tsx'), 'utf-8');
  const workerClientSrc = fs.readFileSync(path.join(ROOT, 'src/utils/toolsWorkerClient.ts'), 'utf-8');

  assert.equal(STUDENT_TOOLS.length, 22);
  assert.ok(!hubSrc.includes("preloadToolModule('pdf-editor')"), 'Must NOT preload heavy pdf-editor upfront');
  assert.ok(hubSrc.includes('createFreshLazyComponent'), 'Must create fresh React.lazy wrapper per retry');
  assert.ok(pdfLoaderSrc.includes('loadModuleWithRetry'), 'pdfLoader must retry transient chunk errors');
  assert.ok(mainSrc.includes('initVitePreloadRecovery'), 'main.tsx must register vite:preloadError recovery');
  assert.ok(workerClientSrc.includes('terminateToolsWorker'), 'toolsWorkerClient must support idle termination');

  // Verify every imported tool file in TOOL_LOADERS exists on disk
  const matches = [...hubSrc.matchAll(/import\('\.\/([^']+)'\)/g)].map((m) => m[1]);
  assert.equal(matches.length, 22);
  for (const modName of matches) {
    const filePath = path.join(ROOT, 'src/components/tools', `${modName}.tsx`);
    assert.ok(fs.existsSync(filePath), `Missing tool component file: ${filePath}`);
  }
});

test('PDF multi-page merge & split round-trip remains valid after PDF tool hardening', async () => {
  const srcA = await PDFDocument.create();
  srcA.addPage([400, 500]).drawText('Page A1');
  const bytesA = await srcA.save();

  const srcB = await PDFDocument.create();
  srcB.addPage([400, 500]).drawText('Page B1');
  srcB.addPage([400, 500]).drawText('Page B2');
  const bytesB = await srcB.save();

  const merged = await PDFDocument.create();
  for (const bytes of [bytesA, bytesB]) {
    const doc = await PDFDocument.load(bytes);
    const copied = await merged.copyPages(doc, doc.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
  }
  const mergedBytes = await merged.save({ useObjectStreams: true });
  const verifiedMerged = await PDFDocument.load(mergedBytes);
  assert.equal(verifiedMerged.getPageCount(), 3);

  const splitOut = await PDFDocument.create();
  const splitPages = await splitOut.copyPages(verifiedMerged, [0, 2]);
  splitPages.forEach((p) => splitOut.addPage(p));
  const splitVerified = await PDFDocument.load(await splitOut.save());
  assert.equal(splitVerified.getPageCount(), 2);
});
