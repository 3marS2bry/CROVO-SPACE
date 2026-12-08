import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type {
  D1Database,
  D1ExecResult,
  D1Meta,
  D1PreparedStatement,
  D1Result,
} from './functions/_lib/types.ts';

function toSqlInputValue(val: unknown): SQLInputValue {
  if (val === undefined || val === null) return null;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (typeof val === 'number' || typeof val === 'bigint' || typeof val === 'string') return val;
  if (val instanceof Uint8Array) return val;
  if (val instanceof ArrayBuffer) return new Uint8Array(val);
  return JSON.stringify(val);
}

function buildMeta(startedMs: number, rowsRead: number, rowsWritten: number, changes = 0, lastRowId = 0): D1Meta {
  return {
    duration: Math.max(0.01, performance.now() - startedMs),
    rows_read: rowsRead,
    rows_written: rowsWritten,
    changes,
    last_row_id: lastRowId,
    changed_db: rowsWritten > 0,
  };
}

class NodeD1PreparedStatement implements D1PreparedStatement {
  private readonly db: DatabaseSync;
  private readonly sql: string;
  private readonly params: SQLInputValue[];

  constructor(db: DatabaseSync, sql: string, params: SQLInputValue[] = []) {
    this.db = db;
    this.sql = sql;
    this.params = params;
  }

  bind(...values: unknown[]): D1PreparedStatement {
    return new NodeD1PreparedStatement(
      this.db,
      this.sql,
      values.map((v) => toSqlInputValue(v))
    );
  }

  async first<T = unknown>(colName?: string): Promise<T | null> {
    const stmt = this.db.prepare(this.sql);
    const row = stmt.get(...this.params) as Record<string, unknown> | undefined;
    if (!row) return null;
    if (colName) {
      return (colName in row ? (row[colName] as T) : null) ?? null;
    }
    return row as T;
  }

  async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const t0 = performance.now();
    const stmt = this.db.prepare(this.sql);
    const rows = stmt.all(...this.params) as T[];
    const isWrite = /^\s*(INSERT|UPDATE|DELETE|REPLACE|CREATE|ALTER|DROP)/i.test(this.sql);
    return {
      results: rows,
      success: true,
      meta: buildMeta(t0, isWrite ? 0 : Math.max(1, rows.length), isWrite ? rows.length : 0, 0, 0),
    };
  }

  async run<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const t0 = performance.now();
    const trimmed = this.sql.trim();
    const isSelect = /^(SELECT|WITH|PRAGMA)\b/i.test(trimmed) && !/\bINTO\b/i.test(trimmed);
    const stmt = this.db.prepare(this.sql);
    if (isSelect) {
      const rows = stmt.all(...this.params) as T[];
      return {
        results: rows,
        success: true,
        meta: buildMeta(t0, Math.max(1, rows.length), 0, 0, 0),
      };
    }
    const info = stmt.run(...this.params);
    const changes = Number(info.changes || 0);
    const lastRowId = Number(info.lastInsertRowid || 0);
    return {
      results: [],
      success: true,
      meta: buildMeta(t0, 0, changes, changes, lastRowId),
    };
  }

  async raw<T = unknown[]>(options?: { columnNames?: boolean }): Promise<T[]> {
    const stmt = this.db.prepare(this.sql);
    const rows = stmt.all(...this.params) as Record<string, unknown>[];
    if (rows.length === 0) return [];
    const cols = Object.keys(rows[0]);
    const out: unknown[][] = [];
    if (options?.columnNames) {
      out.push(cols);
    }
    for (const r of rows) {
      out.push(cols.map((c) => r[c]));
    }
    return out as T[];
  }

  _executeSync<T = Record<string, unknown>>(): D1Result<T> {
    const t0 = performance.now();
    const trimmed = this.sql.trim();
    const isSelect = /^(SELECT|WITH|PRAGMA)\b/i.test(trimmed) && !/\bINTO\b/i.test(trimmed);
    const stmt = this.db.prepare(this.sql);
    if (isSelect) {
      const rows = stmt.all(...this.params) as T[];
      return {
        results: rows,
        success: true,
        meta: buildMeta(t0, Math.max(1, rows.length), 0, 0, 0),
      };
    }
    const info = stmt.run(...this.params);
    const changes = Number(info.changes || 0);
    const lastRowId = Number(info.lastInsertRowid || 0);
    return {
      results: [],
      success: true,
      meta: buildMeta(t0, 0, changes, changes, lastRowId),
    };
  }
}

export interface NodeD1Adapter extends D1Database {
  close(): void;
  dbPath: string;
}

const DEFAULT_MIGRATION_PATH = path.resolve(process.cwd(), 'migrations', '0001_initial_crovo_schema.sql');

function applyMigrations(db: DatabaseSync): void {
  const migDir = path.resolve(process.cwd(), 'migrations');
  if (fs.existsSync(migDir)) {
    const files = fs
      .readdirSync(migDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();
    for (const f of files) {
      const sql = fs.readFileSync(path.join(migDir, f), 'utf8');
      db.exec(sql);
    }
    return;
  }
  if (fs.existsSync(DEFAULT_MIGRATION_PATH)) {
    db.exec(fs.readFileSync(DEFAULT_MIGRATION_PATH, 'utf8'));
  }
}

export function createNodeD1Database(
  dbPath = path.resolve(process.cwd(), '.crovo-data', 'crovo-d1.sqlite')
): NodeD1Adapter {
  const isMemory = dbPath === ':memory:';
  if (!isMemory) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  if (!isMemory) {
    db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000;');
  }
  db.exec('PRAGMA foreign_keys = ON;');
  applyMigrations(db);

  return {
    dbPath,
    prepare(query: string): D1PreparedStatement {
      return new NodeD1PreparedStatement(db, query);
    },
    async batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      if (statements.length === 0) return [];
      const results: D1Result<T>[] = [];
      db.exec('BEGIN IMMEDIATE');
      try {
        for (const stmt of statements) {
          if (stmt instanceof NodeD1PreparedStatement) {
            results.push(stmt._executeSync<T>());
          } else {
            results.push(await stmt.run<T>());
          }
        }
        db.exec('COMMIT');
        return results;
      } catch (err) {
        try {
          db.exec('ROLLBACK');
        } catch {
          // ignore rollback error
        }
        throw err;
      }
    },
    async exec(query: string): Promise<D1ExecResult> {
      const t0 = performance.now();
      db.exec(query);
      const count = query
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean).length;
      return {
        count: Math.max(1, count),
        duration: Math.max(0.01, performance.now() - t0),
      };
    },
    async dump(): Promise<ArrayBuffer> {
      if (!isMemory && fs.existsSync(dbPath)) {
        const buf = fs.readFileSync(dbPath);
        return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      }
      return new ArrayBuffer(0);
    },
    close(): void {
      try {
        db.close();
      } catch {
        // ignore double close
      }
    },
  };
}

export function createMemoryD1Database(): NodeD1Adapter {
  return createNodeD1Database(':memory:');
}
