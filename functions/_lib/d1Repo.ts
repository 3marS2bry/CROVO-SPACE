import type { D1Database, D1Meta, D1PreparedStatement, Env } from './types.ts';
import type { EmergencyControlState, ContactOverrideState } from './emergencyConfig.ts';

// ---------------------------------------------------------------------------
// Cloudflare D1 Free Plan Limits & Measured Telemetry (Zero Full-Table Bloat)
// ---------------------------------------------------------------------------
export const CLOUDFLARE_FREE_LIMITS = {
  d1RowsReadPerDay: 5_000_000,
  d1RowsWrittenPerDay: 100_000,
  d1StorageBytes: 5 * 1024 * 1024 * 1024, // 5 GB
  r2StorageBytes: 10 * 1024 * 1024 * 1024, // 10 GB
  r2ClassAPerMonth: 1_000_000,
  r2ClassBPerMonth: 10_000_000,
  workersRequestsPerDay: 100_000,
  kvReadsPerDay: 100_000,
  kvWritesPerDay: 1_000,
} as const;

export interface D1TelemetryCounters {
  queriesExecuted: number;
  batchCalls: number;
  rowsRead: number;
  rowsWritten: number;
  lastError: string | null;
  lastQueryAt: string | null;
}

const d1Telemetry: D1TelemetryCounters = {
  queriesExecuted: 0,
  batchCalls: 0,
  rowsRead: 0,
  rowsWritten: 0,
  lastError: null,
  lastQueryAt: null,
};

export function trackD1Meta(meta?: Partial<D1Meta> | null): void {
  d1Telemetry.queriesExecuted += 1;
  d1Telemetry.rowsRead += Math.max(0, Number(meta?.rows_read || 0));
  d1Telemetry.rowsWritten += Math.max(0, Number(meta?.rows_written || 0));
  d1Telemetry.lastQueryAt = new Date().toISOString();
}

export function trackD1Error(err: unknown): void {
  d1Telemetry.lastError = err instanceof Error ? err.message : String(err);
}

export function getD1TelemetrySnapshot(): D1TelemetryCounters {
  return { ...d1Telemetry };
}

export function resetD1TelemetryForTest(): void {
  d1Telemetry.queriesExecuted = 0;
  d1Telemetry.batchCalls = 0;
  d1Telemetry.rowsRead = 0;
  d1Telemetry.rowsWritten = 0;
  d1Telemetry.lastError = null;
  d1Telemetry.lastQueryAt = null;
}

export class D1UnavailableError extends Error {
  constructor(message = 'قاعدة البيانات (Cloudflare D1) غير متاحة حالياً.') {
    super(message);
    this.name = 'D1UnavailableError';
  }
}

export function requireDb(env: Env): D1Database {
  if (!env.DB) {
    throw new D1UnavailableError('لم يتم ربط قاعدة بيانات Cloudflare D1 (DB binding).');
  }
  return env.DB;
}

async function d1First<T = Record<string, unknown>>(stmt: D1PreparedStatement): Promise<T | null> {
  try {
    const row = await stmt.first<T>();
    trackD1Meta({ rows_read: row ? 1 : 0, rows_written: 0 });
    return row;
  } catch (err) {
    trackD1Error(err);
    throw err;
  }
}

async function d1All<T = Record<string, unknown>>(stmt: D1PreparedStatement): Promise<T[]> {
  try {
    const res = await stmt.all<T>();
    trackD1Meta(res.meta);
    return res.results || [];
  } catch (err) {
    trackD1Error(err);
    throw err;
  }
}

async function d1Run(stmt: D1PreparedStatement): Promise<{ changes: number; lastRowId: number }> {
  try {
    const res = await stmt.run();
    trackD1Meta(res.meta);
    return {
      changes: Number(res.meta?.changes || 0),
      lastRowId: Number(res.meta?.last_row_id || 0),
    };
  } catch (err) {
    trackD1Error(err);
    throw err;
  }
}

async function d1Batch(db: D1Database, stmts: D1PreparedStatement[]): Promise<void> {
  if (stmts.length === 0) return;
  try {
    const resList = await db.batch(stmts);
    d1Telemetry.batchCalls += 1;
    for (const res of resList) {
      trackD1Meta(res.meta);
    }
  } catch (err) {
    trackD1Error(err);
    throw err;
  }
}

function nowIso(): string {
  return new Date().toISOString();
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

// ---------------------------------------------------------------------------
// Health & Schema Verification
// ---------------------------------------------------------------------------
export async function checkD1Health(db: D1Database): Promise<{ ok: boolean; latencyMs: number; version?: string }> {
  const t0 = Date.now();
  const row = await d1First<{ ok: number }>(db.prepare('SELECT 1 AS ok'));
  const mig = await d1First<{ version: string }>(
    db.prepare('SELECT version FROM schema_migrations ORDER BY applied_at DESC LIMIT 1')
  ).catch(() => null);
  return {
    ok: row?.ok === 1,
    latencyMs: Math.max(1, Date.now() - t0),
    ...(mig?.version ? { version: mig.version } : {}),
  };
}

export async function hasAnyTableRowsD1(
  db: D1Database,
  table: 'books' | 'news' | 'polls' | 'site_config'
): Promise<boolean> {
  const row = await d1First<{ present: number }>(
    db.prepare(`SELECT 1 AS present FROM ${table} LIMIT 1`)
  );
  return row?.present === 1;
}

// ---------------------------------------------------------------------------
// Users, Admins & User Activities
// ---------------------------------------------------------------------------
export interface D1UserRecord {
  id: string;
  serialNumber: string | null;
  name: string;
  email: string;
  grade: string;
  rawGrade: string | null;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  suspendReason: string | null;
  createdAt: string;
  updatedAt: string;
}

function mapUserRow(r: Record<string, unknown>): D1UserRecord {
  return {
    id: String(r.id),
    serialNumber: typeof r.serial_number === 'string' && r.serial_number ? r.serial_number : null,
    name: String(r.name || ''),
    email: String(r.email || ''),
    grade: String(r.grade || 'bac1'),
    rawGrade: typeof r.raw_grade === 'string' && r.raw_grade ? r.raw_grade : null,
    role: r.role === 'admin' ? 'admin' : 'user',
    status: r.status === 'suspended' ? 'suspended' : 'active',
    suspendReason: typeof r.suspend_reason === 'string' && r.suspend_reason ? r.suspend_reason : null,
    createdAt: String(r.created_at || ''),
    updatedAt: String(r.updated_at || ''),
  };
}

export async function getUserByIdD1(db: D1Database, uid: string): Promise<D1UserRecord | null> {
  const row = await d1First<Record<string, unknown>>(
    db.prepare('SELECT * FROM users WHERE id = ? LIMIT 1').bind(uid)
  );
  return row ? mapUserRow(row) : null;
}

export async function getUserByEmailD1(db: D1Database, email: string): Promise<D1UserRecord | null> {
  const row = await d1First<Record<string, unknown>>(
    db.prepare('SELECT * FROM users WHERE lower(email) = lower(?) LIMIT 1').bind(email.trim())
  );
  return row ? mapUserRow(row) : null;
}

export async function isUidAdminD1(db: D1Database, uid: string): Promise<boolean> {
  const adminRow = await d1First<{ uid: string }>(
    db.prepare('SELECT uid FROM admins WHERE uid = ? LIMIT 1').bind(uid)
  );
  if (adminRow) return true;
  const userRow = await d1First<{ role: string; status: string }>(
    db.prepare('SELECT role, status FROM users WHERE id = ? LIMIT 1').bind(uid)
  );
  return Boolean(userRow && userRow.role === 'admin' && userRow.status !== 'suspended');
}

export async function ensureAdminMarkerD1(
  db: D1Database,
  uid: string,
  email: string,
  addedBy = 'system'
): Promise<void> {
  const ts = nowIso();
  await d1Run(
    db
      .prepare(
        `INSERT INTO admins (uid, email, added_by, created_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(uid) DO UPDATE SET email = excluded.email`
      )
      .bind(uid, email, addedBy, ts)
  );
}

export async function upsertUserAndAllocateSerialD1(
  db: D1Database,
  params: {
    id: string;
    name: string;
    email: string;
    grade: 'bac1' | 'bac2' | string;
    role: 'user' | 'admin';
    status?: 'active' | 'suspended';
    preferredSerial?: string | null;
    isOwnerAdmin?: boolean;
  }
): Promise<D1UserRecord> {
  const ts = nowIso();
  const existing = await getUserByIdD1(db, params.id);

  if (existing) {
    let serialNumber = existing.serialNumber;
    const stmts: D1PreparedStatement[] = [];
    if (!serialNumber) {
      if (params.preferredSerial && /^CRV-\d+$/.test(params.preferredSerial)) {
        serialNumber = params.preferredSerial;
      } else {
        const counterRow = await d1First<{ count: number }>(
          db.prepare("SELECT count FROM tool_counters WHERE id = 'user_serial' LIMIT 1")
        );
        const nextNum = Math.max(1000, Number(counterRow?.count || 1000)) + 1;
        serialNumber = `CRV-${nextNum}`;
        stmts.push(
          db
            .prepare(
              `INSERT INTO tool_counters (id, count, updated_at) VALUES ('user_serial', ?, ?)
               ON CONFLICT(id) DO UPDATE SET count = MAX(tool_counters.count, excluded.count), updated_at = excluded.updated_at`
            )
            .bind(nextNum, ts)
        );
      }
    }

    const nextRole = params.isOwnerAdmin ? 'admin' : existing.role;
    stmts.push(
      db
        .prepare(
          `UPDATE users SET name = ?, email = ?, grade = ?, serial_number = ?, role = ?, updated_at = ? WHERE id = ?`
        )
        .bind(params.name, params.email, params.grade, serialNumber, nextRole, ts, params.id)
    );
    if (nextRole === 'admin') {
      stmts.push(
        db
          .prepare(
            `INSERT INTO admins (uid, email, added_by, created_at) VALUES (?, ?, 'sync', ?)
             ON CONFLICT(uid) DO UPDATE SET email = excluded.email`
          )
          .bind(params.id, params.email, ts)
      );
    }
    await d1Batch(db, stmts);
    return (await getUserByIdD1(db, params.id))!;
  }

  let serialNumber =
    params.preferredSerial && /^CRV-\d+$/.test(params.preferredSerial) ? params.preferredSerial : null;
  const stmts: D1PreparedStatement[] = [];
  if (!serialNumber) {
    const counterRow = await d1First<{ count: number }>(
      db.prepare("SELECT count FROM tool_counters WHERE id = 'user_serial' LIMIT 1")
    );
    const nextNum = Math.max(1000, Number(counterRow?.count || 1000)) + 1;
    serialNumber = `CRV-${nextNum}`;
    stmts.push(
      db
        .prepare(
          `INSERT INTO tool_counters (id, count, updated_at) VALUES ('user_serial', ?, ?)
           ON CONFLICT(id) DO UPDATE SET count = MAX(tool_counters.count, excluded.count), updated_at = excluded.updated_at`
        )
        .bind(nextNum, ts)
    );
  }
  stmts.push(
    db
      .prepare(
        `INSERT INTO users (id, serial_number, name, email, grade, role, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        params.id,
        serialNumber,
        params.name,
        params.email,
        params.grade,
        params.role,
        params.status || 'active',
        ts,
        ts
      )
  );
  if (params.role === 'admin') {
    stmts.push(
      db
        .prepare(
          `INSERT INTO admins (uid, email, added_by, created_at) VALUES (?, ?, 'sync', ?)
           ON CONFLICT(uid) DO UPDATE SET email = excluded.email`
        )
        .bind(params.id, params.email, ts)
    );
  }
  await d1Batch(db, stmts);
  return (await getUserByIdD1(db, params.id))!;
}

export async function listAllUsersD1(db: D1Database, limit = 2500): Promise<D1UserRecord[]> {
  const rows = await d1All<Record<string, unknown>>(
    db.prepare('SELECT * FROM users ORDER BY created_at DESC LIMIT ?').bind(limit)
  );
  return rows.map(mapUserRow);
}

export async function listUsersPaginatedD1(
  db: D1Database,
  opts: {
    page?: number;
    pageSize?: number;
    search?: string;
    grade?: string;
    status?: string;
    sort?: 'newest' | 'oldest';
  }
): Promise<{
  users: D1UserRecord[];
  totalMatching: number;
  counts: { total: number; bac1: number; bac2: number; unclassified: number };
}> {
  const countsRows = await d1All<{ grade: string; cnt: number }>(
    db.prepare('SELECT grade, COUNT(*) AS cnt FROM users GROUP BY grade')
  );
  let total = 0;
  let bac1 = 0;
  let bac2 = 0;
  let unclassified = 0;
  for (const c of countsRows) {
    const n = Number(c.cnt || 0);
    total += n;
    if (c.grade === 'bac1') bac1 += n;
    else if (c.grade === 'bac2') bac2 += n;
    else unclassified += n;
  }

  const wheres: string[] = [];
  const binds: unknown[] = [];
  if (opts.grade && opts.grade !== 'all') {
    wheres.push('grade = ?');
    binds.push(opts.grade);
  }
  if (opts.status && opts.status !== 'all') {
    wheres.push('status = ?');
    binds.push(opts.status);
  }
  if (opts.search?.trim()) {
    const q = `%${opts.search.trim().toLowerCase()}%`;
    wheres.push('(lower(name) LIKE ? OR lower(email) LIKE ? OR lower(COALESCE(serial_number, \'\')) LIKE ?)');
    binds.push(q, q, q);
  }
  const whereClause = wheres.length > 0 ? `WHERE ${wheres.join(' AND ')}` : '';
  const totalRow = await d1First<{ cnt: number }>(
    db.prepare(`SELECT COUNT(*) AS cnt FROM users ${whereClause}`).bind(...binds)
  );
  const totalMatching = Number(totalRow?.cnt || 0);

  const pageSize = Math.max(1, Math.min(200, Number(opts.pageSize || 25)));
  const page = Math.max(1, Number(opts.page || 1));
  const offset = (page - 1) * pageSize;
  const orderDir = opts.sort === 'oldest' ? 'ASC' : 'DESC';
  const rows = await d1All<Record<string, unknown>>(
    db
      .prepare(`SELECT * FROM users ${whereClause} ORDER BY created_at ${orderDir} LIMIT ? OFFSET ?`)
      .bind(...binds, pageSize, offset)
  );

  return {
    users: rows.map(mapUserRow),
    totalMatching,
    counts: { total, bac1, bac2, unclassified },
  };
}

export async function updateUserAdminD1(
  db: D1Database,
  id: string,
  patch: {
    name?: string;
    grade?: string;
    role?: 'user' | 'admin';
    status?: 'active' | 'suspended';
    suspendReason?: string | null;
    emailForAdmin?: string;
  },
  actor = 'admin'
): Promise<D1UserRecord | null> {
  const existing = await getUserByIdD1(db, id);
  if (!existing) return null;
  const ts = nowIso();
  const nextName = patch.name ?? existing.name;
  const nextGrade = patch.grade ?? existing.grade;
  const nextRole = patch.role ?? existing.role;
  const nextStatus = patch.status ?? existing.status;
  const nextSuspendReason = patch.suspendReason !== undefined ? patch.suspendReason : existing.suspendReason;

  const stmts: D1PreparedStatement[] = [
    db
      .prepare(
        `UPDATE users SET name = ?, grade = ?, role = ?, status = ?, suspend_reason = ?, updated_at = ? WHERE id = ?`
      )
      .bind(nextName, nextGrade, nextRole, nextStatus, nextSuspendReason, ts, id),
  ];

  if (patch.role === 'admin') {
    stmts.push(
      db
        .prepare(
          `INSERT INTO admins (uid, email, added_by, created_at) VALUES (?, ?, ?, ?)
           ON CONFLICT(uid) DO UPDATE SET email = excluded.email`
        )
        .bind(id, patch.emailForAdmin || existing.email, actor, ts)
    );
  } else if (patch.role === 'user') {
    stmts.push(db.prepare('DELETE FROM admins WHERE uid = ?').bind(id));
  }

  await d1Batch(db, stmts);
  return getUserByIdD1(db, id);
}

export async function deleteUserAdminD1(db: D1Database, id: string): Promise<boolean> {
  const res = await d1Run(db.prepare('DELETE FROM users WHERE id = ?').bind(id));
  await d1Run(db.prepare('DELETE FROM admins WHERE uid = ?').bind(id));
  return res.changes > 0;
}

export async function logUserActivityD1(
  db: D1Database,
  params: {
    userId: string;
    action: string;
    title: string;
    detail?: string;
    targetUrl?: string | null;
    meta?: Record<string, unknown> | null;
  }
): Promise<void> {
  const id = `act_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const ts = nowIso();
  const userExists = await d1First<{ id: string }>(
    db.prepare('SELECT id FROM users WHERE id = ? LIMIT 1').bind(params.userId)
  );
  if (!userExists) return;
  await d1Run(
    db
      .prepare(
        `INSERT INTO user_activities (id, user_id, action, title, detail, target_url, meta_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        params.userId,
        params.action.slice(0, 80),
        params.title.slice(0, 180),
        String(params.detail || '').slice(0, 500),
        params.targetUrl ? String(params.targetUrl).slice(0, 300) : null,
        params.meta ? JSON.stringify(params.meta).slice(0, 2000) : null,
        ts
      )
  );
}

export async function getUserActivityDetailD1(db: D1Database, uid: string) {
  const [user, activities, reviews, orders, votes] = await Promise.all([
    getUserByIdD1(db, uid),
    d1All<Record<string, unknown>>(
      db.prepare('SELECT * FROM user_activities WHERE user_id = ? ORDER BY created_at DESC LIMIT 60').bind(uid)
    ),
    d1All<Record<string, unknown>>(
      db.prepare('SELECT * FROM comments WHERE author_uid = ? ORDER BY created_at DESC LIMIT 40').bind(uid)
    ),
    d1All<Record<string, unknown>>(
      db.prepare('SELECT * FROM orders WHERE author_uid = ? ORDER BY created_at DESC LIMIT 40').bind(uid)
    ),
    d1All<Record<string, unknown>>(
      db
        .prepare(
          `SELECT pv.*, p.question AS poll_question
           FROM poll_votes pv
           LEFT JOIN polls p ON p.id = pv.poll_id
           WHERE pv.user_id = ?
           ORDER BY pv.created_at DESC
           LIMIT 40`
        )
        .bind(uid)
    ),
  ]);
  return { user, activities, reviews, orders, votes };
}

// ---------------------------------------------------------------------------
// Site Config, Emergency Overrides & Ad Stats
// ---------------------------------------------------------------------------
export async function getSiteConfigRawD1(db: D1Database): Promise<Record<string, unknown> | null> {
  const row = await d1First<{ config_json: string }>(
    db.prepare("SELECT config_json FROM site_config WHERE id = 'public' LIMIT 1")
  );
  return row ? safeJsonParse<Record<string, unknown> | null>(row.config_json, null) : null;
}

export async function saveSiteConfigRawD1(
  db: D1Database,
  payload: Record<string, unknown>,
  updatedBy: string
): Promise<void> {
  const ts = nowIso();
  const competitionMode = payload.competitionMode ? 1 : 0;
  const ordersEnabled = payload.ordersEnabled !== false ? 1 : 0;
  const pollClosed = payload.pollClosed ? 1 : 0;
  await d1Run(
    db
      .prepare(
        `INSERT INTO site_config (id, competition_mode, orders_enabled, poll_closed, config_json, updated_by, updated_at)
         VALUES ('public', ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           competition_mode = excluded.competition_mode,
           orders_enabled = excluded.orders_enabled,
           poll_closed = excluded.poll_closed,
           config_json = excluded.config_json,
           updated_by = excluded.updated_by,
           updated_at = excluded.updated_at`
      )
      .bind(competitionMode, ordersEnabled, pollClosed, JSON.stringify(payload), updatedBy, ts)
  );
}

export async function getEmergencyStateValueD1<T = unknown>(db: D1Database, key: string): Promise<T | null> {
  const row = await d1First<{ value_json: string }>(
    db.prepare('SELECT value_json FROM emergency_state WHERE key = ? LIMIT 1').bind(key)
  );
  return row ? safeJsonParse<T | null>(row.value_json, null) : null;
}

export async function setEmergencyStateValueD1(
  db: D1Database,
  key: string,
  value: EmergencyControlState | ContactOverrideState | unknown
): Promise<void> {
  const ts = nowIso();
  await d1Run(
    db
      .prepare(
        `INSERT INTO emergency_state (key, value_json, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
      )
      .bind(key, JSON.stringify(value), ts)
  );
}

export type AdStatsMap = Record<
  string,
  { impressions: number; clicks: number; dismisses: number; conversions: number }
>;

export async function getAdStatsMapD1(db: D1Database): Promise<AdStatsMap> {
  const rows = await d1All<{
    ad_id: string;
    impressions: number;
    clicks: number;
    dismisses: number;
    conversions: number;
  }>(db.prepare('SELECT ad_id, impressions, clicks, dismisses, conversions FROM ad_stats'));
  const out: AdStatsMap = {};
  for (const r of rows) {
    out[r.ad_id] = {
      impressions: Number(r.impressions || 0),
      clicks: Number(r.clicks || 0),
      dismisses: Number(r.dismisses || 0),
      conversions: Number(r.conversions || 0),
    };
  }
  return out;
}

export async function incrementAdStatD1(
  db: D1Database,
  adId: string,
  event: 'impression' | 'click' | 'dismiss' | 'conversion'
): Promise<void> {
  const ts = nowIso();
  const col =
    event === 'click'
      ? 'clicks'
      : event === 'dismiss'
        ? 'dismisses'
        : event === 'conversion'
          ? 'conversions'
          : 'impressions';
  const initImp = event === 'impression' ? 1 : 0;
  const initClk = event === 'click' ? 1 : 0;
  const initDis = event === 'dismiss' ? 1 : 0;
  const initCon = event === 'conversion' ? 1 : 0;
  await d1Run(
    db
      .prepare(
        `INSERT INTO ad_stats (ad_id, impressions, clicks, dismisses, conversions, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(ad_id) DO UPDATE SET ${col} = ad_stats.${col} + 1, updated_at = excluded.updated_at`
      )
      .bind(adId, initImp, initClk, initDis, initCon, ts)
  );
}

// ---------------------------------------------------------------------------
// Books (Metadata in D1, Binary PDF & Covers in R2)
// ---------------------------------------------------------------------------
export interface D1BookRecord {
  id: string;
  title: string;
  description: string;
  grade: 'all' | 'bac1' | 'bac2';
  subject: 'general' | 'js' | 'py' | 'fin';
  category: string;
  coverUrl: string;
  coverR2Key: string;
  pdfUrl: string;
  pdfR2Key: string;
  fileSize: string;
  downloadsCount: number;
  isPublished: boolean;
  sortOrder: number;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

function mapBookRow(r: Record<string, unknown>): D1BookRecord {
  const grade = r.grade === 'bac1' || r.grade === 'bac2' ? r.grade : 'all';
  const subject = r.subject === 'js' || r.subject === 'py' || r.subject === 'fin' ? r.subject : 'general';
  return {
    id: String(r.id),
    title: String(r.title || ''),
    description: String(r.description || ''),
    grade,
    subject,
    category: String(r.category || ''),
    coverUrl: String(r.cover_url || ''),
    coverR2Key: String(r.cover_r2_key || ''),
    pdfUrl: String(r.pdf_url || ''),
    pdfR2Key: String(r.pdf_r2_key || ''),
    fileSize: String(r.file_size || ''),
    downloadsCount: Math.max(0, Number(r.downloads_count || 0)),
    isPublished: Number(r.is_published ?? 1) === 1,
    sortOrder: Math.max(0, Number(r.sort_order ?? 10)),
    createdBy: typeof r.created_by === 'string' ? r.created_by : null,
    updatedBy: typeof r.updated_by === 'string' ? r.updated_by : null,
    createdAt: String(r.created_at || ''),
    updatedAt: String(r.updated_at || ''),
  };
}

export async function listBooksD1(db: D1Database, publishedOnly: boolean): Promise<D1BookRecord[]> {
  const sql = publishedOnly
    ? 'SELECT * FROM books WHERE is_published = 1 ORDER BY sort_order ASC, created_at DESC LIMIT 150'
    : 'SELECT * FROM books ORDER BY sort_order ASC, created_at DESC LIMIT 200';
  const rows = await d1All<Record<string, unknown>>(db.prepare(sql));
  return rows.map(mapBookRow);
}

export async function getBookByIdD1(db: D1Database, id: string): Promise<D1BookRecord | null> {
  const row = await d1First<Record<string, unknown>>(
    db.prepare('SELECT * FROM books WHERE id = ? LIMIT 1').bind(id)
  );
  return row ? mapBookRow(row) : null;
}

export async function upsertBookD1(db: D1Database, book: D1BookRecord): Promise<void> {
  await d1Run(
    db
      .prepare(
        `INSERT INTO books (
           id, title, description, grade, subject, category, cover_url, cover_r2_key,
           pdf_url, pdf_r2_key, file_size, downloads_count, is_published, sort_order,
           created_by, updated_by, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           description = excluded.description,
           grade = excluded.grade,
           subject = excluded.subject,
           category = excluded.category,
           cover_url = excluded.cover_url,
           cover_r2_key = excluded.cover_r2_key,
           pdf_url = excluded.pdf_url,
           pdf_r2_key = excluded.pdf_r2_key,
           file_size = excluded.file_size,
           is_published = excluded.is_published,
           sort_order = excluded.sort_order,
           updated_by = excluded.updated_by,
           updated_at = excluded.updated_at`
      )
      .bind(
        book.id,
        book.title,
        book.description,
        book.grade,
        book.subject,
        book.category,
        book.coverUrl,
        book.coverR2Key,
        book.pdfUrl,
        book.pdfR2Key,
        book.fileSize,
        book.downloadsCount,
        book.isPublished ? 1 : 0,
        book.sortOrder,
        book.createdBy,
        book.updatedBy,
        book.createdAt,
        book.updatedAt
      )
  );
}

export async function incrementBookDownloadsD1(db: D1Database, id: string): Promise<number | null> {
  const ts = nowIso();
  const res = await d1Run(
    db
      .prepare('UPDATE books SET downloads_count = downloads_count + 1, updated_at = ? WHERE id = ?')
      .bind(ts, id)
  );
  if (res.changes === 0) return null;
  const row = await d1First<{ downloads_count: number }>(
    db.prepare('SELECT downloads_count FROM books WHERE id = ? LIMIT 1').bind(id)
  );
  return Number(row?.downloads_count || 0);
}

export async function deleteBookD1(db: D1Database, id: string): Promise<D1BookRecord | null> {
  const existing = await getBookByIdD1(db, id);
  if (!existing) return null;
  await d1Run(db.prepare('DELETE FROM books WHERE id = ?').bind(id));
  return existing;
}

// ---------------------------------------------------------------------------
// News
// ---------------------------------------------------------------------------
export interface D1NewsRecord {
  id: string;
  title: string;
  content: string;
  color: 'indigo' | 'sky' | 'emerald' | 'amber' | 'rose' | 'purple';
  size: 'sm' | 'md' | 'lg';
  isUrgent: boolean;
  displaySeconds: number;
  startsAt: string | null;
  endsAt: string | null;
  publishedAt?: string | null;
  isActive: boolean;
  isDraft?: boolean;
  showInTicker?: boolean;
  sortOrder?: number;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

const newsSchemaExtended = new WeakSet<D1Database>();
const newsSchemaHasExtendedRead = new WeakMap<D1Database, boolean>();

async function checkHasExtendedNewsColumnsD1(db: D1Database): Promise<boolean> {
  if (newsSchemaExtended.has(db)) return true;
  const cached = newsSchemaHasExtendedRead.get(db);
  if (cached !== undefined) return cached;
  try {
    const info = await d1All<{ name?: string }>(db.prepare('PRAGMA table_info(news)'));
    const cols = new Set(info.map((c) => String(c.name || '').toLowerCase()));
    const hasAll =
      cols.has('show_in_ticker') &&
      cols.has('sort_order') &&
      cols.has('published_at') &&
      cols.has('is_draft');
    newsSchemaHasExtendedRead.set(db, hasAll);
    if (hasAll) newsSchemaExtended.add(db);
    return hasAll;
  } catch {
    return false;
  }
}

async function ensureNewsExtendedColumnsD1(db: D1Database): Promise<void> {
  if (newsSchemaExtended.has(db)) return;
  let existingCols = new Set<string>();
  try {
    const info = await d1All<{ name?: string }>(db.prepare('PRAGMA table_info(news)'));
    existingCols = new Set(info.map((c) => String(c.name || '').toLowerCase()));
  } catch {
    // ignore pragma failures
  }
  const missingAlters: Array<[string, string]> = [
    ['show_in_ticker', 'ALTER TABLE news ADD COLUMN show_in_ticker INTEGER NOT NULL DEFAULT 1'],
    ['sort_order', 'ALTER TABLE news ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 10'],
    ['published_at', 'ALTER TABLE news ADD COLUMN published_at TEXT'],
    ['is_draft', 'ALTER TABLE news ADD COLUMN is_draft INTEGER NOT NULL DEFAULT 0'],
  ];
  for (const [colName, sql] of missingAlters) {
    if (existingCols.has(colName)) continue;
    try {
      await db.prepare(sql).run();
    } catch {
      // Column already exists or SQLite read-only/legacy schema — safe to continue
    }
  }
  newsSchemaExtended.add(db);
  newsSchemaHasExtendedRead.set(db, true);
}

function mapNewsRow(r: Record<string, unknown>): D1NewsRecord {
  const colorRaw = String(r.color || 'indigo');
  const color = ['indigo', 'sky', 'emerald', 'amber', 'rose', 'purple'].includes(colorRaw)
    ? (colorRaw as D1NewsRecord['color'])
    : 'indigo';
  const sizeRaw = String(r.size || 'md');
  const size = ['sm', 'md', 'lg'].includes(sizeRaw) ? (sizeRaw as D1NewsRecord['size']) : 'md';
  const isDraft = Number(r.is_draft || 0) === 1;
  return {
    id: String(r.id),
    title: String(r.title || ''),
    content: String(r.content || ''),
    color,
    size,
    isUrgent: Number(r.is_urgent || 0) === 1,
    displaySeconds: Math.max(0, Math.min(600, Number(r.display_seconds || 0))),
    startsAt: typeof r.starts_at === 'string' && r.starts_at ? r.starts_at : null,
    endsAt: typeof r.ends_at === 'string' && r.ends_at ? r.ends_at : null,
    publishedAt: typeof r.published_at === 'string' && r.published_at ? r.published_at : null,
    isActive: isDraft ? false : Number(r.is_active ?? 1) === 1,
    isDraft,
    showInTicker: r.show_in_ticker === undefined || r.show_in_ticker === null ? true : Number(r.show_in_ticker) === 1,
    sortOrder: Math.max(0, Number(r.sort_order ?? 10)),
    createdBy: typeof r.created_by === 'string' ? r.created_by : null,
    updatedBy: typeof r.updated_by === 'string' ? r.updated_by : null,
    createdAt: String(r.created_at || ''),
    updatedAt: String(r.updated_at || ''),
  };
}

export async function listNewsD1(db: D1Database, activeOnly: boolean): Promise<D1NewsRecord[]> {
  const hasExtended = await checkHasExtendedNewsColumnsD1(db);
  const sql = hasExtended
    ? activeOnly
      ? 'SELECT * FROM news WHERE is_active = 1 AND COALESCE(is_draft, 0) = 0 ORDER BY COALESCE(sort_order, 10) ASC, created_at DESC LIMIT 80'
      : 'SELECT * FROM news ORDER BY COALESCE(sort_order, 10) ASC, created_at DESC LIMIT 200'
    : activeOnly
      ? 'SELECT * FROM news WHERE is_active = 1 ORDER BY created_at DESC LIMIT 80'
      : 'SELECT * FROM news ORDER BY created_at DESC LIMIT 200';
  const rows = await d1All<Record<string, unknown>>(db.prepare(sql));
  return rows.map(mapNewsRow);
}

export async function getNewsByIdD1(db: D1Database, id: string): Promise<D1NewsRecord | null> {
  const row = await d1First<Record<string, unknown>>(
    db.prepare('SELECT * FROM news WHERE id = ? LIMIT 1').bind(id)
  );
  return row ? mapNewsRow(row) : null;
}

export async function upsertNewsD1(db: D1Database, item: D1NewsRecord): Promise<void> {
  await ensureNewsExtendedColumnsD1(db);
  const isDraftFlag = item.isDraft ? 1 : 0;
  const isActiveFlag = isDraftFlag ? 0 : item.isActive ? 1 : 0;
  const showInTickerFlag = item.showInTicker === false ? 0 : 1;
  const sortOrderVal = Math.max(0, Math.min(9999, Math.round(Number(item.sortOrder ?? 10))));
  await d1Run(
    db
      .prepare(
        `INSERT INTO news (
           id, title, content, color, size, is_urgent, display_seconds, starts_at, ends_at,
           published_at, is_active, is_draft, show_in_ticker, sort_order,
           created_by, updated_by, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           content = excluded.content,
           color = excluded.color,
           size = excluded.size,
           is_urgent = excluded.is_urgent,
           display_seconds = excluded.display_seconds,
           starts_at = excluded.starts_at,
           ends_at = excluded.ends_at,
           published_at = excluded.published_at,
           is_active = excluded.is_active,
           is_draft = excluded.is_draft,
           show_in_ticker = excluded.show_in_ticker,
           sort_order = excluded.sort_order,
           updated_by = excluded.updated_by,
           updated_at = excluded.updated_at`
      )
      .bind(
        item.id,
        item.title,
        item.content,
        item.color,
        item.size,
        item.isUrgent ? 1 : 0,
        item.displaySeconds,
        item.startsAt,
        item.endsAt,
        item.publishedAt || null,
        isActiveFlag,
        isDraftFlag,
        showInTickerFlag,
        sortOrderVal,
        item.createdBy,
        item.updatedBy,
        item.createdAt,
        item.updatedAt
      )
  );
}

export async function deleteNewsD1(db: D1Database, id: string): Promise<boolean> {
  const res = await d1Run(db.prepare('DELETE FROM news WHERE id = ?').bind(id));
  return res.changes > 0;
}

// ---------------------------------------------------------------------------
// Comments, Private Contacts, Likes (Single JOIN Query - Zero N+1), Reports
// ---------------------------------------------------------------------------
export interface D1CommentRecord {
  id: string;
  authorUid: string;
  authorName: string;
  grade: string;
  rating: number;
  content: string;
  avatarUrl: string | null;
  avatarR2Key: string | null;
  attachmentBeforeUrl: string | null;
  attachmentBeforeR2Key: string | null;
  attachmentAfterUrl: string | null;
  attachmentAfterR2Key: string | null;
  targetType: 'general' | 'lesson';
  targetGrade: 'bac1' | 'bac2' | null;
  targetSection: 'js' | 'py' | 'fin' | null;
  chapterNum: number | null;
  lessonOrder: number | null;
  lessonTitle: string | null;
  questionKey: string | null;
  orderCode: string | null;
  source: string | null;
  isVerified: boolean;
  status: 'approved' | 'pending' | 'flagged' | 'hidden';
  likesCount: number;
  reportsCount: number;
  hasLiked: boolean;
  createdAt: string;
  updatedAt: string;
  contactPhone?: string;
  showContactPublicly?: boolean;
}

function mapCommentRow(r: Record<string, unknown>): D1CommentRecord {
  const st = String(r.status || 'approved');
  const status: D1CommentRecord['status'] =
    st === 'pending' || st === 'flagged' || st === 'hidden' ? st : 'approved';
  return {
    id: String(r.id),
    authorUid: String(r.author_uid || ''),
    authorName: String(r.author_name || ''),
    grade: String(r.grade || 'أولى بكالوريا'),
    rating: Math.max(1, Math.min(5, Number(r.rating || 5))),
    content: String(r.content || ''),
    avatarUrl: typeof r.avatar_url === 'string' && r.avatar_url ? r.avatar_url : null,
    avatarR2Key: typeof r.avatar_r2_key === 'string' && r.avatar_r2_key ? r.avatar_r2_key : null,
    attachmentBeforeUrl:
      typeof r.attachment_before_url === 'string' && r.attachment_before_url ? r.attachment_before_url : null,
    attachmentBeforeR2Key:
      typeof r.attachment_before_r2_key === 'string' && r.attachment_before_r2_key
        ? r.attachment_before_r2_key
        : null,
    attachmentAfterUrl:
      typeof r.attachment_after_url === 'string' && r.attachment_after_url ? r.attachment_after_url : null,
    attachmentAfterR2Key:
      typeof r.attachment_after_r2_key === 'string' && r.attachment_after_r2_key ? r.attachment_after_r2_key : null,
    targetType: r.target_type === 'lesson' ? 'lesson' : 'general',
    targetGrade: r.target_grade === 'bac1' || r.target_grade === 'bac2' ? r.target_grade : null,
    targetSection:
      r.target_section === 'js' || r.target_section === 'py' || r.target_section === 'fin' ? r.target_section : null,
    chapterNum: typeof r.chapter_num === 'number' ? r.chapter_num : null,
    lessonOrder: typeof r.lesson_order === 'number' ? r.lesson_order : null,
    lessonTitle: typeof r.lesson_title === 'string' && r.lesson_title ? r.lesson_title : null,
    questionKey: typeof r.question_key === 'string' && r.question_key ? r.question_key : null,
    orderCode: typeof r.order_code === 'string' && r.order_code ? r.order_code : null,
    source: typeof r.source === 'string' && r.source ? r.source : null,
    isVerified: Number(r.is_verified || 0) === 1,
    status,
    likesCount: Math.max(0, Number(r.likes_count || 0)),
    reportsCount: Math.max(0, Number(r.reports_count || 0)),
    hasLiked: Number(r.user_liked || 0) === 1,
    createdAt: String(r.created_at || ''),
    updatedAt: String(r.updated_at || ''),
    ...(typeof r.contact_phone === 'string' ? { contactPhone: r.contact_phone } : {}),
    ...(r.show_contact_publicly !== undefined
      ? { showContactPublicly: Number(r.show_contact_publicly || 0) === 1 }
      : {}),
  };
}

export async function listApprovedCommentsD1(
  db: D1Database,
  opts: { currentUserId: string | null; competitionMode?: boolean; limit?: number }
): Promise<D1CommentRecord[]> {
  const limit = Math.max(1, Math.min(300, opts.limit || 200));
  const wheres = ["c.status = 'approved'"];
  if (opts.competitionMode) {
    wheres.push("c.target_type = 'lesson'");
  }
  const sql = `
    SELECT c.*,
      CASE WHEN cl.user_id IS NOT NULL THEN 1 ELSE 0 END AS user_liked
    FROM comments c
    LEFT JOIN comment_likes cl
      ON cl.comment_id = c.id AND cl.user_id = ?
    WHERE ${wheres.join(' AND ')}
    ORDER BY c.likes_count DESC, c.created_at DESC
    LIMIT ?
  `;
  const rows = await d1All<Record<string, unknown>>(db.prepare(sql).bind(opts.currentUserId || '', limit));
  return rows.map(mapCommentRow);
}

export async function listAllCommentsAdminD1(
  db: D1Database,
  opts?: { limit?: number; offset?: number }
): Promise<D1CommentRecord[]> {
  const limit = Math.max(1, Math.min(500, opts?.limit || 300));
  const offset = Math.max(0, opts?.offset || 0);
  const rows = await d1All<Record<string, unknown>>(
    db
      .prepare(
        `SELECT c.*, pc.contact_phone, pc.show_contact_publicly
         FROM comments c
         LEFT JOIN comment_private_contacts pc ON pc.comment_id = c.id
         ORDER BY c.created_at DESC
         LIMIT ? OFFSET ?`
      )
      .bind(limit, offset)
  );
  return rows.map(mapCommentRow);
}

export async function getCommentByIdD1(db: D1Database, id: string): Promise<D1CommentRecord | null> {
  const row = await d1First<Record<string, unknown>>(
    db
      .prepare(
        `SELECT c.*, pc.contact_phone, pc.show_contact_publicly
         FROM comments c
         LEFT JOIN comment_private_contacts pc ON pc.comment_id = c.id
         WHERE c.id = ? LIMIT 1`
      )
      .bind(id)
  );
  return row ? mapCommentRow(row) : null;
}

export async function hasCommentForOrderCodeD1(db: D1Database, orderCode: string): Promise<boolean> {
  const row = await d1First<{ id: string }>(
    db.prepare('SELECT id FROM comments WHERE upper(order_code) = upper(?) LIMIT 1').bind(orderCode.trim())
  );
  return Boolean(row);
}

export async function createCommentD1(
  db: D1Database,
  c: Omit<D1CommentRecord, 'hasLiked'>,
  contactPhone = ''
): Promise<void> {
  const stmts: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO comments (
           id, author_uid, author_name, grade, rating, content,
           avatar_url, avatar_r2_key, attachment_before_url, attachment_before_r2_key,
           attachment_after_url, attachment_after_r2_key,
           target_type, target_grade, target_section, chapter_num, lesson_order,
           lesson_title, question_key, order_code, source, is_verified, status,
           likes_count, reports_count, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        c.id,
        c.authorUid,
        c.authorName,
        c.grade,
        c.rating,
        c.content,
        c.avatarUrl,
        c.avatarR2Key,
        c.attachmentBeforeUrl,
        c.attachmentBeforeR2Key,
        c.attachmentAfterUrl,
        c.attachmentAfterR2Key,
        c.targetType,
        c.targetGrade,
        c.targetSection,
        c.chapterNum,
        c.lessonOrder,
        c.lessonTitle,
        c.questionKey,
        c.orderCode,
        c.source,
        c.isVerified ? 1 : 0,
        c.status,
        c.likesCount,
        c.reportsCount,
        c.createdAt,
        c.updatedAt
      ),
  ];
  if (contactPhone.trim()) {
    stmts.push(
      db
        .prepare(
          `INSERT INTO comment_private_contacts (comment_id, contact_phone, show_contact_publicly, updated_at)
           VALUES (?, ?, 0, ?)
           ON CONFLICT(comment_id) DO UPDATE SET contact_phone = excluded.contact_phone, updated_at = excluded.updated_at`
        )
        .bind(c.id, contactPhone.trim().slice(0, 40), c.updatedAt)
    );
  }
  await d1Batch(db, stmts);
}

export async function updateCommentD1(
  db: D1Database,
  id: string,
  patch: {
    authorName?: string;
    grade?: string;
    rating?: number;
    content?: string;
    status?: 'approved' | 'pending' | 'flagged' | 'hidden';
    isVerified?: boolean;
  }
): Promise<D1CommentRecord | null> {
  const existing = await getCommentByIdD1(db, id);
  if (!existing) return null;
  const ts = nowIso();
  await d1Run(
    db
      .prepare(
        `UPDATE comments SET
           author_name = ?, grade = ?, rating = ?, content = ?,
           status = ?, is_verified = ?, updated_at = ?
         WHERE id = ?`
      )
      .bind(
        patch.authorName ?? existing.authorName,
        patch.grade ?? existing.grade,
        patch.rating ?? existing.rating,
        patch.content ?? existing.content,
        patch.status ?? existing.status,
        (patch.isVerified ?? existing.isVerified) ? 1 : 0,
        ts,
        id
      )
  );
  return getCommentByIdD1(db, id);
}

export async function deleteCommentD1(db: D1Database, id: string): Promise<D1CommentRecord | null> {
  const existing = await getCommentByIdD1(db, id);
  if (!existing) return null;
  await d1Run(db.prepare('DELETE FROM comments WHERE id = ?').bind(id));
  return existing;
}

export async function toggleCommentLikeD1(
  db: D1Database,
  commentId: string,
  userId: string
): Promise<{ exists: boolean; liked: boolean; count: number }> {
  const comment = await d1First<{ likes_count: number }>(
    db.prepare('SELECT likes_count FROM comments WHERE id = ? LIMIT 1').bind(commentId)
  );
  if (!comment) return { exists: false, liked: false, count: 0 };

  const likedRow = await d1First<{ comment_id: string }>(
    db
      .prepare('SELECT comment_id FROM comment_likes WHERE comment_id = ? AND user_id = ? LIMIT 1')
      .bind(commentId, userId)
  );
  const ts = nowIso();

  if (likedRow) {
    const nextCount = Math.max(0, Number(comment.likes_count || 0) - 1);
    await d1Batch(db, [
      db.prepare('DELETE FROM comment_likes WHERE comment_id = ? AND user_id = ?').bind(commentId, userId),
      db
        .prepare('UPDATE comments SET likes_count = MAX(0, likes_count - 1), updated_at = ? WHERE id = ?')
        .bind(ts, commentId),
    ]);
    const refreshed = await d1First<{ likes_count: number }>(
      db.prepare('SELECT likes_count FROM comments WHERE id = ? LIMIT 1').bind(commentId)
    );
    return { exists: true, liked: false, count: Number(refreshed?.likes_count ?? nextCount) };
  }

  const nextCount = Math.max(0, Number(comment.likes_count || 0)) + 1;
  await d1Batch(db, [
    db
      .prepare('INSERT OR IGNORE INTO comment_likes (comment_id, user_id, created_at) VALUES (?, ?, ?)')
      .bind(commentId, userId, ts),
    db
      .prepare('UPDATE comments SET likes_count = likes_count + 1, updated_at = ? WHERE id = ?')
      .bind(ts, commentId),
  ]);
  const refreshed = await d1First<{ likes_count: number }>(
    db.prepare('SELECT likes_count FROM comments WHERE id = ? LIMIT 1').bind(commentId)
  );
  return { exists: true, liked: true, count: Number(refreshed?.likes_count ?? nextCount) };
}

export async function reportCommentD1(
  db: D1Database,
  commentId: string,
  userId: string,
  reason: string
): Promise<{ exists: boolean; alreadyReported: boolean; reportsCount: number; status: string }> {
  const comment = await d1First<{ reports_count: number; status: string }>(
    db.prepare('SELECT reports_count, status FROM comments WHERE id = ? LIMIT 1').bind(commentId)
  );
  if (!comment) {
    return { exists: false, alreadyReported: false, reportsCount: 0, status: 'approved' };
  }

  const existingReport = await d1First<{ comment_id: string }>(
    db
      .prepare('SELECT comment_id FROM comment_reports WHERE comment_id = ? AND user_id = ? LIMIT 1')
      .bind(commentId, userId)
  );
  if (existingReport) {
    return {
      exists: true,
      alreadyReported: true,
      reportsCount: Number(comment.reports_count || 0),
      status: comment.status,
    };
  }

  const ts = nowIso();
  const nextCount = Number(comment.reports_count || 0) + 1;
  const nextStatus = nextCount >= 3 && comment.status === 'approved' ? 'flagged' : comment.status;

  await d1Batch(db, [
    db
      .prepare('INSERT INTO comment_reports (comment_id, user_id, reason, created_at) VALUES (?, ?, ?, ?)')
      .bind(commentId, userId, reason.slice(0, 400), ts),
    db
      .prepare('UPDATE comments SET reports_count = ?, status = ?, updated_at = ? WHERE id = ?')
      .bind(nextCount, nextStatus, ts, commentId),
  ]);

  return {
    exists: true,
    alreadyReported: false,
    reportsCount: nextCount,
    status: nextStatus,
  };
}

// ---------------------------------------------------------------------------
// Tool Likes & Counters
// ---------------------------------------------------------------------------
export async function getToolLikesStateD1(
  db: D1Database,
  userId: string | null
): Promise<{ count: number; liked: boolean }> {
  const counterRow = await d1First<{ count: number }>(
    db.prepare("SELECT count FROM tool_counters WHERE id = 'tool' LIMIT 1")
  );
  let liked = false;
  if (userId) {
    const likeRow = await d1First<{ user_id: string }>(
      db.prepare("SELECT user_id FROM tool_likes WHERE user_id = ? AND item_key = 'tool' LIMIT 1").bind(userId)
    );
    liked = Boolean(likeRow);
  }
  return { count: Math.max(0, Number(counterRow?.count || 0)), liked };
}

export async function toggleToolLikeD1(
  db: D1Database,
  userId: string
): Promise<{ count: number; liked: boolean }> {
  const existing = await d1First<{ user_id: string }>(
    db.prepare("SELECT user_id FROM tool_likes WHERE user_id = ? AND item_key = 'tool' LIMIT 1").bind(userId)
  );
  const counterRow = await d1First<{ count: number }>(
    db.prepare("SELECT count FROM tool_counters WHERE id = 'tool' LIMIT 1")
  );
  const current = Math.max(0, Number(counterRow?.count || 0));
  const ts = nowIso();

  if (existing) {
    const next = Math.max(0, current - 1);
    await d1Batch(db, [
      db.prepare("DELETE FROM tool_likes WHERE user_id = ? AND item_key = 'tool'").bind(userId),
      db
        .prepare(
          `INSERT INTO tool_counters (id, count, updated_at) VALUES ('tool', ?, ?)
           ON CONFLICT(id) DO UPDATE SET count = MAX(0, tool_counters.count - 1), updated_at = excluded.updated_at`
        )
        .bind(next, ts),
    ]);
    const after = await d1First<{ count: number }>(
      db.prepare("SELECT count FROM tool_counters WHERE id = 'tool' LIMIT 1")
    );
    return { liked: false, count: Math.max(0, Number(after?.count ?? next)) };
  }

  const next = current + 1;
  await d1Batch(db, [
    db.prepare("INSERT OR IGNORE INTO tool_likes (user_id, item_key, created_at) VALUES (?, 'tool', ?)").bind(userId, ts),
    db
      .prepare(
        `INSERT INTO tool_counters (id, count, updated_at) VALUES ('tool', 1, ?)
         ON CONFLICT(id) DO UPDATE SET count = tool_counters.count + 1, updated_at = excluded.updated_at`
      )
      .bind(ts),
  ]);
  const after = await d1First<{ count: number }>(
    db.prepare("SELECT count FROM tool_counters WHERE id = 'tool' LIMIT 1")
  );
  return { liked: true, count: Math.max(0, Number(after?.count ?? next)) };
}

// ---------------------------------------------------------------------------
// Polls, Options & Votes (Transactional Consistency)
// ---------------------------------------------------------------------------
export interface D1PollOption {
  key: string;
  label: string;
  count: number;
}

export interface D1PollRecord {
  id: string;
  question: string;
  isOpen: boolean;
  allowMessage: boolean;
  startsAt: string | null;
  endsAt: string | null;
  totalVotes: number;
  options: D1PollOption[];
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function listPollsD1(db: D1Database): Promise<D1PollRecord[]> {
  const pollRows = await d1All<Record<string, unknown>>(
    db.prepare('SELECT * FROM polls ORDER BY created_at DESC LIMIT 50')
  );
  if (pollRows.length === 0) return [];
  const optRows = await d1All<Record<string, unknown>>(
    db.prepare('SELECT * FROM poll_options ORDER BY poll_id ASC, sort_order ASC')
  );
  const optsByPoll = new Map<string, D1PollOption[]>();
  for (const o of optRows) {
    const pid = String(o.poll_id);
    const list = optsByPoll.get(pid) || [];
    list.push({
      key: String(o.option_key),
      label: String(o.label),
      count: Math.max(0, Number(o.votes_count || 0)),
    });
    optsByPoll.set(pid, list);
  }
  return pollRows.map((p) => {
    const pid = String(p.id);
    const options = optsByPoll.get(pid) || [];
    return {
      id: pid,
      question: String(p.question || ''),
      isOpen: Number(p.is_open ?? 1) === 1,
      allowMessage: Number(p.allow_message || 0) === 1,
      startsAt: typeof p.starts_at === 'string' && p.starts_at ? p.starts_at : null,
      endsAt: typeof p.ends_at === 'string' && p.ends_at ? p.ends_at : null,
      totalVotes: options.reduce((s, o) => s + o.count, 0) || Math.max(0, Number(p.total_votes || 0)),
      options,
      createdBy: typeof p.created_by === 'string' ? p.created_by : null,
      updatedBy: typeof p.updated_by === 'string' ? p.updated_by : null,
      createdAt: String(p.created_at || ''),
      updatedAt: String(p.updated_at || ''),
    };
  });
}

export async function getUserPollVoteD1(
  db: D1Database,
  pollId: string,
  userId: string
): Promise<string | null> {
  const row = await d1First<{ option_key: string }>(
    db.prepare('SELECT option_key FROM poll_votes WHERE poll_id = ? AND user_id = ? LIMIT 1').bind(pollId, userId)
  );
  return row ? row.option_key : null;
}

export async function upsertPollD1(db: D1Database, poll: D1PollRecord, replaceOptions = true): Promise<void> {
  const stmts: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO polls (
           id, question, is_open, allow_message, starts_at, ends_at, total_votes,
           created_by, updated_by, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           question = excluded.question,
           is_open = excluded.is_open,
           allow_message = excluded.allow_message,
           starts_at = excluded.starts_at,
           ends_at = excluded.ends_at,
           total_votes = excluded.total_votes,
           updated_by = excluded.updated_by,
           updated_at = excluded.updated_at`
      )
      .bind(
        poll.id,
        poll.question,
        poll.isOpen ? 1 : 0,
        poll.allowMessage ? 1 : 0,
        poll.startsAt,
        poll.endsAt,
        poll.totalVotes,
        poll.createdBy,
        poll.updatedBy,
        poll.createdAt,
        poll.updatedAt
      ),
  ];

  if (replaceOptions) {
    stmts.push(db.prepare('DELETE FROM poll_options WHERE poll_id = ?').bind(poll.id));
  }
  poll.options.forEach((o, idx) => {
    stmts.push(
      db
        .prepare(
          `INSERT INTO poll_options (poll_id, option_key, label, votes_count, sort_order)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(poll_id, option_key) DO UPDATE SET
             label = excluded.label,
             votes_count = MAX(poll_options.votes_count, excluded.votes_count),
             sort_order = excluded.sort_order`
        )
        .bind(poll.id, o.key, o.label, Math.max(0, o.count), idx)
    );
  });

  await d1Batch(db, stmts);
}

export async function castPollVoteD1(
  db: D1Database,
  params: {
    pollId: string;
    userId: string;
    optionKey: string;
    message?: string | null;
    userName?: string | null;
    userEmail?: string | null;
    userGrade?: string | null;
  }
): Promise<{ alreadySameVote: boolean; prevChoice: string | null }> {
  const existingVote = await d1First<{ option_key: string }>(
    db
      .prepare('SELECT option_key FROM poll_votes WHERE poll_id = ? AND user_id = ? LIMIT 1')
      .bind(params.pollId, params.userId)
  );
  const ts = nowIso();

  if (existingVote && existingVote.option_key === params.optionKey && !params.message) {
    return { alreadySameVote: true, prevChoice: existingVote.option_key };
  }

  const stmts: D1PreparedStatement[] = [];
  if (existingVote && existingVote.option_key !== params.optionKey) {
    stmts.push(
      db
        .prepare(
          'UPDATE poll_options SET votes_count = MAX(0, votes_count - 1) WHERE poll_id = ? AND option_key = ?'
        )
        .bind(params.pollId, existingVote.option_key)
    );
    stmts.push(
      db
        .prepare('UPDATE poll_options SET votes_count = votes_count + 1 WHERE poll_id = ? AND option_key = ?')
        .bind(params.pollId, params.optionKey)
    );
  } else if (!existingVote) {
    stmts.push(
      db
        .prepare('UPDATE poll_options SET votes_count = votes_count + 1 WHERE poll_id = ? AND option_key = ?')
        .bind(params.pollId, params.optionKey)
    );
    stmts.push(
      db
        .prepare('UPDATE polls SET total_votes = total_votes + 1, updated_at = ? WHERE id = ?')
        .bind(ts, params.pollId)
    );
  }

  stmts.push(
    db
      .prepare(
        `INSERT INTO poll_votes (poll_id, user_id, option_key, message, user_name, user_email, user_grade, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(poll_id, user_id) DO UPDATE SET
           option_key = excluded.option_key,
           message = COALESCE(excluded.message, poll_votes.message),
           user_name = COALESCE(excluded.user_name, poll_votes.user_name),
           user_email = COALESCE(excluded.user_email, poll_votes.user_email),
           user_grade = COALESCE(excluded.user_grade, poll_votes.user_grade),
           updated_at = excluded.updated_at`
      )
      .bind(
        params.pollId,
        params.userId,
        params.optionKey,
        params.message ?? null,
        params.userName ?? null,
        params.userEmail ?? null,
        params.userGrade ?? null,
        ts,
        ts
      )
  );

  await d1Batch(db, stmts);
  return { alreadySameVote: false, prevChoice: existingVote?.option_key || null };
}

export async function resetPollVotesD1(db: D1Database, pollId: string, updatedBy: string): Promise<boolean> {
  const exists = await d1First<{ id: string }>(db.prepare('SELECT id FROM polls WHERE id = ? LIMIT 1').bind(pollId));
  if (!exists) return false;
  const ts = nowIso();
  await d1Batch(db, [
    db.prepare('DELETE FROM poll_votes WHERE poll_id = ?').bind(pollId),
    db.prepare('UPDATE poll_options SET votes_count = 0 WHERE poll_id = ?').bind(pollId),
    db.prepare('UPDATE polls SET total_votes = 0, updated_by = ?, updated_at = ? WHERE id = ?').bind(updatedBy, ts, pollId),
  ]);
  return true;
}

export async function deletePollD1(db: D1Database, pollId: string): Promise<boolean> {
  const res = await d1Run(db.prepare('DELETE FROM polls WHERE id = ?').bind(pollId));
  return res.changes > 0;
}

export async function listPollVotesAdminD1(db: D1Database, pollId: string) {
  return d1All<Record<string, unknown>>(
    db
      .prepare('SELECT * FROM poll_votes WHERE poll_id = ? ORDER BY created_at DESC LIMIT 1000')
      .bind(pollId)
  );
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------
export interface D1OrderRecord {
  id: string;
  orderCode: string;
  authorUid: string;
  userSerialNumber: string | null;
  userEmail: string | null;
  fullName: string;
  grade: 'bac1' | 'bac2';
  platformLabel: string;
  sectionDetails: string;
  platformUsername: string;
  encryptedPassword: string | null;
  passwordIv: string | null;
  passwordAuthTag: string | null;
  credentialsPurged: boolean;
  oldPrice: number;
  finalPrice: number;
  offerApplied: boolean;
  paymentMethod: string;
  paymentStatus: 'unpaid' | 'pending_verification' | 'pending_review' | 'paid' | 'refunded';
  subscriptionStatus: 'pending_confirmation' | 'confirmed' | 'active' | 'expired' | 'cancelled';
  status: 'new' | 'reviewing' | 'completed' | 'cancelled';
  adminNote: string | null;
  source: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  changeLog: Array<Record<string, unknown>>;
  createdAt: string;
  updatedAt: string;
}

function mapOrderRow(r: Record<string, unknown>): D1OrderRecord {
  const st = String(r.status || 'new');
  const status: D1OrderRecord['status'] =
    st === 'reviewing' || st === 'completed' || st === 'cancelled' ? st : 'new';
  const pst = String(r.payment_status || 'pending_verification');
  const paymentStatus: D1OrderRecord['paymentStatus'] =
    pst === 'pending_verification' ||
    pst === 'pending_review' ||
    pst === 'paid' ||
    pst === 'refunded' ||
    pst === 'unpaid'
      ? pst
      : 'pending_verification';
  const sst = String(r.subscription_status || 'pending_confirmation');
  const subscriptionStatus: D1OrderRecord['subscriptionStatus'] =
    sst === 'confirmed' || sst === 'active' || sst === 'expired' || sst === 'cancelled'
      ? sst
      : 'pending_confirmation';

  return {
    id: String(r.id),
    orderCode: String(r.order_code || ''),
    authorUid: String(r.author_uid || 'guest_order'),
    userSerialNumber: typeof r.user_serial_number === 'string' && r.user_serial_number ? r.user_serial_number : null,
    userEmail: typeof r.user_email === 'string' && r.user_email ? r.user_email : null,
    fullName: String(r.full_name || ''),
    grade: r.grade === 'bac2' ? 'bac2' : 'bac1',
    platformLabel: String(r.platform_label || 'QUREO'),
    sectionDetails: String(r.section_details || ''),
    platformUsername: String(r.platform_username || '-'),
    encryptedPassword: typeof r.encrypted_password === 'string' ? r.encrypted_password : null,
    passwordIv: typeof r.password_iv === 'string' ? r.password_iv : null,
    passwordAuthTag: typeof r.password_auth_tag === 'string' ? r.password_auth_tag : null,
    credentialsPurged: Number(r.credentials_purged || 0) === 1,
    oldPrice: Number(r.old_price || 0),
    finalPrice: Number(r.final_price || 0),
    offerApplied: Number(r.offer_applied || 0) === 1,
    paymentMethod: String(r.payment_method || ''),
    paymentStatus,
    subscriptionStatus,
    status,
    adminNote: typeof r.admin_note === 'string' && r.admin_note ? r.admin_note : null,
    source: String(r.source || 'web'),
    reviewedBy: typeof r.reviewed_by === 'string' && r.reviewed_by ? r.reviewed_by : null,
    reviewedAt: typeof r.reviewed_at === 'string' && r.reviewed_at ? r.reviewed_at : null,
    changeLog: safeJsonParse<Array<Record<string, unknown>>>(r.change_log_json, []),
    createdAt: String(r.created_at || ''),
    updatedAt: String(r.updated_at || ''),
  };
}

export async function createOrderD1(db: D1Database, ord: D1OrderRecord): Promise<void> {
  await d1Run(
    db
      .prepare(
        `INSERT INTO orders (
           id, order_code, author_uid, user_serial_number, user_email, full_name, grade,
           platform_label, section_details, platform_username,
           encrypted_password, password_iv, password_auth_tag, credentials_purged,
           old_price, final_price, offer_applied, payment_method, payment_status,
           subscription_status, status, admin_note, source, reviewed_by, reviewed_at,
           change_log_json, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        ord.id,
        ord.orderCode,
        ord.authorUid,
        ord.userSerialNumber,
        ord.userEmail,
        ord.fullName,
        ord.grade,
        ord.platformLabel,
        ord.sectionDetails,
        ord.platformUsername,
        ord.encryptedPassword,
        ord.passwordIv,
        ord.passwordAuthTag,
        ord.credentialsPurged ? 1 : 0,
        ord.oldPrice,
        ord.finalPrice,
        ord.offerApplied ? 1 : 0,
        ord.paymentMethod,
        ord.paymentStatus,
        ord.subscriptionStatus,
        ord.status,
        ord.adminNote,
        ord.source,
        ord.reviewedBy,
        ord.reviewedAt,
        JSON.stringify(ord.changeLog || []),
        ord.createdAt,
        ord.updatedAt
      )
  );
}

export async function getOrderByIdD1(db: D1Database, id: string): Promise<D1OrderRecord | null> {
  const row = await d1First<Record<string, unknown>>(
    db.prepare('SELECT * FROM orders WHERE id = ? LIMIT 1').bind(id)
  );
  return row ? mapOrderRow(row) : null;
}

export async function getOrderByCodeD1(db: D1Database, orderCode: string): Promise<D1OrderRecord | null> {
  const row = await d1First<Record<string, unknown>>(
    db.prepare('SELECT * FROM orders WHERE upper(order_code) = upper(?) LIMIT 1').bind(orderCode.trim())
  );
  return row ? mapOrderRow(row) : null;
}

export async function listOrdersD1(
  db: D1Database,
  opts?: { limit?: number; offset?: number; status?: string; search?: string }
): Promise<D1OrderRecord[]> {
  const wheres: string[] = [];
  const binds: unknown[] = [];
  if (opts?.status && opts.status !== 'all') {
    wheres.push('status = ?');
    binds.push(opts.status);
  }
  if (opts?.search?.trim()) {
    const q = `%${opts.search.trim().toLowerCase()}%`;
    wheres.push('(lower(order_code) LIKE ? OR lower(full_name) LIKE ? OR lower(platform_username) LIKE ?)');
    binds.push(q, q, q);
  }
  const whereClause = wheres.length > 0 ? `WHERE ${wheres.join(' AND ')}` : '';
  const limit = Math.max(1, Math.min(2000, opts?.limit || 1000));
  const offset = Math.max(0, opts?.offset || 0);
  const rows = await d1All<Record<string, unknown>>(
    db.prepare(`SELECT * FROM orders ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(...binds, limit, offset)
  );
  return rows.map(mapOrderRow);
}

export async function updateOrderGuardedD1(
  db: D1Database,
  id: string,
  expectedCurrentStatus: string | null,
  nextValues: {
    status: string;
    paymentStatus: string;
    subscriptionStatus: string;
    adminNote: string | null;
    credentialsPurged: boolean;
    encryptedPassword: string | null;
    passwordIv: string | null;
    passwordAuthTag: string | null;
    reviewedBy: string | null;
    reviewedAt: string | null;
    changeLog: Array<Record<string, unknown>>;
  }
): Promise<{ ok: true; order: D1OrderRecord } | { ok: false; reason: 'not_found' | 'conflict'; currentStatus?: string }> {
  const existing = await getOrderByIdD1(db, id);
  if (!existing) return { ok: false, reason: 'not_found' };
  if (expectedCurrentStatus && existing.status !== expectedCurrentStatus) {
    return { ok: false, reason: 'conflict', currentStatus: existing.status };
  }
  const ts = nowIso();
  const res = await d1Run(
    db
      .prepare(
        `UPDATE orders SET
           status = ?, payment_status = ?, subscription_status = ?, admin_note = ?,
           credentials_purged = ?, encrypted_password = ?, password_iv = ?, password_auth_tag = ?,
           reviewed_by = ?, reviewed_at = ?, change_log_json = ?, updated_at = ?
         WHERE id = ? AND (? IS NULL OR status = ?)`
      )
      .bind(
        nextValues.status,
        nextValues.paymentStatus,
        nextValues.subscriptionStatus,
        nextValues.adminNote,
        nextValues.credentialsPurged ? 1 : 0,
        nextValues.encryptedPassword,
        nextValues.passwordIv,
        nextValues.passwordAuthTag,
        nextValues.reviewedBy,
        nextValues.reviewedAt,
        JSON.stringify(nextValues.changeLog),
        ts,
        id,
        expectedCurrentStatus,
        expectedCurrentStatus
      )
  );
  if (res.changes === 0) {
    const latest = await getOrderByIdD1(db, id);
    return latest
      ? { ok: false, reason: 'conflict', currentStatus: latest.status }
      : { ok: false, reason: 'not_found' };
  }
  const updated = (await getOrderByIdD1(db, id))!;
  return { ok: true, order: updated };
}

export async function deleteOrderD1(db: D1Database, id: string): Promise<boolean> {
  const res = await d1Run(db.prepare('DELETE FROM orders WHERE id = ?').bind(id));
  return res.changes > 0;
}

// ---------------------------------------------------------------------------
// Question Stats & Question Reports
// ---------------------------------------------------------------------------
export async function getQuestionStatsAggregatedD1(db: D1Database): Promise<{
  totalCopies: number;
  copyCounts: Record<string, number>;
  topQuestions: Array<{
    questionKey: string;
    grade: string;
    section: string;
    chapterNum: number;
    qIndex: number;
    questionTitle: string;
    copyCount: number;
  }>;
}> {
  const rows = await d1All<Record<string, unknown>>(
    db.prepare('SELECT * FROM question_stats WHERE copy_count > 0 ORDER BY copy_count DESC, updated_at DESC LIMIT 2000')
  );
  let totalCopies = 0;
  const copyCounts: Record<string, number> = {};
  const topQuestions: Array<{
    questionKey: string;
    grade: string;
    section: string;
    chapterNum: number;
    qIndex: number;
    questionTitle: string;
    copyCount: number;
  }> = [];

  for (const r of rows) {
    const key = String(r.question_key);
    const c = Math.max(0, Number(r.copy_count || 0));
    copyCounts[key] = c;
    totalCopies += c;
    if (topQuestions.length < 6) {
      topQuestions.push({
        questionKey: key,
        grade: r.grade === 'bac2' ? 'bac2' : 'bac1',
        section: r.section === 'py' || r.section === 'fin' ? String(r.section) : 'js',
        chapterNum: Number(r.chapter_num || 1),
        qIndex: Number(r.q_index || 0),
        questionTitle: String(r.question_title || ''),
        copyCount: c,
      });
    }
  }
  return { totalCopies, copyCounts, topQuestions };
}

export async function incrementQuestionCopyD1(
  db: D1Database,
  params: {
    questionKey: string;
    grade: 'bac1' | 'bac2';
    section: 'js' | 'py' | 'fin';
    chapterNum: number;
    qIndex: number;
    questionTitle: string;
  }
): Promise<number> {
  const ts = nowIso();
  await d1Run(
    db
      .prepare(
        `INSERT INTO question_stats (
           question_key, grade, section, chapter_num, q_index, question_title, copy_count, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, 1, ?)
         ON CONFLICT(question_key) DO UPDATE SET
           copy_count = question_stats.copy_count + 1,
           question_title = CASE WHEN length(excluded.question_title) > 0 THEN excluded.question_title ELSE question_stats.question_title END,
           updated_at = excluded.updated_at`
      )
      .bind(
        params.questionKey,
        params.grade,
        params.section,
        params.chapterNum,
        params.qIndex,
        params.questionTitle.slice(0, 300),
        ts
      )
  );
  const row = await d1First<{ copy_count: number }>(
    db.prepare('SELECT copy_count FROM question_stats WHERE question_key = ? LIMIT 1').bind(params.questionKey)
  );
  return Math.max(1, Number(row?.copy_count || 1));
}

export async function listQuestionReportsD1(db: D1Database, limit = 500) {
  const rows = await d1All<Record<string, unknown>>(
    db.prepare('SELECT * FROM question_reports ORDER BY created_at DESC LIMIT ?').bind(limit)
  );
  return rows.map((r) => {
    const rawSt = String(r.status || 'pending');
    const normalizedStatus =
      rawSt === 'resolved' || rawSt === 'dismissed' || rawSt === 'reviewed' || rawSt === 'pending'
        ? rawSt
        : 'pending';
    return {
      id: String(r.id),
      questionKey: String(r.question_key),
      grade: String(r.grade || 'bac1'),
      section: String(r.section || 'js'),
      chapterNum: Number(r.chapter_num || 1),
      questionTitle: String(r.question_title || ''),
      userId: String(r.user_id || 'guest'),
      userName: String(r.user_name || 'طالب'),
      reason: String(r.reason || ''),
      status: normalizedStatus,
      adminNote: typeof r.admin_note === 'string' ? r.admin_note : null,
      createdAt: String(r.created_at || ''),
      updatedAt: String(r.updated_at || ''),
    };
  });
}

export async function getQuestionReportByIdD1(db: D1Database, id: string) {
  const r = await d1First<Record<string, unknown>>(
    db.prepare('SELECT * FROM question_reports WHERE id = ? LIMIT 1').bind(id)
  );
  if (!r) return null;
  const rawSt = String(r.status || 'pending');
  return {
    id: String(r.id),
    questionKey: String(r.question_key),
    grade: String(r.grade || 'bac1'),
    section: String(r.section || 'js'),
    chapterNum: Number(r.chapter_num || 1),
    questionTitle: String(r.question_title || ''),
    userId: String(r.user_id || 'guest'),
    userName: String(r.user_name || 'طالب'),
    reason: String(r.reason || ''),
    status:
      rawSt === 'resolved' || rawSt === 'dismissed' || rawSt === 'reviewed' || rawSt === 'pending'
        ? rawSt
        : 'pending',
    adminNote: typeof r.admin_note === 'string' ? r.admin_note : null,
    createdAt: String(r.created_at || ''),
    updatedAt: String(r.updated_at || ''),
  };
}

export async function createQuestionReportD1(
  db: D1Database,
  rep: {
    id: string;
    questionKey: string;
    grade: string;
    section: string;
    chapterNum: number;
    questionTitle: string;
    userId: string;
    userName: string;
    reason: string;
  }
): Promise<void> {
  const ts = nowIso();
  await d1Run(
    db
      .prepare(
        `INSERT INTO question_reports (
           id, question_key, grade, section, chapter_num, question_title,
           user_id, user_name, reason, status, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)`
      )
      .bind(
        rep.id,
        rep.questionKey,
        rep.grade,
        rep.section,
        rep.chapterNum,
        rep.questionTitle,
        rep.userId,
        rep.userName,
        rep.reason,
        ts,
        ts
      )
  );
}

export async function updateQuestionReportD1(
  db: D1Database,
  id: string,
  status: string,
  adminNote: string | null
): Promise<boolean> {
  const res = await d1Run(
    db
      .prepare('UPDATE question_reports SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?')
      .bind(status, adminNote, nowIso(), id)
  );
  return res.changes > 0;
}

export async function deleteQuestionReportD1(db: D1Database, id: string): Promise<boolean> {
  const res = await d1Run(db.prepare('DELETE FROM question_reports WHERE id = ?').bind(id));
  return res.changes > 0;
}

// ---------------------------------------------------------------------------
// Library Bundles & Overrides
// ---------------------------------------------------------------------------
export async function getLibraryBundleD1(db: D1Database, grade: string, section: string) {
  const id = `${grade}_${section}`;
  const row = await d1First<Record<string, unknown>>(
    db.prepare('SELECT * FROM library_bundles WHERE id = ? LIMIT 1').bind(id)
  );
  if (!row) return null;
  return {
    id,
    grade: String(row.grade),
    section: String(row.section),
    chapters: safeJsonParse<Array<{ num: number; title?: string }>>(row.chapters_json, []),
    questions: safeJsonParse<Array<{ chapterNum: number; qIndex: number; q: string; a: string; code?: boolean }>>(
      row.questions_json,
      []
    ),
  };
}

export async function upsertLibraryBundleD1(
  db: D1Database,
  params: {
    id: string;
    grade: string;
    section: string;
    chapters: unknown[];
    questions: unknown[];
    updatedBy?: string;
  }
): Promise<void> {
  const ts = nowIso();
  await d1Run(
    db
      .prepare(
        `INSERT INTO library_bundles (id, grade, section, chapters_json, questions_json, updated_by, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           chapters_json = excluded.chapters_json,
           questions_json = excluded.questions_json,
           updated_by = excluded.updated_by,
           updated_at = excluded.updated_at`
      )
      .bind(
        params.id,
        params.grade,
        params.section,
        JSON.stringify(params.chapters),
        JSON.stringify(params.questions),
        params.updatedBy || 'admin',
        ts
      )
  );
}

export async function listLibraryOverridesD1(db: D1Database, grade: string, section: string) {
  const rows = await d1All<Record<string, unknown>>(
    db
      .prepare('SELECT * FROM library_overrides WHERE grade = ? AND section = ? LIMIT 1000')
      .bind(grade, section)
  );
  return rows.map((r) => ({
    id: String(r.id),
    grade: r.grade === 'bac2' ? ('bac2' as const) : ('bac1' as const),
    section: r.section === 'py' || r.section === 'fin' ? (r.section as 'py' | 'fin') : ('js' as const),
    chapterNum: Number(r.chapter_num || 1),
    qIndex: Number(r.q_index || 0),
    qText: String(r.q_text || ''),
    aText: String(r.a_text || ''),
    isCode: Number(r.is_code || 0) === 1,
    deleted: Number(r.deleted || 0) === 1,
    updatedAt: String(r.updated_at || ''),
    updatedBy: typeof r.updated_by === 'string' ? r.updated_by : null,
  }));
}

export async function upsertLibraryOverrideD1(
  db: D1Database,
  ov: {
    id: string;
    grade: string;
    section: string;
    chapterNum: number;
    qIndex: number;
    qText: string;
    aText: string;
    isCode: boolean;
    deleted: boolean;
    updatedBy: string | null;
  }
): Promise<void> {
  const ts = nowIso();
  await d1Run(
    db
      .prepare(
        `INSERT INTO library_overrides (
           id, grade, section, chapter_num, q_index, q_text, a_text, is_code, deleted, updated_by, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           q_text = excluded.q_text,
           a_text = excluded.a_text,
           is_code = excluded.is_code,
           deleted = excluded.deleted,
           updated_by = excluded.updated_by,
           updated_at = excluded.updated_at`
      )
      .bind(
        ov.id,
        ov.grade,
        ov.section,
        ov.chapterNum,
        ov.qIndex,
        ov.qText,
        ov.aText,
        ov.isCode ? 1 : 0,
        ov.deleted ? 1 : 0,
        ov.updatedBy,
        ts
      )
  );
}

// ---------------------------------------------------------------------------
// Analytics Daily & Events
// ---------------------------------------------------------------------------
export interface D1DailyAnalyticsRow {
  day: string;
  visits: number;
  uniqueVisitors: number;
  libraryOpens: number;
  searches: number;
  levelViews: Record<string, { grade: string; section: string; chapterNum: number; views: number }>;
  searchTerms: Record<string, { query: string; count: number; zeroResults: number }>;
  updatedAt: string;
}

export async function listAnalyticsDailyD1(db: D1Database): Promise<D1DailyAnalyticsRow[]> {
  const rows = await d1All<Record<string, unknown>>(
    db.prepare('SELECT * FROM analytics_daily ORDER BY day ASC LIMIT 1500')
  );
  return rows.map((r) => ({
    day: String(r.day),
    visits: Math.max(0, Number(r.visits || 0)),
    uniqueVisitors: Math.max(0, Number(r.unique_visitors || 0)),
    libraryOpens: Math.max(0, Number(r.library_opens || 0)),
    searches: Math.max(0, Number(r.searches || 0)),
    levelViews: safeJsonParse(r.level_views_json, {}),
    searchTerms: safeJsonParse(r.search_terms_json, {}),
    updatedAt: String(r.updated_at || ''),
  }));
}

export async function mergeAnalyticsDailyDeltaD1(
  db: D1Database,
  delta: {
    day: string;
    visits: number;
    uniqueVisitors: number;
    libraryOpens: number;
    searches: number;
    levelViews: Record<string, { grade: string; section: string; chapterNum: number; views: number }>;
    searchTerms: Record<string, { query: string; count: number; zeroResults: number }>;
  },
  mode: 'add' | 'max' = 'add'
): Promise<void> {
  const existing = await d1First<Record<string, unknown>>(
    db.prepare('SELECT * FROM analytics_daily WHERE day = ? LIMIT 1').bind(delta.day)
  );
  const ts = nowIso();
  const prevLevels = existing
    ? safeJsonParse<Record<string, { grade: string; section: string; chapterNum: number; views: number }>>(
        existing.level_views_json,
        {}
      )
    : {};
  const prevTerms = existing
    ? safeJsonParse<Record<string, { query: string; count: number; zeroResults: number }>>(
        existing.search_terms_json,
        {}
      )
    : {};

  for (const [k, v] of Object.entries(delta.levelViews || {})) {
    const prev = prevLevels[k];
    prevLevels[k] = {
      grade: v.grade,
      section: v.section,
      chapterNum: v.chapterNum,
      views: mode === 'add' ? (prev?.views || 0) + v.views : Math.max(prev?.views || 0, v.views),
    };
  }
  for (const [k, v] of Object.entries(delta.searchTerms || {})) {
    const prev = prevTerms[k];
    prevTerms[k] = {
      query: v.query,
      count: mode === 'add' ? (prev?.count || 0) + v.count : Math.max(prev?.count || 0, v.count),
      zeroResults:
        mode === 'add'
          ? (prev?.zeroResults || 0) + v.zeroResults
          : Math.max(prev?.zeroResults || 0, v.zeroResults),
    };
  }

  const nextVisits = existing
    ? mode === 'add'
      ? Number(existing.visits || 0) + delta.visits
      : Math.max(Number(existing.visits || 0), delta.visits)
    : delta.visits;
  const nextUnique = existing
    ? mode === 'add'
      ? Number(existing.unique_visitors || 0) + delta.uniqueVisitors
      : Math.max(Number(existing.unique_visitors || 0), delta.uniqueVisitors)
    : delta.uniqueVisitors;
  const nextOpens = existing
    ? mode === 'add'
      ? Number(existing.library_opens || 0) + delta.libraryOpens
      : Math.max(Number(existing.library_opens || 0), delta.libraryOpens)
    : delta.libraryOpens;
  const nextSearches = existing
    ? mode === 'add'
      ? Number(existing.searches || 0) + delta.searches
      : Math.max(Number(existing.searches || 0), delta.searches)
    : delta.searches;

  await d1Run(
    db
      .prepare(
        `INSERT INTO analytics_daily (day, visits, unique_visitors, library_opens, searches, level_views_json, search_terms_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(day) DO UPDATE SET
           visits = excluded.visits,
           unique_visitors = excluded.unique_visitors,
           library_opens = excluded.library_opens,
           searches = excluded.searches,
           level_views_json = excluded.level_views_json,
           search_terms_json = excluded.search_terms_json,
           updated_at = excluded.updated_at`
      )
      .bind(
        delta.day,
        nextVisits,
        nextUnique,
        nextOpens,
        nextSearches,
        JSON.stringify(prevLevels),
        JSON.stringify(prevTerms),
        ts
      )
  );
}

export async function listAnalyticsEventsD1(db: D1Database, limit = 400) {
  const rows = await d1All<Record<string, unknown>>(
    db.prepare('SELECT * FROM analytics_events ORDER BY created_at DESC LIMIT ?').bind(limit)
  );
  return rows.map((r) => ({
    id: String(r.id),
    eventType: String(r.event_type || ''),
    visitorId: String(r.visitor_id || ''),
    userId: typeof r.user_id === 'string' ? r.user_id : null,
    path: typeof r.path === 'string' ? r.path : null,
    grade: typeof r.grade === 'string' ? r.grade : null,
    section: typeof r.section === 'string' ? r.section : null,
    chapterNum: typeof r.chapter_num === 'number' ? r.chapter_num : null,
    query: typeof r.query === 'string' ? r.query : null,
    resultsCount: typeof r.results_count === 'number' ? r.results_count : null,
    meta: safeJsonParse<Record<string, unknown> | null>(r.meta_json, null),
    createdAt: String(r.created_at || ''),
  }));
}

export async function listToolRunsD1(db: D1Database, limit = 200) {
  const rows = await d1All<Record<string, unknown>>(
    db.prepare('SELECT * FROM tool_runs ORDER BY created_at DESC LIMIT ?').bind(limit)
  );
  return rows.map((r) => {
    const meta = safeJsonParse<Record<string, unknown>>(r.meta_json, {});
    return {
      id: String(r.id),
      userId: typeof r.user_id === 'string' ? r.user_id : null,
      serviceKey: String(r.tool_name || meta.serviceKey || ''),
      status: String(r.status || 'success'),
      durationMs: Number(meta.durationMs || 0),
      errorMessage: typeof meta.errorMessage === 'string' ? meta.errorMessage : null,
      createdAt: String(r.created_at || ''),
    };
  });
}

export async function getUserEngagementMapsD1(db: D1Database): Promise<{
  reviewsByUid: Record<string, number>;
  completedOrdersByUid: Record<string, number>;
  votesByUid: Record<string, number>;
}> {
  const [revRows, ordRows, voteRows] = await Promise.all([
    d1All<{ uid: string; cnt: number }>(
      db.prepare('SELECT author_uid AS uid, COUNT(*) AS cnt FROM comments GROUP BY author_uid')
    ),
    d1All<{ uid: string; cnt: number }>(
      db.prepare("SELECT author_uid AS uid, COUNT(*) AS cnt FROM orders WHERE status = 'completed' GROUP BY author_uid")
    ),
    d1All<{ uid: string; cnt: number }>(
      db.prepare('SELECT user_id AS uid, COUNT(*) AS cnt FROM poll_votes GROUP BY user_id')
    ),
  ]);
  const reviewsByUid: Record<string, number> = {};
  const completedOrdersByUid: Record<string, number> = {};
  const votesByUid: Record<string, number> = {};
  for (const r of revRows) reviewsByUid[String(r.uid)] = Number(r.cnt || 0);
  for (const r of ordRows) completedOrdersByUid[String(r.uid)] = Number(r.cnt || 0);
  for (const r of voteRows) votesByUid[String(r.uid)] = Number(r.cnt || 0);
  return { reviewsByUid, completedOrdersByUid, votesByUid };
}

// ---------------------------------------------------------------------------
// Push Subscriptions, Notification Logs, Audit Logs, Backups, Migrations
// ---------------------------------------------------------------------------
export async function upsertPushSubscriptionD1(
  db: D1Database,
  sub: {
    id: string;
    visitorId: string;
    userId?: string | null;
    endpoint: string;
    p256dh: string;
    auth: string;
    enabled: boolean;
    userAgent?: string | null;
  }
): Promise<void> {
  const ts = nowIso();
  await d1Run(
    db
      .prepare(
        `INSERT INTO push_subscriptions (id, visitor_id, user_id, endpoint, p256dh, auth, enabled, user_agent, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           visitor_id = excluded.visitor_id,
           user_id = COALESCE(excluded.user_id, push_subscriptions.user_id),
           endpoint = excluded.endpoint,
           p256dh = excluded.p256dh,
           auth = excluded.auth,
           enabled = excluded.enabled,
           user_agent = COALESCE(excluded.user_agent, push_subscriptions.user_agent),
           updated_at = excluded.updated_at`
      )
      .bind(
        sub.id,
        sub.visitorId,
        sub.userId || null,
        sub.endpoint,
        sub.p256dh,
        sub.auth,
        sub.enabled ? 1 : 0,
        sub.userAgent || null,
        ts,
        ts
      )
  );
}

export async function disablePushSubscriptionByIdD1(db: D1Database, id: string): Promise<void> {
  await d1Run(
    db.prepare('UPDATE push_subscriptions SET enabled = 0, updated_at = ? WHERE id = ?').bind(nowIso(), id)
  );
}

export async function listEnabledPushSubscriptionsD1(db: D1Database) {
  const rows = await d1All<Record<string, unknown>>(
    db.prepare('SELECT * FROM push_subscriptions WHERE enabled = 1 LIMIT 2000')
  );
  return rows.map((r) => ({
    id: String(r.id),
    visitorId: String(r.visitor_id),
    userId: typeof r.user_id === 'string' ? r.user_id : null,
    endpoint: String(r.endpoint),
    p256dh: String(r.p256dh),
    auth: String(r.auth),
  }));
}

export async function getPushSubscriptionByIdD1(db: D1Database, id: string) {
  const r = await d1First<Record<string, unknown>>(
    db.prepare('SELECT * FROM push_subscriptions WHERE id = ? LIMIT 1').bind(id)
  );
  if (!r) return null;
  return {
    id: String(r.id),
    visitorId: String(r.visitor_id || ''),
    userId: typeof r.user_id === 'string' ? r.user_id : null,
    endpoint: String(r.endpoint || ''),
    p256dh: String(r.p256dh || ''),
    auth: String(r.auth || ''),
    enabled: Number(r.enabled || 0) === 1,
    updatedAt: String(r.updated_at || ''),
  };
}

export async function getPushStatsD1(db: D1Database): Promise<{ totalSubscribers: number; activeSubscribers: number }> {
  const row = await d1First<{ total_cnt: number; active_cnt: number }>(
    db.prepare(
      'SELECT COUNT(*) AS total_cnt, COALESCE(SUM(CASE WHEN enabled = 1 THEN 1 ELSE 0 END), 0) AS active_cnt FROM push_subscriptions'
    )
  );
  return {
    totalSubscribers: Number(row?.total_cnt || 0),
    activeSubscribers: Number(row?.active_cnt || 0),
  };
}

export async function insertNotificationLogD1(
  db: D1Database,
  log: {
    id: string;
    title: string;
    body: string;
    sentCount: number;
    failedCount: number;
    expiredCount: number;
    actor: string;
  }
): Promise<void> {
  await d1Run(
    db
      .prepare(
        `INSERT INTO notification_logs (id, title, body, sent_count, failed_count, expired_count, actor, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(log.id, log.title, log.body, log.sentCount, log.failedCount, log.expiredCount, log.actor, nowIso())
  );
}

export async function listNotificationLogsD1(db: D1Database, limit = 50) {
  const rows = await d1All<Record<string, unknown>>(
    db.prepare('SELECT * FROM notification_logs ORDER BY created_at DESC LIMIT ?').bind(limit)
  );
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title || ''),
    body: String(r.body || ''),
    sentCount: Number(r.sent_count || 0),
    failedCount: Number(r.failed_count || 0),
    expiredCount: Number(r.expired_count || 0),
    actor: String(r.actor || 'admin'),
    createdAt: String(r.created_at || ''),
  }));
}

export async function insertAuditLogD1(
  db: D1Database,
  entry: {
    id?: string;
    actor: string;
    action: string;
    targetType: string;
    targetId: string;
    details: string;
  }
): Promise<void> {
  const id = entry.id || `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  await d1Run(
    db
      .prepare(
        `INSERT INTO audit_logs (id, actor, action, target_type, target_id, details, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        entry.actor.slice(0, 120),
        entry.action.slice(0, 80),
        entry.targetType.slice(0, 60),
        entry.targetId.slice(0, 120),
        entry.details.slice(0, 400),
        nowIso()
      )
  );
}

export async function listAuditLogsD1(db: D1Database, limit = 100) {
  const rows = await d1All<Record<string, unknown>>(
    db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?').bind(limit)
  );
  return rows.map((r) => ({
    id: String(r.id),
    actor: String(r.actor || 'system'),
    action: String(r.action || ''),
    targetType: String(r.target_type || ''),
    targetId: String(r.target_id || ''),
    details: String(r.details || ''),
    createdAt: String(r.created_at || ''),
  }));
}

export async function insertSystemBackupD1(
  db: D1Database,
  backup: {
    id: string;
    filename: string;
    reason: string;
    actor: string;
    sizeBytes: number;
    sha256: string;
    snapshotJson: string;
  }
): Promise<void> {
  await d1Run(
    db
      .prepare(
        `INSERT INTO system_backups (id, filename, reason, actor, size_bytes, sha256, snapshot_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        backup.id,
        backup.filename,
        backup.reason,
        backup.actor,
        backup.sizeBytes,
        backup.sha256,
        backup.snapshotJson,
        nowIso()
      )
  );
}

export async function listSystemBackupsD1(db: D1Database, limit = 25) {
  const rows = await d1All<Record<string, unknown>>(
    db
      .prepare(
        'SELECT id, filename, reason, actor, size_bytes, sha256, created_at FROM system_backups ORDER BY created_at DESC LIMIT ?'
      )
      .bind(limit)
  );
  return rows.map((r) => ({
    id: String(r.id),
    filename: String(r.filename),
    reason: String(r.reason || ''),
    actor: String(r.actor || 'admin'),
    sizeBytes: Number(r.size_bytes || 0),
    sha256: typeof r.sha256 === 'string' ? r.sha256 : null,
    createdAt: String(r.created_at || ''),
  }));
}

export async function insertSystemMigrationD1(
  db: D1Database,
  m: {
    id: string;
    version: string;
    status: string;
    actor: string;
    detailsJson: string;
  }
): Promise<void> {
  await d1Run(
    db
      .prepare(
        `INSERT INTO system_migrations (id, version, status, actor, details_json, applied_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           status = excluded.status,
           actor = excluded.actor,
           details_json = excluded.details_json,
           applied_at = excluded.applied_at`
      )
      .bind(m.id, m.version, m.status, m.actor, m.detailsJson, nowIso())
  );
}

export async function listSystemMigrationsD1(db: D1Database, limit = 20) {
  const rows = await d1All<Record<string, unknown>>(
    db.prepare('SELECT * FROM system_migrations ORDER BY applied_at DESC LIMIT ?').bind(limit)
  );
  return rows.map((r) => ({
    id: String(r.id),
    version: String(r.version || r.id),
    status: String(r.status || 'applied'),
    actor: String(r.actor || 'admin'),
    appliedAt: String(r.applied_at || ''),
  }));
}

export async function getAllTableCountsD1(db: D1Database): Promise<Record<string, number>> {
  const tables = [
    'users',
    'user_activities',
    'admins',
    'site_config',
    'ad_stats',
    'books',
    'news',
    'comments',
    'comment_private_contacts',
    'comment_likes',
    'comment_reports',
    'tool_counters',
    'tool_likes',
    'polls',
    'poll_options',
    'poll_votes',
    'orders',
    'question_stats',
    'question_reports',
    'library_bundles',
    'library_overrides',
    'analytics_daily',
    'analytics_events',
    'push_subscriptions',
    'notification_logs',
    'audit_logs',
    'tool_runs',
    'system_backups',
    'system_migrations',
  ] as const;

  const counts: Record<string, number> = {};
  const selects = tables.map((t) => `SELECT '${t}' AS tbl, COUNT(*) AS cnt FROM ${t}`).join(' UNION ALL ');
  const rows = await d1All<{ tbl: string; cnt: number }>(db.prepare(selects));
  for (const r of rows) {
    counts[r.tbl] = Number(r.cnt || 0);
  }
  return counts;
}
