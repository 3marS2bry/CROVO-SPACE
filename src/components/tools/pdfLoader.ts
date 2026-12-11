import { loadModuleWithRetry } from '../../utils/chunkRecovery';

export function loadPdfLib(): Promise<typeof import('pdf-lib')> {
  return loadModuleWithRetry(
    'pdf-engine:pdf-lib',
    () => import('pdf-lib'),
    {
      maxAttempts: 3,
      baseDelayMs: 220,
      phase: 'pdf-engine',
      allowStaleReload: false,
    }
  );
}

export async function loadPdfJs(): Promise<typeof import('pdfjs-dist')> {
  return loadModuleWithRetry(
    'pdf-engine:pdfjs-dist',
    async () => {
      const [pdfjsLib, workerUrlMod] = await Promise.all([
        import('pdfjs-dist'),
        import('pdfjs-dist/build/pdf.worker.min.js?url'),
      ]);
      const workerSrc = workerUrlMod?.default;
      if (!workerSrc || typeof workerSrc !== 'string') {
        throw new Error('PDF.js worker asset URL could not be resolved');
      }
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
      return pdfjsLib;
    },
    {
      maxAttempts: 3,
      baseDelayMs: 220,
      phase: 'pdf-engine',
      allowStaleReload: false,
    }
  );
}

