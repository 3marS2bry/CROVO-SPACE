import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as firestoreRest from '../functions/_lib/firestoreRest.ts';
import {
  clearPublicReadCache,
  flushPendingAnalyticsFromEnv,
  handleApiRequest,
  resetAnalyticsBuffersForTest,
  resetFirestoreQuotaCooldown,
} from '../functions/_lib/router.ts';
import { resetEmergencyConfigForTest } from '../functions/_lib/emergencyConfig.ts';
import type { Env, KVNamespace } from '../functions/_lib/types.ts';
import {
  buildDirectWhatsappUrl,
  buildTelegramChatUrl,
  DEFAULT_BACKUP_WHATSAPP_ENABLED,
  DEFAULT_BACKUP_WHATSAPP_NUMBER,
  DEFAULT_TELEGRAM_CHANNEL_URL,
  DEFAULT_TELEGRAM_CONTACT_URL,
  OFFICIAL_WHATSAPP_DIGITS,
  OFFICIAL_WHATSAPP_NUMBER,
  PAYMENT_WALLET_NUMBER,
  resolveActiveWhatsappDigits,
  resolveBackupWhatsappDigits,
  resolvePaymentWalletNumber,
  sanitizeWhatsappDigits,
} from '../src/config/contact.ts';
import { SINGLE_TERM_PRICE, FULL_PLATFORM_PRICE, BUNDLE_PLATFORMS_PRICE } from '../src/config/prices.ts';
import { buildSubscriptionMessageUrl, buildSubscriptionWhatsappUrl } from '../src/utils/orderDraft.ts';
import { getPublishedCurriculumStats } from '../src/utils/curriculumStats.ts';

function createTrackedKv(): KVNamespace & {
  store: Map<string, string>;
  putCalls: Array<{ key: string; expirationTtl?: number }>;
} {
  const store = new Map<string, string>();
  const putCalls: Array<{ key: string; expirationTtl?: number }> = [];
  return {
    store,
    putCalls,
    async get(key: string, options?: { type?: 'text' | 'json' }) {
      const val = store.get(key) ?? null;
      if (val === null) return null;
      if (options?.type === 'json') return JSON.parse(val);
      return val as never;
    },
    async put(key: string, value: string, options?: { expirationTtl?: number }) {
      store.set(key, value);
      putCalls.push({ key, expirationTtl: options?.expirationTtl });
    },
    async delete(key: string) {
      store.delete(key);
    },
  };
}

function createEmergencyAdapter() {
  const map = new Map<string, string>();
  return {
    map,
    async get(key: string) {
      return map.get(key) ?? null;
    },
    async put(key: string, value: string) {
      map.set(key, value);
    },
  };
}

async function createTokenSigner() {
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
  const kid = `merged-phase1-kid-${crypto.randomUUID().slice(0, 8)}`;
  pubJwk.kid = kid;
  pubJwk.use = 'sig';
  pubJwk.alg = 'RS256';

  const toB64Url = (bytes: Uint8Array) =>
    Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');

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

function installMergedHarness(
  pubJwk: JsonWebKey & { kid?: string },
  options?: {
    serviceAdminToken?: string;
    onBeforeCommit?: (docPaths: string[], attempt: number) => Response | null;
    onFirestoreRequest?: (method: string, tail: string) => Response | null;
  }
) {
  const docs = new Map<string, Record<string, firestoreRest.FirestoreRawValue>>();
  const updateTimes = new Map<string, string>();
  const cfg = firestoreRest.resolveFirestoreConfig({ FIREBASE_DATABASE_ID: 'merged_phase1_db' });
  const basePrefix = firestoreRest.getDocumentsBasePath(cfg);
  const originalFetch = globalThis.fetch;
  let commitCount = 0;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

    if (urlStr.includes('securetoken@system.gserviceaccount.com')) {
      return new Response(JSON.stringify({ keys: [pubJwk] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=300' },
      });
    }

    if (urlStr.includes('identitytoolkit.googleapis.com')) {
      return new Response(
        JSON.stringify({
          idToken: options?.serviceAdminToken || '',
          refreshToken: 'mock-admin-refresh-token',
          expiresIn: '3600',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (urlStr.includes('firestore.googleapis.com')) {
      const url = new URL(urlStr);
      const marker = `/v1/${basePrefix}`;
      const markerIdx = url.pathname.indexOf(marker);
      const tail = markerIdx >= 0 ? url.pathname.slice(markerIdx + marker.length) : '';
      const method = (init?.method || 'GET').toUpperCase();
      const nowIso = new Date().toISOString();

      const intercepted = options?.onFirestoreRequest?.(method, tail);
      if (intercepted) return intercepted;

      if (tail === ':commit' && method === 'POST') {
        commitCount += 1;
        const body = JSON.parse(String(init?.body || '{}')) as {
          writes?: Array<{
            delete?: string;
            update?: { name: string; fields?: Record<string, firestoreRest.FirestoreRawValue> };
            updateMask?: { fieldPaths?: string[] };
            updateTransforms?: Array<{ fieldPath: string; setToServerValue?: string }>;
            currentDocument?: { exists?: boolean; updateTime?: string };
          }>;
        };
        const touchedPaths = (body.writes || [])
          .map((w) => (w.update?.name || w.delete || '').replace(`${basePrefix}/`, ''))
          .filter(Boolean);

        const customCommitResp = options?.onBeforeCommit?.(touchedPaths, commitCount);
        if (customCommitResp) return customCommitResp;

        for (const w of body.writes || []) {
          if (w.delete) {
            const rel = w.delete.replace(`${basePrefix}/`, '');
            docs.delete(rel);
            updateTimes.delete(rel);
            continue;
          }
          if (w.update) {
            const rel = w.update.name.replace(`${basePrefix}/`, '');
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
            if (w.currentDocument?.updateTime && updateTimes.get(rel) !== w.currentDocument.updateTime) {
              return new Response(
                JSON.stringify({ error: { code: 409, status: 'ABORTED', message: 'updateTime precondition failed' } }),
                { status: 409 }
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
            updateTimes.set(rel, new Date(Date.now() + commitCount).toISOString());
          }
        }
        return new Response(JSON.stringify({ writeResults: [] }), { status: 200 });
      }

      if (tail.endsWith(':runQuery') && method === 'POST') {
        return new Response(JSON.stringify([]), { status: 200 });
      }

      const relPath = tail.replace(/^\/+/, '');
      if (method === 'GET') {
        if (docs.has(relPath)) {
          return new Response(
            JSON.stringify({
              name: `${basePrefix}/${relPath}`,
              fields: docs.get(relPath),
              createTime: nowIso,
              updateTime: updateTimes.get(relPath) || nowIso,
            }),
            { status: 200 }
          );
        }
        const prefix = relPath ? `${relPath}/` : '';
        const listDocs = Array.from(docs.entries())
          .filter(([k]) => k.startsWith(prefix) && !k.slice(prefix.length).includes('/'))
          .map(([k, fields]) => ({
            name: `${basePrefix}/${k}`,
            fields,
            createTime: nowIso,
            updateTime: updateTimes.get(k) || nowIso,
          }));
        if (listDocs.length > 0 || !relPath.includes('/')) {
          return new Response(JSON.stringify({ documents: listDocs }), { status: 200 });
        }
        return new Response(JSON.stringify({ error: { code: 404, status: 'NOT_FOUND' } }), { status: 404 });
      }

      if (method === 'PATCH') {
        const body = JSON.parse(String(init?.body || '{}')) as {
          fields?: Record<string, firestoreRest.FirestoreRawValue>;
        };
        const merged = { ...(docs.get(relPath) || {}), ...(body.fields || {}) };
        docs.set(relPath, merged);
        const nextUt = new Date(Date.now() + 1).toISOString();
        updateTimes.set(relPath, nextUt);
        return new Response(
          JSON.stringify({ name: `${basePrefix}/${relPath}`, fields: merged, createTime: nowIso, updateTime: nextUt }),
          { status: 200 }
        );
      }

      if (method === 'DELETE') {
        docs.delete(relPath);
        updateTimes.delete(relPath);
        return new Response(JSON.stringify({}), { status: 200 });
      }
    }

    return new Response(JSON.stringify({ error: 'unexpected fetch' }), { status: 500 });
  }) as typeof globalThis.fetch;

  return {
    docs,
    updateTimes,
    getCommitCount: () => commitCount,
    restore() {
      globalThis.fetch = originalFetch;
      clearPublicReadCache();
      resetAnalyticsBuffersForTest();
      resetFirestoreQuotaCooldown();
      resetEmergencyConfigForTest();
    },
  };
}

function makeEnv(kv: KVNamespace, extra?: Partial<Env>): Env {
  return {
    RATE_LIMIT_KV: kv,
    FIREBASE_DATABASE_ID: 'merged_phase1_db',
    FIREBASE_API_KEY: 'test-firebase-api-key',
    SESSION_SECRET: 'merged-phase1-session-secret-0123456789',
    CREDENTIAL_ENCRYPTION_KEY: 'merged-phase1-enc-key-0123456789abcdef',
    NODE_ENV: 'production',
    ...extra,
  };
}

test('Scenario 1 & 6: POST /api/analytics/flush (x-cron-secret + admin Bearer) flushes buffered telemetry WITHOUT opening /admin and sets 30-day KV TTL', async () => {
  const signer = await createTokenSigner();
  const nowSec = Math.floor(Date.now() / 1000);
  const adminToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: 'owner_cron_uid',
    email: '3mars7bry@gmail.com',
    email_verified: true,
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  const harness = installMergedHarness(signer.pubJwk, { serviceAdminToken: adminToken });
  const kv = createTrackedKv();
  const basePublicEnv = makeEnv(kv, {
    PUSH_CRON_SECRET: 'cron_secret_merged_1',
  });
  const env = makeEnv(kv, {
    PUSH_CRON_SECRET: 'cron_secret_merged_1',
    ADMIN_FIREBASE_EMAIL: '3mars7bry@gmail.com',
    ADMIN_FIREBASE_PASSWORD: 'admin-password',
  });

  try {
    // Public traffic logs events into KV buffer without opening /admin (without background race)
    const evRes = await handleApiRequest(
      new Request('https://crovo.space/api/analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType: 'page_view', path: '/' }),
      }),
      basePublicEnv
    );
    assert.equal(evRes.status, 202);

    // Check 95-day TTL on KV puts for abuf keys (supports 90d analytics window)
    const bucketPuts = kv.putCalls.filter((c) => c.key.startsWith('abuf:'));
    assert.ok(bucketPuts.length >= 2);
    assert.ok(bucketPuts.every((c) => c.expirationTtl === 95 * 86_400));

    // Unauthorized flush rejected
    const unauthFlush = await handleApiRequest(
      new Request('https://crovo.space/api/analytics/flush', { method: 'POST' }),
      env
    );
    assert.equal(unauthFlush.status, 401);

    // Cron secret flush succeeds without /admin ever opening
    const cronFlushRes = await handleApiRequest(
      new Request('https://crovo.space/api/analytics/flush', {
        method: 'POST',
        headers: { 'x-cron-secret': 'cron_secret_merged_1' },
      }),
      env
    );
    assert.equal(cronFlushRes.status, 200);
    const cronBody = (await cronFlushRes.json()) as { ok: boolean; committedVisits: number; flushedDays: number };
    assert.equal(cronBody.ok, true);
    assert.equal(cronBody.flushedDays, 1);
    assert.equal(cronBody.committedVisits, 1);

    // Verify daily document exists in Firestore
    const dailyDocs = Array.from(harness.docs.entries()).filter(([k]) => k.startsWith('analytics_daily/'));
    assert.equal(dailyDocs.length, 1);
    assert.equal(firestoreRest.decodeFirestoreValue(dailyDocs[0][1].visits), 1);

    // Next hit flushed directly by Admin Bearer token
    await handleApiRequest(
      new Request('https://crovo.space/api/analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType: 'library_open', path: '/lib' }),
      }),
      env
    );
    const adminFlushRes = await handleApiRequest(
      new Request('https://crovo.space/api/analytics/flush', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }),
      env
    );
    assert.equal(adminFlushRes.status, 200);
    const latestDailyEntry = Array.from(harness.docs.entries()).find(([k]) => k.startsWith('analytics_daily/'));
    assert.ok(latestDailyEntry);
    assert.equal(firestoreRest.decodeFirestoreValue(latestDailyEntry[1].libraryOpens), 1);
  } finally {
    harness.restore();
  }
});

test('Scenario 2: Background throttled flush via waitUntil on public traffic flushes to Firestore automatically', async () => {
  const signer = await createTokenSigner();
  const nowSec = Math.floor(Date.now() / 1000);
  const adminToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: 'owner_bg_uid',
    email: '3mars7bry@gmail.com',
    email_verified: true,
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  const harness = installMergedHarness(signer.pubJwk, { serviceAdminToken: adminToken });
  const kv = createTrackedKv();
  const env = makeEnv(kv, {
    ADMIN_FIREBASE_EMAIL: '3mars7bry@gmail.com',
    ADMIN_FIREBASE_PASSWORD: 'admin-password',
  });

  const backgroundPromises: Promise<unknown>[] = [];

  try {
    const res = await handleApiRequest(
      new Request('https://crovo.space/api/analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType: 'page_view', path: '/' }),
      }),
      env,
      { waitUntil: (p) => { backgroundPromises.push(p); } }
    );
    assert.equal(res.status, 202);
    assert.equal(backgroundPromises.length, 1);
    await Promise.all(backgroundPromises);

    const dailyDocs = Array.from(harness.docs.entries()).filter(([k]) => k.startsWith('analytics_daily/'));
    assert.equal(dailyDocs.length, 1);
    assert.equal(firestoreRest.decodeFirestoreValue(dailyDocs[0][1].visits), 1);
  } finally {
    harness.restore();
  }
});

test('Scenario 3: Concurrent & repeated flushes are single-flight idempotent with zero double counting', async () => {
  const signer = await createTokenSigner();
  const nowSec = Math.floor(Date.now() / 1000);
  const adminToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: 'owner_conc_uid',
    email: '3mars7bry@gmail.com',
    email_verified: true,
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  const harness = installMergedHarness(signer.pubJwk, { serviceAdminToken: adminToken });
  const kv = createTrackedKv();
  const env = makeEnv(kv);

  try {
    for (let i = 0; i < 3; i++) {
      await handleApiRequest(
        new Request('https://crovo.space/api/analytics/event', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-visitor-token': `v_conc_${i}`,
          },
          body: JSON.stringify({ eventType: 'page_view', path: `/p${i}` }),
        }),
        env
      );
    }

    const [r1, r2, r3] = await Promise.all([
      flushPendingAnalyticsFromEnv(env, { idToken: adminToken }),
      flushPendingAnalyticsFromEnv(env, { idToken: adminToken }),
      flushPendingAnalyticsFromEnv(env, { idToken: adminToken }),
    ]);

    assert.equal(r1.committedVisits, 3);
    assert.equal(r2.committedVisits, 3);
    assert.equal(r3.committedVisits, 3);
    // Single commit even though 3 parallel flushes ran
    assert.equal(harness.getCommitCount(), 1);

    const repeat = await flushPendingAnalyticsFromEnv(env, { idToken: adminToken });
    assert.equal(repeat.committedVisits, 0);
    assert.equal(harness.getCommitCount(), 1);

    const dailyDocs = Array.from(harness.docs.entries()).filter(([k]) => k.startsWith('analytics_daily/'));
    assert.equal(firestoreRest.decodeFirestoreValue(dailyDocs[0][1].visits), 3);
  } finally {
    harness.restore();
  }
});

test('Scenario 4: Optimistic updateTime conflict (409 ABORTED) retries and sums deltas accurately', async () => {
  const signer = await createTokenSigner();
  const nowSec = Math.floor(Date.now() / 1000);
  const adminToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: 'owner_retry_uid',
    email: '3mars7bry@gmail.com',
    email_verified: true,
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  // Compute Cairo day key using same logic
  const dayKey = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  let injectedConflict = false;
  const harness = installMergedHarness(signer.pubJwk, {
    onBeforeCommit: () => {
      if (!injectedConflict) {
        injectedConflict = true;
        // Concurrent worker incremented visits from 10 -> 15 right before our commit
        harness.docs.set(
          `analytics_daily/${dayKey}`,
          firestoreRest.encodeDocumentFields({
            id: dayKey,
            visits: 15,
            uniqueVisitors: 5,
            libraryOpens: 2,
            searches: 1,
          })
        );
        harness.updateTimes.set(`analytics_daily/${dayKey}`, '2026-12-03T10:00:00.999Z');
        return new Response(
          JSON.stringify({ error: { code: 409, status: 'ABORTED', message: 'Concurrent modification' } }),
          { status: 409 }
        );
      }
      return null;
    },
  });

  harness.docs.set(
    `analytics_daily/${dayKey}`,
    firestoreRest.encodeDocumentFields({
      id: dayKey,
      visits: 10,
      uniqueVisitors: 4,
      libraryOpens: 2,
      searches: 1,
    })
  );
  harness.updateTimes.set(`analytics_daily/${dayKey}`, '2026-12-03T10:00:00.000Z');

  const kv = createTrackedKv();
  const env = makeEnv(kv);

  try {
    await handleApiRequest(
      new Request('https://crovo.space/api/analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType: 'page_view', path: '/retry' }),
      }),
      env
    );

    const flushRes = await flushPendingAnalyticsFromEnv(env, { idToken: adminToken });
    assert.equal(flushRes.ok, true);
    assert.equal(flushRes.conflictRetries, 1);
    assert.equal(flushRes.committedVisits, 1);
    // Remote 15 + our buffered 1 = 16 (zero lost updates from concurrent writer!)
    assert.equal(firestoreRest.decodeFirestoreValue(harness.docs.get(`analytics_daily/${dayKey}`)?.visits), 16);
  } finally {
    harness.restore();
  }
});

test('Scenario 5: Quota 429 outage preserves buffered telemetry intact and flushes accurately after recovery', async () => {
  const signer = await createTokenSigner();
  const nowSec = Math.floor(Date.now() / 1000);
  const adminToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: 'owner_quota_uid',
    email: '3mars7bry@gmail.com',
    email_verified: true,
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  let quotaDown = true;
  const harness = installMergedHarness(signer.pubJwk, {
    onFirestoreRequest: () => {
      if (quotaDown) {
        return new Response(
          JSON.stringify({ error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: 'Quota exceeded' } }),
          { status: 429 }
        );
      }
      return null;
    },
  });

  const kv = createTrackedKv();
  const env = makeEnv(kv);

  try {
    // Record 2 visits while DB is healthy or buffering to KV (doesn't touch Firestore!)
    await handleApiRequest(
      new Request('https://crovo.space/api/analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-visitor-token': 'q_v1' },
        body: JSON.stringify({ eventType: 'page_view', path: '/' }),
      }),
      env
    );
    await handleApiRequest(
      new Request('https://crovo.space/api/analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-visitor-token': 'q_v2' },
        body: JSON.stringify({ eventType: 'page_view', path: '/' }),
      }),
      env
    );

    const failedFlush = await flushPendingAnalyticsFromEnv(env, { idToken: adminToken });
    assert.equal(failedFlush.ok, false);
    assert.equal(failedFlush.skippedQuota, true);
    assert.equal(failedFlush.pendingDaysRemaining, 1);

    // Recover Firestore
    quotaDown = false;
    resetFirestoreQuotaCooldown();

    const recoveredFlush = await flushPendingAnalyticsFromEnv(env, { idToken: adminToken });
    assert.equal(recoveredFlush.ok, true);
    assert.equal(recoveredFlush.committedVisits, 2);
    assert.equal(recoveredFlush.pendingDaysRemaining, 0);

    const dailyDocs = Array.from(harness.docs.entries()).filter(([k]) => k.startsWith('analytics_daily/'));
    assert.equal(firestoreRest.decodeFirestoreValue(dailyDocs[0][1].visits), 2);
  } finally {
    harness.restore();
  }
});

test('Scenario 7 & 8: Canonical contact defaults & legacy WhatsApp rejection across config module + /api/config + /api/bootstrap', async () => {
  assert.equal(OFFICIAL_WHATSAPP_NUMBER, '+994402062827');
  assert.equal(OFFICIAL_WHATSAPP_DIGITS, '994402062827');
  assert.equal(PAYMENT_WALLET_NUMBER, '01550324450');
  assert.equal(DEFAULT_BACKUP_WHATSAPP_ENABLED, false);
  assert.equal(DEFAULT_BACKUP_WHATSAPP_NUMBER, '');
  assert.equal(DEFAULT_TELEGRAM_CHANNEL_URL, 'https://t.me/CrovoSpace');
  assert.equal(DEFAULT_TELEGRAM_CONTACT_URL, 'https://t.me/omarsaabry');

  // Legacy numbers strictly rejected from WhatsApp destination resolution
  assert.equal(sanitizeWhatsappDigits('01550324450'), '994402062827');
  assert.equal(sanitizeWhatsappDigits('201550324450'), '994402062827');
  assert.equal(sanitizeWhatsappDigits('201000000000'), '994402062827');

  const signer = await createTokenSigner();
  const harness = installMergedHarness(signer.pubJwk);
  const kv = createTrackedKv();
  const env = makeEnv(kv);

  // Seed legacy Firestore document with old conflicting wallet/placeholder WhatsApp numbers
  harness.docs.set(
    'site_config/public',
    firestoreRest.encodeDocumentFields({
      whatsappNumber: '201550324450',
      adminWhatsappDisplay: '201000000000',
      singleTermPrice: SINGLE_TERM_PRICE,
      fullPlatformPrice: FULL_PLATFORM_PRICE,
      bundlePrice: BUNDLE_PLATFORMS_PRICE,
    })
  );

  try {
    const cfgRes = await handleApiRequest(new Request('https://crovo.space/api/config'), env);
    assert.equal(cfgRes.status, 200);
    const cfg = (await cfgRes.json()) as Record<string, unknown>;
    assert.equal(cfg.adminWhatsappDisplay, '994402062827');
    assert.equal(cfg.paymentWalletNumber, '01550324450');
    assert.equal(cfg.backupWhatsappEnabled, false);
    assert.equal(cfg.backupWhatsappNumber, '');
    assert.equal(cfg.telegramChannelUrl, 'https://t.me/CrovoSpace');
    assert.equal(cfg.telegramContactUrl, 'https://t.me/omarsaabry');

    clearPublicReadCache();
    const bootRes = await handleApiRequest(
      new Request('https://crovo.space/api/bootstrap?grade=bac1&section=js'),
      env
    );
    assert.equal(bootRes.status, 200);
    const boot = (await bootRes.json()) as { config: Record<string, unknown> };
    assert.equal(boot.config.adminWhatsappDisplay, '994402062827');
    assert.equal(boot.config.paymentWalletNumber, '01550324450');
    assert.equal(boot.config.telegramChannelUrl, 'https://t.me/CrovoSpace');
    assert.equal(boot.config.telegramContactUrl, 'https://t.me/omarsaabry');
  } finally {
    harness.restore();
  }
});

test('Scenario 9 & 10: Admin PUT /api/admin/settings updates contact/wallet/Telegram normally AND during Firestore 429/503 outage via emergency fallback', async () => {
  const signer = await createTokenSigner();
  const nowSec = Math.floor(Date.now() / 1000);
  const adminToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: 'owner_settings_uid',
    email: '3mars7bry@gmail.com',
    email_verified: true,
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  let firestoreOutage = false;
  const harness = installMergedHarness(signer.pubJwk, {
    onFirestoreRequest: () => {
      if (firestoreOutage) {
        return new Response(
          JSON.stringify({ error: { code: 503, status: 'UNAVAILABLE', message: 'Backend down' } }),
          { status: 503 }
        );
      }
      return null;
    },
  });

  const kv = createTrackedKv();
  const emergencyStore = createEmergencyAdapter();
  const env = makeEnv(kv) as Env & { EMERGENCY_STORE: ReturnType<typeof createEmergencyAdapter> };
  env.EMERGENCY_STORE = emergencyStore;

  try {
    // 1. Normal healthy update (attempting wallet as WhatsApp is sanitized; backup WhatsApp & Telegram accepted)
    const putHealthy = await handleApiRequest(
      new Request('https://crovo.space/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          adminWhatsappDisplay: '+994402062827',
          paymentWalletNumber: '01550324450',
          backupWhatsappEnabled: true,
          backupWhatsappNumber: '01099887766',
          telegramChannelUrl: 'https://t.me/CrovoUpdates',
          telegramContactUrl: 'https://t.me/CrovoSupport',
        }),
      }),
      env
    );
    assert.equal(putHealthy.status, 200);
    const putHealthyJson = (await putHealthy.json()) as {
      ok: boolean;
      config: Record<string, unknown>;
    };
    assert.equal(putHealthyJson.ok, true);
    assert.equal(putHealthyJson.config.adminWhatsappDisplay, '994402062827');
    assert.equal(putHealthyJson.config.backupWhatsappEnabled, true);
    assert.equal(putHealthyJson.config.backupWhatsappNumber, '201099887766');
    assert.equal(putHealthyJson.config.telegramChannelUrl, 'https://t.me/CrovoUpdates');
    assert.equal(putHealthyJson.config.telegramContactUrl, 'https://t.me/CrovoSupport');

    // 2. Simulate Firestore 503 outage & verify emergency fallback persistence in /api/config + /api/bootstrap
    firestoreOutage = true;
    const putOutage = await handleApiRequest(
      new Request('https://crovo.space/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          adminWhatsappDisplay: '+994501112233',
          paymentWalletNumber: '01223344556',
          backupWhatsappEnabled: true,
          backupWhatsappNumber: '994557778899',
          telegramChannelUrl: 'https://t.me/CrovoEmergency',
          telegramContactUrl: 'https://t.me/OmarEmergency',
        }),
      }),
      env
    );
    assert.equal(putOutage.status, 200);
    const putOutageJson = (await putOutage.json()) as {
      ok: boolean;
      savedViaEmergencyFallback?: boolean;
      config: Record<string, unknown>;
    };
    assert.equal(putOutageJson.ok, true);
    assert.equal(putOutageJson.savedViaEmergencyFallback, true);
    assert.equal(putOutageJson.config.adminWhatsappDisplay, '994501112233');
    assert.equal(putOutageJson.config.paymentWalletNumber, '01223344556');
    assert.equal(putOutageJson.config.telegramChannelUrl, 'https://t.me/CrovoEmergency');

    // Public endpoints serve the emergency override immediately during outage
    clearPublicReadCache();
    const cfgOutage = (await (
      await handleApiRequest(new Request('https://crovo.space/api/config'), env)
    ).json()) as Record<string, unknown>;
    assert.equal(cfgOutage.adminWhatsappDisplay, '994501112233');
    assert.equal(cfgOutage.paymentWalletNumber, '01223344556');
    assert.equal(cfgOutage.backupWhatsappEnabled, true);
    assert.equal(cfgOutage.backupWhatsappNumber, '994557778899');
    assert.equal(cfgOutage.telegramChannelUrl, 'https://t.me/CrovoEmergency');
    assert.equal(cfgOutage.telegramContactUrl, 'https://t.me/OmarEmergency');

    clearPublicReadCache();
    const bootOutage = (await (
      await handleApiRequest(new Request('https://crovo.space/api/bootstrap?grade=bac1&section=js'), env)
    ).json()) as { config: Record<string, unknown> };
    assert.equal(bootOutage.config.adminWhatsappDisplay, '994501112233');
    assert.equal(bootOutage.config.telegramContactUrl, 'https://t.me/OmarEmergency');
  } finally {
    harness.restore();
  }
});

test('Scenario 11: Dynamic curriculum stats + zero hardcoded 600+/201550324450 in UI + optimized image & WOFF2 font assets', () => {
  const stats = getPublishedCurriculumStats();
  assert.equal(stats.totalChapters, 87);
  assert.equal(stats.totalQuestions, 603);
  assert.equal(stats.bac1JavaChapters, 42);
  assert.equal(stats.bac2JavaChapters, 54);
  assert.equal(stats.bac2PythonChapters, 25);
  assert.equal(stats.bac2FinancialChapters, 8);
  assert.equal(stats.questionsLabel, '603 سؤال');
  assert.equal(stats.chaptersLabel, '87 فصل');

  const root = process.cwd();
  const avifSize = fs.statSync(path.join(root, 'public/media/crovo-pixel-art.avif')).size;
  const webpSize = fs.statSync(path.join(root, 'public/media/crovo-pixel-art.webp')).size;
  const pngSize = fs.statSync(path.join(root, 'public/media/crovo-pixel-art.png')).size;
  const woff2Size = fs.statSync(path.join(root, 'public/fonts/ios15-bold.woff2')).size;
  const ttfSize = fs.statSync(path.join(root, 'public/fonts/ios15-bold.ttf')).size;

  assert.ok(avifSize > 10_000 && avifSize < pngSize * 0.15);
  assert.ok(webpSize > 10_000 && webpSize < pngSize * 0.2);
  assert.ok(woff2Size > 20_000 && woff2Size < ttfSize * 0.2);

  const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('/fonts/ios15-bold.woff2'));
  assert.ok(indexHtml.includes('https://wa.me/994402062827'));
  assert.equal(indexHtml.includes('201550324450'), false);

  const heroTsx = fs.readFileSync(path.join(root, 'src/components/HeroSection.tsx'), 'utf8');
  assert.ok(heroTsx.includes('<picture>'));
  assert.ok(heroTsx.includes('crovo-pixel-art.avif'));
  assert.ok(heroTsx.includes('crovo-pixel-art.webp'));
  assert.ok(!heroTsx.includes('600+'));
  assert.ok(!heroTsx.includes('201550324450'));

  const modalTsx = fs.readFileSync(path.join(root, 'src/components/SubscriptionModal.tsx'), 'utf8');
  assert.ok(!modalTsx.includes('201550324450'));
  assert.ok(modalTsx.includes('resolvePaymentWalletNumber'));
});

test('Scenario 12: Order message URLs never leak platformPassword, isolate wallet 01550324450, and honor custom Telegram contact URL', () => {
  const walletSafeUrl = buildSubscriptionWhatsappUrl({
    whatsappNumber: PAYMENT_WALLET_NUMBER,
    orderCode: 'CRV-M1-01',
    fullName: 'طالب تجريبي',
    grade: 'bac2',
    platformLabel: 'QUREO',
    platformUsername: 'student@qureo.jp',
    platformPassword: 'SuperSecretPassword!42',
    oldPrice: 99,
    finalPrice: 99,
    offerApplied: false,
    paymentMethod: 'فودافون كاش',
  });
  assert.ok(walletSafeUrl.startsWith('https://wa.me/994402062827?text='));
  assert.equal(decodeURIComponent(walletSafeUrl).includes('SuperSecretPassword!42'), false);

  const tgUrl = buildSubscriptionMessageUrl({
    channel: 'telegram',
    whatsappNumber: OFFICIAL_WHATSAPP_DIGITS,
    telegramContactUrl: 'https://t.me/omarsaabry',
    orderCode: 'CRV-M1-02',
    fullName: 'طالب تليجرام',
    grade: 'bac1',
    platformLabel: 'QUREO',
    platformUsername: 'tg_student',
    platformPassword: 'HiddenTgPassword!77',
    oldPrice: 99,
    finalPrice: 99,
    offerApplied: false,
    paymentMethod: 'محفظة إلكترونية (كاش)',
  });
  assert.ok(tgUrl.startsWith('https://t.me/omarsaabry?text='));
  assert.equal(decodeURIComponent(tgUrl).includes('HiddenTgPassword!77'), false);

  // Resolvers isolate wallet vs WhatsApp and optional backup cleanly
  const defaultCfg = {};
  assert.equal(resolveActiveWhatsappDigits(defaultCfg), '994402062827');
  assert.equal(resolvePaymentWalletNumber(defaultCfg), '01550324450');
  assert.equal(resolveBackupWhatsappDigits(defaultCfg), '');
  assert.equal(buildDirectWhatsappUrl('201550324450'), 'https://wa.me/994402062827');
  assert.equal(buildTelegramChatUrl('https://t.me/omarsaabry'), 'https://t.me/omarsaabry');
});
