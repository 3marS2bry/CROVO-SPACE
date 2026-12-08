import test from 'node:test';
import assert from 'node:assert/strict';
import * as firestoreRest from '../functions/_lib/firestoreRest.ts';
import {
  clearPublicReadCache,
  handleApiRequest,
  resetAnalyticsBuffersForTest,
  resetFirestoreQuotaCooldown,
  setAllowAdminCacheInMock,
} from '../functions/_lib/router.ts';
import { SINGLE_TERM_PRICE, FULL_PLATFORM_PRICE, BUNDLE_PLATFORMS_PRICE } from '../src/config/prices.ts';
import { buildSubscriptionMessageUrl } from '../src/utils/orderDraft.ts';
import { FAST_CACHE_TTLS, isConfigFresh, isLibraryFresh, prefetchOtherLibrarySections } from '../src/utils/fastStore.ts';
import type { Env, KVNamespace } from '../functions/_lib/types.ts';

function createMemoryKv(): KVNamespace & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    async get(key: string, options?: { type?: 'text' | 'json' }) {
      const val = store.get(key) ?? null;
      if (val === null) return null;
      if (options?.type === 'json') {
        return JSON.parse(val);
      }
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

interface FirestoreCallCounters {
  httpRequests: number;
  docReads: string[];
  collectionScans: string[];
  runQueries: Array<{ colId: string; allDescendants: boolean; filters: Array<{ fieldPath: string; value: unknown }> }>;
  docCreates: string[];
  commits: Array<{ writesCount: number; docPaths: string[] }>;
  patches: string[];
  deletes: string[];
}

function createEmptyCounters(): FirestoreCallCounters {
  return {
    httpRequests: 0,
    docReads: [],
    collectionScans: [],
    runQueries: [],
    docCreates: [],
    commits: [],
    patches: [],
    deletes: [],
  };
}

function installInstrumentedFirestoreHarness(pubJwk: JsonWebKey & { kid?: string }) {
  const docs = new Map<string, Record<string, firestoreRest.FirestoreRawValue>>();
  const cfg = firestoreRest.resolveFirestoreConfig({ FIREBASE_DATABASE_ID: 'phase1b_test_db' });
  const basePrefix = firestoreRest.getDocumentsBasePath(cfg);
  const originalFetch = globalThis.fetch;
  let counters = createEmptyCounters();

  const resetCounters = () => {
    counters = createEmptyCounters();
  };

  const getCounters = (): FirestoreCallCounters => counters;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

    if (urlStr.includes('securetoken@system.gserviceaccount.com')) {
      return new Response(JSON.stringify({ keys: [pubJwk] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=300' },
      });
    }

    if (urlStr.includes('firestore.googleapis.com')) {
      counters.httpRequests += 1;
      const url = new URL(urlStr);
      const marker = `/v1/${basePrefix}`;
      const markerIdx = url.pathname.indexOf(marker);
      const tail = markerIdx >= 0 ? url.pathname.slice(markerIdx + marker.length) : '';
      const method = (init?.method || 'GET').toUpperCase();
      const nowIso = new Date().toISOString();

      if (tail === ':commit' && method === 'POST') {
        const body = JSON.parse(String(init?.body || '{}')) as {
          writes?: Array<{
            delete?: string;
            update?: { name: string; fields?: Record<string, firestoreRest.FirestoreRawValue> };
            updateMask?: { fieldPaths?: string[] };
            updateTransforms?: Array<{ fieldPath: string; setToServerValue?: string }>;
            currentDocument?: { exists?: boolean };
          }>;
        };
        const touchedPaths: string[] = [];
        for (const w of body.writes || []) {
          if (w.delete) {
            const rel = w.delete.replace(`${basePrefix}/`, '');
            touchedPaths.push(rel);
            docs.delete(rel);
            continue;
          }
          if (w.update) {
            const rel = w.update.name.replace(`${basePrefix}/`, '');
            touchedPaths.push(rel);
            const existsNow = docs.has(rel);
            if (w.currentDocument?.exists === false && existsNow) {
              return new Response(
                JSON.stringify({ error: { code: 409, status: 'ALREADY_EXISTS', message: 'Document exists' } }),
                { status: 409 }
              );
            }
            if (w.currentDocument?.exists === true && !existsNow) {
              return new Response(
                JSON.stringify({ error: { code: 404, status: 'NOT_FOUND', message: 'Document missing' } }),
                { status: 404 }
              );
            }
            const nextFields: Record<string, firestoreRest.FirestoreRawValue> =
              w.updateMask && existsNow ? { ...(docs.get(rel) || {}) } : {};
            for (const [k, v] of Object.entries(w.update.fields || {})) {
              nextFields[k] = v;
            }
            for (const tr of w.updateTransforms || []) {
              if (tr.setToServerValue === 'REQUEST_TIME') {
                nextFields[tr.fieldPath] = { timestampValue: nowIso };
              }
            }
            docs.set(rel, nextFields);
          }
        }
        counters.commits.push({ writesCount: (body.writes || []).length, docPaths: touchedPaths });
        return new Response(JSON.stringify({ writeResults: [] }), { status: 200 });
      }

      if (tail.endsWith(':runQuery') && method === 'POST') {
        const parentRel = tail.slice(0, -':runQuery'.length).replace(/^\/+/, '');
        const body = JSON.parse(String(init?.body || '{}')) as {
          structuredQuery?: {
            from?: Array<{ collectionId?: string; allDescendants?: boolean }>;
            where?: {
              fieldFilter?: { field?: { fieldPath?: string }; op?: string; value?: firestoreRest.FirestoreRawValue };
              compositeFilter?: {
                filters?: Array<{
                  fieldFilter?: { field?: { fieldPath?: string }; op?: string; value?: firestoreRest.FirestoreRawValue };
                }>;
              };
            };
            orderBy?: Array<{ field?: { fieldPath?: string }; direction?: 'ASCENDING' | 'DESCENDING' }>;
            startAt?: { values?: Array<{ referenceValue?: string }> };
            limit?: number;
          };
        };
        const sq = body.structuredQuery || {};
        const colId = sq.from?.[0]?.collectionId || '';
        const allDescendants = sq.from?.[0]?.allDescendants === true;
        const colPrefix = parentRel ? `${parentRel}/${colId}/` : `${colId}/`;
        const escapedColId = colId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const colGroupRe = new RegExp(`(?:^|/)${escapedColId}/[^/]+$`);

        const activeFilters: Array<{ fieldPath: string; value: unknown }> = [];
        if (sq.where?.fieldFilter?.field?.fieldPath) {
          activeFilters.push({
            fieldPath: sq.where.fieldFilter.field.fieldPath,
            value: firestoreRest.decodeFirestoreValue(sq.where.fieldFilter.value),
          });
        }
        for (const sub of sq.where?.compositeFilter?.filters || []) {
          if (sub.fieldFilter?.field?.fieldPath) {
            activeFilters.push({
              fieldPath: sub.fieldFilter.field.fieldPath,
              value: firestoreRest.decodeFirestoreValue(sub.fieldFilter.value),
            });
          }
        }

        counters.runQueries.push({ colId, allDescendants, filters: activeFilters });

        let matchedEntries = Array.from(docs.entries())
          .filter(([k, fields]) => {
            if (allDescendants) {
              if (parentRel && !k.startsWith(`${parentRel}/`)) return false;
              if (!colGroupRe.test(k)) return false;
            } else {
              if (!k.startsWith(colPrefix) || k.slice(colPrefix.length).includes('/')) return false;
            }
            return activeFilters.every((f) => {
              const docVal = firestoreRest.decodeFirestoreValue(fields[f.fieldPath]);
              return docVal === f.value;
            });
          })
          .sort(([aKey, aFields], [bKey, bFields]) => {
            for (const ord of sq.orderBy || []) {
              const fp = ord.field?.fieldPath;
              if (!fp) continue;
              const va = firestoreRest.decodeFirestoreValue(aFields[fp]);
              const vb = firestoreRest.decodeFirestoreValue(bFields[fp]);
              const cmp =
                typeof va === 'number' && typeof vb === 'number'
                  ? va - vb
                  : String(va ?? '').localeCompare(String(vb ?? ''));
              if (cmp !== 0) {
                return ord.direction === 'DESCENDING' ? -cmp : cmp;
              }
            }
            return aKey.localeCompare(bKey);
          });

        const cursorRef = sq.startAt?.values?.[0]?.referenceValue;
        if (cursorRef) {
          const cursorRel = cursorRef.startsWith(`${basePrefix}/`)
            ? cursorRef.slice(`${basePrefix}/`.length)
            : cursorRef;
          matchedEntries = matchedEntries.filter(([k]) => k.localeCompare(cursorRel) > 0);
        }

        const limited =
          typeof sq.limit === 'number' && sq.limit > 0 ? matchedEntries.slice(0, sq.limit) : matchedEntries;

        const rows = limited.map(([k, fields]) => ({
          document: {
            name: `${basePrefix}/${k}`,
            fields,
            createTime: nowIso,
            updateTime: nowIso,
          },
        }));
        return new Response(JSON.stringify(rows), { status: 200 });
      }

      const relPath = tail.replace(/^\/+/, '');
      if (method === 'GET') {
        if (relPath === 'admins' || relPath.startsWith('admins/')) {
          const authHeader = String((init?.headers as Record<string, string> | undefined)?.Authorization || (init?.headers as Record<string, string> | undefined)?.authorization || '');
          const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
          let sub = '';
          let email = '';
          try {
            const payB64 = token.split('.')[1] || '';
            const decoded = JSON.parse(Buffer.from(payB64, 'base64url').toString('utf8')) as { sub?: string; email?: string };
            sub = decoded.sub || '';
            email = (decoded.email || '').toLowerCase();
          } catch {
            // ignore
          }
          const isAllowedAdmin = email === '3mars7bry@gmail.com' || (sub && docs.has(`admins/${sub}`));
          if (!isAllowedAdmin) {
            return new Response(
              JSON.stringify({ error: { code: 403, status: 'PERMISSION_DENIED', message: 'Missing or insufficient permissions.' } }),
              { status: 403 }
            );
          }
        }
        const docFields = docs.get(relPath);
        if (docFields) {
          counters.docReads.push(relPath);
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
        // Even number of segments means document path lookup that doesn't exist
        if (segments.length % 2 === 0) {
          counters.docReads.push(relPath);
          return new Response(
            JSON.stringify({ error: { code: 404, status: 'NOT_FOUND', message: 'Not found' } }),
            { status: 404 }
          );
        }
        counters.collectionScans.push(relPath);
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
        counters.docCreates.push(createdRel);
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
        counters.patches.push(relPath);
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
        counters.deletes.push(relPath);
        docs.delete(relPath);
        return new Response(JSON.stringify({}), { status: 200 });
      }
    }

    return originalFetch(input, init);
  }) as typeof fetch;

  return {
    docs,
    cfg,
    getCounters,
    resetCounters,
    restoreFetch: () => {
      globalThis.fetch = originalFetch;
    },
  };
}

async function createTokenSigner() {
  const kid = `phase1b-kid-${Math.random().toString(36).slice(2, 10)}`;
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

test('Phase 1A invariants check: canonical 49/99/199 pricing and secretless WhatsApp/Telegram URLs', () => {
  assert.equal(SINGLE_TERM_PRICE, 49);
  assert.equal(FULL_PLATFORM_PRICE, 99);
  assert.equal(BUNDLE_PLATFORMS_PRICE, 199);

  const waUrl = buildSubscriptionMessageUrl({
    channel: 'whatsapp',
    whatsappNumber: '994402062827',
    orderCode: 'CRV-PHASE1B',
    fullName: 'طالب اختبار',
    grade: 'bac2',
    platformLabel: 'QUREO',
    platformUsername: 'student@qureo.io',
    platformPassword: 'SecretPasswordShouldNeverAppear!99',
    oldPrice: 99,
    finalPrice: 99,
    offerApplied: false,
    paymentMethod: 'فودافون كاش',
  });
  assert.ok(waUrl.startsWith('https://wa.me/994402062827?text='));
  assert.equal(decodeURIComponent(waUrl).includes('SecretPasswordShouldNeverAppear!99'), false);
});

test('Phase 1B: Comments eliminate N+1 likes queries, sort by likesCount desc then newest, and preserve all comments', async () => {
  const signer = await createTokenSigner();
  const harness = installInstrumentedFirestoreHarness(signer.pubJwk);
  const kv = createMemoryKv();
  const env: Env = {
    RATE_LIMIT_KV: kv,
    FIREBASE_DATABASE_ID: 'phase1b_test_db',
    SESSION_SECRET: 'phase1b-session-secret-0123456789abc',
    CREDENTIAL_ENCRYPTION_KEY: 'phase1b-encrypt-key-0123456789abcdef',
    NODE_ENV: 'production',
  };

  const nowSec = Math.floor(Date.now() / 1000);
  const studentUid = 'student_nplus1_uid';
  const studentToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: studentUid,
    email: 'student.likes@example.com',
    email_verified: true,
    name: 'طالب التعليقات',
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  // Seed user doc
  harness.docs.set(
    `users/${studentUid}`,
    firestoreRest.encodeDocumentFields({
      uid: studentUid,
      name: 'طالب التعليقات',
      email: 'student.likes@example.com',
      grade: 'bac2',
      role: 'user',
      status: 'active',
    })
  );

  // Seed 30 approved comments with varying likesCount and timestamps; student liked 10 of them
  const seededCount = 30;
  for (let i = 0; i < seededCount; i += 1) {
    const cid = `c_test_${String(i).padStart(2, '0')}`;
    const likesCount = (i * 7) % 13; // intentionally unsorted order
    const createdAt = new Date(Date.now() - (seededCount - i) * 60_000).toISOString();
    harness.docs.set(
      `comments/${cid}`,
      firestoreRest.encodeDocumentFields({
        id: cid,
        authorUid: i % 2 === 0 ? 'other_uid' : studentUid,
        authorName: `طالب ${i}`,
        grade: 'تانية بكالوريا',
        rating: 5,
        content: `تعليق تجريبي رقم ${i}`,
        likesCount,
        status: 'approved',
        createdAt,
      })
    );
    if (i < 10) {
      harness.docs.set(
        `comments/${cid}/likes/${studentUid}`,
        firestoreRest.encodeDocumentFields({
          commentId: cid,
          userId: studentUid,
          createdAt,
        })
      );
    }
  }

  try {
    clearPublicReadCache();
    resetFirestoreQuotaCooldown();
    resetAnalyticsBuffersForTest();
    setAllowAdminCacheInMock(false);
    harness.resetCounters();

    const res = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/comments', {
        headers: { Authorization: `Bearer ${studentToken}` },
      }),
      env
    );
    assert.equal(res.status, 200);
    const json = (await res.json()) as {
      comments: Array<{ id: string; likesCount: number; hasLiked: boolean; createdAt: string }>;
    };

    // Zero dropped comments
    assert.equal(json.comments.length, seededCount);

    // Check sorting: likesCount desc, tie-broken by createdAt desc
    for (let i = 1; i < json.comments.length; i += 1) {
      const prev = json.comments[i - 1];
      const curr = json.comments[i];
      if (prev.likesCount === curr.likesCount) {
        assert.ok(Date.parse(prev.createdAt) >= Date.parse(curr.createdAt));
      } else {
        assert.ok(prev.likesCount > curr.likesCount);
      }
    }

    // Check exact liked set preserved
    const likedIds = json.comments.filter((c) => c.hasLiked).map((c) => c.id);
    assert.equal(likedIds.length, 10);
    for (let i = 0; i < 10; i += 1) {
      assert.ok(likedIds.includes(`c_test_${String(i).padStart(2, '0')}`));
    }

    // Check REST call efficiency: 1 runQuery on comments + 1 collectionGroup runQuery on likes, 0 per-comment like doc reads
    const stats = harness.getCounters();
    const commentQueries = stats.runQueries.filter((q) => q.colId === 'comments' && !q.allDescendants);
    const likesGroupQueries = stats.runQueries.filter((q) => q.colId === 'likes' && q.allDescendants);
    const individualLikeReads = stats.docReads.filter((p) => /comments\/[^/]+\/likes\//.test(p));

    assert.equal(commentQueries.length, 1, 'Expected 1 comments runQuery');
    assert.equal(likesGroupQueries.length, 1, 'Expected 1 collectionGroup likes runQuery instead of N+1 reads');
    assert.equal(individualLikeReads.length, 0, 'Must perform 0 per-comment individual like reads');

    // Toggle like on an unliked comment and ensure ordering/count updates cleanly
    const toggleTarget = json.comments.find((c) => c.id === 'c_test_15');
    assert.ok(toggleTarget);
    const prevLikes = toggleTarget.likesCount;

    const toggleRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/likes/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
        body: JSON.stringify({ itemKey: 'comment:c_test_15' }),
      }),
      env
    );
    assert.equal(toggleRes.status, 200);
    const toggleJson = (await toggleRes.json()) as { count: number; liked: boolean };
    assert.equal(toggleJson.liked, true);
    assert.equal(toggleJson.count, prevLikes + 1);

    // Re-fetch comments and confirm updated like state & sort order
    clearPublicReadCache();
    const afterRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/comments', {
        headers: { Authorization: `Bearer ${studentToken}` },
      }),
      env
    );
    const afterJson = (await afterRes.json()) as {
      comments: Array<{ id: string; likesCount: number; hasLiked: boolean }>;
    };
    const updatedTarget = afterJson.comments.find((c) => c.id === 'c_test_15');
    assert.equal(updatedTarget?.hasLiked, true);
    assert.equal(updatedTarget?.likesCount, prevLikes + 1);
  } finally {
    harness.restoreFetch();
  }
});

test('Phase 1B: Analytics deduplication + daily aggregation emits 0 per-event Firestore docs and flushes once to analytics_daily', async () => {
  const signer = await createTokenSigner();
  const harness = installInstrumentedFirestoreHarness(signer.pubJwk);
  const kv = createMemoryKv();
  const env: Env = {
    RATE_LIMIT_KV: kv,
    FIREBASE_DATABASE_ID: 'phase1b_test_db',
    SESSION_SECRET: 'phase1b-session-secret-0123456789abc',
    CREDENTIAL_ENCRYPTION_KEY: 'phase1b-encrypt-key-0123456789abcdef',
    NODE_ENV: 'production',
  };

  const nowSec = Math.floor(Date.now() / 1000);
  const ownerToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: 'owner_analytics_uid',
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
    harness.resetCounters();

    const visitorHeaders = {
      'Content-Type': 'application/json',
      'CF-Connecting-IP': '197.50.10.22',
      'User-Agent': 'CrovoPhase1BTest/1.0',
    };

    const events = [
      { eventType: 'page_view', path: '/', eventId: 'ev_pv_1' },
      // Duplicate eventId -> must deduplicate
      { eventType: 'page_view', path: '/', eventId: 'ev_pv_1' },
      // Same visitor & path within 30m window -> must deduplicate even without matching eventId
      { eventType: 'page_view', path: '/' },
      { eventType: 'library_open', grade: 'bac2', section: 'py', path: '/library' },
      // Duplicate library_open -> must deduplicate
      { eventType: 'library_open', grade: 'bac2', section: 'py', path: '/library' },
      { eventType: 'level_view', grade: 'bac2', section: 'py', chapterNum: 4 },
      { eventType: 'library_search', grade: 'bac2', section: 'py', query: 'dictionaries', resultsCount: 3 },
      { eventType: 'library_search', grade: 'bac2', section: 'py', query: 'recursion', resultsCount: 0 },
    ];

    const responses = [];
    let visitorToken = '';
    for (const ev of events) {
      const r = await handleApiRequest(
        new Request('https://crovo.pages.dev/api/analytics/event', {
          method: 'POST',
          headers: visitorToken ? { ...visitorHeaders, 'x-crovo-visitor': visitorToken } : visitorHeaders,
          body: JSON.stringify(ev),
        }),
        env
      );
      assert.equal(r.status, 202);
      const tok = r.headers.get('x-crovo-visitor-token');
      if (tok && !visitorToken) {
        visitorToken = tok;
      }
      responses.push(await r.json());
    }

    assert.equal(responses[0].deduplicated, undefined);
    assert.equal(responses[1].deduplicated, true);
    assert.equal(responses[2].deduplicated, true);
    assert.equal(responses[3].deduplicated, undefined);
    assert.equal(responses[4].deduplicated, true);

    // Crucial: zero Firestore reads or writes triggered by analytics events!
    const afterEventsStats = harness.getCounters();
    assert.equal(afterEventsStats.httpRequests, 0, 'Analytics tracking must issue 0 Firestore HTTP calls per hit');
    assert.equal(afterEventsStats.docCreates.length, 0, 'Must NOT create individual analytics_events docs');

    // Now open Admin Analytics (which triggers flush to analytics_daily/{dayKey})
    harness.resetCounters();
    const adminRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/analytics?range=30d', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env
    );
    assert.equal(adminRes.status, 200);
    const adminJson = (await adminRes.json()) as {
      dbStatus: string;
      visitors: { totalVisits: number; uniqueVisitors: number };
      library: {
        opens: number;
        searches: number;
        zeroResultSearches: number;
        topLevels: Array<{ grade: string; section: string; chapterNum: number; views: number }>;
        topSearchTerms: Array<{ query: string; count: number; zeroResults: number }>;
      };
    };

    assert.equal(adminJson.dbStatus, 'ok');
    assert.equal(adminJson.visitors.totalVisits, 1);
    assert.equal(adminJson.visitors.uniqueVisitors, 1);
    assert.equal(adminJson.library.opens, 1);
    assert.equal(adminJson.library.searches, 2);
    assert.equal(adminJson.library.zeroResultSearches, 1);
    assert.ok(
      adminJson.library.topLevels.some(
        (l) => l.grade === 'bac2' && l.section === 'py' && l.chapterNum === 4 && l.views === 1
      )
    );
    assert.ok(adminJson.library.topSearchTerms.some((t) => t.query === 'dictionaries' && t.count === 1));

    // Verify exactly 1 analytics_daily doc persisted via batch commit, and 0 analytics_events docs
    const dailyEntries = Array.from(harness.docs.entries()).filter(([k]) => k.startsWith('analytics_daily/'));
    const rawEventEntries = Array.from(harness.docs.entries()).filter(([k]) => k.startsWith('analytics_events/'));
    assert.equal(dailyEntries.length, 1, 'Expected single analytics_daily doc for today');
    assert.equal(rawEventEntries.length, 0, 'Expected 0 raw analytics_events docs');

    const flushCommits = harness.getCounters().commits.filter((c) => c.docPaths.some((p) => p.startsWith('analytics_daily/')));
    assert.equal(flushCommits.length, 1);

    // Refresh analytics a second time without new hits -> must NOT double count!
    const refreshRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/analytics?range=30d&refresh=1', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env
    );
    const refreshJson = (await refreshRes.json()) as {
      visitors: { totalVisits: number; uniqueVisitors: number };
      library: { opens: number; searches: number };
    };
    assert.equal(refreshJson.visitors.totalVisits, 1);
    assert.equal(refreshJson.visitors.uniqueVisitors, 1);
    assert.equal(refreshJson.library.opens, 1);
    assert.equal(refreshJson.library.searches, 2);
  } finally {
    harness.restoreFetch();
  }
});

test('Phase 1B: Admin shared cache eliminates redundant reads across overview -> analytics -> users, and activity uses filtered queries', async () => {
  const signer = await createTokenSigner();
  const harness = installInstrumentedFirestoreHarness(signer.pubJwk);
  const kv = createMemoryKv();
  const env: Env = {
    RATE_LIMIT_KV: kv,
    FIREBASE_DATABASE_ID: 'phase1b_test_db',
    SESSION_SECRET: 'phase1b-session-secret-0123456789abc',
    CREDENTIAL_ENCRYPTION_KEY: 'phase1b-encrypt-key-0123456789abcdef',
    NODE_ENV: 'production',
  };

  const nowSec = Math.floor(Date.now() / 1000);
  const ownerToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: 'owner_admin_uid',
    email: '3mars7bry@gmail.com',
    email_verified: true,
    name: 'Omar Owner',
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  const targetUid = 'student_activity_uid';
  const studentToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: targetUid,
    email: 'student.act@example.com',
    email_verified: true,
    name: 'طالب النشاط',
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  harness.docs.set(
    'site_config/public',
    firestoreRest.encodeDocumentFields({
      whatsappNumber: '994402062827',
      singleTermPrice: 49,
      fullPlatformPrice: 99,
      bundlePrice: 199,
    })
  );
  harness.docs.set(
    `users/${targetUid}`,
    firestoreRest.encodeDocumentFields({
      uid: targetUid,
      serialNumber: 'CRV-1025',
      name: 'طالب النشاط',
      email: 'student.act@example.com',
      grade: 'bac2',
      role: 'user',
      status: 'active',
      createdAt: new Date().toISOString(),
    })
  );
  harness.docs.set(
    'comments/c_act_1',
    firestoreRest.encodeDocumentFields({
      id: 'c_act_1',
      authorUid: targetUid,
      authorName: 'طالب النشاط',
      content: 'ممتاز جداً',
      rating: 5,
      status: 'approved',
      likesCount: 3,
      createdAt: new Date().toISOString(),
    })
  );
  harness.docs.set(
    'orders/ord_act_1',
    firestoreRest.encodeDocumentFields({
      id: 'ord_act_1',
      authorUid: targetUid,
      orderCode: 'CRV-881122',
      platformLabel: 'QUREO',
      finalPrice: 99,
      status: 'completed',
      createdAt: new Date().toISOString(),
    })
  );
  harness.docs.set(
    'polls/poll_extend_offer',
    firestoreRest.encodeDocumentFields({
      id: 'poll_extend_offer',
      question: 'هل نمد العرض؟',
      extendCount: 2,
      enoughCount: 1,
      createdAt: new Date().toISOString(),
    })
  );
  harness.docs.set(
    `polls/poll_extend_offer/votes/${targetUid}`,
    firestoreRest.encodeDocumentFields({
      choice: 'extend',
      createdAt: new Date().toISOString(),
    })
  );

  try {
    clearPublicReadCache();
    resetFirestoreQuotaCooldown();
    resetAnalyticsBuffersForTest();
    setAllowAdminCacheInMock(true);

    // Unauthorized request must fail closed with 0 Firestore collection scans
    harness.resetCounters();
    const anonOverview = await handleApiRequest(new Request('https://crovo.pages.dev/api/admin/overview'), env);
    assert.equal(anonOverview.status, 401);
    assert.equal(harness.getCounters().collectionScans.length, 0);

    const nonAdminOverview = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/overview', {
        headers: { Authorization: `Bearer ${studentToken}` },
      }),
      env
    );
    assert.equal(nonAdminOverview.status, 401);
    assert.equal(harness.getCounters().collectionScans.length, 0);

    // 1. Cold Admin Overview loads shared dataset + overview extras
    harness.resetCounters();
    const ovRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/overview', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env
    );
    assert.equal(ovRes.status, 200);
    const ovJson = (await ovRes.json()) as {
      dbStatus: string;
      orders: Array<{ id: string }>;
      analytics: { users: { totalRegistered: number; totalOrders: number } };
    };
    assert.equal(ovJson.dbStatus, 'ok');
    assert.equal(ovJson.analytics.users.totalRegistered, 1);
    assert.equal(ovJson.orders.length, 1);
    const coldOverviewReads = harness.getCounters().httpRequests;
    assert.ok(coldOverviewReads > 0);

    // 2. Switching to Admin Analytics immediately reuses shared_base cache -> 0 Firestore HTTP calls!
    harness.resetCounters();
    const anRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/analytics?range=30d', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env
    );
    assert.equal(anRes.status, 200);
    assert.equal(
      harness.getCounters().httpRequests,
      0,
      'Analytics tab after overview must execute 0 redundant Firestore calls'
    );

    // 3. Switching to Admin Users immediately reuses shared_base cache -> 0 Firestore HTTP calls!
    harness.resetCounters();
    const usRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/users?page=1&pageSize=25', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env
    );
    assert.equal(usRes.status, 200);
    const usJson = (await usRes.json()) as { totalMatching: number };
    assert.equal(usJson.totalMatching, 1);
    assert.equal(
      harness.getCounters().httpRequests,
      0,
      'Users tab after overview must execute 0 redundant Firestore calls'
    );

    // 3b. Manual ?refresh=1 forces fresh reads when admin requests it
    harness.resetCounters();
    const refreshUsersRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/users?page=1&pageSize=25&refresh=1', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env
    );
    assert.equal(refreshUsersRes.status, 200);
    assert.ok(harness.getCounters().httpRequests > 0, '?refresh=1 must bypass admin cache');

    // 3c. Admin settings mutation invalidates adminReadCache
    const mutRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({ offerText: 'تحديث اختبار الكاش' }),
      }),
      env
    );
    assert.equal(mutRes.status, 200);
    harness.resetCounters();
    const postMutAnalyticsRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/admin/analytics?range=30d', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env
    );
    assert.equal(postMutAnalyticsRes.status, 200);
    assert.ok(harness.getCounters().httpRequests > 0, 'Mutation must invalidate shared admin cache');

    // 4. Inspecting specific user activity uses filtered runQuery instead of full collection scans on comments/orders
    harness.resetCounters();
    const actRes = await handleApiRequest(
      new Request(`https://crovo.pages.dev/api/admin/users/${targetUid}/activity`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env
    );
    assert.equal(actRes.status, 200);
    const actJson = (await actRes.json()) as {
      reviews: Array<{ id: string }>;
      orders: Array<{ id: string }>;
      votes: Array<{ pollId: string; optionKey: string }>;
    };
    assert.equal(actJson.reviews.length, 1);
    assert.equal(actJson.orders.length, 1);
    assert.equal(actJson.votes.length, 1);
    assert.equal(actJson.votes[0].optionKey, 'extend');

    const actCounters = harness.getCounters();
    assert.equal(
      actCounters.collectionScans.includes('comments'),
      false,
      'User activity must NOT full-scan comments collection'
    );
    assert.equal(
      actCounters.collectionScans.includes('orders'),
      false,
      'User activity must NOT full-scan orders collection'
    );
    assert.ok(
      actCounters.runQueries.some(
        (q) => q.colId === 'comments' && q.filters.some((f) => f.fieldPath === 'authorUid' && f.value === targetUid)
      )
    );
    assert.ok(
      actCounters.runQueries.some(
        (q) => q.colId === 'orders' && q.filters.some((f) => f.fieldPath === 'authorUid' && f.value === targetUid)
      )
    );
  } finally {
    setAllowAdminCacheInMock(false);
    harness.restoreFetch();
  }
});

test('Phase 1B: FastStore enforces resource TTLs and disables background section prefetching', async () => {
  assert.equal(FAST_CACHE_TTLS.config, 15 * 60 * 1000);
  assert.equal(FAST_CACHE_TTLS.library, 60 * 60 * 1000);
  assert.equal(FAST_CACHE_TTLS.comments, 5 * 60 * 1000);
  assert.equal(isConfigFresh(), false);
  assert.equal(isLibraryFresh('bac1', 'js'), false);
  // Must resolve immediately with 0 network side effects
  await prefetchOtherLibrarySections('bac1', 'js');
});
