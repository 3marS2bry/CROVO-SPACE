import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  R2Bucket,
  R2HTTPMetadata,
  R2ListOptions,
  R2Object,
  R2ObjectBody,
  R2Objects,
  R2PutOptions,
} from './functions/_lib/types.ts';

function normalizeR2Key(key: string): string {
  const clean = String(key || '').replace(/^\/+/, '').replace(/\.\.+/g, '');
  if (!clean || clean.includes('\0')) {
    throw new Error(`Invalid R2 key: ${key}`);
  }
  return clean;
}

function normalizeHttpMetadata(meta?: R2HTTPMetadata | Headers): R2HTTPMetadata | undefined {
  if (!meta) return undefined;
  if (meta instanceof Headers) {
    const out: R2HTTPMetadata = {};
    const ct = meta.get('content-type');
    const cd = meta.get('content-disposition');
    const cc = meta.get('cache-control');
    if (ct) out.contentType = ct;
    if (cd) out.contentDisposition = cd;
    if (cc) out.cacheControl = cc;
    return out;
  }
  return { ...meta };
}

async function toBytes(
  value: ReadableStream<Uint8Array> | ArrayBuffer | ArrayBufferView | string | null | Blob
): Promise<Uint8Array> {
  if (value === null) return new Uint8Array(0);
  if (typeof value === 'string') return new TextEncoder().encode(value);
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  }
  if (value instanceof Blob) {
    return new Uint8Array(await value.arrayBuffer());
  }
  const reader = value.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value: chunk } = await reader.read();
    if (done) break;
    if (chunk) {
      chunks.push(chunk);
      total += chunk.byteLength;
    }
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.byteLength;
  }
  return merged;
}

function buildObjectBody(
  key: string,
  bytes: Uint8Array,
  etag: string,
  uploaded: Date,
  httpMetadata?: R2HTTPMetadata,
  customMetadata?: Record<string, string>
): R2ObjectBody {
  const copy = new Uint8Array(bytes);
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(copy);
      controller.close();
    },
  });
  return {
    key,
    version: 'v1',
    size: bytes.byteLength,
    etag,
    httpEtag: `"${etag}"`,
    uploaded,
    httpMetadata,
    customMetadata,
    body,
    bodyUsed: false,
    async arrayBuffer() {
      return copy.buffer.slice(copy.byteOffset, copy.byteOffset + copy.byteLength);
    },
    async text() {
      return new TextDecoder().decode(copy);
    },
    async json<T = unknown>() {
      return JSON.parse(new TextDecoder().decode(copy)) as T;
    },
    async blob() {
      return new Blob([copy], { type: httpMetadata?.contentType || 'application/octet-stream' });
    },
  };
}

export function createMemoryR2Bucket(): R2Bucket & { store: Map<string, { bytes: Uint8Array; meta: R2Object }> } {
  const store = new Map<string, { bytes: Uint8Array; meta: R2Object }>();

  return {
    store,
    async head(rawKey: string): Promise<R2Object | null> {
      const key = normalizeR2Key(rawKey);
      const entry = store.get(key);
      return entry ? { ...entry.meta } : null;
    },
    async get(rawKey: string): Promise<R2ObjectBody | null> {
      const key = normalizeR2Key(rawKey);
      const entry = store.get(key);
      if (!entry) return null;
      return buildObjectBody(
        key,
        entry.bytes,
        entry.meta.etag,
        entry.meta.uploaded,
        entry.meta.httpMetadata,
        entry.meta.customMetadata
      );
    },
    async put(rawKey, value, options?: R2PutOptions): Promise<R2Object> {
      const key = normalizeR2Key(rawKey);
      const bytes = await toBytes(value);
      const etag = crypto.createHash('md5').update(bytes).digest('hex');
      const uploaded = new Date();
      const meta: R2Object = {
        key,
        version: 'v1',
        size: bytes.byteLength,
        etag,
        httpEtag: `"${etag}"`,
        uploaded,
        httpMetadata: normalizeHttpMetadata(options?.httpMetadata),
        customMetadata: options?.customMetadata ? { ...options.customMetadata } : undefined,
      };
      store.set(key, { bytes, meta });
      return { ...meta };
    },
    async delete(keys: string | string[]): Promise<void> {
      const arr = Array.isArray(keys) ? keys : [keys];
      for (const k of arr) {
        try {
          store.delete(normalizeR2Key(k));
        } catch {
          // ignore invalid key
        }
      }
    },
    async list(options?: R2ListOptions): Promise<R2Objects> {
      const prefix = options?.prefix || '';
      const limit = Math.max(1, Math.min(1000, options?.limit ?? 1000));
      const all = Array.from(store.entries())
        .filter(([k]) => k.startsWith(prefix))
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([, v]) => ({ ...v.meta }));
      const sliced = all.slice(0, limit);
      return {
        objects: sliced,
        truncated: all.length > sliced.length,
        cursor: all.length > sliced.length ? sliced[sliced.length - 1]?.key : undefined,
        delimitedPrefixes: [],
      };
    },
  };
}

export function createNodeR2Bucket(
  rootDir = path.resolve(process.cwd(), '.crovo-data', 'r2')
): R2Bucket {
  fs.mkdirSync(rootDir, { recursive: true });

  const resolveSafePaths = (rawKey: string) => {
    const key = normalizeR2Key(rawKey);
    const dataPath = path.resolve(rootDir, key);
    if (!dataPath.startsWith(path.resolve(rootDir) + path.sep) && dataPath !== path.resolve(rootDir)) {
      throw new Error(`Unsafe R2 key path: ${rawKey}`);
    }
    return { key, dataPath, metaPath: `${dataPath}.r2meta.json` };
  };

  return {
    async head(rawKey: string): Promise<R2Object | null> {
      const { key, dataPath, metaPath } = resolveSafePaths(rawKey);
      if (!fs.existsSync(dataPath)) return null;
      const stat = fs.statSync(dataPath);
      let metaJson: { etag?: string; uploaded?: string; httpMetadata?: R2HTTPMetadata; customMetadata?: Record<string, string> } = {};
      if (fs.existsSync(metaPath)) {
        try {
          metaJson = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
        } catch {
          // ignore
        }
      }
      const etag = metaJson.etag || String(stat.size);
      return {
        key,
        version: 'v1',
        size: stat.size,
        etag,
        httpEtag: `"${etag}"`,
        uploaded: metaJson.uploaded ? new Date(metaJson.uploaded) : stat.mtime,
        httpMetadata: metaJson.httpMetadata,
        customMetadata: metaJson.customMetadata,
      };
    },
    async get(rawKey: string): Promise<R2ObjectBody | null> {
      const { key, dataPath, metaPath } = resolveSafePaths(rawKey);
      if (!fs.existsSync(dataPath)) return null;
      const buf = fs.readFileSync(dataPath);
      const bytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
      let metaJson: { etag?: string; uploaded?: string; httpMetadata?: R2HTTPMetadata; customMetadata?: Record<string, string> } = {};
      if (fs.existsSync(metaPath)) {
        try {
          metaJson = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
        } catch {
          // ignore
        }
      }
      const etag = metaJson.etag || crypto.createHash('md5').update(bytes).digest('hex');
      const uploaded = metaJson.uploaded ? new Date(metaJson.uploaded) : fs.statSync(dataPath).mtime;
      return buildObjectBody(key, bytes, etag, uploaded, metaJson.httpMetadata, metaJson.customMetadata);
    },
    async put(rawKey, value, options?: R2PutOptions): Promise<R2Object> {
      const { key, dataPath, metaPath } = resolveSafePaths(rawKey);
      fs.mkdirSync(path.dirname(dataPath), { recursive: true });
      const bytes = await toBytes(value);
      const etag = crypto.createHash('md5').update(bytes).digest('hex');
      const uploaded = new Date();
      const httpMetadata = normalizeHttpMetadata(options?.httpMetadata);
      const customMetadata = options?.customMetadata ? { ...options.customMetadata } : undefined;
      fs.writeFileSync(dataPath, bytes);
      fs.writeFileSync(
        metaPath,
        JSON.stringify({ etag, uploaded: uploaded.toISOString(), httpMetadata, customMetadata })
      );
      return {
        key,
        version: 'v1',
        size: bytes.byteLength,
        etag,
        httpEtag: `"${etag}"`,
        uploaded,
        httpMetadata,
        customMetadata,
      };
    },
    async delete(keys: string | string[]): Promise<void> {
      const arr = Array.isArray(keys) ? keys : [keys];
      for (const k of arr) {
        try {
          const { dataPath, metaPath } = resolveSafePaths(k);
          if (fs.existsSync(dataPath)) fs.unlinkSync(dataPath);
          if (fs.existsSync(metaPath)) fs.unlinkSync(metaPath);
        } catch {
          // ignore missing file
        }
      }
    },
    async list(options?: R2ListOptions): Promise<R2Objects> {
      const prefix = options?.prefix || '';
      const limit = Math.max(1, Math.min(1000, options?.limit ?? 1000));
      const collected: R2Object[] = [];
      const walk = (dir: string) => {
        if (!fs.existsSync(dir)) return;
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            walk(full);
          } else if (!entry.name.endsWith('.r2meta.json')) {
            const rel = path.relative(rootDir, full).replace(/\\/g, '/');
            if (!rel.startsWith(prefix)) continue;
            const stat = fs.statSync(full);
            collected.push({
              key: rel,
              version: 'v1',
              size: stat.size,
              etag: String(stat.size),
              httpEtag: `"${stat.size}"`,
              uploaded: stat.mtime,
            });
          }
        }
      };
      walk(rootDir);
      collected.sort((a, b) => a.key.localeCompare(b.key));
      const sliced = collected.slice(0, limit);
      return {
        objects: sliced,
        truncated: collected.length > sliced.length,
        cursor: collected.length > sliced.length ? sliced[sliced.length - 1]?.key : undefined,
        delimitedPrefixes: [],
      };
    },
  };
}
