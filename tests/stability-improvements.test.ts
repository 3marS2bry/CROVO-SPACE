import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as firestoreRest from '../functions/_lib/firestoreRest.ts';
import {
  clearPublicReadCache,
  handleApiRequest,
  resetAnalyticsBuffersForTest,
  resetFirestoreQuotaCooldown,
  setAllowAdminCacheInMock,
  setAllowQuotaCooldownInMock,
} from '../functions/_lib/router.ts';
import type { Env, KVNamespace, R2Bucket, R2Object, R2ObjectBody } from '../functions/_lib/types.ts';
import {
  getReadNewsIds,
  getUnreadNewsCount,
  markAllNewsAsRead,
  markNewsAsRead,
} from '../src/utils/newsReadStore.ts';
import {
  DEFAULT_WELCOME_DATE,
  DEFAULT_WELCOME_TITLE,
  deleteNotification,
  getStoredNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../src/utils/notificationStore.ts';
import { classifyApiError, isQuotaExceededError } from '../src/utils/errorClassifier.ts';

const ROOT = process.cwd();

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  const g = globalThis as unknown as {
    localStorage?: Storage;
    window?: { localStorage?: Storage; dispatchEvent?: (e: unknown) => boolean };
    CustomEvent?: new (type: string) => unknown;
  };
  const prevStorage = g.localStorage;
  const prevWindow = g.window;
  const prevEvent = globalThis.Event;
  g.localStorage = mockStorage as unknown as Storage;
  g.window = {
    ...(g.window || {}),
    localStorage: mockStorage as unknown as Storage,
    dispatchEvent: () => true,
  };
  if (typeof globalThis.Event !== 'function') {
    (globalThis as unknown as { Event: new (t: string) => { type: string } }).Event = class {
      type: string;
      constructor(t: string) {
        this.type = t;
      }
    };
  }
  return {
    store,
    restore() {
      g.localStorage = prevStorage;
      g.window = prevWindow;
      (globalThis as unknown as { Event: typeof Event }).Event = prevEvent;
    },
  };
}

function createMemoryKv(): KVNamespace {
  const store = new Map<string, string>();
  return {
    async get(key: string, options?: { type?: 'text' | 'json' }) {
      const val = store.get(key) ?? null;
      if (val === null) return null;
      if (options?.type === 'json') return JSON.parse(val);
      return val as never;
    },
    async put(key: string, value: string) {
      store.set(key, value);
    },
    async delete(key: string) {
      store.delete(key);
    },
  };
}

function createMemoryR2Bucket(): R2Bucket & { objects: Map<string, { bytes: Uint8Array; httpMetadata?: any }> } {
  const objects = new Map<string, { bytes: Uint8Array; httpMetadata?: any }>();
  const makeObj = (key: string, size: number, httpMetadata?: any): R2Object => ({
    key,
    version: 'v1',
    size,
    etag: `etag-${key}`,
    httpEtag: `"${key}"`,
    uploaded: new Date(),
    httpMetadata,
    customMetadata: {},
  });

  return {
    objects,
    async head(key: string) {
      const hit = objects.get(key);
      return hit ? makeObj(key, hit.bytes.byteLength, hit.httpMetadata) : null;
    },
    async get(key: string): Promise<R2ObjectBody | null> {
      const hit = objects.get(key);
      if (!hit) return null;
      const bytes = hit.bytes;
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(bytes);
          controller.close();
        },
      });
      return {
        ...makeObj(key, bytes.byteLength, hit.httpMetadata),
        body: stream,
        bodyUsed: false,
        async arrayBuffer() {
          return bytes.slice().buffer;
        },
        async text() {
          return new TextDecoder().decode(bytes);
        },
        async json<T = unknown>() {
          return JSON.parse(new TextDecoder().decode(bytes)) as T;
        },
        async blob() {
          return new Blob([bytes.slice().buffer]);
        },
      };
    },
    async put(key, value, options) {
      let bytes: Uint8Array;
      if (value === null) {
        bytes = new Uint8Array(0);
      } else if (typeof value === 'string') {
        bytes = new TextEncoder().encode(value);
      } else if (value instanceof ArrayBuffer) {
        bytes = new Uint8Array(value);
      } else if (ArrayBuffer.isView(value)) {
        bytes = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
      } else if (value instanceof Blob) {
        bytes = new Uint8Array(await value.arrayBuffer());
      } else {
        bytes = new Uint8Array(await new Response(value).arrayBuffer());
      }
      objects.set(key, { bytes, httpMetadata: options?.httpMetadata });
      return makeObj(key, bytes.byteLength, options?.httpMetadata);
    },
    async delete(keys) {
      const list = Array.isArray(keys) ? keys : [keys];
      for (const k of list) objects.delete(k);
    },
    async list() {
      return {
        objects: Array.from(objects.entries()).map(([k, v]) => makeObj(k, v.bytes.byteLength, v.httpMetadata)),
        truncated: false,
        delimitedPrefixes: [],
      };
    },
  };
}

async function createTokenSigner() {
  const kid = `stab-kid-${Math.random().toString(36).slice(2, 8)}`;
  const kp = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );
  const pubJwk = (await crypto.subtle.exportKey('jwk', kp.publicKey)) as JsonWebKey & { kid?: string };
  pubJwk.kid = kid;
  const toB64Url = (buf: Uint8Array) =>
    btoa(String.fromCharCode(...buf)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');

  const sign = async (payload: Record<string, unknown>) => {
    const hdr = toB64Url(new TextEncoder().encode(JSON.stringify({ alg: 'RS256', kid })));
    const pay = toB64Url(new TextEncoder().encode(JSON.stringify(payload)));
    const sig = await crypto.subtle.sign(
      { name: 'RSASSA-PKCS1-v1_5' },
      kp.privateKey,
      new TextEncoder().encode(`${hdr}.${pay}`)
    );
    return `${hdr}.${pay}.${toB64Url(new Uint8Array(sig))}`;
  };

  return { pubJwk, sign };
}

function installFirestoreHarness(pubJwk: JsonWebKey & { kid?: string }, dbId: string) {
  const docs = new Map<string, Record<string, firestoreRest.FirestoreRawValue>>();
  const cfg = firestoreRest.resolveFirestoreConfig({ FIREBASE_DATABASE_ID: dbId });
  const basePrefix = firestoreRest.getDocumentsBasePath(cfg);
  const originalFetch = globalThis.fetch;
  let forceReadQuota429 = false;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

    if (urlStr.includes('securetoken@system.gserviceaccount.com')) {
      return new Response(JSON.stringify({ keys: [pubJwk] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=300' },
      });
    }

    if (urlStr.includes('firestore.googleapis.com')) {
      const url = new URL(urlStr);
      const marker = `/v1/${basePrefix}`;
      const markerIdx = url.pathname.indexOf(marker);
      const tail = markerIdx >= 0 ? url.pathname.slice(markerIdx + marker.length) : '';
      const method = (init?.method || 'GET').toUpperCase();
      const nowIso = new Date().toISOString();

      if (forceReadQuota429 && (method === 'GET' || tail.endsWith(':runQuery'))) {
        return new Response(
          JSON.stringify({
            error: {
              code: 429,
              message: 'Quota limit exceeded. Free daily read units per project exceeded.',
              status: 'RESOURCE_EXHAUSTED',
            },
          }),
          { status: 429, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const relPath = tail.replace(/^\/+/, '');
      if (method === 'GET') {
        const docFields = docs.get(relPath);
        if (docFields) {
          return new Response(
            JSON.stringify({ name: `${basePrefix}/${relPath}`, fields: docFields, createTime: nowIso, updateTime: nowIso }),
            { status: 200 }
          );
        }
        const segments = relPath.split('/').filter(Boolean);
        if (segments.length % 2 === 0) {
          return new Response(JSON.stringify({ error: { code: 404, status: 'NOT_FOUND' } }), { status: 404 });
        }
        const colPrefix = `${relPath}/`;
        const matches: Array<{ name: string; fields: Record<string, firestoreRest.FirestoreRawValue> }> = [];
        for (const [k, fields] of docs.entries()) {
          if (k.startsWith(colPrefix) && !k.slice(colPrefix.length).includes('/')) {
            matches.push({ name: `${basePrefix}/${k}`, fields });
          }
        }
        return new Response(JSON.stringify({ documents: matches }), { status: 200 });
      }

      if (method === 'POST') {
        const docId = url.searchParams.get('documentId') || `auto_${Date.now()}`;
        const createdRel = `${relPath}/${docId}`;
        const body = JSON.parse(String(init?.body || '{}')) as {
          fields?: Record<string, firestoreRest.FirestoreRawValue>;
        };
        docs.set(createdRel, body.fields || {});
        return new Response(
          JSON.stringify({ name: `${basePrefix}/${createdRel}`, fields: body.fields || {}, createTime: nowIso, updateTime: nowIso }),
          { status: 200 }
        );
      }

      if (method === 'PATCH') {
        const body = JSON.parse(String(init?.body || '{}')) as {
          fields?: Record<string, firestoreRest.FirestoreRawValue>;
        };
        const merged = { ...(docs.get(relPath) || {}), ...(body.fields || {}) };
        docs.set(relPath, merged);
        return new Response(
          JSON.stringify({ name: `${basePrefix}/${relPath}`, fields: merged, createTime: nowIso, updateTime: nowIso }),
          { status: 200 }
        );
      }

      if (method === 'DELETE') {
        docs.delete(relPath);
        return new Response(JSON.stringify({}), { status: 200 });
      }
    }

    return originalFetch(input, init);
  }) as typeof fetch;

  return {
    docs,
    setForceReadQuota429(v: boolean) {
      forceReadQuota429 = v;
    },
    restore() {
      globalThis.fetch = originalFetch;
    },
  };
}

test('1. Book PDF Binary Upload (>1MB & <=40MB), R2 Media Serving, & Write Resilience Under Firestore Read Quota', async () => {
  const signer = await createTokenSigner();
  const harness = installFirestoreHarness(signer.pubJwk, 'stability_books_db');
  const kv = createMemoryKv();
  const bucket = createMemoryR2Bucket();
  const env: Env = {
    RATE_LIMIT_KV: kv,
    MEDIA_BUCKET: bucket,
    FIREBASE_DATABASE_ID: 'stability_books_db',
    SESSION_SECRET: 'stability-books-session-secret-0123456789',
    CREDENTIAL_ENCRYPTION_KEY: 'stability-books-enc-key-0123456789ab',
    NODE_ENV: 'production',
  };

  const nowSec = Math.floor(Date.now() / 1000);
  const ownerToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: 'owner_stability_uid',
    email: '3mars7bry@gmail.com',
    email_verified: true,
    name: 'Omar Owner',
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  try {
    clearPublicReadCache();
    resetFirestoreQuotaCooldown();
    resetAnalyticsBuffersForTest();
    setAllowAdminCacheInMock(true);
    setAllowQuotaCooldownInMock(true);

    // 1. Reject non-PDF binary even if authorized
    const badRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/books/upload-pdf', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ownerToken}`,
          'Content-Type': 'application/pdf',
        },
        body: new TextEncoder().encode('NOT_A_PDF_FILE'),
      }),
      env
    );
    assert.equal(badRes.status, 400);

    // 2. Reject body > 40MB with 413
    const tooLargeBuf = new Uint8Array(40 * 1024 * 1024 + 64);
    tooLargeBuf.set(new TextEncoder().encode('%PDF-1.7\n'), 0);
    const tooLargeRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/books/upload-pdf', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ownerToken}`,
          'Content-Type': 'application/pdf',
        },
        body: tooLargeBuf,
      }),
      env
    );
    assert.equal(tooLargeRes.status, 413);

    // 3. Force Firestore read quota exhaustion BEFORE upload + create + patch + delete
    harness.setForceReadQuota429(true);

    // Simulate >1.2MB valid PDF binary (far exceeding old 540KB cap)
    const pdfPayload = new Uint8Array(1_300_000);
    pdfPayload.set(new TextEncoder().encode('%PDF-1.7\n%CROVO-LARGE-BOOK\n'), 0);

    const uploadRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/books/upload-pdf', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ownerToken}`,
          'Content-Type': 'application/pdf',
          'X-File-Name': encodeURIComponent('book_test.pdf'),
        },
        body: pdfPayload,
      }),
      env
    );
    assert.equal(uploadRes.status, 201);
    const uploadJson = (await uploadRes.json()) as { ok: boolean; pdfUrl: string; r2Key: string; sizeBytes: number };
    assert.equal(uploadJson.ok, true);
    assert.equal(uploadJson.sizeBytes, 1_300_000);
    assert.ok(uploadJson.pdfUrl.startsWith('/api/media/books/'));
    assert.ok(bucket.objects.has(uploadJson.r2Key));

    // Verify /api/media/* inline vs download headers
    const inlineMedia = await handleApiRequest(new Request(`https://crovo.pages.dev${uploadJson.pdfUrl}`), env);
    assert.equal(inlineMedia.status, 200);
    assert.equal(inlineMedia.headers.get('Content-Type'), 'application/pdf');
    assert.ok((inlineMedia.headers.get('Content-Disposition') || '').startsWith('inline'));

    const dlMedia = await handleApiRequest(
      new Request(`https://crovo.pages.dev${uploadJson.pdfUrl}?download=1`),
      env
    );
    assert.equal(dlMedia.status, 200);
    assert.ok((dlMedia.headers.get('Content-Disposition') || '').startsWith('attachment'));

    // 4. Create book metadata under active Firestore read quota 429 — MUST succeed!
    const createRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/books', {
        method: 'POST',
        headers: { Authorization: `Bearer ${ownerToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'كتاب برمجة متقدم',
          description: 'شرح شامل لمنهج QUREO وحلول عملية.',
          grade: 'bac1',
          subject: 'js',
          category: 'كتب دراسية',
          pdfUrl: uploadJson.pdfUrl,
          pdfR2Key: uploadJson.r2Key,
          fileSize: '1.2 MB',
          isPublished: true,
          sortOrder: 1,
        }),
      }),
      env
    );
    assert.equal(createRes.status, 201);
    const createdBook = (await createRes.json()) as {
      item: { id: string; pdfUrl: string; pdfR2Key: string };
    };
    assert.equal(createdBook.item.pdfUrl, uploadJson.pdfUrl);

    // Public list & Admin list must contain the created book from incremental cache without read error
    const publicRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/books'), env);
    assert.equal(publicRes.status, 200);
    const publicJson = (await publicRes.json()) as { books: Array<{ id: string; title: string }> };
    assert.equal(publicJson.books.length, 1);
    assert.equal(publicJson.books[0].id, createdBook.item.id);

    // 5. Update book metadata with a replacement R2 PDF under read quota cooldown
    const pdfPayload2 = new Uint8Array(64);
    pdfPayload2.set(new TextEncoder().encode('%PDF-1.7\nNEW\n'), 0);
    const uploadRes2 = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/books/upload-pdf', {
        method: 'POST',
        headers: { Authorization: `Bearer ${ownerToken}`, 'Content-Type': 'application/pdf' },
        body: pdfPayload2,
      }),
      env
    );
    const uploadJson2 = (await uploadRes2.json()) as { pdfUrl: string; r2Key: string };

    const patchRes = await handleApiRequest(
      new Request(`https://crovo.pages.dev/api/admin/books/${createdBook.item.id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${ownerToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'كتاب برمجة محدث',
          pdfUrl: uploadJson2.pdfUrl,
          pdfR2Key: uploadJson2.r2Key,
        }),
      }),
      env
    );
    assert.equal(patchRes.status, 200);
    assert.equal(bucket.objects.has(uploadJson.r2Key), false, 'Previous R2 key cleaned up on PATCH');
    assert.equal(bucket.objects.has(uploadJson2.r2Key), true);

    // 6. Delete book under read quota cooldown and verify R2 cleanup
    const delRes = await handleApiRequest(
      new Request(`https://crovo.pages.dev/api/admin/books/${createdBook.item.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env
    );
    assert.equal(delRes.status, 200);
    assert.equal(bucket.objects.has(uploadJson2.r2Key), false, 'R2 key deleted on book DELETE');
  } finally {
    setAllowQuotaCooldownInMock(false);
    setAllowAdminCacheInMock(false);
    clearPublicReadCache();
    resetFirestoreQuotaCooldown();
    harness.restore();
  }
});

test('2. News Read Tracking: Per-User Unread Count, Clearing On Read, & Expired News Exclusion', () => {
  const storageHarness = installMockLocalStorage();
  try {
    const activeNews = [
      { id: 'news_1', createdAt: '2026-12-09T10:00:00.000Z', expiresAt: '' },
      { id: 'news_2', createdAt: '2026-12-10T10:00:00.000Z', expiresAt: '2099-01-01T00:00:00.000Z' },
    ];
    const withExpired = [
      ...activeNews,
      { id: 'news_expired', createdAt: '2025-01-01T00:00:00.000Z', expiresAt: '2025-01-02T00:00:00.000Z' },
    ];

    assert.equal(getUnreadNewsCount(activeNews, 'user_a'), 2);
    markNewsAsRead('news_1', 'user_a');
    assert.equal(getUnreadNewsCount(activeNews, 'user_a'), 1);

    // User B remains unaffected by User A reads
    assert.equal(getUnreadNewsCount(activeNews, 'user_b'), 2);
    assert.equal(getReadNewsIds('user_b').size, 0);

    // Mark all read clears dot for User A
    markAllNewsAsRead(activeNews.map((n) => n.id), 'user_a');
    assert.equal(getUnreadNewsCount(activeNews, 'user_a'), 0);

    // Expired/removed item exclusion: if only active items remain, count is strictly active unread
    assert.equal(getUnreadNewsCount([activeNews[0]], 'user_a'), 0);

    const navSrc = fs.readFileSync(path.join(ROOT, 'src/components/Navbar.tsx'), 'utf-8');
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');
    assert.ok(navSrc.includes('unreadNewsCount'));
    assert.ok(navSrc.includes('nav-news-unread-dot'));
    assert.ok(!navSrc.includes('urgentNewsCount'));
    assert.ok(appSrc.includes('newsSeqRef') && appSrc.includes('gotCloudNewsRef'));
  } finally {
    storageHarness.restore();
  }
});

test('3. Notification Store: Updated Arabic Welcome Copy (2026-12-10) & Per-User Read-Only Delete', () => {
  const storageHarness = installMockLocalStorage();
  try {
    // Seed legacy notification record to verify automatic migration
    storageHarness.store.set(
      'crovo_notifications_v1_user_1',
      JSON.stringify([
        {
          id: 'welcome_note_1',
          title: 'أهلاً بك في CROVO SPACE 🚀',
          content: 'تم تحديث منصة كروفو سبيس بمكتبة الحلول الشاملة.',
          type: 'general',
          createdAt: '2026-05-01T00:00:00.000Z',
          read: true,
        },
      ])
    );

    const migrated = getStoredNotifications('user_1');
    assert.equal(migrated[0].id, 'welcome_note_1');
    assert.equal(migrated[0].title, DEFAULT_WELCOME_TITLE);
    assert.equal(migrated[0].createdAt, DEFAULT_WELCOME_DATE);
    assert.equal(migrated[0].read, true);
    assert.ok(migrated[0].content.includes('المدرس الذكي إدريس'));
    assert.equal(migrated[0].content.split('\n').length, 4);

    // Unread notification cannot be deleted
    const freshStorage = getStoredNotifications('user_2');
    assert.equal(freshStorage[0].read, false);
    const blockedDelete = deleteNotification('welcome_note_1', 'user_2');
    assert.equal(blockedDelete, false);
    assert.equal(getStoredNotifications('user_2').length, 1);

    // Mark as read -> can be deleted for user_2, persisted in tombstones across reloads
    markNotificationAsRead('welcome_note_1', 'user_2');
    const okDelete = deleteNotification('welcome_note_1', 'user_2');
    assert.equal(okDelete, true);
    assert.equal(getStoredNotifications('user_2').length, 0);

    // Reload for user_2 stays deleted, while user_3 still sees the welcome notification
    assert.equal(getStoredNotifications('user_2').length, 0);
    const user3Notes = getStoredNotifications('user_3');
    assert.equal(user3Notes.length, 1);
    markAllNotificationsAsRead('user_3');
    assert.equal(getStoredNotifications('user_3')[0].read, true);
  } finally {
    storageHarness.restore();
  }
});

test('4. Idris AI Error Differentiation, Valid Model Routing, & Client Classification', async () => {
  const kv = createMemoryKv();
  const originalFetch = globalThis.fetch;
  let scenario: 'fallback_success' | 'auth_401' | 'bad_400' | 'not_found_404' | 'rate_limit_429' | 'quota_429' | 'timeout_504' =
    'fallback_success';
  const calledModels: string[] = [];

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (urlStr.includes('generativelanguage.googleapis.com')) {
      const match = urlStr.match(/models\/([^/:?]+)/);
      const model = match ? match[1] : 'unknown';
      calledModels.push(model);

      if (scenario === 'fallback_success') {
        if (model === 'gemini-4-hydrogen') {
          return new Response(JSON.stringify({ error: { code: 503, message: 'High demand', status: 'UNAVAILABLE' } }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: { parts: [{ text: 'شرح مبسط للحلقات التكرارية في Java.' }], role: 'model' },
                finishReason: 'STOP',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (scenario === 'auth_401') {
        return new Response(
          JSON.stringify({ error: { code: 401, message: 'API_KEY_INVALID', status: 'UNAUTHENTICATED' } }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (scenario === 'bad_400') {
        return new Response(
          JSON.stringify({ error: { code: 400, message: 'INVALID_ARGUMENT', status: 'INVALID_ARGUMENT' } }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (scenario === 'not_found_404') {
        return new Response(
          JSON.stringify({ error: { code: 404, message: 'Model not found', status: 'NOT_FOUND' } }),
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (scenario === 'rate_limit_429') {
        return new Response(
          JSON.stringify({ error: { code: 429, message: 'Too many requests per minute' } }),
          { status: 429, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (scenario === 'quota_429') {
        return new Response(
          JSON.stringify({
            error: { code: 429, message: 'Exceeded your current quota', status: 'RESOURCE_EXHAUSTED' },
          }),
          { status: 429, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (scenario === 'timeout_504') {
        return new Response(
          JSON.stringify({ error: { code: 504, message: 'DEADLINE_EXCEEDED', status: 'DEADLINE_EXCEEDED' } }),
          { status: 504, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }
    return originalFetch(input, init);
  }) as typeof fetch;

  const env: Env = {
    RATE_LIMIT_KV: kv,
    GEMINI_API_KEY: 'test-gemini-key-for-mock',
    SESSION_SECRET: 'tutor-test-session-secret-0123456789',
  };

  try {
    const callTutor = (msg: string, ipSuffix: number) =>
      handleApiRequest(
        new Request('https://crovo.pages.dev/api/tutor/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'CF-Connecting-IP': `10.10.0.${ipSuffix}`,
            'X-Crovo-Visitor-Token': `v-tutor-${ipSuffix}`,
          },
          body: JSON.stringify({ message: msg, stream: false }),
        }),
        env
      );

    // 1. 503 on gemini-4-hydrogen falls back cleanly to gemini-3.5-flash-lite
    scenario = 'fallback_success';
    calledModels.length = 0;
    const resOk = await callTutor('ما هو for loop؟', 1);
    assert.equal(resOk.status, 200);
    const okJson = (await resOk.json()) as { ok: boolean; modelUsed: string; reply: string };
    assert.equal(okJson.ok, true);
    assert.equal(okJson.modelUsed, 'gemini-3.5-flash-lite');
    assert.deepEqual(calledModels, ['gemini-4-hydrogen', 'gemini-3.5-flash-lite']);

    // 2. 401 does NOT retry fallback and returns 401 TUTOR_AUTH_ERROR
    scenario = 'auth_401';
    calledModels.length = 0;
    const resAuth = await callTutor('سؤال 2', 2);
    assert.equal(resAuth.status, 401);
    assert.equal(((await resAuth.json()) as { code: string }).code, 'TUTOR_AUTH_ERROR');
    assert.deepEqual(calledModels, ['gemini-4-hydrogen']);

    // 3. 400 does NOT retry fallback and returns 400 TUTOR_BAD_REQUEST
    scenario = 'bad_400';
    calledModels.length = 0;
    const resBad = await callTutor('سؤال 3', 3);
    assert.equal(resBad.status, 400);
    assert.equal(((await resBad.json()) as { code: string }).code, 'TUTOR_BAD_REQUEST');
    assert.deepEqual(calledModels, ['gemini-4-hydrogen']);

    // 4. 404 falls back to secondary model, then maps to 502 TUTOR_MODEL_UNAVAILABLE
    scenario = 'not_found_404';
    calledModels.length = 0;
    const resNotFound = await callTutor('سؤال 4', 4);
    assert.equal(resNotFound.status, 502);
    assert.equal(((await resNotFound.json()) as { code: string }).code, 'TUTOR_MODEL_UNAVAILABLE');
    assert.deepEqual(calledModels, ['gemini-4-hydrogen', 'gemini-3.5-flash-lite']);

    // 5. 429 rate-limit vs 429 quota
    scenario = 'rate_limit_429';
    const resRate = await callTutor('سؤال 5', 5);
    assert.equal(resRate.status, 429);
    assert.equal(((await resRate.json()) as { code: string }).code, 'RATE_LIMITED');

    scenario = 'quota_429';
    const resQuota = await callTutor('سؤال 6', 6);
    assert.equal(resQuota.status, 429);
    assert.equal(((await resQuota.json()) as { code: string }).code, 'QUOTA_EXHAUSTED');

    // 6. 504 DEADLINE_EXCEEDED -> 504 TUTOR_TIMEOUT
    scenario = 'timeout_504';
    const resTimeout = await callTutor('سؤال 7', 7);
    assert.equal(resTimeout.status, 504);
    assert.equal(((await resTimeout.json()) as { code: string }).code, 'TUTOR_TIMEOUT');

    // 7. Client errorClassifier distinguishes RATE_LIMITED, quota, and 504 timeout
    assert.equal(isQuotaExceededError({ status: 429, code: 'RATE_LIMITED', message: 'slow down' }), false);
    assert.equal(isQuotaExceededError({ status: 429, code: 'QUOTA_EXHAUSTED', message: 'quota' }), true);
    assert.equal(classifyApiError({ status: 429, code: 'RATE_LIMITED', message: 'انتظر' }).category, 'rate_limited');
    assert.equal(classifyApiError({ status: 504, code: 'TUTOR_TIMEOUT', message: 'انتهت المهلة' }).category, 'timeout_error');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('5. PDF Editor Expansion, Pinned Idris Layout, & Admin Binary Upload Wiring', () => {
  const shellSrc = fs.readFileSync(path.join(ROOT, 'src/components/tools/ToolShell.tsx'), 'utf-8');
  const pdfSrc = fs.readFileSync(path.join(ROOT, 'src/components/tools/PdfEditorTool.tsx'), 'utf-8');
  const idrisSrc = fs.readFileSync(path.join(ROOT, 'src/components/IdrisTutorModal.tsx'), 'utf-8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');
  const booksAdminSrc = fs.readFileSync(path.join(ROOT, 'src/components/admin/AdminBooksTab.tsx'), 'utf-8');

  assert.ok(shellSrc.includes("max-w-[1680px]"));
  assert.ok(pdfSrc.includes('const maxDesktopW = 1280;'));
  assert.ok(pdfSrc.includes('max-h-[840px]'));
  assert.ok(pdfSrc.includes('activeRenderTaskRef'));
  assert.ok(pdfSrc.includes('lastRenderedPageIdRef'));

  assert.ok(idrisSrc.includes('sticky top-0 z-30'));
  assert.ok(idrisSrc.includes('messagesRef'));
  assert.ok(idrisSrc.includes('abortInflightRequest'));
  assert.ok(appSrc.includes("activeView === 'idris' ? 'h-[100dvh] overflow-hidden'"));

  assert.ok(booksAdminSrc.includes('adminUploadBookPdf'));
  assert.ok(booksAdminSrc.includes('syncBookListState'));
  assert.ok(!booksAdminSrc.includes('readAsDataURL'));
});
