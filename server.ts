import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request as ExpressRequest, Response as ExpressResponse } from 'express';
import type { Env } from './functions/_lib/types.ts';
import { NodeFileEmergencyStore } from './server-store.ts';
import { createNodeD1Database, type NodeD1Adapter } from './server-d1.ts';
import { createNodeR2Bucket } from './server-r2.ts';
import type { R2Bucket } from './functions/_lib/types.ts';

type RouterModule = typeof import('./functions/_lib/router.ts');
let routerPromise: Promise<RouterModule> | null = null;
function loadRouter(): Promise<RouterModule> {
  if (!routerPromise) {
    routerPromise = import('./functions/_lib/router.ts');
  }
  return routerPromise;
}

const defaultEmergencyStore = new NodeFileEmergencyStore();
let singletonD1: NodeD1Adapter | null = null;
let singletonR2: R2Bucket | null = null;

function getDefaultNodeD1(): NodeD1Adapter {
  if (!singletonD1) {
    const dbPath =
      process.env.CROVO_D1_PATH?.trim() ||
      path.resolve(process.cwd(), '.crovo-data', 'crovo-d1.sqlite');
    singletonD1 = createNodeD1Database(dbPath);
  }
  return singletonD1;
}

function getDefaultNodeR2(): R2Bucket {
  if (!singletonR2) {
    const r2Dir =
      process.env.CROVO_R2_DIR?.trim() ||
      path.resolve(process.cwd(), '.crovo-data', 'r2');
    singletonR2 = createNodeR2Bucket(r2Dir);
  }
  return singletonR2;
}

function buildEnvFromProcess(extra?: Partial<Env>): Env {
  const hasExplicitDb = extra && 'DB' in extra;
  const hasExplicitBucket = extra && 'MEDIA_BUCKET' in extra;
  return {
    DB: hasExplicitDb ? extra.DB : getDefaultNodeD1(),
    MEDIA_BUCKET: hasExplicitBucket ? extra.MEDIA_BUCKET : getDefaultNodeR2(),
    FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
    FIREBASE_DATABASE_ID: process.env.FIREBASE_DATABASE_ID,
    FIREBASE_API_KEY: process.env.FIREBASE_API_KEY,
    SESSION_SECRET: process.env.SESSION_SECRET,
    CREDENTIAL_ENCRYPTION_KEY: process.env.CREDENTIAL_ENCRYPTION_KEY,
    ADMIN_USERNAME: process.env.ADMIN_USERNAME,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    ADMIN_FIREBASE_EMAIL: process.env.ADMIN_FIREBASE_EMAIL,
    ADMIN_FIREBASE_PASSWORD: process.env.ADMIN_FIREBASE_PASSWORD,
    ADMIN_WHATSAPP_NUMBER: process.env.ADMIN_WHATSAPP_NUMBER,
    VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY,
    VAPID_SUBJECT: process.env.VAPID_SUBJECT,
    PUSH_CRON_SECRET: process.env.PUSH_CRON_SECRET,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    CROVO_MODE_SECRET: process.env.CROVO_MODE_SECRET,
    NODE_ENV: process.env.NODE_ENV,
    EMERGENCY_STORE: defaultEmergencyStore,
    ...extra,
  };
}

function toWebRequest(req: ExpressRequest, signal?: AbortSignal): Request {
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  const url = `${proto}://${host}${req.originalUrl}`;

  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (v === undefined) continue;
    const lower = k.toLowerCase();
    // Prevent clients from spoofing edge-only proxy IP headers when running on Node/Express
    if (lower === 'cf-connecting-ip' || lower === 'true-client-ip') continue;
    if (Array.isArray(v)) {
      headers.set(k, v.join(', '));
    } else {
      headers.set(k, v);
    }
  }

  const resolvedIp = (req.ip || req.socket?.remoteAddress || '').trim();
  if (resolvedIp) {
    headers.set('cf-connecting-ip', resolvedIp);
  }

  const method = req.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  let body: BodyInit | undefined;
  if (hasBody && req.body !== undefined) {
    if (Buffer.isBuffer(req.body)) {
      body = new Uint8Array(req.body);
    } else if (typeof req.body === 'string') {
      body = req.body;
    } else {
      body = JSON.stringify(req.body);
    }
  }

  return new Request(url, {
    method,
    headers,
    body,
    ...(signal ? { signal } : {}),
  });
}

const VITE_CLIENT_STUB = `
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
      if (el.getAttribute('data-vite-dev-id') === id) el.remove();
    });
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
    acceptDeps() {},
  };
}
export class ErrorOverlay {
  constructor() {}
}
`;

export interface CreateServerOptions {
  skipVite?: boolean;
  deferSetup?: boolean;
  envOverrides?: Partial<Env>;
}

export async function createCrovoApp(options: CreateServerOptions = {}) {
  const app = express();
  app.set('trust proxy', 1);

  const OFFICIAL_TEXTBOOK_PDF_MAP: Record<string, { diskFile: string; downloadName: string }> = {
    '_________________________crovospace__by________________3d044172.pdf': {
      diskFile: '_________________________CrovoSpace__by________________3d044172.pdf',
      downloadName: 'كتاب_البرمجه_اولى_ثانوي_(CrovoSpace)_by_عُـمـر_صَـبـري.pdf',
    },
    '______________________________crovospace__by________________626605e0.pdf': {
      diskFile: '______________________________CrovoSpace__by________________626605e0.pdf',
      downloadName: 'كتاب_البرمجه_اولى_ثانوي_لغات_(CrovoSpace)_by_عُـمـر_صَـبـري.pdf',
    },
    '________________________________1__crovospace__by________________e99bc6fe.pdf': {
      diskFile: '________________________________1__CrovoSpace__by________________e99bc6fe.pdf',
      downloadName: 'كتاب_البرمجه_تانيه_بكالوريا_جزء_1_(CrovoSpace)_by_عُـمـر_صَـبـري.pdf',
    },
    '________________________________1_______crovospace__by________________f77de121.pdf': {
      diskFile: '________________________________1_______CrovoSpace__by________________f77de121.pdf',
      downloadName: 'كتاب_البرمجه_تانيه_بكالوريا_جزء_1_لغات_(CrovoSpace)_by_عُـمـر_صَـبـري.pdf',
    },
    '________________________________2__crovospace__by________________527e86ea.pdf': {
      diskFile: '________________________________2__CrovoSpace__by________________527e86ea.pdf',
      downloadName: 'كتاب_البرمجه_تانيه_بكالوريا_جزء_2_(CrovoSpace)_by_عُـمـر_صَـبـري.pdf',
    },
    '________________________________2_______crovospace__by________________ea49d909.pdf': {
      diskFile: '________________________________2_______CrovoSpace__by________________ea49d909.pdf',
      downloadName: 'كتاب_البرمجه_تانيه_بكالوريا_جزء_2_لغات_(CrovoSpace)_by_عُـمـر_صَـبـري.pdf',
    },
  };

  // Serve only the 6 verified textbook PDFs in /assets/aistudio/ with clean inline/download headers
  app.get('/assets/aistudio/:filename', (req: ExpressRequest, res: ExpressResponse, next: NextFunction) => {
    const rawName = (req.params.filename || '').toLowerCase();
    const matched = OFFICIAL_TEXTBOOK_PDF_MAP[rawName];
    if (!matched) {
      next();
      return;
    }
    const candidates = [
      path.resolve(process.cwd(), 'public', 'assets', 'aistudio', matched.diskFile),
      path.resolve(process.cwd(), 'dist', 'assets', 'aistudio', matched.diskFile),
    ];
    const targetPath = candidates.find((p) => fs.existsSync(p));
    if (!targetPath) {
      res.status(404).type('text/plain').send('Not Found');
      return;
    }
    const isDownload = req.query.download === '1';
    const dispositionType = isDownload ? 'attachment' : 'inline';
    const encodedName = encodeURIComponent(matched.downloadName);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `${dispositionType}; filename="${matched.diskFile}"; filename*=UTF-8''${encodedName}`
    );
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(targetPath);
  });

  // Never expose internal source study/audit artifacts publicly over HTTP
  app.use((req: ExpressRequest, res: ExpressResponse, next: NextFunction) => {
    const cleanPath = (req.path || '').toLowerCase();
    const aistudioFilename = cleanPath.startsWith('/assets/aistudio/')
      ? cleanPath.slice('/assets/aistudio/'.length)
      : '';
    if (aistudioFilename && OFFICIAL_TEXTBOOK_PDF_MAP[aistudioFilename]) {
      next();
      return;
    }
    if (
      /\/assets\/aistudio\/.*\.(md|pdf|txt|json)$/i.test(cleanPath) ||
      cleanPath.includes('t_41561cc2') ||
      cleanPath.includes('550cdd07')
    ) {
      res.status(404).type('text/plain').send('Not Found');
      return;
    }
    next();
  });

  // Strict 24 KB payload guard on /api/tutor/chat before Express parses body
  app.use('/api/tutor/chat', (req: ExpressRequest, res: ExpressResponse, next: NextFunction) => {
    const contentLength = Number(req.headers['content-length'] || 0);
    if (Number.isFinite(contentLength) && contentLength > 24 * 1024) {
      res.status(413).json({
        ok: false,
        error: 'حجم الرسالة أو السياق المرسل كبير جداً. من فضلك اختصر السؤال وأعد المحاولة.',
      });
      return;
    }
    next();
  });

  app.use(express.raw({ type: ['application/pdf', 'application/octet-stream'], limit: '45mb' }));
  app.use(express.json({ limit: '60mb' }));
  app.use(express.urlencoded({ limit: '60mb', extended: true }));

  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain; charset=utf-8').send(
      `User-agent: *\nAllow: /\nAllow: /books\nAllow: /tools\nAllow: /tool\nAllow: /reviews\nAllow: /news\nAllow: /idris\nAllow: /assets/aistudio/*.pdf$\nDisallow: /admin\nDisallow: /api/\nSitemap: https://crovo-space.ai.studio/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (_req, res) => {
    const bookSlugs = [
      'programming-ai-sec1-ar',
      'programming-ai-sec1-en',
      'programming-ai-bac2-term1-ar',
      'programming-ai-bac2-term1-en',
      'programming-ai-bac2-term2-ar',
      'programming-ai-bac2-term2-en',
    ];
    const bookUrlsXml = bookSlugs
      .map(
        (slug) => `  <url>
    <loc>https://crovo-space.ai.studio/books?book=${slug}</loc>
    <lastmod>2026-12-11</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>`
      )
      .join('\n');
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://crovo-space.ai.studio/</loc>
    <lastmod>2026-12-11</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://crovo-space.ai.studio/books</loc>
    <lastmod>2026-12-11</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>
${bookUrlsXml}
  <url>
    <loc>https://crovo-space.ai.studio/news</loc>
    <lastmod>2026-12-11</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://crovo-space.ai.studio/tools</loc>
    <lastmod>2026-12-11</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>
  <url>
    <loc>https://crovo-space.ai.studio/idris</loc>
    <lastmod>2026-12-11</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://crovo-space.ai.studio/tool</loc>
    <lastmod>2026-12-11</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://crovo-space.ai.studio/reviews</loc>
    <lastmod>2026-12-11</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.75</priority>
  </url>
</urlset>`;
    res.type('application/xml; charset=utf-8').send(xml);
  });

  app.all('/api/*', async (req: ExpressRequest, res: ExpressResponse) => {
    const abortController = new AbortController();
    let activeReader: ReadableStreamDefaultReader<Uint8Array> | null = null;
    const onClose = () => {
      if (!res.writableEnded) {
        abortController.abort('client_disconnected');
        if (activeReader) {
          void activeReader.cancel('client_disconnected').catch(() => {});
        }
      }
    };
    res.on('close', onClose);

    try {
      const { handleApiRequest } = await loadRouter();
      const webReq = toWebRequest(req, abortController.signal);
      const webRes = await handleApiRequest(webReq, buildEnvFromProcess(options.envOverrides));

      res.status(webRes.status);
      const setCookies: string[] = [];
      webRes.headers.forEach((value, key) => {
        if (key.toLowerCase() === 'set-cookie') {
          setCookies.push(value);
        } else {
          res.setHeader(key, value);
        }
      });
      if (setCookies.length > 0) {
        res.setHeader('Set-Cookie', setCookies);
      }

      const contentType = (webRes.headers.get('content-type') || '').toLowerCase();
      if (webRes.body && contentType.includes('text/event-stream')) {
        res.setHeader('Content-Encoding', 'identity');
        res.socket?.setNoDelay?.(true);
        res.flushHeaders?.();
        const reader = webRes.body.getReader();
        activeReader = reader;
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (res.writableEnded || abortController.signal.aborted) {
              await reader.cancel('client_disconnected').catch(() => {});
              break;
            }
            if (value && value.byteLength > 0) {
              res.write(Buffer.from(value));
            }
          }
        } catch {
          // Client disconnected or stream closed cleanly
        } finally {
          activeReader = null;
          res.off('close', onClose);
          try {
            await reader.cancel().catch(() => {});
          } catch {
            // Ignore already-closed reader
          }
          if (!res.writableEnded) {
            res.end();
          }
        }
        return;
      }

      const buf = Buffer.from(await webRes.arrayBuffer());
      res.off('close', onClose);
      res.send(buf);
    } catch (err) {
      res.off('close', onClose);
      if (!res.headersSent) {
        res.status(500).json({
          error: err instanceof Error ? err.message : 'Internal server error',
        });
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  const setupFrontend = async () => {
    if (options.skipVite) return;
    if (process.env.NODE_ENV === 'production') {
      const distDir = path.resolve(process.cwd(), 'dist');
      if (fs.existsSync(distDir)) {
        const indexHtmlPath = path.join(distDir, 'index.html');
        const cachedIndexHtml = fs.existsSync(indexHtmlPath)
          ? fs.readFileSync(indexHtmlPath, 'utf-8')
          : null;
        app.use(express.static(distDir, { index: false }));
        app.get('*', (req, res) => {
          if (!cachedIndexHtml) {
            res.sendFile(indexHtmlPath);
            return;
          }
          const protoHeader = req.headers['x-forwarded-proto'];
          const proto = (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader)?.split(',')[0]?.trim() || req.protocol || 'https';
          const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
          const host = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader)?.split(',')[0]?.trim();
          const origin = process.env.APP_URL?.replace(/\/+$/, '') || (host ? `${proto}://${host}` : 'https://crovo-space.ai.studio');
          const safePath = (req.path || '/').replace(/["'<>]/g, '');
          const isAdminRoute = safePath === '/admin' || safePath.startsWith('/admin/');
          if (isAdminRoute) {
            res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet');
          }
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
          res.setHeader('Pragma', 'no-cache');
          res.setHeader('Expires', '0');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
          const html = cachedIndexHtml
            .replace(/https:\/\/crovo-space\.ai\.studio\/og-cover\.jpg(\?v=\d+)?/g, `${origin}/og-cover.jpg?v=2`)
            .replace(/<link rel="canonical" href="https:\/\/crovo-space\.ai\.studio\/" \/>/g, `<link rel="canonical" href="${origin}${safePath}" />`)
            .replace(/<meta property="og:url" content="https:\/\/crovo-space\.ai\.studio\/" \/>/g, `<meta property="og:url" content="${origin}${safePath}" />`);
          res.type('text/html; charset=utf-8').send(html);
        });
      } else {
        app.get('*', (_req, res) => {
          res.status(503).send('Production build directory (dist) not found.');
        });
      }
      return;
    }

    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript; charset=utf-8').send(VITE_CLIENT_STUB);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  };

  if (options.deferSetup) {
    if (process.env.NODE_ENV === 'production') {
      await setupFrontend();
      const warmup = () => {
        void loadRouter().catch((err) => {
          console.error('CROVO SPACE background router warmup failed:', err);
        });
      };
      return { app, warmup };
    }

    let frontendReady: Promise<void> | null = null;
    app.use(async (_req: ExpressRequest, _res: ExpressResponse, next: NextFunction) => {
      if (!frontendReady) {
        frontendReady = setupFrontend().then(() => undefined);
      }
      try {
        await frontendReady;
        next();
      } catch (err) {
        next(err);
      }
    });
    const warmup = () => {
      if (!frontendReady) {
        frontendReady = setupFrontend().then(() => undefined);
        frontendReady.catch((err) => {
          console.error('CROVO SPACE background frontend warmup failed:', err);
        });
      }
      void loadRouter().catch((err) => {
        console.error('CROVO SPACE background router warmup failed:', err);
      });
    };
    return { app, warmup };
  }

  await setupFrontend();
  return { app, warmup: () => {} };
}

async function main() {
  const port = Number(process.env.PORT || 3000);
  const env = buildEnvFromProcess();
  const { app, warmup } = await createCrovoApp({ deferSetup: true });
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`CROVO SPACE server (Cloudflare D1 + R2) running on http://localhost:${port}`);
    warmup();
  });

  const runServerAnalyticsFlush = async (reason: string) => {
    try {
      const { flushPendingAnalyticsFromEnv } = await loadRouter();
      await flushPendingAnalyticsFromEnv(env, { reason });
    } catch {
      // Non-blocking flush safety net; KV/local emergency store preserves unsent deltas
    }
  };

  const flushTimer = setInterval(() => {
    void runServerAnalyticsFlush('node_periodic_interval');
  }, 180_000);
  flushTimer.unref?.();

  let shuttingDown = false;
  const handleShutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    clearInterval(flushTimer);
    void runServerAnalyticsFlush(`node_shutdown_${signal}`).finally(() => {
      try {
        singletonD1?.close();
      } catch {
        // ignore close errors
      }
      server.close(() => {
        process.exit(0);
      });
      setTimeout(() => process.exit(0), 3000).unref?.();
    });
  };

  process.once('SIGINT', () => handleShutdown('SIGINT'));
  process.once('SIGTERM', () => handleShutdown('SIGTERM'));
}

const isEntrypoint =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  path.resolve(process.argv[1]).endsWith('server.ts');

if (isEntrypoint) {
  main().catch((err) => {
    console.error('Failed to start CROVO SPACE server:', err);
    process.exit(1);
  });
}
