import test from 'node:test';
import assert from 'node:assert/strict';
import * as firestoreRest from '../functions/_lib/firestoreRest.ts';
import { validateBookPayload } from '../functions/_lib/domain.ts';
import {
  clearPublicReadCache,
  handleApiRequest,
  resetAnalyticsBuffersForTest,
  resetFirestoreQuotaCooldown,
  setAllowAdminCacheInMock,
  setAllowQuotaCooldownInMock,
} from '../functions/_lib/router.ts';
import { resolveAdEffectiveStatus, sanitizeAdUnit } from '../src/utils/adSystem.ts';
import type { Env, KVNamespace } from '../functions/_lib/types.ts';

function createMemoryKv(): KVNamespace & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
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

function installSimpleFirestoreHarness(
  pubJwk: JsonWebKey & { kid?: string },
  dbId = 'books_comp_test_db'
) {
  const docs = new Map<string, Record<string, firestoreRest.FirestoreRawValue>>();
  const cfg = firestoreRest.resolveFirestoreConfig({ FIREBASE_DATABASE_ID: dbId });
  const basePrefix = firestoreRest.getDocumentsBasePath(cfg);
  const originalFetch = globalThis.fetch;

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

      if (tail === ':commit' && method === 'POST') {
        const body = JSON.parse(String(init?.body || '{}')) as {
          writes?: Array<{
            update?: { name: string; fields?: Record<string, firestoreRest.FirestoreRawValue> };
            updateMask?: { fieldPaths?: string[] };
          }>;
        };
        for (const w of body.writes || []) {
          if (w.update) {
            const rel = w.update.name.replace(`${basePrefix}/`, '');
            const merged = { ...(docs.get(rel) || {}), ...(w.update.fields || {}) };
            docs.set(rel, merged);
          }
        }
        return new Response(JSON.stringify({ writeResults: [] }), { status: 200 });
      }

      if (tail.endsWith(':runQuery') && method === 'POST') {
        const body = JSON.parse(String(init?.body || '{}')) as {
          structuredQuery?: {
            from?: Array<{ collectionId?: string }>;
            where?: {
              fieldFilter?: { field?: { fieldPath?: string }; value?: firestoreRest.FirestoreRawValue };
            };
          };
        };
        const colId = body.structuredQuery?.from?.[0]?.collectionId || '';
        const filterField = body.structuredQuery?.where?.fieldFilter?.field?.fieldPath;
        const filterVal = filterField
          ? firestoreRest.decodeFirestoreValue(body.structuredQuery?.where?.fieldFilter?.value)
          : undefined;
        const prefix = `${colId}/`;
        const rows: Array<{ document: { name: string; fields: Record<string, firestoreRest.FirestoreRawValue>; createTime: string; updateTime: string } }> = [];
        for (const [k, fields] of docs.entries()) {
          if (!k.startsWith(prefix) || k.slice(prefix.length).includes('/')) continue;
          if (filterField && firestoreRest.decodeFirestoreValue(fields[filterField]) !== filterVal) continue;
          rows.push({
            document: {
              name: `${basePrefix}/${k}`,
              fields,
              createTime: nowIso,
              updateTime: nowIso,
            },
          });
        }
        return new Response(JSON.stringify(rows), { status: 200 });
      }

      const relPath = tail.replace(/^\/+/, '');
      if (method === 'GET') {
        if (relPath === 'admins' || relPath.startsWith('admins/')) {
          const headersObj = init?.headers as Record<string, string> | Headers | undefined;
          const authHdr =
            headersObj instanceof Headers
              ? headersObj.get('Authorization') || headersObj.get('authorization') || ''
              : headersObj?.Authorization || headersObj?.authorization || '';
          const jwt = authHdr.startsWith('Bearer ') ? authHdr.slice(7).trim() : '';
          let isCallerAdmin = false;
          if (jwt.includes('.')) {
            try {
              const payloadB64 = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
              const payload = JSON.parse(atob(payloadB64)) as { sub?: string; email?: string; email_verified?: boolean };
              if (payload.email_verified && payload.email?.toLowerCase() === '3mars7bry@gmail.com') {
                isCallerAdmin = true;
              } else if (payload.sub && docs.has(`admins/${payload.sub}`)) {
                isCallerAdmin = true;
              }
            } catch {
              isCallerAdmin = false;
            }
          }
          if (!isCallerAdmin) {
            return new Response(
              JSON.stringify({ error: { code: 403, message: 'Missing or insufficient permissions.', status: 'PERMISSION_DENIED' } }),
              { status: 403 }
            );
          }
        }
        const docFields = docs.get(relPath);
        if (docFields) {
          return new Response(
            JSON.stringify({
              name: `${basePrefix}/${relPath}`,
              fields: docFields,
              createTime: nowIso,
              updateTime: nowIso,
            }),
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
          JSON.stringify({
            name: `${basePrefix}/${createdRel}`,
            fields: body.fields || {},
            createTime: nowIso,
            updateTime: nowIso,
          }),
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
          JSON.stringify({
            name: `${basePrefix}/${relPath}`,
            fields: merged,
            createTime: nowIso,
            updateTime: nowIso,
          }),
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
    restoreFetch: () => {
      globalThis.fetch = originalFetch;
    },
  };
}

async function createTokenSigner() {
  const kid = `bc-kid-${Math.random().toString(36).slice(2, 10)}`;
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

test('Book payload validator accepts valid PDF links/uploads and rejects unsafe URLs', () => {
  const samplePdfB64 = btoa('%PDF-1.4 sample');
  const validUpload = validateBookPayload({
    title: 'مذكرة القواعد الأساسية Java',
    description: 'ملخص شامل للمستويات 1 إلى 42',
    grade: 'bac1',
    subject: 'js',
    category: 'مذكرات',
    pdfUrl: `data:application/pdf;base64,${samplePdfB64}`,
    fileSize: '120 KB',
    isPublished: true,
    sortOrder: 1,
  });
  assert.equal(validUpload.grade, 'bac1');
  assert.equal(validUpload.subject, 'js');
  assert.equal(validUpload.isPublished, true);

  assert.throws(() =>
    validateBookPayload({
      title: 'ملف غير صالح',
      description: 'وصف تجريبي للكتاب',
      pdfUrl: 'javascript:alert(1)',
    })
  );
});

test('Books API CRUD, PDF streaming/download counter, and Competition Mode setting persist cleanly', async () => {
  const signer = await createTokenSigner();
  const harness = installSimpleFirestoreHarness(signer.pubJwk);
  const kv = createMemoryKv();
  const env: Env = {
    RATE_LIMIT_KV: kv,
    FIREBASE_DATABASE_ID: 'books_comp_test_db',
    SESSION_SECRET: 'books-comp-session-secret-0123456789',
    CREDENTIAL_ENCRYPTION_KEY: 'books-comp-enc-key-0123456789abcdef',
    CROVO_MODE_SECRET: 'test-phase1-mode-secret-9876',
    NODE_ENV: 'production',
  };

  const nowSec = Math.floor(Date.now() / 1000);
  const ownerToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: 'owner_books_uid',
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
    setAllowAdminCacheInMock(false);

    // 1. Unauthorized admin books request fails closed
    const unauthRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/admin/books'), env);
    assert.equal(unauthRes.status, 401);

    // 2. Owner creates a published book (uploaded base64 PDF) and a draft book
    const samplePdfB64 = btoa('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
    const createPubRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({
          title: 'ملخص Python للبكالوريا',
          description: 'شرح شامل وأمثلة محلولة.',
          grade: 'bac2',
          subject: 'py',
          category: 'ملخصات',
          pdfUrl: `data:application/pdf;base64,${samplePdfB64}`,
          fileSize: '18 KB',
          isPublished: true,
          sortOrder: 1,
        }),
      }),
      env
    );
    assert.equal(createPubRes.status, 201);
    const createdPub = (await createPubRes.json()) as { ok: boolean; item: { id: string; pdfUrl: string } };
    assert.equal(createdPub.ok, true);
    const bookId = createdPub.item.id;
    assert.equal(createdPub.item.pdfUrl, `/api/books/${bookId}/file`);

    const createDraftRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({
          title: 'مسودة كتاب داخلي',
          description: 'لا يجب ظهوره للطلاب',
          grade: 'all',
          subject: 'general',
          pdfUrl: `data:application/pdf;base64,${samplePdfB64}`,
          isPublished: false,
          sortOrder: 2,
        }),
      }),
      env
    );
    assert.equal(createDraftRes.status, 201);
    const createdDraft = (await createDraftRes.json()) as { item: { id: string } };
    const draftId = createdDraft.item.id;

    // 3. Public GET /api/books only lists published book with lightweight /file endpoint
    const publicBooksRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/books'), env);
    assert.equal(publicBooksRes.status, 200);
    const publicBooksJson = (await publicBooksRes.json()) as {
      books: Array<{ id: string; title: string; pdfUrl: string; downloadsCount: number }>;
    };
    assert.equal(publicBooksJson.books.length, 1);
    assert.equal(publicBooksJson.books[0].id, bookId);
    assert.equal(publicBooksJson.books[0].pdfUrl, `/api/books/${bookId}/file`);

    // 3b. Draft PDF file is blocked (404) for guests, allowed (200) for authenticated admin preview
    const draftGuestRes = await handleApiRequest(
      new Request(`https://crovo.pages.dev/api/books/${draftId}/file`),
      env
    );
    assert.equal(draftGuestRes.status, 404);

    const draftAdminRes = await handleApiRequest(
      new Request(`https://crovo.pages.dev/api/books/${draftId}/file`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env
    );
    assert.equal(draftAdminRes.status, 200);
    assert.equal(draftAdminRes.headers.get('Content-Type'), 'application/pdf');
    assert.equal(draftAdminRes.headers.get('Cache-Control'), 'private, no-store');

    // 4. Inline preview vs attachment download headers
    const inlineRes = await handleApiRequest(
      new Request(`https://crovo.pages.dev/api/books/${bookId}/file`),
      env
    );
    assert.equal(inlineRes.status, 200);
    assert.equal(inlineRes.headers.get('Content-Type'), 'application/pdf');
    assert.ok((inlineRes.headers.get('Content-Disposition') || '').startsWith('inline;'));

    const attachRes = await handleApiRequest(
      new Request(`https://crovo.pages.dev/api/books/${bookId}/file?download=1`),
      env
    );
    assert.equal(attachRes.status, 200);
    assert.ok((attachRes.headers.get('Content-Disposition') || '').startsWith('attachment;'));

    // 5. Track download increments downloadsCount
    const dlTrackRes = await handleApiRequest(
      new Request(`https://crovo.pages.dev/api/books/${bookId}/download`, { method: 'POST' }),
      env
    );
    assert.equal(dlTrackRes.status, 200);

    const afterDlRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/books'), env);
    const afterDlJson = (await afterDlRes.json()) as { books: Array<{ downloadsCount: number }> };
    assert.equal(afterDlJson.books[0].downloadsCount, 1);

    // 6. Secret code verification and Competition Mode toggle test
    const badSecretRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/verify-secret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({ secretCode: 'wrong_secret' }),
      }),
      env
    );
    assert.equal(badSecretRes.status, 403);

    const goodSecretRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/verify-secret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({ secretCode: env.CROVO_MODE_SECRET }),
      }),
      env
    );
    assert.equal(goodSecretRes.status, 200);

    const toggleRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({ competitionMode: true, secretCode: env.CROVO_MODE_SECRET }),
      }),
      env
    );
    assert.equal(toggleRes.status, 200);

    clearPublicReadCache();
    const cfgRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/config'), env);
    assert.equal(cfgRes.status, 200);
    const cfgJson = (await cfgRes.json()) as {
      competitionMode?: boolean;
      qureoOfferPrice: number;
      finOfferPrice: number;
      bundleOfferPrice: number;
    };
    assert.equal(cfgJson.competitionMode, true);
    assert.equal(cfgJson.qureoOfferPrice, 99);
    assert.equal(cfgJson.finOfferPrice, 99);
    assert.equal(cfgJson.bundleOfferPrice, 199);

    // 7. Admin deletes book
    const delRes = await handleApiRequest(
      new Request(`https://crovo.pages.dev/api/admin/books/${bookId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env
    );
    assert.equal(delRes.status, 200);
  } finally {
    harness.restoreFetch();
  }
});

test('GET /api/admin/books and /api/books preserve cached books cleanly on Firestore 429 quota error', async () => {
  const signer = await createTokenSigner();
  const harness = installSimpleFirestoreHarness(signer.pubJwk, 'books_quota_test_db');
  const kv = createMemoryKv();
  const env: Env = {
    RATE_LIMIT_KV: kv,
    FIREBASE_DATABASE_ID: 'books_quota_test_db',
    SESSION_SECRET: 'books-quota-session-secret-0123456789',
    CREDENTIAL_ENCRYPTION_KEY: 'books-quota-enc-key-0123456789abcdef',
    NODE_ENV: 'production',
  };

  const nowSec = Math.floor(Date.now() / 1000);
  const ownerToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: 'owner_books_quota_uid',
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

    // Seed one published book under normal Firestore conditions
    const createRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({
          title: 'مذكرة الكوتا التجريبية',
          description: 'كتاب تجريبي لاختبار حفظ القائمة عند نفاذ الحصة.',
          grade: 'all',
          subject: 'general',
          pdfUrl: 'https://example.com/quota-test.pdf',
          isPublished: true,
          sortOrder: 1,
        }),
      }),
      env
    );
    assert.equal(createRes.status, 201);

    // Warm caches with a clean initial load
    const warmAdminRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/books', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env
    );
    assert.equal(warmAdminRes.status, 200);
    const warmAdminJson = (await warmAdminRes.json()) as { books: Array<{ title: string }> };
    assert.equal(warmAdminJson.books.length, 1);

    // Force Firestore to return 429 Quota Exceeded on subsequent requests
    const prevFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (urlStr.includes('firestore.googleapis.com')) {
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
      return prevFetch(input, init);
    }) as typeof fetch;

    // Even with ?refresh=1 bypassing short TTL cache, /api/admin/books must return 200 + quotaDegraded + lastKnown books
    const degradedAdminRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/books?refresh=1', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env
    );
    assert.equal(degradedAdminRes.status, 200);
    const degradedAdminJson = (await degradedAdminRes.json()) as {
      books: Array<{ title: string }>;
      quotaDegraded?: boolean;
      dbStatus?: string;
    };
    assert.equal(degradedAdminJson.quotaDegraded, true);
    assert.equal(degradedAdminJson.dbStatus, 'quota_exceeded');
    assert.equal(degradedAdminJson.books.length, 1);
    assert.equal(degradedAdminJson.books[0].title, 'مذكرة الكوتا التجريبية');

    // Public /api/books also preserves cached published books rather than throwing 500
    const degradedPublicRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/books'), env);
    assert.equal(degradedPublicRes.status, 200);
    const degradedPublicJson = (await degradedPublicRes.json()) as {
      books: Array<{ title: string }>;
    };
    assert.equal(degradedPublicJson.books.length, 1);
    assert.equal(degradedPublicJson.books[0].title, 'مذكرة الكوتا التجريبية');
  } finally {
    setAllowQuotaCooldownInMock(false);
    setAllowAdminCacheInMock(false);
    clearPublicReadCache();
    resetFirestoreQuotaCooldown();
    harness.restoreFetch();
  }
});

test('Phase 1: Silent CROVO_MODE_SECRET mode switching, cookie-admin 403 fix, backend route guards, owner-only flag, and ad stats', async () => {
  const signer = await createTokenSigner();
  const harness = installSimpleFirestoreHarness(signer.pubJwk, 'phase1_mode_test_db');
  const kv = createMemoryKv();
  const testModeSecret = 'test-phase1-mode-secret-9876';
  const envWithoutSecret: Env = {
    RATE_LIMIT_KV: kv,
    FIREBASE_DATABASE_ID: 'phase1_mode_test_db',
    SESSION_SECRET: 'phase1-session-secret-0123456789abcdef',
    CREDENTIAL_ENCRYPTION_KEY: 'phase1-enc-key-0123456789abcdef0123',
    ADMIN_USERNAME: 'admin-cookie-user',
    ADMIN_PASSWORD: 'admin-cookie-pass-secure',
    NODE_ENV: 'production',
  };
  const env: Env = {
    ...envWithoutSecret,
    CROVO_MODE_SECRET: testModeSecret,
  };

  const nowSec = Math.floor(Date.now() / 1000);
  const ownerToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: 'owner_phase1_uid',
    email: '3mars7bry@gmail.com',
    email_verified: true,
    name: 'Omar Owner',
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });
  const studentToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: 'student_phase1_uid',
    email: 'student.other@example.com',
    email_verified: true,
    name: 'Student One',
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  try {
    clearPublicReadCache();
    resetFirestoreQuotaCooldown();
    resetAnalyticsBuffersForTest();
    setAllowAdminCacheInMock(false);

    // 1. Owner-only admin check via /api/auth/me
    const ownerMeRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/auth/me', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env
    );
    assert.equal(ownerMeRes.status, 200);
    const ownerMeJson = (await ownerMeRes.json()) as { user: { role: string; isOwnerAdmin?: boolean } };
    assert.equal(ownerMeJson.user.role, 'admin');
    assert.equal(ownerMeJson.user.isOwnerAdmin, true);

    const studentMeRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/auth/me', {
        headers: { Authorization: `Bearer ${studentToken}` },
      }),
      env
    );
    assert.equal(studentMeRes.status, 200);
    const studentMeJson = (await studentMeRes.json()) as { user: { role: string; isOwnerAdmin?: boolean } };
    assert.equal(studentMeJson.user.role, 'user');
    assert.equal(studentMeJson.user.isOwnerAdmin, false);

    // 2. Cookie-only admin session login (no Firebase idToken)
    const loginRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: env.ADMIN_USERNAME, password: env.ADMIN_PASSWORD }),
      }),
      env
    );
    assert.equal(loginRes.status, 200);
    const setCookies =
      typeof loginRes.headers.getSetCookie === 'function'
        ? loginRes.headers.getSetCookie()
        : (loginRes.headers.get('Set-Cookie') || '').split(/,(?=\s*[a-zA-Z0-9_]+=)/);
    const adminCookiePair =
      setCookies.map((c) => c.trim().split(';')[0]).find((c) => c.startsWith('crovo_admin_session=')) || '';
    assert.ok(adminCookiePair.startsWith('crovo_admin_session='));

    // 3. Missing CROVO_MODE_SECRET fails closed with 503
    const missingVerifyRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/verify-secret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookiePair },
        body: JSON.stringify({ secretCode: testModeSecret }),
      }),
      envWithoutSecret
    );
    assert.equal(missingVerifyRes.status, 503);

    const missingSwitchRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/mode-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookiePair },
        body: JSON.stringify({ secretCode: testModeSecret }),
      }),
      envWithoutSecret
    );
    assert.equal(missingSwitchRes.status, 503);

    // 4. Cookie-only admin CAN switch modes via /api/admin/mode-switch (verifying 403 fix)
    // First seed one ad, one published book, and one general review in Firestore
    const sampleAd = sanitizeAdUnit({
      id: 'ad_phase1_unit',
      name: 'إعلان رعاية اختباري',
      status: 'active',
    });
    const saveAdRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({ adCenterAction: 'publish', adUnit: sampleAd }),
      }),
      env
    );
    assert.equal(saveAdRes.status, 200);

    const createBookRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({
          title: 'دليل المسابقة الموحد',
          description: 'كتاب منشور للمراجعة قبل الاختبار.',
          pdfUrl: 'https://example.com/comp-guide.pdf',
          isPublished: true,
          sortOrder: 1,
        }),
      }),
      env
    );
    assert.equal(createBookRes.status, 201);

    const generalCommentRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
        body: JSON.stringify({
          targetType: 'general',
          authorName: 'طالب اختباري',
          grade: 'أولى بكالوريا',
          rating: 5,
          content: 'تقييم تجاري ممتاز جداً للأداة.',
        }),
      }),
      env
    );
    assert.equal(generalCommentRes.status, 201);

    // Track ad impressions & clicks in Commercial Mode before switching
    const imp1Res = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/ads/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adId: 'ad_phase1_unit', event: 'impression' }),
      }),
      env
    );
    assert.equal(imp1Res.status, 200);
    const clk1Res = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/ads/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adId: 'ad_phase1_unit', event: 'click' }),
      }),
      env
    );
    assert.equal(clk1Res.status, 200);

    const overviewCommercialRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/overview', {
        headers: { Cookie: adminCookiePair },
      }),
      env
    );
    assert.equal(overviewCommercialRes.status, 200);
    const overviewCommercialJson = (await overviewCommercialRes.json()) as {
      config: { ads: Array<{ id: string; stats?: { impressions: number; clicks: number } }> };
    };
    const trackedAd = overviewCommercialJson.config.ads.find((a) => a.id === 'ad_phase1_unit');
    assert.equal(trackedAd?.stats?.impressions, 1);
    assert.equal(trackedAd?.stats?.clicks, 1);

    // 5. Switch silently to competition mode using Cookie-only admin session
    const switchOnRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/mode-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookiePair },
        body: JSON.stringify({ secretCode: testModeSecret, competitionMode: true }),
      }),
      env
    );
    assert.equal(switchOnRes.status, 200);
    const switchOnJson = (await switchOnRes.json()) as {
      ok: boolean;
      competitionMode: boolean;
      config: { ads: Array<{ id: string }> };
    };
    assert.equal(switchOnJson.ok, true);
    assert.equal(switchOnJson.competitionMode, true);
    // Admin view retains full ad array cleanly without deleting commercial ads
    assert.ok(switchOnJson.config.ads.some((a) => a.id === 'ad_phase1_unit'));

    // Public endpoints strip commercial payloads during competition mode
    clearPublicReadCache();
    const pubCfgCompRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/config'), env);
    assert.equal(pubCfgCompRes.status, 200);
    const pubCfgCompJson = (await pubCfgCompRes.json()) as {
      competitionMode: boolean;
      ordersEnabled: boolean;
      ads: unknown[];
      promoBanner: { enabled: boolean };
      heroPromo: { enabled: boolean };
      libraryAd: { enabled: boolean };
      toolServices: unknown[];
      toolVideos: unknown[];
    };
    assert.equal(pubCfgCompJson.competitionMode, true);
    assert.equal(pubCfgCompJson.ordersEnabled, false);
    assert.equal(pubCfgCompJson.ads.length, 0);
    assert.equal(pubCfgCompJson.promoBanner.enabled, false);
    assert.equal(pubCfgCompJson.heroPromo.enabled, false);
    assert.equal(pubCfgCompJson.libraryAd.enabled, false);
    assert.equal(pubCfgCompJson.toolServices.length, 0);
    assert.equal(pubCfgCompJson.toolVideos.length, 0);

    const bootstrapCompRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/bootstrap'), env);
    assert.equal(bootstrapCompRes.status, 200);
    const bootstrapCompJson = (await bootstrapCompRes.json()) as {
      config: { competitionMode: boolean; ads: unknown[]; ordersEnabled: boolean };
      comments: Array<{ targetType?: string }>;
    };
    assert.equal(bootstrapCompJson.config.competitionMode, true);
    assert.equal(bootstrapCompJson.config.ordersEnabled, false);
    assert.equal(bootstrapCompJson.config.ads.length, 0);
    assert.equal(bootstrapCompJson.comments.length, 0);

    // Commercial endpoints reject requests with 403 in competition mode
    const orderBlockedRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
        body: JSON.stringify({
          planId: 'qureo',
          customerName: 'Student',
          customerPhone: '01012345678',
          paymentMethod: 'vodafone_cash',
        }),
      }),
      env
    );
    assert.equal(orderBlockedRes.status, 403);

    const toolLikeBlockedRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/likes/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
        body: JSON.stringify({ targetType: 'tool', itemKey: 'tool' }),
      }),
      env
    );
    assert.equal(toolLikeBlockedRes.status, 403);

    const generalCommentBlockedRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
        body: JSON.stringify({
          targetType: 'general',
          authorName: 'طالب اختباري',
          grade: 'أولى بكالوريا',
          rating: 5,
          content: 'تعليق تجاري مرفوض أثناء المسابقة',
        }),
      }),
      env
    );
    assert.equal(generalCommentBlockedRes.status, 403);

    // Educational lesson comments & books remain fully accessible in competition mode
    const lessonCommentRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
        body: JSON.stringify({
          targetType: 'lesson',
          authorName: 'طالب اختباري',
          grade: 'أولى بكالوريا',
          rating: 5,
          chapterNum: 1,
          content: 'سؤال تعليمي مفيد داخل الدرس الأول.',
        }),
      }),
      env
    );
    assert.equal(lessonCommentRes.status, 201);

    const compBooksRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/books'), env);
    assert.equal(compBooksRes.status, 200);
    const compBooksJson = (await compBooksRes.json()) as { books: Array<{ title: string }> };
    assert.equal(compBooksJson.books.length, 1);

    // Ad tracking ignores events quietly during competition mode
    const ignoredTrackRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/ads/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adId: 'ad_phase1_unit', event: 'impression' }),
      }),
      env
    );
    assert.equal(ignoredTrackRes.status, 200);
    const ignoredTrackJson = (await ignoredTrackRes.json()) as { ok: boolean; ignored?: boolean };
    assert.equal(ignoredTrackJson.ignored, true);

    // 6. Toggle back to commercial mode with cookie-only admin session and verify commercial ads return
    const switchOffRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/mode-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookiePair },
        body: JSON.stringify({ secretCode: testModeSecret, competitionMode: false }),
      }),
      env
    );
    assert.equal(switchOffRes.status, 200);
    const switchOffJson = (await switchOffRes.json()) as { competitionMode: boolean };
    assert.equal(switchOffJson.competitionMode, false);

    clearPublicReadCache();
    const restoredCfgRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/config'), env);
    const restoredCfgJson = (await restoredCfgRes.json()) as {
      competitionMode: boolean;
      ads: Array<{ id: string }>;
      ordersEnabled: boolean;
    };
    assert.equal(restoredCfgJson.competitionMode, false);
    assert.equal(restoredCfgJson.ordersEnabled, true);
    assert.ok(restoredCfgJson.ads.some((a) => a.id === 'ad_phase1_unit'));

    // 7. Ad expiration helper resolves 'expired' when endAt is in the past
    const expiredAd = sanitizeAdUnit({
      id: 'ad_expired_unit',
      status: 'active',
      behavior: {
        ...sampleAd.behavior,
        enabled: true,
        endAt: new Date(Date.now() - 60_000).toISOString(),
      },
    });
    assert.equal(resolveAdEffectiveStatus(expiredAd).status, 'expired');
  } finally {
    clearPublicReadCache();
    resetFirestoreQuotaCooldown();
    harness.restoreFetch();
  }
});

