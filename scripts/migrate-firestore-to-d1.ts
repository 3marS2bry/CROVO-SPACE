import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { resolveFirestoreConfig } from '../functions/_lib/firestoreRest.ts';
import {
  exportD1FullBackup,
  exportFullFirestoreAndKvBackup,
  migrateBackupSnapshotToD1AndR2,
  restoreD1FullBackup,
  verifyD1MigrationIntegrity,
  type D1FullBackupSnapshot,
  type FirestoreExportSnapshot,
} from '../functions/_lib/firestoreToD1Migration.ts';
import { createNodeD1Database } from '../server-d1.ts';
import { createNodeR2Bucket } from '../server-r2.ts';
import { NodeFileEmergencyStore } from '../server-store.ts';
import type { Env } from '../functions/_lib/types.ts';

interface CliArgs {
  apply: boolean;
  dryRun: boolean;
  backupOnly: boolean;
  verify: boolean;
  fromBackup: string | null;
  restoreFile: string | null;
  dbPath: string;
  r2Dir: string;
}

function parseArgs(argv: string[]): CliArgs {
  let apply = false;
  let dryRun = true;
  let backupOnly = false;
  let verify = false;
  let fromBackup: string | null = null;
  let restoreFile: string | null = null;
  let dbPath = process.env.CROVO_D1_PATH?.trim() || path.resolve(process.cwd(), '.crovo-data', 'crovo-d1.sqlite');
  let r2Dir = process.env.CROVO_R2_DIR?.trim() || path.resolve(process.cwd(), '.crovo-data', 'r2');

  for (const arg of argv) {
    if (arg === '--apply') {
      apply = true;
      dryRun = false;
    } else if (arg === '--dry-run') {
      dryRun = true;
      apply = false;
    } else if (arg === '--backup-only') {
      backupOnly = true;
    } else if (arg === '--verify') {
      verify = true;
    } else if (arg.startsWith('--from-backup=')) {
      fromBackup = arg.slice('--from-backup='.length);
    } else if (arg.startsWith('--restore=')) {
      restoreFile = arg.slice('--restore='.length);
    } else if (arg.startsWith('--db=')) {
      dbPath = path.resolve(arg.slice('--db='.length));
    } else if (arg.startsWith('--r2=')) {
      r2Dir = path.resolve(arg.slice('--r2='.length));
    }
  }
  return { apply, dryRun, backupOnly, verify, fromBackup, restoreFile, dbPath, r2Dir };
}

async function signInAdminForExport(apiKey: string): Promise<string | undefined> {
  const email = process.env.ADMIN_FIREBASE_EMAIL?.trim();
  const password = process.env.ADMIN_FIREBASE_PASSWORD;
  if (!apiKey || !email || !password) return undefined;
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  if (!res.ok) return undefined;
  const json = (await res.json()) as { idToken?: string };
  return json.idToken;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const backupsDir = path.resolve(process.cwd(), '.crovo-data', 'backups');
  fs.mkdirSync(backupsDir, { recursive: true });

  const d1 = createNodeD1Database(args.dbPath);
  const r2 = createNodeR2Bucket(args.r2Dir);

  try {
    if (args.restoreFile) {
      const resolved = path.resolve(args.restoreFile);
      const raw = JSON.parse(fs.readFileSync(resolved, 'utf8')) as D1FullBackupSnapshot;
      const res = await restoreD1FullBackup(d1, r2, raw);
      console.log('D1 + R2 Restore completed:', JSON.stringify(res, null, 2));
      return;
    }

    let snapshot: FirestoreExportSnapshot;
    if (args.fromBackup) {
      const resolved = path.resolve(args.fromBackup);
      snapshot = JSON.parse(fs.readFileSync(resolved, 'utf8')) as FirestoreExportSnapshot;
      console.log(`Loaded Firestore snapshot from ${resolved}`);
    } else {
      const cfg = resolveFirestoreConfig({
        FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
        FIREBASE_DATABASE_ID: process.env.FIREBASE_DATABASE_ID,
        FIREBASE_API_KEY: process.env.FIREBASE_API_KEY,
      });
      const env: Env = {
        FIREBASE_PROJECT_ID: cfg.projectId,
        FIREBASE_DATABASE_ID: cfg.databaseId,
        FIREBASE_API_KEY: cfg.apiKey,
        EMERGENCY_STORE: new NodeFileEmergencyStore(),
      };
      const idToken = await signInAdminForExport(cfg.apiKey || '');
      snapshot = await exportFullFirestoreAndKvBackup(cfg, env, {
        idToken,
        apiKey: cfg.apiKey,
      });

      const outBackupFile = path.join(
        backupsDir,
        `firestore-pre-d1-backup-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`
      );
      fs.writeFileSync(outBackupFile, JSON.stringify(snapshot, null, 2), 'utf8');
      console.log(`Saved verified Firestore + KV backup BEFORE any writes: ${outBackupFile}`);
      console.log('Exported counts:', JSON.stringify(snapshot.counts, null, 2));
    }

    if (args.backupOnly) {
      return;
    }

    const migrationResult = await migrateBackupSnapshotToD1AndR2(d1, r2, snapshot, {
      dryRun: args.dryRun && !args.apply,
      actor: 'cli_migrate_d1',
    });
    console.log('Migration result:', JSON.stringify(migrationResult, null, 2));

    if (args.apply || args.verify) {
      const integrity = await verifyD1MigrationIntegrity(d1, r2, snapshot);
      console.log('Integrity check:', JSON.stringify(integrity, null, 2));
      if (!integrity.ok) {
        process.exitCode = 1;
      }

      const d1Bkp = await exportD1FullBackup(d1, r2, {
        saveHistoryRecord: true,
        reason: 'post_migration_verified_backup',
        actor: 'cli_migrate_d1',
      });
      const d1BkpPath = path.join(backupsDir, d1Bkp.filename);
      fs.writeFileSync(d1BkpPath, JSON.stringify(d1Bkp.backup, null, 2), 'utf8');
      console.log(`Saved post-migration D1+R2 backup: ${d1BkpPath}`);
    }
  } finally {
    d1.close();
  }
}

const isEntry =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  path.resolve(process.argv[1]).endsWith('migrate-firestore-to-d1.ts');

if (isEntry) {
  main().catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}
