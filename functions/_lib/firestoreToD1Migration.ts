import {
  type FirestoreAuth,
  type FirestoreConfig,
  type FirestoreDoc,
  getDoc,
  listCollection,
  listCollectionGroup,
} from './firestoreRest.ts';
import { sha256Hex } from './crypto.ts';
import {
  getAllTableCountsD1,
  insertSystemBackupD1,
  insertSystemMigrationD1,
  listAllUsersD1,
  listBooksD1,
  listNewsD1,
  listOrdersD1,
  listPollsD1,
  getSiteConfigRawD1,
  setEmergencyStateValueD1,
} from './d1Repo.ts';
import {
  buildMediaPublicUrl,
  decodeBase64DataUrl,
  uploadBase64DataUrlToR2,
} from './r2Media.ts';
import type { D1Database, D1PreparedStatement, Env, R2Bucket } from './types.ts';

export interface FirestoreExportSnapshot {
  version: string;
  exportedAt: string;
  source: string;
  checksumSha256: string;
  counts: Record<string, number>;
  collections: {
    site_config: Array<{ id: string; data: Record<string, unknown> }>;
    users: Array<{ id: string; data: Record<string, unknown> }>;
    user_activities: Array<{ id: string; userId: string; data: Record<string, unknown> }>;
    admins: Array<{ id: string; data: Record<string, unknown> }>;
    books: Array<{ id: string; data: Record<string, unknown> }>;
    news: Array<{ id: string; data: Record<string, unknown> }>;
    comments: Array<{ id: string; data: Record<string, unknown> }>;
    comment_private_contacts: Array<{ commentId: string; data: Record<string, unknown> }>;
    comment_likes: Array<{ commentId: string; userId: string; data: Record<string, unknown> }>;
    comment_reports: Array<{ commentId: string; userId: string; data: Record<string, unknown> }>;
    counters: Array<{ id: string; data: Record<string, unknown> }>;
    tool_likes: Array<{ id: string; data: Record<string, unknown> }>;
    polls: Array<{ id: string; data: Record<string, unknown> }>;
    poll_votes: Array<{ pollId: string; userId: string; data: Record<string, unknown> }>;
    orders: Array<{ id: string; data: Record<string, unknown> }>;
    question_stats: Array<{ id: string; data: Record<string, unknown> }>;
    question_reports: Array<{ id: string; data: Record<string, unknown> }>;
    library_bundles: Array<{ id: string; data: Record<string, unknown> }>;
    library_overrides: Array<{ id: string; data: Record<string, unknown> }>;
    analytics_daily: Array<{ id: string; data: Record<string, unknown> }>;
    analytics_events: Array<{ id: string; data: Record<string, unknown> }>;
    push_subscriptions: Array<{ id: string; data: Record<string, unknown> }>;
    notification_logs: Array<{ id: string; data: Record<string, unknown> }>;
    audit_logs: Array<{ id: string; data: Record<string, unknown> }>;
    tool_runs: Array<{ id: string; data: Record<string, unknown> }>;
    system_backups: Array<{ id: string; data: Record<string, unknown> }>;
    system_migrations: Array<{ id: string; data: Record<string, unknown> }>;
  };
  kvAndEmergency: {
    emergencyConfig: Record<string, unknown> | null;
    emergencyRollbacks: Array<Record<string, unknown>>;
    contactOverride: Record<string, unknown> | null;
    adStats: Record<string, unknown> | null;
  };
}

function normalizeDocList(
  docs: Array<FirestoreDoc<Record<string, unknown>>>
): Array<{ id: string; data: Record<string, unknown> }> {
  return docs.map((d) => ({ id: d.id, data: d.data || {} }));
}

function parentIdFromPath(docPath: string, collectionSegment: string): string {
  const parts = docPath.split('/').filter(Boolean);
  const idx = parts.lastIndexOf(collectionSegment);
  if (idx >= 1) return parts[idx - 1];
  return '';
}

function asTimestampIso(val: unknown, fallback = new Date().toISOString()): string {
  if (typeof val === 'string' && val.trim()) return val.trim();
  return fallback;
}

function asBoolInt(val: unknown, defaultVal = false): number {
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (typeof val === 'number') return val !== 0 ? 1 : 0;
  return defaultVal ? 1 : 0;
}

export async function exportFullFirestoreAndKvBackup(
  cfg: FirestoreConfig,
  env: Env,
  auth: FirestoreAuth
): Promise<FirestoreExportSnapshot> {
  const listSafe = async (col: string, maxDocs = 3000) => {
    try {
      return await listCollection<Record<string, unknown>>(cfg, col, auth, { pageSize: 300, maxDocs });
    } catch {
      return [];
    }
  };
  const groupSafe = async (colId: string, maxDocs = 5000) => {
    try {
      return await listCollectionGroup<Record<string, unknown>>(cfg, colId, auth, undefined, { maxDocs });
    } catch {
      return [];
    }
  };

  const [
    siteConfigDoc,
    users,
    activitiesGroup,
    admins,
    books,
    news,
    comments,
    commentPrivates,
    commentLikes,
    commentReports,
    counters,
    toolLikes,
    polls,
    pollVotesGroup,
    orders,
    questionStats,
    questionReports,
    libraryBundles,
    libraryOverrides,
    analyticsDaily,
    analyticsEvents,
    pushSubscriptions,
    notificationLogs,
    auditLogs,
    toolRuns,
    systemBackups,
    systemMigrations,
  ] = await Promise.all([
    getDoc<Record<string, unknown>>(cfg, 'site_config/public', auth).catch(() => null),
    listSafe('users'),
    groupSafe('activities'),
    listSafe('admins', 200),
    listSafe('books', 500),
    listSafe('news', 500),
    listSafe('comments'),
    groupSafe('private'),
    groupSafe('likes'),
    groupSafe('reports'),
    listSafe('counters', 100),
    listSafe('tool_likes'),
    listSafe('polls', 200),
    groupSafe('votes'),
    listSafe('orders'),
    listSafe('question_stats'),
    listSafe('question_reports'),
    listSafe('library_bundles', 50),
    listSafe('library_overrides'),
    listSafe('analytics_daily'),
    listSafe('analytics_events'),
    listSafe('push_subscriptions'),
    listSafe('notification_logs', 1000),
    listSafe('audit_logs', 1000),
    listSafe('tool_runs', 1500),
    listSafe('system_backups', 100),
    listSafe('system_migrations', 100),
  ]);

  const readAuxJson = async <T>(key: string, fallback: T): Promise<T> => {
    try {
      if (env.EMERGENCY_STORE) {
        const raw = await env.EMERGENCY_STORE.get(key);
        if (raw) return JSON.parse(raw) as T;
      }
      if (env.RATE_LIMIT_KV) {
        const val = await env.RATE_LIMIT_KV.get<T>(key, { type: 'json' });
        if (val !== null) return val;
      }
    } catch {
      // ignore read failure
    }
    return fallback;
  };

  const [emergencyConfig, emergencyRollbacks, contactOverride, adStats] = await Promise.all([
    readAuxJson<Record<string, unknown> | null>('cfg:emergency:v1', null),
    readAuxJson<Array<Record<string, unknown>>>('cfg:emergency:rollbacks:v1', []),
    readAuxJson<Record<string, unknown> | null>('cfg:contact:v1', null),
    readAuxJson<Record<string, unknown> | null>('ad_stats:v1', null),
  ]);

  const collections: FirestoreExportSnapshot['collections'] = {
    site_config: siteConfigDoc ? [{ id: 'public', data: siteConfigDoc.data }] : [],
    users: normalizeDocList(users),
    user_activities: activitiesGroup.map((d: FirestoreDoc<Record<string, unknown>>) => ({
      id: d.id,
      userId: parentIdFromPath(d.path, 'activities'),
      data: d.data || {},
    })),
    admins: normalizeDocList(admins),
    books: normalizeDocList(books),
    news: normalizeDocList(news),
    comments: normalizeDocList(comments),
    comment_private_contacts: commentPrivates.map((d: FirestoreDoc<Record<string, unknown>>) => ({
      commentId: parentIdFromPath(d.path, 'private'),
      data: d.data || {},
    })),
    comment_likes: commentLikes.map((d: FirestoreDoc<Record<string, unknown>>) => ({
      commentId: parentIdFromPath(d.path, 'likes'),
      userId: String(d.data?.userId || d.id),
      data: d.data || {},
    })),
    comment_reports: commentReports.map((d: FirestoreDoc<Record<string, unknown>>) => ({
      commentId: parentIdFromPath(d.path, 'reports'),
      userId: String(d.data?.userId || d.id),
      data: d.data || {},
    })),
    counters: normalizeDocList(counters),
    tool_likes: normalizeDocList(toolLikes),
    polls: normalizeDocList(polls),
    poll_votes: pollVotesGroup.map((d: FirestoreDoc<Record<string, unknown>>) => ({
      pollId: parentIdFromPath(d.path, 'votes'),
      userId: d.id,
      data: d.data || {},
    })),
    orders: normalizeDocList(orders),
    question_stats: normalizeDocList(questionStats),
    question_reports: normalizeDocList(questionReports),
    library_bundles: normalizeDocList(libraryBundles),
    library_overrides: normalizeDocList(libraryOverrides),
    analytics_daily: normalizeDocList(analyticsDaily),
    analytics_events: normalizeDocList(analyticsEvents),
    push_subscriptions: normalizeDocList(pushSubscriptions),
    notification_logs: normalizeDocList(notificationLogs),
    audit_logs: normalizeDocList(auditLogs),
    tool_runs: normalizeDocList(toolRuns),
    system_backups: normalizeDocList(systemBackups),
    system_migrations: normalizeDocList(systemMigrations),
  };

  const counts: Record<string, number> = {};
  for (const [k, arr] of Object.entries(collections)) {
    counts[k] = arr.length;
  }

  const serializedPayload = JSON.stringify({ collections, kvAndEmergency: { emergencyConfig, emergencyRollbacks, contactOverride, adStats } });
  const checksumSha256 = await sha256Hex(serializedPayload);

  return {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    source: `firestore:${cfg.projectId}/${cfg.databaseId}`,
    checksumSha256,
    counts,
    collections,
    kvAndEmergency: {
      emergencyConfig,
      emergencyRollbacks,
      contactOverride,
      adStats,
    },
  };
}

export interface MigrationToD1Summary {
  ok: boolean;
  dryRun: boolean;
  migratedAt: string;
  sourceCounts: Record<string, number>;
  beforeD1Counts: Record<string, number>;
  afterD1Counts: Record<string, number>;
  r2UploadedObjects: Array<{ key: string; bytes: number; contentType: string; entity: string }>;
  warnings: string[];
}

export async function migrateBackupSnapshotToD1AndR2(
  db: D1Database,
  bucket: R2Bucket | undefined,
  snapshot: FirestoreExportSnapshot,
  options: { dryRun?: boolean; actor?: string } = {}
): Promise<MigrationToD1Summary> {
  const dryRun = Boolean(options.dryRun);
  const actor = options.actor || 'migration_script';
  const beforeD1Counts = await getAllTableCountsD1(db);
  const r2UploadedObjects: MigrationToD1Summary['r2UploadedObjects'] = [];
  const warnings: string[] = [];
  const c = snapshot.collections;
  const now = new Date().toISOString();

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      migratedAt: now,
      sourceCounts: snapshot.counts,
      beforeD1Counts,
      afterD1Counts: beforeD1Counts,
      r2UploadedObjects,
      warnings,
    };
  }

  const stmts: D1PreparedStatement[] = [];
  const flushBatch = async (chunkSize = 40) => {
    for (let i = 0; i < stmts.length; i += chunkSize) {
      await db.batch(stmts.slice(i, i + chunkSize));
    }
    stmts.length = 0;
  };

  // 1. Users
  for (const u of c.users || []) {
    const d = u.data;
    const rawGrade = typeof d.grade === 'string' ? d.grade : '';
    const grade = rawGrade === 'bac2' ? 'bac2' : rawGrade === 'bac1' ? 'bac1' : rawGrade ? 'unclassified' : 'unclassified';
    stmts.push(
      db
        .prepare(
          `INSERT INTO users (id, serial_number, name, email, grade, raw_grade, role, status, suspend_reason, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             serial_number = COALESCE(users.serial_number, excluded.serial_number),
             name = excluded.name,
             email = excluded.email,
             grade = excluded.grade,
             raw_grade = excluded.raw_grade,
             role = excluded.role,
             status = excluded.status,
             suspend_reason = excluded.suspend_reason,
             updated_at = excluded.updated_at`
        )
        .bind(
          u.id,
          typeof d.serialNumber === 'string' && d.serialNumber ? d.serialNumber : null,
          String(d.name || 'طالب'),
          String(d.email || `${u.id}@users.crovo.local`).toLowerCase(),
          grade === 'unclassified' && !rawGrade ? 'bac1' : grade,
          rawGrade || null,
          d.role === 'admin' ? 'admin' : 'user',
          d.status === 'suspended' ? 'suspended' : 'active',
          typeof d.suspendReason === 'string' && d.suspendReason ? d.suspendReason : null,
          asTimestampIso(d.createdAt, now),
          asTimestampIso(d.updatedAt, now)
        )
    );
  }
  await flushBatch();

  // 2. Admins
  for (const a of c.admins || []) {
    stmts.push(
      db
        .prepare(
          `INSERT INTO admins (uid, email, added_by, created_at) VALUES (?, ?, ?, ?)
           ON CONFLICT(uid) DO UPDATE SET email = excluded.email`
        )
        .bind(
          a.id,
          String(a.data.email || ''),
          String(a.data.addedBy || 'firestore_migration'),
          asTimestampIso(a.data.createdAt, now)
        )
    );
  }

  // 3. User activities
  const validUserIds = new Set((c.users || []).map((u) => u.id));
  for (const act of c.user_activities || []) {
    if (!act.userId || !validUserIds.has(act.userId)) continue;
    stmts.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO user_activities (id, user_id, action, title, detail, target_url, meta_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          act.id,
          act.userId,
          String(act.data.action || 'activity'),
          String(act.data.title || ''),
          String(act.data.detail || ''),
          typeof act.data.targetUrl === 'string' ? act.data.targetUrl : null,
          act.data.meta ? JSON.stringify(act.data.meta) : null,
          asTimestampIso(act.data.createdAt, now)
        )
    );
  }
  await flushBatch();

  // 4. Site config + KV emergency / contact override + Ad stats
  for (const sc of c.site_config || []) {
    const mergedCfg = { ...(sc.data || {}) };
    if (snapshot.kvAndEmergency.contactOverride) {
      const ov = snapshot.kvAndEmergency.contactOverride;
      if (typeof ov.competitionMode === 'boolean') mergedCfg.competitionMode = ov.competitionMode;
      if (typeof ov.ordersEnabled === 'boolean') mergedCfg.ordersEnabled = ov.ordersEnabled;
      if (typeof ov.pollClosed === 'boolean') mergedCfg.pollClosed = ov.pollClosed;
      if (typeof ov.whatsappNumber === 'string' && ov.whatsappNumber) mergedCfg.whatsappNumber = ov.whatsappNumber;
    }
    stmts.push(
      db
        .prepare(
          `INSERT INTO site_config (id, competition_mode, orders_enabled, poll_closed, config_json, updated_by, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             competition_mode = excluded.competition_mode,
             orders_enabled = excluded.orders_enabled,
             poll_closed = excluded.poll_closed,
             config_json = excluded.config_json,
             updated_by = excluded.updated_by,
             updated_at = excluded.updated_at`
        )
        .bind(
          sc.id || 'public',
          asBoolInt(mergedCfg.competitionMode, false),
          asBoolInt(mergedCfg.ordersEnabled, true),
          asBoolInt(mergedCfg.pollClosed, false),
          JSON.stringify(mergedCfg),
          actor,
          asTimestampIso(mergedCfg.updatedAt, now)
        )
    );
  }
  if (snapshot.kvAndEmergency.emergencyConfig) {
    await setEmergencyStateValueD1(db, 'cfg:emergency:v1', snapshot.kvAndEmergency.emergencyConfig);
  }
  if (snapshot.kvAndEmergency.emergencyRollbacks?.length) {
    await setEmergencyStateValueD1(db, 'cfg:emergency:rollbacks:v1', snapshot.kvAndEmergency.emergencyRollbacks);
  }
  if (snapshot.kvAndEmergency.contactOverride) {
    await setEmergencyStateValueD1(db, 'cfg:contact:v1', snapshot.kvAndEmergency.contactOverride);
  }
  if (snapshot.kvAndEmergency.adStats) {
    for (const [adId, rawMetrics] of Object.entries(snapshot.kvAndEmergency.adStats)) {
      if (!rawMetrics || typeof rawMetrics !== 'object') continue;
      const m = rawMetrics as Record<string, unknown>;
      stmts.push(
        db
          .prepare(
            `INSERT INTO ad_stats (ad_id, impressions, clicks, dismisses, conversions, updated_at)
             VALUES (?, ?, ?, ?, ?, ?)
             ON CONFLICT(ad_id) DO UPDATE SET
               impressions = MAX(ad_stats.impressions, excluded.impressions),
               clicks = MAX(ad_stats.clicks, excluded.clicks),
               dismisses = MAX(ad_stats.dismisses, excluded.dismisses),
               conversions = MAX(ad_stats.conversions, excluded.conversions),
               updated_at = excluded.updated_at`
          )
          .bind(
            adId,
            Math.max(0, Number(m.impressions || 0)),
            Math.max(0, Number(m.clicks || 0)),
            Math.max(0, Number(m.dismisses || 0)),
            Math.max(0, Number(m.conversions || 0)),
            now
          )
      );
    }
  }
  await flushBatch();

  // 5. Books (Extract inline PDFs & Covers into R2!)
  for (const b of c.books || []) {
    const d = b.data;
    let pdfUrl = String(d.pdfUrl || '');
    let pdfR2Key = String(d.pdfR2Key || '');
    let coverUrl = String(d.coverUrl || '');
    let coverR2Key = String(d.coverR2Key || '');

    if (pdfUrl.startsWith('data:application/pdf;base64,')) {
      if (bucket) {
        const up = await uploadBase64DataUrlToR2(bucket, `books/${b.id}/document`, pdfUrl, {
          explicitKey: `books/${b.id}/document.pdf`,
          customMetadata: { bookId: b.id, title: String(d.title || '').slice(0, 120) },
        });
        pdfR2Key = up.key;
        pdfUrl = `/api/books/${encodeURIComponent(b.id)}/file`;
        r2UploadedObjects.push({
          key: up.key,
          bytes: up.sizeBytes,
          contentType: up.contentType,
          entity: `book:${b.id}:pdf`,
        });
      } else {
        warnings.push(`R2 bucket missing while migrating book ${b.id} PDF`);
      }
    }

    if (coverUrl.startsWith('data:image/')) {
      if (bucket) {
        const up = await uploadBase64DataUrlToR2(bucket, `books/${b.id}/cover`, coverUrl, {
          customMetadata: { bookId: b.id },
        });
        coverR2Key = up.key;
        coverUrl = up.publicUrl;
        r2UploadedObjects.push({
          key: up.key,
          bytes: up.sizeBytes,
          contentType: up.contentType,
          entity: `book:${b.id}:cover`,
        });
      } else {
        warnings.push(`R2 bucket missing while migrating book ${b.id} cover`);
      }
    }

    stmts.push(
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
             cover_r2_key = CASE WHEN length(excluded.cover_r2_key) > 0 THEN excluded.cover_r2_key ELSE books.cover_r2_key END,
             pdf_url = excluded.pdf_url,
             pdf_r2_key = CASE WHEN length(excluded.pdf_r2_key) > 0 THEN excluded.pdf_r2_key ELSE books.pdf_r2_key END,
             file_size = excluded.file_size,
             downloads_count = MAX(books.downloads_count, excluded.downloads_count),
             is_published = excluded.is_published,
             sort_order = excluded.sort_order,
             updated_at = excluded.updated_at`
        )
        .bind(
          b.id,
          String(d.title || 'كتاب'),
          String(d.description || ''),
          d.grade === 'bac1' || d.grade === 'bac2' ? d.grade : 'all',
          d.subject === 'js' || d.subject === 'py' || d.subject === 'fin' ? d.subject : 'general',
          String(d.category || ''),
          coverUrl,
          coverR2Key,
          pdfUrl,
          pdfR2Key,
          String(d.fileSize || ''),
          Math.max(0, Number(d.downloadsCount || 0)),
          asBoolInt(d.isPublished, true),
          Math.max(0, Number(d.sortOrder ?? 10)),
          typeof d.createdBy === 'string' ? d.createdBy : actor,
          typeof d.updatedBy === 'string' ? d.updatedBy : actor,
          asTimestampIso(d.createdAt, now),
          asTimestampIso(d.updatedAt, now)
        )
    );
  }
  await flushBatch();

  // 6. News
  for (const n of c.news || []) {
    const d = n.data;
    stmts.push(
      db
        .prepare(
          `INSERT INTO news (
             id, title, content, color, size, is_urgent, display_seconds, starts_at, ends_at,
             is_active, created_by, updated_by, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             title = excluded.title,
             content = excluded.content,
             color = excluded.color,
             size = excluded.size,
             is_urgent = excluded.is_urgent,
             display_seconds = excluded.display_seconds,
             starts_at = excluded.starts_at,
             ends_at = excluded.ends_at,
             is_active = excluded.is_active,
             updated_at = excluded.updated_at`
        )
        .bind(
          n.id,
          String(d.title || ''),
          String(d.content || ''),
          String(d.color || 'indigo'),
          String(d.size || 'md'),
          asBoolInt(d.isUrgent, false),
          Math.max(0, Number(d.displaySeconds || 0)),
          typeof d.startsAt === 'string' && d.startsAt ? d.startsAt : null,
          typeof d.endsAt === 'string' && d.endsAt ? d.endsAt : null,
          asBoolInt(d.isActive, true),
          typeof d.createdBy === 'string' ? d.createdBy : actor,
          typeof d.updatedBy === 'string' ? d.updatedBy : actor,
          asTimestampIso(d.createdAt, now),
          asTimestampIso(d.updatedAt, now)
        )
    );
  }
  await flushBatch();

  // 7. Comments + Images -> R2 + Private contacts + Likes + Reports
  const migratedCommentIds = new Set<string>();
  for (const cm of c.comments || []) {
    const d = cm.data;
    let avatarUrl = typeof d.avatarDataUrl === 'string' ? d.avatarDataUrl : null;
    let avatarR2Key = typeof d.avatarR2Key === 'string' ? d.avatarR2Key : null;
    let beforeUrl = typeof d.attachmentBeforeDataUrl === 'string' ? d.attachmentBeforeDataUrl : null;
    let beforeR2Key = typeof d.attachmentBeforeR2Key === 'string' ? d.attachmentBeforeR2Key : null;
    let afterUrl = typeof d.attachmentAfterDataUrl === 'string' ? d.attachmentAfterDataUrl : null;
    let afterR2Key = typeof d.attachmentAfterR2Key === 'string' ? d.attachmentAfterR2Key : null;

    if (avatarUrl && avatarUrl.startsWith('data:image/') && bucket) {
      const up = await uploadBase64DataUrlToR2(bucket, `comments/${cm.id}/avatar`, avatarUrl);
      avatarR2Key = up.key;
      avatarUrl = up.publicUrl;
      r2UploadedObjects.push({ key: up.key, bytes: up.sizeBytes, contentType: up.contentType, entity: `comment:${cm.id}:avatar` });
    }
    if (beforeUrl && beforeUrl.startsWith('data:image/') && bucket) {
      const up = await uploadBase64DataUrlToR2(bucket, `comments/${cm.id}/before`, beforeUrl);
      beforeR2Key = up.key;
      beforeUrl = up.publicUrl;
      r2UploadedObjects.push({ key: up.key, bytes: up.sizeBytes, contentType: up.contentType, entity: `comment:${cm.id}:before` });
    }
    if (afterUrl && afterUrl.startsWith('data:image/') && bucket) {
      const up = await uploadBase64DataUrlToR2(bucket, `comments/${cm.id}/after`, afterUrl);
      afterR2Key = up.key;
      afterUrl = up.publicUrl;
      r2UploadedObjects.push({ key: up.key, bytes: up.sizeBytes, contentType: up.contentType, entity: `comment:${cm.id}:after` });
    }

    migratedCommentIds.add(cm.id);
    stmts.push(
      db
        .prepare(
          `INSERT INTO comments (
             id, author_uid, author_name, grade, rating, content,
             avatar_url, avatar_r2_key, attachment_before_url, attachment_before_r2_key,
             attachment_after_url, attachment_after_r2_key,
             target_type, target_grade, target_section, chapter_num, lesson_order,
             lesson_title, question_key, order_code, source, is_verified, status,
             likes_count, reports_count, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             likes_count = MAX(comments.likes_count, excluded.likes_count),
             reports_count = MAX(comments.reports_count, excluded.reports_count),
             status = excluded.status,
             updated_at = excluded.updated_at`
        )
        .bind(
          cm.id,
          String(d.authorUid || 'legacy_user'),
          String(d.authorName || 'طالب'),
          String(d.grade || 'أولى بكالوريا'),
          Math.max(1, Math.min(5, Number(d.rating || 5))),
          String(d.content || ''),
          avatarUrl,
          avatarR2Key,
          beforeUrl,
          beforeR2Key,
          afterUrl,
          afterR2Key,
          d.targetType === 'lesson' ? 'lesson' : 'general',
          d.targetGrade === 'bac1' || d.targetGrade === 'bac2' ? d.targetGrade : null,
          d.targetSection === 'js' || d.targetSection === 'py' || d.targetSection === 'fin' ? d.targetSection : null,
          typeof d.chapterNum === 'number' ? d.chapterNum : null,
          typeof d.lessonOrder === 'number' ? d.lessonOrder : null,
          typeof d.lessonTitle === 'string' ? d.lessonTitle : null,
          typeof d.questionKey === 'string' ? d.questionKey : null,
          typeof d.orderCode === 'string' ? d.orderCode : null,
          typeof d.source === 'string' ? d.source : null,
          asBoolInt(d.isVerified, false),
          d.status === 'pending' || d.status === 'flagged' || d.status === 'hidden' ? d.status : 'approved',
          Math.max(0, Number(d.likesCount || 0)),
          Math.max(0, Number(d.reportsCount || 0)),
          asTimestampIso(d.createdAt, now),
          asTimestampIso(d.updatedAt, now)
        )
    );
  }
  await flushBatch();

  for (const pc of c.comment_private_contacts || []) {
    if (!pc.commentId || !migratedCommentIds.has(pc.commentId)) continue;
    stmts.push(
      db
        .prepare(
          `INSERT INTO comment_private_contacts (comment_id, contact_phone, show_contact_publicly, updated_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(comment_id) DO UPDATE SET contact_phone = excluded.contact_phone`
        )
        .bind(
          pc.commentId,
          String(pc.data.contactPhone || ''),
          asBoolInt(pc.data.showContactPublicly, false),
          now
        )
    );
  }
  for (const cl of c.comment_likes || []) {
    if (!cl.commentId || !cl.userId || !migratedCommentIds.has(cl.commentId)) continue;
    stmts.push(
      db
        .prepare('INSERT OR IGNORE INTO comment_likes (comment_id, user_id, created_at) VALUES (?, ?, ?)')
        .bind(cl.commentId, cl.userId, asTimestampIso(cl.data.createdAt, now))
    );
  }
  for (const cr of c.comment_reports || []) {
    if (!cr.commentId || !cr.userId || !migratedCommentIds.has(cr.commentId)) continue;
    stmts.push(
      db
        .prepare('INSERT OR IGNORE INTO comment_reports (comment_id, user_id, reason, created_at) VALUES (?, ?, ?, ?)')
        .bind(cr.commentId, cr.userId, String(cr.data.reason || ''), asTimestampIso(cr.data.createdAt, now))
    );
  }
  await flushBatch();

  // 8. Counters & Tool Likes
  for (const ct of c.counters || []) {
    stmts.push(
      db
        .prepare(
          `INSERT INTO tool_counters (id, count, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET count = MAX(tool_counters.count, excluded.count), updated_at = excluded.updated_at`
        )
        .bind(ct.id, Math.max(0, Number(ct.data.count || 0)), now)
    );
  }
  for (const tl of c.tool_likes || []) {
    stmts.push(
      db
        .prepare('INSERT OR IGNORE INTO tool_likes (user_id, item_key, created_at) VALUES (?, ?, ?)')
        .bind(
          String(tl.data.userId || tl.id),
          String(tl.data.itemKey || 'tool'),
          asTimestampIso(tl.data.createdAt, now)
        )
    );
  }
  await flushBatch();

  // 9. Polls, Options & Votes
  const migratedPollIds = new Set<string>();
  for (const p of c.polls || []) {
    const d = p.data;
    const opts = Array.isArray(d.options) ? (d.options as Array<Record<string, unknown>>) : [];
    const totalVotes = Math.max(
      Number(d.totalVotes || 0),
      opts.reduce((s, o) => s + Math.max(0, Number(o.count || 0)), 0)
    );
    migratedPollIds.add(p.id);
    stmts.push(
      db
        .prepare(
          `INSERT INTO polls (id, question, is_open, allow_message, starts_at, ends_at, total_votes, created_by, updated_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             question = excluded.question,
             is_open = excluded.is_open,
             total_votes = MAX(polls.total_votes, excluded.total_votes),
             updated_at = excluded.updated_at`
        )
        .bind(
          p.id,
          String(d.question || 'إيه رأيكم نمد العرض؟'),
          asBoolInt(d.isOpen, true),
          asBoolInt(d.allowMessage, false),
          typeof d.startsAt === 'string' && d.startsAt ? d.startsAt : null,
          typeof d.endsAt === 'string' && d.endsAt ? d.endsAt : null,
          totalVotes,
          actor,
          actor,
          asTimestampIso(d.createdAt, now),
          asTimestampIso(d.updatedAt, now)
        )
    );
    opts.forEach((o, idx) => {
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
          .bind(
            p.id,
            String(o.key || `opt_${idx}`),
            String(o.label || `خيار ${idx + 1}`),
            Math.max(0, Number(o.count || 0)),
            idx
          )
      );
    });
  }
  await flushBatch();

  for (const pv of c.poll_votes || []) {
    if (!pv.pollId || !pv.userId || !migratedPollIds.has(pv.pollId)) continue;
    stmts.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO poll_votes (poll_id, user_id, option_key, message, user_name, user_email, user_grade, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          pv.pollId,
          pv.userId,
          String(pv.data.choice || ''),
          typeof pv.data.message === 'string' ? pv.data.message : null,
          typeof pv.data.userName === 'string' ? pv.data.userName : null,
          typeof pv.data.userEmail === 'string' ? pv.data.userEmail : null,
          typeof pv.data.userGrade === 'string' ? pv.data.userGrade : null,
          asTimestampIso(pv.data.createdAt, now),
          asTimestampIso(pv.data.updatedAt, now)
        )
    );
  }
  await flushBatch();

  // 10. Orders
  for (const o of c.orders || []) {
    const d = o.data;
    stmts.push(
      db
        .prepare(
          `INSERT INTO orders (
             id, order_code, author_uid, user_serial_number, user_email, full_name, grade,
             platform_label, section_details, platform_username,
             encrypted_password, password_iv, password_auth_tag, credentials_purged,
             old_price, final_price, offer_applied, payment_method, payment_status,
             subscription_status, status, admin_note, source, reviewed_by, reviewed_at,
             change_log_json, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             status = excluded.status,
             payment_status = excluded.payment_status,
             subscription_status = excluded.subscription_status,
             admin_note = COALESCE(excluded.admin_note, orders.admin_note),
             updated_at = excluded.updated_at`
        )
        .bind(
          o.id,
          String(d.orderCode || `CRV-${o.id.slice(-6).toUpperCase()}`),
          String(d.authorUid || 'guest_order'),
          typeof d.userSerialNumber === 'string' ? d.userSerialNumber : null,
          typeof d.userEmail === 'string' ? d.userEmail : null,
          String(d.fullName || 'طالب'),
          d.grade === 'bac2' ? 'bac2' : 'bac1',
          String(d.platformLabel || 'QUREO'),
          String(d.sectionDetails || ''),
          String(d.platformUsername || '-'),
          typeof d.encryptedPassword === 'string' ? d.encryptedPassword : null,
          typeof d.passwordIv === 'string' ? d.passwordIv : null,
          typeof d.passwordAuthTag === 'string' ? d.passwordAuthTag : null,
          asBoolInt(d.credentialsPurged, false),
          Math.max(0, Number(d.oldPrice || 99)),
          Math.max(0, Number(d.finalPrice || 99)),
          asBoolInt(d.offerApplied, false),
          String(d.paymentMethod || 'فودافون كاش'),
          String(d.paymentStatus || 'unpaid'),
          String(d.subscriptionStatus || 'pending_confirmation'),
          String(d.status || 'new'),
          typeof d.adminNote === 'string' ? d.adminNote : null,
          String(d.source || 'web'),
          typeof d.reviewedBy === 'string' ? d.reviewedBy : null,
          typeof d.reviewedAt === 'string' ? d.reviewedAt : null,
          Array.isArray(d.changeLog) ? JSON.stringify(d.changeLog) : '[]',
          asTimestampIso(d.createdAt, now),
          asTimestampIso(d.updatedAt, now)
        )
    );
  }
  await flushBatch();

  // 11. Question Stats & Reports
  for (const qs of c.question_stats || []) {
    const d = qs.data;
    stmts.push(
      db
        .prepare(
          `INSERT INTO question_stats (
             question_key, grade, section, chapter_num, q_index, question_title, copy_count, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(question_key) DO UPDATE SET
             copy_count = MAX(question_stats.copy_count, excluded.copy_count),
             updated_at = excluded.updated_at`
        )
        .bind(
          qs.id,
          d.grade === 'bac2' ? 'bac2' : 'bac1',
          d.section === 'py' || d.section === 'fin' ? d.section : 'js',
          Math.max(1, Number(d.chapterNum || 1)),
          Math.max(0, Number(d.qIndex || 0)),
          String(d.questionTitle || ''),
          Math.max(0, Number(d.copyCount || 0)),
          asTimestampIso(d.updatedAt, now)
        )
    );
  }
  for (const qr of c.question_reports || []) {
    const d = qr.data;
    stmts.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO question_reports (
             id, question_key, grade, section, chapter_num, question_title,
             user_id, user_name, reason, status, admin_note, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          qr.id,
          String(d.questionKey || ''),
          d.grade === 'bac2' ? 'bac2' : 'bac1',
          d.section === 'py' || d.section === 'fin' ? d.section : 'js',
          Math.max(1, Number(d.chapterNum || 1)),
          String(d.questionTitle || ''),
          String(d.userId || 'guest'),
          String(d.userName || 'طالب'),
          String(d.reason || d.description || ''),
          d.status === 'resolved' || d.status === 'dismissed' ? d.status : 'open',
          typeof d.adminNote === 'string' ? d.adminNote : null,
          asTimestampIso(d.createdAt, now),
          asTimestampIso(d.updatedAt, now)
        )
    );
  }
  await flushBatch();

  // 12. Library Bundles & Overrides
  for (const lb of c.library_bundles || []) {
    const d = lb.data;
    stmts.push(
      db
        .prepare(
          `INSERT INTO library_bundles (id, grade, section, chapters_json, questions_json, updated_by, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             chapters_json = excluded.chapters_json,
             questions_json = excluded.questions_json,
             updated_at = excluded.updated_at`
        )
        .bind(
          lb.id,
          d.grade === 'bac2' ? 'bac2' : 'bac1',
          d.section === 'py' || d.section === 'fin' ? d.section : 'js',
          JSON.stringify(d.chapters || []),
          JSON.stringify(d.questions || []),
          actor,
          asTimestampIso(d.updatedAt, now)
        )
    );
  }
  for (const ov of c.library_overrides || []) {
    const d = ov.data;
    stmts.push(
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
             updated_at = excluded.updated_at`
        )
        .bind(
          ov.id,
          d.grade === 'bac2' ? 'bac2' : 'bac1',
          d.section === 'py' || d.section === 'fin' ? d.section : 'js',
          Math.max(1, Number(d.chapterNum || 1)),
          Math.max(0, Number(d.qIndex || 0)),
          String(d.qText || ''),
          String(d.aText || ''),
          asBoolInt(d.isCode, false),
          asBoolInt(d.deleted, false),
          typeof d.updatedBy === 'string' ? d.updatedBy : actor,
          asTimestampIso(d.updatedAt, now)
        )
    );
  }
  await flushBatch();

  // 13. Analytics Daily & Events
  for (const ad of c.analytics_daily || []) {
    const d = ad.data;
    stmts.push(
      db
        .prepare(
          `INSERT INTO analytics_daily (day, visits, unique_visitors, library_opens, searches, level_views_json, search_terms_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(day) DO UPDATE SET
             visits = MAX(analytics_daily.visits, excluded.visits),
             unique_visitors = MAX(analytics_daily.unique_visitors, excluded.unique_visitors),
             library_opens = MAX(analytics_daily.library_opens, excluded.library_opens),
             searches = MAX(analytics_daily.searches, excluded.searches),
             level_views_json = excluded.level_views_json,
             search_terms_json = excluded.search_terms_json,
             updated_at = excluded.updated_at`
        )
        .bind(
          String(d.id || ad.id),
          Math.max(0, Number(d.visits || 0)),
          Math.max(0, Number(d.uniqueVisitors || 0)),
          Math.max(0, Number(d.libraryOpens || 0)),
          Math.max(0, Number(d.searches || 0)),
          JSON.stringify(d.levelViews || {}),
          JSON.stringify(d.searchTerms || {}),
          asTimestampIso(d.updatedAt, now)
        )
    );
  }
  for (const ae of c.analytics_events || []) {
    const d = ae.data;
    stmts.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO analytics_events (
             id, event_type, visitor_id, user_id, path, grade, section, chapter_num, query, results_count, meta_json, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          ae.id,
          String(d.eventType || 'page_view'),
          String(d.visitorId || 'legacy'),
          typeof d.userId === 'string' ? d.userId : null,
          typeof d.path === 'string' ? d.path : null,
          typeof d.grade === 'string' ? d.grade : null,
          typeof d.section === 'string' ? d.section : null,
          typeof d.chapterNum === 'number' ? d.chapterNum : null,
          typeof d.query === 'string' ? d.query : null,
          typeof d.resultsCount === 'number' ? d.resultsCount : null,
          null,
          asTimestampIso(d.createdAt, now)
        )
    );
  }
  await flushBatch();

  // 14. Push subscriptions, Notification Logs, Audit Logs, Tool Runs, Backups, Migrations
  for (const ps of c.push_subscriptions || []) {
    const d = ps.data;
    stmts.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO push_subscriptions (id, visitor_id, user_id, endpoint, p256dh, auth, enabled, user_agent, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          ps.id,
          String(d.visitorId || 'legacy'),
          typeof d.userId === 'string' ? d.userId : null,
          String(d.endpoint || ''),
          String(d.p256dh || ''),
          String(d.auth || ''),
          asBoolInt(d.enabled, true),
          typeof d.userAgent === 'string' ? d.userAgent : null,
          asTimestampIso(d.createdAt, now),
          asTimestampIso(d.updatedAt, now)
        )
    );
  }
  for (const nl of c.notification_logs || []) {
    const d = nl.data;
    stmts.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO notification_logs (id, title, body, sent_count, failed_count, expired_count, actor, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          nl.id,
          String(d.title || ''),
          String(d.body || ''),
          Math.max(0, Number(d.sentCount || 0)),
          Math.max(0, Number(d.failedCount || 0)),
          Math.max(0, Number(d.expiredCount || 0)),
          String(d.actor || actor),
          asTimestampIso(d.createdAt, now)
        )
    );
  }
  for (const al of c.audit_logs || []) {
    const d = al.data;
    stmts.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO audit_logs (id, actor, action, target_type, target_id, details, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          al.id,
          String(d.actor || 'system'),
          String(d.action || 'legacy'),
          String(d.targetType || 'system'),
          String(d.targetId || '-'),
          String(d.details || ''),
          asTimestampIso(d.createdAt, now)
        )
    );
  }
  for (const tr of c.tool_runs || []) {
    const d = tr.data;
    stmts.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO tool_runs (id, user_id, tool_name, status, meta_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .bind(
          tr.id,
          String(d.userId || 'guest'),
          String(d.toolName || 'tool'),
          String(d.status || 'ok'),
          JSON.stringify(d),
          asTimestampIso(d.createdAt, now)
        )
    );
  }
  await flushBatch();

  // Record migration entry
  await insertSystemMigrationD1(db, {
    id: 'firestore_to_d1_r2_v1',
    version: '2026.12.d1-r2',
    status: 'applied',
    actor,
    detailsJson: JSON.stringify({
      source: snapshot.source,
      sourceCounts: snapshot.counts,
      r2Uploaded: r2UploadedObjects.length,
    }),
  });

  const afterD1Counts = await getAllTableCountsD1(db);

  return {
    ok: true,
    dryRun: false,
    migratedAt: now,
    sourceCounts: snapshot.counts,
    beforeD1Counts,
    afterD1Counts,
    r2UploadedObjects,
    warnings,
  };
}

export interface D1IntegrityCheckResult {
  ok: boolean;
  checkedAt: string;
  mismatches: string[];
  verifiedR2Keys: string[];
  d1Counts: Record<string, number>;
  sampleChecks: Array<{ entity: string; id: string; ok: boolean; detail: string }>;
}

export async function verifyD1MigrationIntegrity(
  db: D1Database,
  bucket: R2Bucket | undefined,
  snapshot: FirestoreExportSnapshot
): Promise<D1IntegrityCheckResult> {
  const mismatches: string[] = [];
  const verifiedR2Keys: string[] = [];
  const sampleChecks: D1IntegrityCheckResult['sampleChecks'] = [];
  const d1Counts = await getAllTableCountsD1(db);
  const c = snapshot.collections;

  const checkMinCount = (table: string, expected: number) => {
    const actual = d1Counts[table] || 0;
    if (actual < expected) {
      mismatches.push(`Table ${table}: expected >= ${expected}, got ${actual}`);
    }
  };
  checkMinCount('users', (c.users || []).length);
  checkMinCount('books', (c.books || []).length);
  checkMinCount('news', (c.news || []).length);
  checkMinCount('comments', (c.comments || []).length);
  checkMinCount('orders', (c.orders || []).length);
  checkMinCount('polls', (c.polls || []).length);
  checkMinCount('question_stats', (c.question_stats || []).length);

  // Sample field equality + R2 object check
  if ((c.users || []).length > 0) {
    const target = c.users[0];
    const d1Users = await listAllUsersD1(db, 2000);
    const found = d1Users.find((u) => u.id === target.id);
    const ok = Boolean(found && found.email.toLowerCase() === String(target.data.email || '').toLowerCase());
    sampleChecks.push({ entity: 'user', id: target.id, ok, detail: ok ? found!.email : 'mismatch' });
    if (!ok) mismatches.push(`Sample user ${target.id} mismatch`);
  }

  if ((c.orders || []).length > 0) {
    const target = c.orders[0];
    const d1Orders = await listOrdersD1(db, { limit: 2000 });
    const found = d1Orders.find((o) => o.id === target.id);
    const ok = Boolean(found && found.orderCode === String(target.data.orderCode || found?.orderCode));
    sampleChecks.push({ entity: 'order', id: target.id, ok, detail: ok ? found!.orderCode : 'mismatch' });
    if (!ok) mismatches.push(`Sample order ${target.id} mismatch`);
  }

  if ((c.books || []).length > 0) {
    const d1Books = await listBooksD1(db, false);
    for (const srcBook of c.books) {
      const found = d1Books.find((b) => b.id === srcBook.id);
      if (!found || found.title !== String(srcBook.data.title || '')) {
        mismatches.push(`Book ${srcBook.id} title/existence mismatch`);
        continue;
      }
      sampleChecks.push({ entity: 'book', id: srcBook.id, ok: true, detail: found.title });
      if (found.pdfR2Key && bucket) {
        const head = await bucket.head(found.pdfR2Key);
        if (!head || head.size <= 0) {
          mismatches.push(`Missing R2 object ${found.pdfR2Key} for book ${found.id}`);
        } else {
          verifiedR2Keys.push(found.pdfR2Key);
        }
      }
    }
  }

  if ((c.news || []).length > 0) {
    const target = c.news[0];
    const d1News = await listNewsD1(db, false);
    const found = d1News.find((n) => n.id === target.id);
    const ok = Boolean(found && found.title === String(target.data.title || ''));
    sampleChecks.push({ entity: 'news', id: target.id, ok, detail: ok ? found!.title : 'mismatch' });
    if (!ok) mismatches.push(`Sample news ${target.id} mismatch`);
  }

  if ((c.polls || []).length > 0) {
    const target = c.polls[0];
    const d1Polls = await listPollsD1(db);
    const found = d1Polls.find((p) => p.id === target.id);
    const ok = Boolean(found && found.question === String(target.data.question || ''));
    sampleChecks.push({ entity: 'poll', id: target.id, ok, detail: ok ? found!.question : 'mismatch' });
    if (!ok) mismatches.push(`Sample poll ${target.id} mismatch`);
  }

  if ((c.site_config || []).length > 0) {
    const rawCfg = await getSiteConfigRawD1(db);
    const ok = Boolean(rawCfg);
    sampleChecks.push({ entity: 'site_config', id: 'public', ok, detail: ok ? 'present' : 'missing' });
    if (!ok) mismatches.push('site_config/public missing');
  }

  return {
    ok: mismatches.length === 0,
    checkedAt: new Date().toISOString(),
    mismatches,
    verifiedR2Keys,
    d1Counts,
    sampleChecks,
  };
}

// ---------------------------------------------------------------------------
// Full D1 + R2 Backup Export & Deterministic Restore (For Operations & Disaster Recovery)
// ---------------------------------------------------------------------------
export interface D1FullBackupSnapshot {
  version: string;
  createdAt: string;
  checksumSha256: string;
  tables: Record<string, Array<Record<string, unknown>>>;
  r2Manifest: Array<{ key: string; contentType: string; sizeBytes: number; base64: string }>;
}

const BACKUP_TABLES = [
  'users',
  'user_activities',
  'admins',
  'site_config',
  'emergency_state',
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
  'system_migrations',
] as const;

function uint8ToBase64(bytes: Uint8Array): string {
  let out = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    out += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(out);
}

export async function exportD1FullBackup(
  db: D1Database,
  bucket?: R2Bucket,
  options?: { saveHistoryRecord?: boolean; reason?: string; actor?: string }
): Promise<{ backup: D1FullBackupSnapshot; filename: string; sha256: string; sizeBytes: number }> {
  const tables: Record<string, Array<Record<string, unknown>>> = {};
  for (const tbl of BACKUP_TABLES) {
    const res = await db.prepare(`SELECT * FROM ${tbl} LIMIT 5000`).all<Record<string, unknown>>();
    tables[tbl] = res.results || [];
  }

  const r2Manifest: D1FullBackupSnapshot['r2Manifest'] = [];
  if (bucket) {
    const listed = await bucket.list({ limit: 500 });
    for (const item of listed.objects) {
      if (item.size > 4 * 1024 * 1024) continue;
      const obj = await bucket.get(item.key);
      if (!obj) continue;
      const ab = await obj.arrayBuffer();
      const bytes = new Uint8Array(ab);
      r2Manifest.push({
        key: item.key,
        contentType: obj.httpMetadata?.contentType || 'application/octet-stream',
        sizeBytes: bytes.byteLength,
        base64: uint8ToBase64(bytes),
      });
    }
  }

  const bodyStr = JSON.stringify({ tables, r2Manifest });
  const sha256 = await sha256Hex(bodyStr);
  const createdAt = new Date().toISOString();
  const backup: D1FullBackupSnapshot = {
    version: 'crovo-d1-backup-v1',
    createdAt,
    checksumSha256: sha256,
    tables,
    r2Manifest,
  };
  const jsonText = JSON.stringify(backup);
  const sizeBytes = new TextEncoder().encode(jsonText).byteLength;
  const filename = `crovo-d1-backup-${createdAt.slice(0, 19).replace(/[:T]/g, '-')}.json`;

  if (options?.saveHistoryRecord) {
    await insertSystemBackupD1(db, {
      id: `bkp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      filename,
      reason: options.reason || 'manual_backup',
      actor: options.actor || 'admin',
      sizeBytes,
      sha256,
      snapshotJson: sizeBytes <= 900_000 ? jsonText : JSON.stringify({ version: backup.version, createdAt, checksumSha256: sha256, truncatedInline: true }),
    });
  }

  return { backup, filename, sha256, sizeBytes };
}

export async function restoreD1FullBackup(
  db: D1Database,
  bucket: R2Bucket | undefined,
  backup: D1FullBackupSnapshot
): Promise<{ ok: boolean; restoredRows: number; restoredR2Objects: number }> {
  const expectedChecksum = await sha256Hex(
    JSON.stringify({ tables: backup.tables, r2Manifest: backup.r2Manifest })
  );
  if (backup.checksumSha256 && expectedChecksum !== backup.checksumSha256) {
    throw new Error('فشل التحقق من سلامة ملف النسخة الاحتياطية (SHA-256 mismatch).');
  }

  let restoredRows = 0;
  for (const tbl of BACKUP_TABLES) {
    const rows = Array.isArray(backup.tables?.[tbl]) ? backup.tables[tbl] : [];
    if (rows.length === 0) continue;
    const cols = Object.keys(rows[0]).filter((c) => /^[a-zA-Z0-9_]+$/.test(c));
    if (cols.length === 0) continue;
    const placeholders = cols.map(() => '?').join(', ');
    const sql = `INSERT OR REPLACE INTO ${tbl} (${cols.join(', ')}) VALUES (${placeholders})`;
    const stmts = rows.map((row) => db.prepare(sql).bind(...cols.map((col) => row[col] ?? null)));
    for (let i = 0; i < stmts.length; i += 40) {
      await db.batch(stmts.slice(i, i + 40));
    }
    restoredRows += rows.length;
  }

  let restoredR2Objects = 0;
  if (bucket && Array.isArray(backup.r2Manifest)) {
    for (const item of backup.r2Manifest) {
      if (!item.key || !item.base64) continue;
      const bin = atob(item.base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      await bucket.put(item.key, bytes, {
        httpMetadata: {
          contentType: item.contentType || 'application/octet-stream',
        },
      });
      restoredR2Objects += 1;
    }
  }

  return { ok: true, restoredRows, restoredR2Objects };
}

export function extractR2UrlForDataPdfCheck(bookId: string): string {
  return buildMediaPublicUrl(`books/${bookId}/document.pdf`);
}

export function decodeLegacyDataUrlSize(dataUrl: string): number {
  try {
    return decodeBase64DataUrl(dataUrl).bytes.byteLength;
  } catch {
    return 0;
  }
}
