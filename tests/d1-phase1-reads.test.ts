import test from 'node:test';
import assert from 'node:assert/strict';
import * as firestoreRest from '../functions/_lib/firestoreRest.ts';
import {
  clearPublicReadCache,
  getPhase1ReadDiagnosticsForTest,
  handleApiRequest,
  resetAnalyticsBuffersForTest,
  resetFirestoreQuotaCooldown,
  resetPhase1ReadDiagnosticsForTest,
  setAllowAdminCacheInMock,
  setAllowQuotaCooldownInMock,
} from '../functions/_lib/router.ts';
import {
  getD1TelemetrySnapshot,
  resetD1TelemetryForTest,
  upsertBookD1,
  upsertNewsD1,
  upsertPollD1,
  castPollVoteD1,
  saveSiteConfigRawD1,
  type D1BookRecord,
  type D1NewsRecord,
  type D1PollRecord,
} from '../functions/_lib/d1Repo.ts';
import { createMemoryD1Database, type NodeD1Adapter } from '../server-d1.ts';
import type {
  D1Database,
  D1PreparedStatement,
  D1Result,
  Env,
  KVNamespace,
} from '../functions/_lib/types.ts';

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

interface SpyD1Tracker {
  db: D1Database;
  raw: NodeD1Adapter;
  executedSql: string[];
  writeSql: string[];
  totalRowsWritten: number;
  resetTracking(): void;
  close(): void;
}

async function createCleanSpyMemoryD1(): Promise<SpyD1Tracker> {
  const raw = createMemoryD1Database();
  // Remove any seed rows from 0001_initial_crovo_schema.sql so D1 starts completely empty
  // just like production migrations/0001_schema_only.sql.
  await raw.exec('DELETE FROM news; DELETE FROM books; DELETE FROM polls; DELETE FROM site_config;');

  const executedSql: string[] = [];
  const writeSql: string[] = [];
  let totalRowsWritten = 0;

  const isWriteSql = (sql: string) =>
    /^\s*(INSERT|UPDATE|DELETE|REPLACE|CREATE|ALTER|DROP|BEGIN|COMMIT)\b/i.test(sql);

  const wrapStmt = (stmt: D1PreparedStatement, sql: string): D1PreparedStatement => ({
    bind(...values: unknown[]) {
      return wrapStmt(stmt.bind(...values), sql);
    },
    async first<T = unknown>(colName?: string): Promise<T | null> {
      executedSql.push(sql);
      if (isWriteSql(sql)) writeSql.push(sql);
      return stmt.first<T>(colName);
    },
    async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
      executedSql.push(sql);
      if (isWriteSql(sql)) writeSql.push(sql);
      const res = await stmt.all<T>();
      totalRowsWritten += Math.max(0, Number(res.meta?.rows_written || 0));
      return res;
    },
    async run<T = Record<string, unknown>>(): Promise<D1Result<T>> {
      executedSql.push(sql);
      if (isWriteSql(sql)) writeSql.push(sql);
      const res = await stmt.run<T>();
      totalRowsWritten += Math.max(0, Number(res.meta?.rows_written || 0));
      return res;
    },
    async raw<T = unknown[]>(options?: { columnNames?: boolean }): Promise<T[]> {
      executedSql.push(sql);
      if (isWriteSql(sql)) writeSql.push(sql);
      return stmt.raw<T>(options);
    },
  });

  const db: D1Database = {
    prepare(query: string) {
      return wrapStmt(raw.prepare(query), query);
    },
    async batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      writeSql.push('BATCH');
      const res = await raw.batch<T>(statements);
      for (const r of res) {
        totalRowsWritten += Math.max(0, Number(r.meta?.rows_written || 0));
      }
      return res;
    },
    async exec(query: string) {
      executedSql.push(query);
      if (isWriteSql(query)) writeSql.push(query);
      return raw.exec(query);
    },
    async dump() {
      return raw.dump ? raw.dump() : new ArrayBuffer(0);
    },
  };

  return {
    db,
    raw,
    executedSql,
    writeSql,
    get totalRowsWritten() {
      return totalRowsWritten;
    },
    resetTracking() {
      executedSql.length = 0;
      writeSql.length = 0;
      totalRowsWritten = 0;
      resetD1TelemetryForTest();
    },
    close() {
      raw.close();
    },
  };
}

function createFailingD1Database(errorMessage = 'D1_CONNECTION_ERROR'): D1Database {
  const throwErr = async () => {
    throw new Error(errorMessage);
  };
  const failingStmt: D1PreparedStatement = {
    bind() {
      return failingStmt;
    },
    first: throwErr as D1PreparedStatement['first'],
    all: throwErr as D1PreparedStatement['all'],
    run: throwErr as D1PreparedStatement['run'],
    raw: throwErr as D1PreparedStatement['raw'],
  };
  return {
    prepare() {
      return failingStmt;
    },
    batch: throwErr as D1Database['batch'],
    exec: throwErr as D1Database['exec'],
    dump: throwErr as D1Database['dump'],
  };
}

interface FirestoreCallLog {
  method: string;
  tail: string;
  isMutation: boolean;
}

function installFirestoreSpyHarness(
  pubJwk: JsonWebKey & { kid?: string },
  dbId: string
) {
  const docs = new Map<string, Record<string, firestoreRest.FirestoreRawValue>>();
  const cfg = firestoreRest.resolveFirestoreConfig({ FIREBASE_DATABASE_ID: dbId });
  const basePrefix = firestoreRest.getDocumentsBasePath(cfg);
  const originalFetch = globalThis.fetch;
  const calls: FirestoreCallLog[] = [];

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
      const isRunQuery = tail.endsWith(':runQuery') && method === 'POST';
      const isMutation = !isRunQuery && method !== 'GET';
      calls.push({ method, tail, isMutation });

      if (tail === ':commit' && method === 'POST') {
        const body = JSON.parse(String(init?.body || '{}')) as {
          writes?: Array<{
            update?: { name: string; fields?: Record<string, firestoreRest.FirestoreRawValue> };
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

      if (isRunQuery) {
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
        const rows: Array<{
          document: {
            name: string;
            fields: Record<string, firestoreRest.FirestoreRawValue>;
            createTime: string;
            updateTime: string;
          };
        }> = [];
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
              const payload = JSON.parse(atob(payloadB64)) as {
                sub?: string;
                email?: string;
                email_verified?: boolean;
              };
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
              JSON.stringify({
                error: { code: 403, message: 'Missing or insufficient permissions.', status: 'PERMISSION_DENIED' },
              }),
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
    calls,
    setDocData(path: string, data: Record<string, unknown>) {
      const encoded: Record<string, firestoreRest.FirestoreRawValue> = {};
      for (const [k, v] of Object.entries(data)) {
        if (v !== undefined) {
          encoded[k] = firestoreRest.encodeFirestoreValue(v);
        }
      }
      docs.set(path, encoded);
    },
    resetCalls() {
      calls.length = 0;
    },
    restoreFetch() {
      globalThis.fetch = originalFetch;
    },
  };
}

async function createTokenSigner() {
  const kid = `d1-p1-kid-${Math.random().toString(36).slice(2, 10)}`;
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

function buildSampleFixtureData() {
  const samplePdfBytes = '%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF';
  const samplePdfB64 = btoa(samplePdfBytes);
  const sampleDataPdfUrl = `data:application/pdf;base64,${samplePdfB64}`;
  const futureIso = new Date(Date.now() + 72 * 3600_000).toISOString();
  const pastIso = new Date(Date.now() - 72 * 3600_000).toISOString();

  const siteConfig: Record<string, unknown> = {
    qureoOldPrice: 250,
    qureoOfferPrice: 89,
    finOldPrice: 260,
    finOfferPrice: 95,
    bundleOldPrice: 450,
    bundleOfferPrice: 175,
    offerDurationHours: 48,
    offerEndsAt: futureIso,
    afterOfferMode: 'extended_offer',
    ordersEnabled: true,
    pollClosed: false,
    competitionMode: false,
    whatsappNumber: '201020252778',
    adminWhatsappDisplay: '201020252778',
    paymentWalletNumber: '01020252778',
    offerText: 'خصم تجريبي موحد',
    notificationsEnabled: true,
    notificationsIntervalDays: 7,
    trackingStartedAt: '2026-01-01T00:00:00.000Z',
  };

  const newsItems: D1NewsRecord[] = [
    {
      id: 'news_regular_new',
      title: 'خبر عادي أحدث',
      content: 'محتوى الخبر العادي الأحدث.',
      color: 'sky',
      size: 'sm',
      isUrgent: false,
      displaySeconds: 0,
      startsAt: null,
      endsAt: null,
      isActive: true,
      createdBy: 'admin_1',
      updatedBy: 'admin_1',
      createdAt: '2026-04-10T12:00:00.000Z',
      updatedAt: '2026-04-10T12:00:00.000Z',
    },
    {
      id: 'news_urgent_older',
      title: 'خبر عاجل مهم',
      content: 'يجب أن يظهر أولاً رغم تاريخه الأقدم.',
      color: 'rose',
      size: 'lg',
      isUrgent: true,
      displaySeconds: 15,
      startsAt: pastIso,
      endsAt: futureIso,
      isActive: true,
      createdBy: 'admin_1',
      updatedBy: 'admin_1',
      createdAt: '2026-04-08T10:00:00.000Z',
      updatedAt: '2026-04-08T10:00:00.000Z',
    },
    {
      id: 'news_expired',
      title: 'خبر منتهي الصلاحية',
      content: 'لا يجب أن يظهر في القائمة العامة.',
      color: 'amber',
      size: 'md',
      isUrgent: true,
      displaySeconds: 10,
      startsAt: pastIso,
      endsAt: new Date(Date.now() - 3600_000).toISOString(),
      isActive: true,
      createdBy: 'admin_1',
      updatedBy: 'admin_1',
      createdAt: '2026-04-11T12:00:00.000Z',
      updatedAt: '2026-04-11T12:00:00.000Z',
    },
    {
      id: 'news_inactive',
      title: 'خبر معطل',
      content: 'معطل لا يظهر للطلاب.',
      color: 'indigo',
      size: 'md',
      isUrgent: false,
      displaySeconds: 0,
      startsAt: null,
      endsAt: null,
      isActive: false,
      createdBy: 'admin_1',
      updatedBy: 'admin_1',
      createdAt: '2026-04-12T12:00:00.000Z',
      updatedAt: '2026-04-12T12:00:00.000Z',
    },
  ];

  const books: D1BookRecord[] = [
    {
      id: 'book_uploaded_2',
      title: 'مذكرة البرمجة المتقدمة',
      description: 'ملف PDF مرفوع محلياً.',
      grade: 'bac2',
      subject: 'py',
      category: 'مذكرات',
      coverUrl: '',
      coverR2Key: '',
      pdfUrl: sampleDataPdfUrl,
      pdfR2Key: '',
      fileSize: '42 KB',
      downloadsCount: 7,
      isPublished: true,
      sortOrder: 2,
      createdBy: 'admin_1',
      updatedBy: 'admin_1',
      createdAt: '2026-04-05T10:00:00.000Z',
      updatedAt: '2026-04-05T10:00:00.000Z',
    },
    {
      id: 'book_external_1',
      title: 'دليل البداية السريعة',
      description: 'كتاب خارجي ذو ترتيب أول.',
      grade: 'bac1',
      subject: 'js',
      category: 'شروحات',
      coverUrl: 'https://example.com/cover1.webp',
      coverR2Key: '',
      pdfUrl: 'https://example.com/guide-1.pdf',
      pdfR2Key: '',
      fileSize: '1.2 MB',
      downloadsCount: 14,
      isPublished: true,
      sortOrder: 1,
      createdBy: 'admin_1',
      updatedBy: 'admin_1',
      createdAt: '2026-04-04T10:00:00.000Z',
      updatedAt: '2026-04-04T10:00:00.000Z',
    },
    {
      id: 'book_draft_hidden',
      title: 'مسودة داخلية غير منشورة',
      description: 'مخفية عن العامة.',
      grade: 'all',
      subject: 'general',
      category: '',
      coverUrl: '',
      coverR2Key: '',
      pdfUrl: sampleDataPdfUrl,
      pdfR2Key: '',
      fileSize: '15 KB',
      downloadsCount: 0,
      isPublished: false,
      sortOrder: 0,
      createdBy: 'admin_1',
      updatedBy: 'admin_1',
      createdAt: '2026-04-09T10:00:00.000Z',
      updatedAt: '2026-04-09T10:00:00.000Z',
    },
  ];

  const polls: D1PollRecord[] = [
    {
      id: 'poll_older_v1',
      question: 'استفتاء قديم',
      isOpen: true,
      allowMessage: false,
      startsAt: null,
      endsAt: null,
      totalVotes: 3,
      options: [
        { key: 'extend', label: 'نعم', count: 2 },
        { key: 'enough', label: 'لا', count: 1 },
      ],
      createdBy: 'admin_1',
      updatedBy: 'admin_1',
      createdAt: '2026-03-01T10:00:00.000Z',
      updatedAt: '2026-03-01T10:00:00.000Z',
    },
    {
      id: 'poll_latest_v2',
      question: 'هل نمدد فترة العرض أسبوعاً إضافياً؟',
      isOpen: true,
      allowMessage: true,
      startsAt: pastIso,
      endsAt: futureIso,
      totalVotes: 10,
      options: [
        { key: 'extend', label: 'أيوة، مدهولنا شوية كمان 🙏', count: 7 },
        { key: 'enough', label: 'لا، كده كفاية 👍', count: 3 },
      ],
      createdBy: 'admin_1',
      updatedBy: 'admin_1',
      createdAt: '2026-04-10T10:00:00.000Z',
      updatedAt: '2026-04-10T10:00:00.000Z',
    },
  ];

  return {
    samplePdfBytes,
    siteConfig,
    newsItems,
    books,
    polls,
  };
}

async function seedD1WithFixture(db: D1Database, fixture: ReturnType<typeof buildSampleFixtureData>, studentUid: string) {
  await saveSiteConfigRawD1(db, fixture.siteConfig, 'admin_1');
  for (const n of fixture.newsItems) {
    await upsertNewsD1(db, n);
  }
  for (const b of fixture.books) {
    await upsertBookD1(db, b);
  }
  for (const p of fixture.polls) {
    if (p.id === 'poll_latest_v2') {
      await upsertPollD1(db, {
        ...p,
        totalVotes: 9,
        options: [
          { key: 'extend', label: p.options[0].label, count: 6 },
          { key: 'enough', label: p.options[1].label, count: 3 },
        ],
      });
    } else {
      await upsertPollD1(db, p);
    }
  }
  await castPollVoteD1(db, {
    pollId: 'poll_latest_v2',
    userId: studentUid,
    optionKey: 'extend',
    userName: 'Student Fixture',
    userEmail: 'student.d1@example.com',
    userGrade: 'bac1',
  });
}

function seedFirestoreWithFixture(
  harness: ReturnType<typeof installFirestoreSpyHarness>,
  fixture: ReturnType<typeof buildSampleFixtureData>,
  studentUid: string
) {
  harness.setDocData('site_config/public', fixture.siteConfig);
  for (const n of fixture.newsItems) {
    harness.setDocData(`news/${n.id}`, {
      title: n.title,
      content: n.content,
      color: n.color,
      size: n.size,
      isUrgent: n.isUrgent,
      displaySeconds: n.displaySeconds,
      startsAt: n.startsAt,
      endsAt: n.endsAt,
      isActive: n.isActive,
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
    });
  }
  for (const b of fixture.books) {
    harness.setDocData(`books/${b.id}`, {
      title: b.title,
      description: b.description,
      grade: b.grade,
      subject: b.subject,
      category: b.category,
      coverUrl: b.coverUrl,
      pdfUrl: b.pdfUrl,
      fileSize: b.fileSize,
      downloadsCount: b.downloadsCount,
      isPublished: b.isPublished,
      sortOrder: b.sortOrder,
      createdAt: b.createdAt,
      updatedAt: b.updatedAt,
    });
  }
  for (const p of fixture.polls) {
    harness.setDocData(`polls/${p.id}`, {
      question: p.question,
      isOpen: p.isOpen,
      allowMessage: p.allowMessage,
      startsAt: p.startsAt,
      endsAt: p.endsAt,
      totalVotes: p.totalVotes,
      options: p.options,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    });
  }
  harness.setDocData(`polls/poll_latest_v2/votes/${studentUid}`, {
    choice: 'extend',
    createdAt: '2026-04-10T11:00:00.000Z',
  });
}

function stripDynamicTimestamps(obj: unknown): unknown {
  if (Array.isArray(obj)) {
    return obj.map(stripDynamicTimestamps);
  }
  if (obj && typeof obj === 'object') {
    const clone: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (k === 'serverTime') {
        clone[k] = '__DYNAMIC_ISO__';
      } else {
        clone[k] = stripDynamicTimestamps(v);
      }
    }
    return clone;
  }
  return obj;
}

test('Phase 1 D1 Reads: populated D1 serves site_config, news, books, book_file, polls & poll_vote with ZERO writes and exact Firestore JSON parity', async () => {
  const signer = await createTokenSigner();
  const harness = installFirestoreSpyHarness(signer.pubJwk, 'd1_p1_parity_db');
  const spyD1 = await createCleanSpyMemoryD1();
  const kv = createMemoryKv();
  const fixture = buildSampleFixtureData();
  const studentUid = 'student_d1_p1_uid';

  const nowSec = Math.floor(Date.now() / 1000);
  const studentToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: studentUid,
    email: 'student.d1@example.com',
    email_verified: true,
    name: 'Student D1',
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });
  const ownerToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: 'owner_d1_p1_uid',
    email: '3mars7bry@gmail.com',
    email_verified: true,
    name: 'Omar Owner',
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  const envWithD1: Env = {
    DB: spyD1.db,
    RATE_LIMIT_KV: kv,
    FIREBASE_DATABASE_ID: 'd1_p1_parity_db',
    SESSION_SECRET: 'd1-p1-session-secret-0123456789abcdef',
    CREDENTIAL_ENCRYPTION_KEY: 'd1-p1-enc-key-0123456789abcdef0123',
    NODE_ENV: 'production',
  };
  const envFirestoreOnly: Env = {
    RATE_LIMIT_KV: kv,
    FIREBASE_DATABASE_ID: 'd1_p1_parity_db',
    SESSION_SECRET: 'd1-p1-session-secret-0123456789abcdef',
    CREDENTIAL_ENCRYPTION_KEY: 'd1-p1-enc-key-0123456789abcdef0123',
    NODE_ENV: 'production',
  };

  try {
    clearPublicReadCache();
    resetFirestoreQuotaCooldown();
    resetAnalyticsBuffersForTest();
    resetPhase1ReadDiagnosticsForTest();
    setAllowAdminCacheInMock(false);

    // Seed identical fixtures in both D1 and Firestore
    await seedD1WithFixture(spyD1.db, fixture, studentUid);
    seedFirestoreWithFixture(harness, fixture, studentUid);

    // Reset tracking spies AFTER seeding
    spyD1.resetTracking();
    harness.resetCalls();

    // ---- PART A: Requests served from D1 (Firestore stays completely untouched for Phase 1 domains) ----
    const d1ConfigRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/config'), envWithD1);
    assert.equal(d1ConfigRes.status, 200);
    const d1ConfigJson = (await d1ConfigRes.json()) as Record<string, unknown>;
    assert.equal(d1ConfigJson.qureoOfferPrice, 89);
    assert.ok(typeof d1ConfigJson.serverTime === 'string');

    const d1NewsRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/news'), envWithD1);
    assert.equal(d1NewsRes.status, 200);
    const d1NewsJson = (await d1NewsRes.json()) as { news: Array<{ id: string; isUrgent: boolean }> };
    // Sorting & validity check: urgent first, expired & inactive excluded
    assert.deepEqual(
      d1NewsJson.news.map((n) => n.id),
      ['news_urgent_older', 'news_regular_new']
    );
    assert.equal(d1NewsJson.news[0].isUrgent, true);

    const d1BooksRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/books'), envWithD1);
    assert.equal(d1BooksRes.status, 200);
    const d1BooksJson = (await d1BooksRes.json()) as {
      books: Array<{ id: string; pdfUrl: string; isUploadedPdf: boolean; sortOrder: number }>;
    };
    // Sorting & draft filtering check: sortOrder 1 before 2, draft excluded, data URI mapped to /file
    assert.deepEqual(
      d1BooksJson.books.map((b) => b.id),
      ['book_external_1', 'book_uploaded_2']
    );
    assert.equal(d1BooksJson.books[0].pdfUrl, 'https://example.com/guide-1.pdf');
    assert.equal(d1BooksJson.books[0].isUploadedPdf, false);
    assert.equal(d1BooksJson.books[1].pdfUrl, '/api/books/book_uploaded_2/file');
    assert.equal(d1BooksJson.books[1].isUploadedPdf, true);

    const d1BookFileRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/books/book_uploaded_2/file'),
      envWithD1
    );
    assert.equal(d1BookFileRes.status, 200);
    assert.equal(d1BookFileRes.headers.get('Content-Type'), 'application/pdf');
    assert.ok((d1BookFileRes.headers.get('Content-Disposition') || '').startsWith('inline;'));
    const d1PdfBytes = await d1BookFileRes.text();
    assert.equal(d1PdfBytes, fixture.samplePdfBytes);

    // Draft book must be blocked (404) for guests and accessible (200) for admin from D1
    const d1DraftGuestRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/books/book_draft_hidden/file'),
      envWithD1
    );
    assert.equal(d1DraftGuestRes.status, 404);

    const d1DraftAdminRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/books/book_draft_hidden/file', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      envWithD1
    );
    assert.equal(d1DraftAdminRes.status, 200);

    // Poll + userChoice from D1
    const d1PollRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/poll', {
        headers: { Authorization: `Bearer ${studentToken}` },
      }),
      envWithD1
    );
    assert.equal(d1PollRes.status, 200);
    const d1PollJson = (await d1PollRes.json()) as {
      pollId: string;
      totalVotes: number;
      extendPercent: number;
      enoughPercent: number;
      userChoice: string | null;
    };
    assert.equal(d1PollJson.pollId, 'poll_latest_v2');
    assert.equal(d1PollJson.totalVotes, 10);
    assert.equal(d1PollJson.extendPercent, 70);
    assert.equal(d1PollJson.enoughPercent, 30);
    assert.equal(d1PollJson.userChoice, 'extend');

    // Requested specific pollId works
    const d1OldPollRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/poll?pollId=poll_older_v1'),
      envWithD1
    );
    assert.equal(d1OldPollRes.status, 200);
    const d1OldPollJson = (await d1OldPollRes.json()) as { pollId: string; totalVotes: number };
    assert.equal(d1OldPollJson.pollId, 'poll_older_v1');
    assert.equal(d1OldPollJson.totalVotes, 3);

    // Bootstrap (includes config + poll + userChoice)
    const d1BootstrapRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/bootstrap?grade=bac1&section=js', {
        headers: { Authorization: `Bearer ${studentToken}` },
      }),
      envWithD1
    );
    assert.equal(d1BootstrapRes.status, 200);
    const d1BootstrapJson = (await d1BootstrapRes.json()) as {
      config: Record<string, unknown>;
      poll: Record<string, unknown>;
    };
    assert.equal(d1BootstrapJson.config.qureoOfferPrice, 89);
    assert.equal(d1BootstrapJson.poll.pollId, 'poll_latest_v2');
    assert.equal(d1BootstrapJson.poll.userChoice, 'extend');

    // Re-check diagnostics right after reading /api/books/:id/file for published book
    await handleApiRequest(new Request('https://crovo.pages.dev/api/books/book_uploaded_2/file'), envWithD1);
    const diagD1 = getPhase1ReadDiagnosticsForTest();
    assert.equal(diagD1.site_config?.source, 'd1');
    assert.equal(diagD1.news?.source, 'd1');
    assert.equal(diagD1.books?.source, 'd1');
    assert.equal(diagD1.book_file?.source, 'd1');
    assert.equal(diagD1.polls?.source, 'd1');
    assert.equal(diagD1.poll_vote?.source, 'd1');

    // Verify ZERO Firestore hits for Phase 1 collections during D1-served reads
    const phase1FirestoreHits = harness.calls.filter(
      (c) =>
        c.tail.includes('site_config') ||
        c.tail.includes('news') ||
        c.tail.includes('books') ||
        c.tail.includes('polls')
    );
    assert.equal(phase1FirestoreHits.length, 0, 'Phase 1 collections must NOT hit Firestore when D1 is populated');

    // Verify ZERO writes to BOTH D1 and Firestore during D1-served reads
    assert.equal(spyD1.writeSql.length, 0, `Unexpected D1 write SQL: ${spyD1.writeSql.join(', ')}`);
    assert.equal(spyD1.totalRowsWritten, 0);
    assert.equal(getD1TelemetrySnapshot().rowsWritten, 0);
    assert.equal(
      harness.calls.filter((c) => c.isMutation).length,
      0,
      'Zero Firestore mutations allowed during public reads'
    );

    // ---- PART B: Run exact same endpoints against Firestore and assert DEEP JSON PARITY ----
    clearPublicReadCache();
    resetPhase1ReadDiagnosticsForTest();
    harness.resetCalls();

    const fsConfigRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/config'), envFirestoreOnly);
    const fsNewsRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/news'), envFirestoreOnly);
    const fsBooksRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/books'), envFirestoreOnly);
    const fsBookFileRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/books/book_uploaded_2/file'),
      envFirestoreOnly
    );
    const fsPollRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/poll', {
        headers: { Authorization: `Bearer ${studentToken}` },
      }),
      envFirestoreOnly
    );
    const fsBootstrapRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/bootstrap?grade=bac1&section=js', {
        headers: { Authorization: `Bearer ${studentToken}` },
      }),
      envFirestoreOnly
    );

    const fsConfigJson = (await fsConfigRes.json()) as Record<string, unknown>;
    const fsNewsJson = (await fsNewsRes.json()) as Record<string, unknown>;
    const fsBooksJson = (await fsBooksRes.json()) as Record<string, unknown>;
    const fsPollJson = (await fsPollRes.json()) as Record<string, unknown>;
    const fsBootstrapJson = (await fsBootstrapRes.json()) as {
      config: Record<string, unknown>;
      poll: Record<string, unknown>;
    };

    assert.deepStrictEqual(stripDynamicTimestamps(d1ConfigJson), stripDynamicTimestamps(fsConfigJson));
    assert.deepStrictEqual(stripDynamicTimestamps(d1NewsJson), stripDynamicTimestamps(fsNewsJson));
    assert.deepStrictEqual(stripDynamicTimestamps(d1BooksJson), stripDynamicTimestamps(fsBooksJson));
    assert.deepStrictEqual(stripDynamicTimestamps(d1PollJson), stripDynamicTimestamps(fsPollJson));
    assert.deepStrictEqual(
      stripDynamicTimestamps(d1BootstrapJson.config),
      stripDynamicTimestamps(fsBootstrapJson.config)
    );
    assert.deepStrictEqual(
      stripDynamicTimestamps(d1BootstrapJson.poll),
      stripDynamicTimestamps(fsBootstrapJson.poll)
    );
    assert.equal(await fsBookFileRes.text(), d1PdfBytes);
    assert.equal(harness.calls.filter((c) => c.isMutation).length, 0);
  } finally {
    clearPublicReadCache();
    resetPhase1ReadDiagnosticsForTest();
    spyD1.close();
    harness.restoreFetch();
  }
});

test('Phase 1 Fallback: empty D1 tables seamlessly fall back to Firestore with ZERO writes and never return empty library', async () => {
  const signer = await createTokenSigner();
  const harness = installFirestoreSpyHarness(signer.pubJwk, 'd1_p1_empty_fallback_db');
  const spyD1 = await createCleanSpyMemoryD1(); // all Phase 1 tables completely empty
  const kv = createMemoryKv();
  const fixture = buildSampleFixtureData();
  const studentUid = 'student_empty_fallback_uid';

  const nowSec = Math.floor(Date.now() / 1000);
  const studentToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: studentUid,
    email: 'student.fb@example.com',
    email_verified: true,
    name: 'Student Fallback',
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  const envEmptyD1: Env = {
    DB: spyD1.db,
    RATE_LIMIT_KV: kv,
    FIREBASE_DATABASE_ID: 'd1_p1_empty_fallback_db',
    SESSION_SECRET: 'd1-p1-empty-session-secret-0123456789',
    CREDENTIAL_ENCRYPTION_KEY: 'd1-p1-empty-enc-key-0123456789abcdef',
    NODE_ENV: 'production',
  };

  try {
    clearPublicReadCache();
    resetFirestoreQuotaCooldown();
    resetAnalyticsBuffersForTest();
    resetPhase1ReadDiagnosticsForTest();
    seedFirestoreWithFixture(harness, fixture, studentUid);
    spyD1.resetTracking();
    harness.resetCalls();

    const cfgRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/config'), envEmptyD1);
    assert.equal(cfgRes.status, 200);
    const cfgJson = (await cfgRes.json()) as { qureoOfferPrice: number };
    assert.equal(cfgJson.qureoOfferPrice, 89);

    const newsRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/news'), envEmptyD1);
    assert.equal(newsRes.status, 200);
    const newsJson = (await newsRes.json()) as { news: Array<{ id: string }> };
    assert.deepEqual(
      newsJson.news.map((n) => n.id),
      ['news_urgent_older', 'news_regular_new']
    );

    const booksRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/books'), envEmptyD1);
    assert.equal(booksRes.status, 200);
    const booksJson = (await booksRes.json()) as { books: Array<{ id: string }> };
    assert.deepEqual(
      booksJson.books.map((b) => b.id),
      ['book_external_1', 'book_uploaded_2']
    );

    const fileRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/books/book_uploaded_2/file'),
      envEmptyD1
    );
    assert.equal(fileRes.status, 200);
    assert.equal(await fileRes.text(), fixture.samplePdfBytes);

    const pollRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/poll', {
        headers: { Authorization: `Bearer ${studentToken}` },
      }),
      envEmptyD1
    );
    assert.equal(pollRes.status, 200);
    const pollJson = (await pollRes.json()) as { pollId: string; userChoice: string | null };
    assert.equal(pollJson.pollId, 'poll_latest_v2');
    assert.equal(pollJson.userChoice, 'extend');

    const bootRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/bootstrap?grade=bac2&section=py', {
        headers: { Authorization: `Bearer ${studentToken}` },
      }),
      envEmptyD1
    );
    assert.equal(bootRes.status, 200);
    const bootJson = (await bootRes.json()) as {
      config: { qureoOfferPrice: number };
      poll: { pollId: string; userChoice: string | null };
    };
    assert.equal(bootJson.config.qureoOfferPrice, 89);
    assert.equal(bootJson.poll.pollId, 'poll_latest_v2');
    assert.equal(bootJson.poll.userChoice, 'extend');

    const diag = getPhase1ReadDiagnosticsForTest();
    assert.equal(diag.site_config?.source, 'firestore_fallback_empty');
    assert.equal(diag.news?.source, 'firestore_fallback_empty');
    assert.equal(diag.books?.source, 'firestore_fallback_empty');
    assert.equal(diag.book_file?.source, 'firestore_fallback_empty');
    assert.equal(diag.polls?.source, 'firestore_fallback_empty');
    assert.equal(diag.poll_vote?.source, 'firestore_fallback_empty');

    // Proof of zero writes in both databases
    assert.equal(spyD1.writeSql.length, 0);
    assert.equal(spyD1.totalRowsWritten, 0);
    assert.equal(getD1TelemetrySnapshot().rowsWritten, 0);
    assert.equal(harness.calls.filter((c) => c.isMutation).length, 0);
  } finally {
    clearPublicReadCache();
    resetPhase1ReadDiagnosticsForTest();
    spyD1.close();
    harness.restoreFetch();
  }
});

test('Phase 1 Fallback on D1 Error: broken/throwing D1 never crashes endpoints and serves Firestore cleanly', async () => {
  const signer = await createTokenSigner();
  const harness = installFirestoreSpyHarness(signer.pubJwk, 'd1_p1_error_fallback_db');
  const kv = createMemoryKv();
  const fixture = buildSampleFixtureData();
  const studentUid = 'student_error_fallback_uid';

  const nowSec = Math.floor(Date.now() / 1000);
  const studentToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: studentUid,
    email: 'student.err@example.com',
    email_verified: true,
    name: 'Student Error',
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  const envBrokenD1: Env = {
    DB: createFailingD1Database('SQLITE_BUSY: D1 temporarily unavailable'),
    RATE_LIMIT_KV: kv,
    FIREBASE_DATABASE_ID: 'd1_p1_error_fallback_db',
    SESSION_SECRET: 'd1-p1-err-session-secret-0123456789',
    CREDENTIAL_ENCRYPTION_KEY: 'd1-p1-err-enc-key-0123456789abcdef',
    NODE_ENV: 'production',
  };

  try {
    clearPublicReadCache();
    resetFirestoreQuotaCooldown();
    resetAnalyticsBuffersForTest();
    resetPhase1ReadDiagnosticsForTest();
    seedFirestoreWithFixture(harness, fixture, studentUid);
    harness.resetCalls();

    const [cfgRes, newsRes, booksRes, fileRes, pollRes, bootRes] = await Promise.all([
      handleApiRequest(new Request('https://crovo.pages.dev/api/config'), envBrokenD1),
      handleApiRequest(new Request('https://crovo.pages.dev/api/news'), envBrokenD1),
      handleApiRequest(new Request('https://crovo.pages.dev/api/books'), envBrokenD1),
      handleApiRequest(new Request('https://crovo.pages.dev/api/books/book_uploaded_2/file'), envBrokenD1),
      handleApiRequest(
        new Request('https://crovo.pages.dev/api/poll', {
          headers: { Authorization: `Bearer ${studentToken}` },
        }),
        envBrokenD1
      ),
      handleApiRequest(
        new Request('https://crovo.pages.dev/api/bootstrap?grade=bac1&section=js', {
          headers: { Authorization: `Bearer ${studentToken}` },
        }),
        envBrokenD1
      ),
    ]);

    assert.equal(cfgRes.status, 200);
    assert.equal(newsRes.status, 200);
    assert.equal(booksRes.status, 200);
    assert.equal(fileRes.status, 200);
    assert.equal(pollRes.status, 200);
    assert.equal(bootRes.status, 200);

    const cfgJson = (await cfgRes.json()) as { qureoOfferPrice: number };
    const newsJson = (await newsRes.json()) as { news: Array<{ id: string }> };
    const booksJson = (await booksRes.json()) as { books: Array<{ id: string }> };
    const pollJson = (await pollRes.json()) as { pollId: string; userChoice: string | null };
    const bootJson = (await bootRes.json()) as {
      config: { qureoOfferPrice: number };
      poll: { pollId: string; userChoice: string | null };
    };

    assert.equal(cfgJson.qureoOfferPrice, 89);
    assert.equal(newsJson.news.length, 2);
    assert.equal(booksJson.books.length, 2);
    assert.equal(await fileRes.text(), fixture.samplePdfBytes);
    assert.equal(pollJson.pollId, 'poll_latest_v2');
    assert.equal(pollJson.userChoice, 'extend');
    assert.equal(bootJson.config.qureoOfferPrice, 89);
    assert.equal(bootJson.poll.userChoice, 'extend');

    const diag = getPhase1ReadDiagnosticsForTest();
    assert.equal(diag.site_config?.source, 'firestore_fallback_error');
    assert.equal(diag.news?.source, 'firestore_fallback_error');
    assert.equal(diag.books?.source, 'firestore_fallback_error');
    assert.equal(diag.book_file?.source, 'firestore_fallback_error');
    assert.equal(diag.polls?.source, 'firestore_fallback_error');
    // poll_vote follows Firestore when polls fell back to Firestore
    assert.equal(harness.calls.filter((c) => c.isMutation).length, 0);
  } finally {
    clearPublicReadCache();
    resetPhase1ReadDiagnosticsForTest();
    harness.restoreFetch();
  }
});

test('Phase 1 Anti-Mixing & Invalid Data Guard: never mixes D1 & Firestore records and ignores empty/invalid site_config', async () => {
  const signer = await createTokenSigner();
  const harness = installFirestoreSpyHarness(signer.pubJwk, 'd1_p1_nomix_db');
  const spyD1 = await createCleanSpyMemoryD1();
  const kv = createMemoryKv();
  const studentUid = 'student_nomix_uid';

  const nowSec = Math.floor(Date.now() / 1000);
  const studentToken = await signer.sign({
    aud: 'sincere-impact-wbvhw',
    iss: 'https://securetoken.google.com/sincere-impact-wbvhw',
    sub: studentUid,
    email: 'student.nomix@example.com',
    email_verified: true,
    name: 'Student NoMix',
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  const env: Env = {
    DB: spyD1.db,
    RATE_LIMIT_KV: kv,
    FIREBASE_DATABASE_ID: 'd1_p1_nomix_db',
    SESSION_SECRET: 'd1-p1-nomix-session-secret-0123456789',
    CREDENTIAL_ENCRYPTION_KEY: 'd1-p1-nomix-enc-key-0123456789abcdef',
    NODE_ENV: 'production',
  };

  try {
    clearPublicReadCache();
    resetFirestoreQuotaCooldown();
    resetAnalyticsBuffersForTest();
    resetPhase1ReadDiagnosticsForTest();

    // 1. Firestore has published book, active news, valid site_config (price=77), and a poll vote for user
    harness.setDocData('site_config/public', { qureoOfferPrice: 77, competitionMode: false });
    harness.setDocData('books/fs_only_book', {
      title: 'كتاب في فايرستور فقط',
      description: 'لا يجب خلطه مع D1.',
      pdfUrl: 'https://example.com/fs-only.pdf',
      isPublished: true,
      sortOrder: 1,
      createdAt: '2026-04-01T00:00:00.000Z',
      updatedAt: '2026-04-01T00:00:00.000Z',
    });
    harness.setDocData('news/fs_only_news', {
      title: 'خبر في فايرستور فقط',
      content: 'لا يجب خلطه مع D1.',
      isActive: true,
      isUrgent: false,
      createdAt: '2026-04-01T00:00:00.000Z',
      updatedAt: '2026-04-01T00:00:00.000Z',
    });
    harness.setDocData('polls/shared_poll_1/votes/' + studentUid, {
      choice: 'enough',
    });

    // 2. D1 has:
    //    - EMPTY object `{}` in site_config (must NOT be treated as valid real data -> fallback to Firestore 77)
    //    - ONLY a draft book in books (table is populated -> /api/books must return [] without Firestore mixing)
    //    - ONLY an inactive news item in news (table is populated -> /api/news must return [] without Firestore mixing)
    //    - A poll `shared_poll_1` in D1 with NO vote in D1 poll_votes (must keep userChoice=null without reading Firestore vote)
    await saveSiteConfigRawD1(spyD1.db, {}, 'admin_test');
    await upsertBookD1(spyD1.db, {
      id: 'd1_only_draft',
      title: 'مسودة D1 فقط',
      description: 'تمنع الخلط مع فايرستور',
      grade: 'all',
      subject: 'general',
      category: '',
      coverUrl: '',
      coverR2Key: '',
      pdfUrl: 'https://example.com/d1-draft.pdf',
      pdfR2Key: '',
      fileSize: '',
      downloadsCount: 0,
      isPublished: false,
      sortOrder: 1,
      createdBy: 'admin_test',
      updatedBy: 'admin_test',
      createdAt: '2026-04-10T00:00:00.000Z',
      updatedAt: '2026-04-10T00:00:00.000Z',
    });
    await upsertNewsD1(spyD1.db, {
      id: 'd1_only_inactive_news',
      title: 'خبر معطل في D1',
      content: 'يمنع الخلط مع فايرستور',
      color: 'indigo',
      size: 'md',
      isUrgent: false,
      displaySeconds: 0,
      startsAt: null,
      endsAt: null,
      isActive: false,
      createdBy: 'admin_test',
      updatedBy: 'admin_test',
      createdAt: '2026-04-10T00:00:00.000Z',
      updatedAt: '2026-04-10T00:00:00.000Z',
    });
    await upsertPollD1(spyD1.db, {
      id: 'shared_poll_1',
      question: 'استفتاء D1 فقط',
      isOpen: true,
      allowMessage: false,
      startsAt: null,
      endsAt: null,
      totalVotes: 5,
      options: [
        { key: 'extend', label: 'نعم', count: 3 },
        { key: 'enough', label: 'لا', count: 2 },
      ],
      createdBy: 'admin_test',
      updatedBy: 'admin_test',
      createdAt: '2026-04-10T00:00:00.000Z',
      updatedAt: '2026-04-10T00:00:00.000Z',
    });

    spyD1.resetTracking();
    harness.resetCalls();

    const cfgRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/config'), env);
    assert.equal(cfgRes.status, 200);
    const cfgJson = (await cfgRes.json()) as { qureoOfferPrice: number };
    assert.equal(cfgJson.qureoOfferPrice, 77, 'Empty site_config JSON {} in D1 must fall back to Firestore');

    const booksRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/books'), env);
    assert.equal(booksRes.status, 200);
    const booksJson = (await booksRes.json()) as { books: unknown[] };
    assert.equal(booksJson.books.length, 0, 'Populated D1 books table with drafts must NOT mix Firestore books');

    const fsBookFileRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/books/fs_only_book/file'),
      env
    );
    assert.equal(fsBookFileRes.status, 404, 'Populated D1 books table must NOT serve Firestore-only book file');

    const newsRes = await handleApiRequest(new Request('https://crovo.pages.dev/api/news'), env);
    assert.equal(newsRes.status, 200);
    const newsJson = (await newsRes.json()) as { news: unknown[] };
    assert.equal(newsJson.news.length, 0, 'Populated D1 news table with inactive news must NOT mix Firestore news');

    const pollRes = await handleApiRequest(
      new Request('https://crovo.pages.dev/api/poll', {
        headers: { Authorization: `Bearer ${studentToken}` },
      }),
      env
    );
    assert.equal(pollRes.status, 200);
    const pollJson = (await pollRes.json()) as { pollId: string; userChoice: string | null };
    assert.equal(pollJson.pollId, 'shared_poll_1');
    assert.equal(pollJson.userChoice, null, 'Poll from D1 must NOT mix poll_vote from Firestore');

    assert.equal(spyD1.writeSql.length, 0);
    assert.equal(spyD1.totalRowsWritten, 0);
    assert.equal(harness.calls.filter((c) => c.isMutation).length, 0);
  } finally {
    clearPublicReadCache();
    resetPhase1ReadDiagnosticsForTest();
    spyD1.close();
    harness.restoreFetch();
  }
});

test('Phase 1 Quota Resilience: D1 populated still serves public endpoints when Firestore is in 429 cooldown', async () => {
  const signer = await createTokenSigner();
  const harness = installFirestoreSpyHarness(signer.pubJwk, 'd1_p1_quota_db');
  const spyD1 = await createCleanSpyMemoryD1();
  const kv = createMemoryKv();
  const fixture = buildSampleFixtureData();

  const envWithD1: Env = {
    DB: spyD1.db,
    RATE_LIMIT_KV: kv,
    FIREBASE_DATABASE_ID: 'd1_p1_quota_db',
    SESSION_SECRET: 'd1-p1-quota-session-secret-0123456789',
    CREDENTIAL_ENCRYPTION_KEY: 'd1-p1-quota-enc-key-0123456789abcdef',
    NODE_ENV: 'production',
  };

  try {
    clearPublicReadCache();
    resetFirestoreQuotaCooldown();
    resetAnalyticsBuffersForTest();
    resetPhase1ReadDiagnosticsForTest();
    setAllowQuotaCooldownInMock(true);

    await seedD1WithFixture(spyD1.db, fixture, 'quota_user');

    // Replace fetch so Firestore always returns 429
    const prevFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (urlStr.includes('firestore.googleapis.com')) {
        return new Response(
          JSON.stringify({ error: { code: 429, message: 'Quota exceeded', status: 'RESOURCE_EXHAUSTED' } }),
          { status: 429 }
        );
      }
      return prevFetch(input, init);
    }) as typeof fetch;

    // Trigger quota cooldown via an unrelated Firestore-backed read (comments/tool_likes)
    await handleApiRequest(new Request('https://crovo.pages.dev/api/bootstrap?grade=bac1&section=js'), envWithD1);

    // Clear cache and request public D1 endpoints again during active Firestore 429 cooldown
    clearPublicReadCache();
    spyD1.resetTracking();

    const [cfgRes, newsRes, booksRes, pollRes] = await Promise.all([
      handleApiRequest(new Request('https://crovo.pages.dev/api/config'), envWithD1),
      handleApiRequest(new Request('https://crovo.pages.dev/api/news'), envWithD1),
      handleApiRequest(new Request('https://crovo.pages.dev/api/books'), envWithD1),
      handleApiRequest(new Request('https://crovo.pages.dev/api/poll'), envWithD1),
    ]);

    assert.equal(cfgRes.status, 200);
    assert.equal(newsRes.status, 200);
    assert.equal(booksRes.status, 200);
    assert.equal(pollRes.status, 200);

    const cfgJson = (await cfgRes.json()) as { qureoOfferPrice: number; quotaDegraded?: boolean };
    const newsJson = (await newsRes.json()) as { news: Array<{ id: string }>; quotaDegraded?: boolean };
    const booksJson = (await booksRes.json()) as { books: Array<{ id: string }>; quotaDegraded?: boolean };
    const pollJson = (await pollRes.json()) as { pollId: string; quotaDegraded?: boolean };

    assert.equal(cfgJson.qureoOfferPrice, 89);
    assert.equal(cfgJson.quotaDegraded, undefined);
    assert.equal(newsJson.news.length, 2);
    assert.equal(newsJson.quotaDegraded, undefined);
    assert.equal(booksJson.books.length, 2);
    assert.equal(booksJson.quotaDegraded, undefined);
    assert.equal(pollJson.pollId, 'poll_latest_v2');
    assert.equal(pollJson.quotaDegraded, undefined);
    assert.equal(spyD1.writeSql.length, 0);
    assert.equal(spyD1.totalRowsWritten, 0);
  } finally {
    setAllowQuotaCooldownInMock(false);
    clearPublicReadCache();
    resetFirestoreQuotaCooldown();
    resetPhase1ReadDiagnosticsForTest();
    spyD1.close();
    harness.restoreFetch();
  }
});
