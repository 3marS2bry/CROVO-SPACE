import type { Env, R2Bucket, R2ObjectBody } from './types.ts';

const ALLOWED_MEDIA_MIME = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

const R2_KEY_RE = /^[a-zA-Z0-9][a-zA-Z0-9/_-]{1,180}\.[a-zA-Z0-9]{2,8}$/;

export interface R2MetricsSnapshot {
  classAOps: number;
  classBOps: number;
  bytesUploaded: number;
  bytesServed: number;
}

const r2Metrics: R2MetricsSnapshot = {
  classAOps: 0,
  classBOps: 0,
  bytesUploaded: 0,
  bytesServed: 0,
};

export function trackR2ClassA(bytes = 0): void {
  r2Metrics.classAOps += 1;
  r2Metrics.bytesUploaded += Math.max(0, bytes);
}

export function trackR2ClassB(bytes = 0): void {
  r2Metrics.classBOps += 1;
  r2Metrics.bytesServed += Math.max(0, bytes);
}

export function getR2MetricsSnapshot(): R2MetricsSnapshot {
  return { ...r2Metrics };
}

export function resetR2MetricsForTest(): void {
  r2Metrics.classAOps = 0;
  r2Metrics.classBOps = 0;
  r2Metrics.bytesUploaded = 0;
  r2Metrics.bytesServed = 0;
}

export function isValidR2Key(key: string): boolean {
  const clean = String(key || '').trim();
  if (!clean || clean.includes('..') || clean.startsWith('/')) return false;
  return R2_KEY_RE.test(clean);
}

export function buildMediaPublicUrl(key: string): string {
  const clean = String(key || '').replace(/^\/+/, '');
  return `/api/media/${clean
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/')}`;
}

export function mimeToExtension(mime: string): string {
  const lower = mime.toLowerCase();
  if (lower === 'application/pdf') return 'pdf';
  if (lower === 'image/png') return 'png';
  if (lower === 'image/webp') return 'webp';
  if (lower === 'image/gif') return 'gif';
  return 'jpg';
}

export function decodeBase64DataUrl(
  dataUrl: string,
  maxBytes = 10 * 1024 * 1024
): { contentType: string; bytes: Uint8Array } {
  const match = String(dataUrl || '').match(/^data:([a-zA-Z0-9.+/-]+);base64,([A-Za-z0-9+/=\r\n]+)$/);
  if (!match) {
    throw new Error('صيغة البيانات المرفوعة غير صالحة (يجب أن تكون Base64 Data URL).');
  }
  const contentType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  if (!ALLOWED_MEDIA_MIME.has(contentType)) {
    throw new Error(`نوع الملف (${contentType}) غير مسموح به.`);
  }
  const b64Clean = match[2].replace(/\s+/g, '');
  const estimatedBytes = Math.floor((b64Clean.length * 3) / 4);
  if (estimatedBytes > maxBytes) {
    throw new Error(`حجم الملف يتجاوز الحد المسموح به (${Math.round(maxBytes / 1024)} كيلوبايت).`);
  }
  const bin = atob(b64Clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  if (bytes.byteLength > maxBytes) {
    throw new Error(`حجم الملف يتجاوز الحد المسموح به (${Math.round(maxBytes / 1024)} كيلوبايت).`);
  }
  return { contentType, bytes };
}

export class R2UnavailableError extends Error {
  constructor(message = 'خدمة تخزين الملفات (Cloudflare R2) غير متاحة حالياً.') {
    super(message);
    this.name = 'R2UnavailableError';
  }
}

export async function uploadBase64DataUrlToR2(
  bucket: R2Bucket | undefined,
  keyPrefix: string,
  dataUrl: string,
  options?: {
    maxBytes?: number;
    customMetadata?: Record<string, string>;
    explicitKey?: string;
  }
): Promise<{ key: string; publicUrl: string; contentType: string; sizeBytes: number }> {
  if (!bucket) {
    throw new R2UnavailableError();
  }
  const { contentType, bytes } = decodeBase64DataUrl(dataUrl, options?.maxBytes ?? 50 * 1024 * 1024);
  const ext = mimeToExtension(contentType);
  const safePrefix = keyPrefix.replace(/^\/+|\/+$/g, '');
  const key = options?.explicitKey && isValidR2Key(options.explicitKey)
    ? options.explicitKey
    : `${safePrefix}.${ext}`;
  if (!isValidR2Key(key)) {
    throw new Error('مفتاح تخزين الملف في R2 غير صالح.');
  }

  try {
    await bucket.put(key, bytes, {
      httpMetadata: {
        contentType,
        cacheControl: contentType === 'application/pdf' ? 'public, max-age=3600' : 'public, max-age=86400',
      },
      customMetadata: options?.customMetadata,
    });
    trackR2ClassA(bytes.byteLength);
  } catch (err) {
    throw new R2UnavailableError(
      err instanceof Error ? `تعذر حفظ الملف في Cloudflare R2: ${err.message}` : 'تعذر حفظ الملف في Cloudflare R2.'
    );
  }

  return {
    key,
    publicUrl: buildMediaPublicUrl(key),
    contentType,
    sizeBytes: bytes.byteLength,
  };
}

export async function deleteR2KeysSafe(bucket: R2Bucket | undefined, keys: Array<string | null | undefined>): Promise<void> {
  if (!bucket) return;
  const valid = keys
    .map((k) => String(k || '').trim())
    .filter((k) => Boolean(k) && isValidR2Key(k));
  if (valid.length === 0) return;
  try {
    await bucket.delete(valid);
    trackR2ClassA(0);
  } catch {
    // Non-blocking cleanup failure; primary D1 delete already succeeded
  }
}

export async function getR2ObjectWithMetrics(bucket: R2Bucket | undefined, key: string): Promise<R2ObjectBody | null> {
  if (!bucket || !isValidR2Key(key)) return null;
  const obj = await bucket.get(key);
  if (obj) {
    trackR2ClassB(obj.size);
  } else {
    trackR2ClassB(0);
  }
  return obj;
}

export async function listAllR2MediaSummary(
  env: Env
): Promise<{ objectCount: number; totalBytes: number; keys: string[] }> {
  const bucket = env.MEDIA_BUCKET;
  if (!bucket) return { objectCount: 0, totalBytes: 0, keys: [] };
  try {
    const listed = await bucket.list({ limit: 500 });
    trackR2ClassA(0);
    const keys = listed.objects.map((o) => o.key);
    const totalBytes = listed.objects.reduce((s, o) => s + Math.max(0, o.size || 0), 0);
    return { objectCount: listed.objects.length, totalBytes, keys };
  } catch {
    return { objectCount: 0, totalBytes: 0, keys: [] };
  }
}
