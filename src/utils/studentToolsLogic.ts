export {
  getToolMeta,
  isValidToolId,
  STUDENT_TOOLS,
  TOOL_CATEGORIES,
} from './studentToolsCatalog';

export function formatBytesAr(bytes: number): string {
  if (bytes < 1024) return `${bytes} بايت`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} كيلوبايت`;
  return `${(bytes / 1048576).toFixed(2)} ميجابايت`;
}

// ============================================================================
// 1. Unit Converter Engine
// ============================================================================
export type UnitCategoryId =
  | 'length'
  | 'weight'
  | 'temp'
  | 'speed'
  | 'area'
  | 'volume'
  | 'time'
  | 'data';

export interface UnitDefinition {
  name: string;
  factor?: number;
}

export const UNIT_CATEGORIES: Record<
  UnitCategoryId,
  { name: string; units: Record<string, UnitDefinition> }
> = {
  length: {
    name: 'الطول',
    units: {
      mm: { name: 'مليمتر', factor: 0.001 },
      cm: { name: 'سنتيمتر', factor: 0.01 },
      m: { name: 'متر', factor: 1 },
      km: { name: 'كيلومتر', factor: 1000 },
      in: { name: 'إنش', factor: 0.0254 },
      ft: { name: 'قدم', factor: 0.3048 },
      yd: { name: 'ياردة', factor: 0.9144 },
      mi: { name: 'ميل', factor: 1609.344 },
    },
  },
  weight: {
    name: 'الوزن',
    units: {
      mg: { name: 'مليجرام', factor: 1e-6 },
      g: { name: 'جرام', factor: 0.001 },
      kg: { name: 'كيلوجرام', factor: 1 },
      t: { name: 'طن', factor: 1000 },
      oz: { name: 'أونصة', factor: 0.028349523125 },
      lb: { name: 'رطل (باوند)', factor: 0.45359237 },
    },
  },
  temp: {
    name: 'الحرارة',
    units: {
      c: { name: 'درجة مئوية' },
      f: { name: 'فهرنهايت' },
      k: { name: 'كلفن' },
    },
  },
  speed: {
    name: 'السرعة',
    units: {
      ms: { name: 'متر/ثانية', factor: 1 },
      kmh: { name: 'كم/ساعة', factor: 1 / 3.6 },
      mph: { name: 'ميل/ساعة', factor: 0.44704 },
      kn: { name: 'عقدة', factor: 0.514444 },
    },
  },
  area: {
    name: 'المساحة',
    units: {
      mm2: { name: 'مليمتر مربع', factor: 1e-6 },
      cm2: { name: 'سم مربع', factor: 1e-4 },
      m2: { name: 'متر مربع', factor: 1 },
      ha: { name: 'هكتار', factor: 1e4 },
      km2: { name: 'كم مربع', factor: 1e6 },
      ft2: { name: 'قدم مربع', factor: 0.09290304 },
      ac: { name: 'فدان (أكر)', factor: 4046.8564224 },
    },
  },
  volume: {
    name: 'الحجم',
    units: {
      ml: { name: 'مليلتر', factor: 0.001 },
      l: { name: 'لتر', factor: 1 },
      m3: { name: 'متر مكعب', factor: 1000 },
      cup: { name: 'كوب', factor: 0.2365882365 },
      floz: { name: 'أونصة سائلة', factor: 0.0295735295625 },
      gal: { name: 'جالون', factor: 3.785411784 },
    },
  },
  time: {
    name: 'الوقت',
    units: {
      s: { name: 'ثانية', factor: 1 },
      min: { name: 'دقيقة', factor: 60 },
      h: { name: 'ساعة', factor: 3600 },
      d: { name: 'يوم', factor: 86400 },
      wk: { name: 'أسبوع', factor: 604800 },
      mo: { name: 'شهر (30 يوم)', factor: 2592000 },
      yr: { name: 'سنة (365 يوم)', factor: 31536000 },
    },
  },
  data: {
    name: 'البيانات',
    units: {
      b: { name: 'بايت', factor: 1 },
      kb: { name: 'كيلوبايت', factor: 1024 },
      mb: { name: 'ميجابايت', factor: 1048576 },
      gb: { name: 'جيجابايت', factor: 1073741824 },
      tb: { name: 'تيرابايت', factor: 1099511627776 },
    },
  },
};

export function convertUnitValue(
  value: number,
  category: UnitCategoryId,
  fromUnit: string,
  toUnit: string
): number {
  if (!Number.isFinite(value)) return NaN;
  const cat = UNIT_CATEGORIES[category];
  if (category === 'temp') {
    const baseC =
      fromUnit === 'c' ? value : fromUnit === 'f' ? ((value - 32) * 5) / 9 : value - 273.15;
    if (toUnit === 'c') return baseC;
    if (toUnit === 'f') return (baseC * 9) / 5 + 32;
    return baseC + 273.15;
  }
  const fromFactor = cat.units[fromUnit]?.factor ?? 1;
  const toFactor = cat.units[toUnit]?.factor ?? 1;
  return (value * fromFactor) / toFactor;
}

export function formatUnitNumber(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n !== 0 && (Math.abs(n) < 1e-4 || Math.abs(n) >= 1e12)) {
    return n.toExponential(6);
  }
  return (+n.toPrecision(10)).toLocaleString('en-US', { maximumFractionDigits: 8 });
}

// ============================================================================
// 2. GPA Calculator Engine
// ============================================================================
export const GPA_GRADES_4: Array<{ label: string; points: number }> = [
  { label: 'A', points: 4.0 },
  { label: 'A-', points: 3.7 },
  { label: 'B+', points: 3.3 },
  { label: 'B', points: 3.0 },
  { label: 'B-', points: 2.7 },
  { label: 'C+', points: 2.3 },
  { label: 'C', points: 2.0 },
  { label: 'C-', points: 1.7 },
  { label: 'D+', points: 1.3 },
  { label: 'D', points: 1.0 },
  { label: 'F', points: 0.0 },
];

export interface GpaCourseRow {
  id: string;
  name: string;
  hours: number;
  gradeIndex: number;
}

export function getGradePoints(gradeIndex: number, scale: 4 | 5): number {
  const base = GPA_GRADES_4[gradeIndex]?.points ?? 0;
  return scale === 5 ? +(base * 1.25).toFixed(2) : base;
}

export function calculateGpa(rows: GpaCourseRow[], scale: 4 | 5): { gpa: string; totalHours: number } {
  let totalPoints = 0;
  let totalHours = 0;
  for (const row of rows) {
    const h = Math.max(0, Number(row.hours) || 0);
    totalPoints += getGradePoints(row.gradeIndex, scale) * h;
    totalHours += h;
  }
  return {
    gpa: totalHours > 0 ? (totalPoints / totalHours).toFixed(2) : '0.00',
    totalHours,
  };
}

// ============================================================================
// 3. Word Counter Engine
// ============================================================================
export interface TextStatsResult {
  words: number;
  chars: number;
  charsNoSpaces: number;
  sentences: number;
  paragraphs: number;
  readingMinutes: number;
}

const SHARED_ENCODER = new TextEncoder();
const SHARED_UTF8_DECODER = new TextDecoder('utf-8', { fatal: true });
const SHARED_DECODER = new TextDecoder();

export function analyzeTextStats(text: string): TextStatsResult {
  const chars = text.length;
  if (chars === 0) {
    return { words: 0, chars: 0, charsNoSpaces: 0, sentences: 0, paragraphs: 0, readingMinutes: 0 };
  }

  let words = 0;
  let charsNoSpaces = 0;
  let sentences = 0;
  let paragraphs = 0;

  let inWord = false;
  let hasSentenceContent = false;
  let hasParagraphContent = false;

  for (let i = 0; i < chars; i++) {
    const code = text.charCodeAt(i);
    const isLineBreak = code === 10 || code === 13;
    const isWhitespace =
      code === 32 ||
      code === 9 ||
      code === 10 ||
      code === 13 ||
      code === 160 ||
      code === 12 ||
      code === 11;

    if (!isWhitespace) {
      charsNoSpaces++;
      hasParagraphContent = true;
      if (!inWord) {
        words++;
        inWord = true;
      }
      if (
        code === 46 || // .
        code === 33 || // !
        code === 63 || // ?
        code === 1567 || // ؟
        code === 8230 // …
      ) {
        if (hasSentenceContent) {
          sentences++;
          hasSentenceContent = false;
        }
      } else {
        hasSentenceContent = true;
      }
    } else {
      inWord = false;
      if (isLineBreak) {
        if (hasSentenceContent) {
          sentences++;
          hasSentenceContent = false;
        }
        if (hasParagraphContent) {
          paragraphs++;
          hasParagraphContent = false;
        }
      }
    }
  }

  if (hasSentenceContent) sentences++;
  if (hasParagraphContent) paragraphs++;
  const readingMinutes = words > 0 ? Math.max(1, Math.round(words / 180)) : 0;
  return { words, chars, charsNoSpaces, sentences, paragraphs, readingMinutes };
}

// ============================================================================
// 4. Markdown Parser (Safe HTML)
// ============================================================================
function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderInlineMarkdown(raw: string): string {
  let s = escapeHtml(raw);
  const codes: string[] = [];
  s = s.replace(/`([^`]+)`/g, (_, code: string) => {
    codes.push(code);
    return `\u0000${codes.length - 1}\u0000`;
  });
  s = s
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt: string, url: string) => {
      if (/^\s*javascript:/i.test(url)) return alt;
      return `<img alt="${alt}" src="${url}" style="max-width:100%;border-radius:12px" />`;
    })
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, url: string) => {
      if (/^\s*javascript:/i.test(url)) return label;
      return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i: string) => `<code>${codes[Number(i)]}</code>`);
}

export function renderMarkdownToSafeHtml(markdown: string): string {
  const lines = markdown.replace(/\r/g, '').split('\n');
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^```/.test(line)) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) {
        codeLines.push(lines[i++]);
      }
      i++;
      out.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      out.push(`<h${level}>${renderInlineMarkdown(heading[2])}</h${level}>`);
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
      out.push('<hr />');
      i++;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i++].replace(/^>\s?/, ''));
      }
      out.push(`<blockquote>${renderInlineMarkdown(quoteLines.join(' '))}</blockquote>`);
      continue;
    }
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(`<li>${renderInlineMarkdown(lines[i++].replace(/^\s*[-*+]\s+/, ''))}</li>`);
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${renderInlineMarkdown(lines[i++].replace(/^\s*\d+\.\s+/, ''))}</li>`);
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }
    if (!line.trim()) {
      i++;
      continue;
    }
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(```|#{1,6}\s|>|\s*[-*+]\s|\s*\d+\.\s)/.test(lines[i])
    ) {
      paraLines.push(lines[i++]);
    }
    out.push(`<p>${renderInlineMarkdown(paraLines.join(' '))}</p>`);
  }
  return out.join('\n');
}

// ============================================================================
// 5. Text Transform Engine
// ============================================================================
export type TextTransformMode =
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'kebab'
  | 'const'
  | 'upper'
  | 'lower'
  | 'title'
  | 'sort'
  | 'rsort'
  | 'uniq'
  | 'rev'
  | 'trim'
  | 'num'
  | 'slug';

function splitWords(s: string): string[] {
  return s
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z0-9\u0600-\u06FF]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
}

const capitalizeWord = (w: string): string => (w ? w[0].toUpperCase() + w.slice(1) : '');

const LINE_WISE_MODES = new Set<TextTransformMode>([
  'camel',
  'pascal',
  'snake',
  'kebab',
  'const',
  'slug',
]);

export function applyTextTransform(input: string, mode: TextTransformMode): string {
  const fnMap: Record<TextTransformMode, (s: string) => string> = {
    camel: (s) => {
      const w = splitWords(s);
      return w[0] ? w[0] + w.slice(1).map(capitalizeWord).join('') : '';
    },
    pascal: (s) => splitWords(s).map(capitalizeWord).join(''),
    snake: (s) => splitWords(s).join('_'),
    kebab: (s) => splitWords(s).join('-'),
    const: (s) => splitWords(s).join('_').toUpperCase(),
    upper: (s) => s.toUpperCase(),
    lower: (s) => s.toLowerCase(),
    title: (s) => s.toLowerCase().replace(/(^|\s)(\S)/g, (_, a: string, b: string) => a + b.toUpperCase()),
    sort: (s) => s.split('\n').sort((a, b) => a.localeCompare(b)).join('\n'),
    rsort: (s) => s.split('\n').sort((a, b) => b.localeCompare(a)).join('\n'),
    uniq: (s) => [...new Set(s.split('\n'))].join('\n'),
    rev: (s) => s.split('\n').reverse().join('\n'),
    trim: (s) =>
      s
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .join('\n'),
    num: (s) =>
      s
        .split('\n')
        .map((l, i) => `${i + 1}. ${l}`)
        .join('\n'),
    slug: (s) => splitWords(s).join('-'),
  };

  if (LINE_WISE_MODES.has(mode)) {
    return input.split('\n').map(fnMap[mode]).join('\n');
  }
  return fnMap[mode](input);
}

// ============================================================================
// 6. JSON Engine
// ============================================================================
export function parseJsonSafely(raw: string): { value?: unknown; error?: string } {
  try {
    return { value: JSON.parse(raw) };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON';
    const match = /position (\d+)/.exec(message);
    let extra = '';
    if (match) {
      const pos = Number(match[1]);
      const slice = raw.slice(0, pos);
      const line = slice.split('\n').length;
      const col = pos - slice.lastIndexOf('\n');
      extra = ` (سطر ${line}، عمود ${col})`;
    }
    return { error: message + extra };
  }
}

export function sortJsonKeys(obj: unknown): unknown {
  if (Array.isArray(obj)) return obj.map(sortJsonKeys);
  if (obj && typeof obj === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(obj as Record<string, unknown>).sort()) {
      out[k] = sortJsonKeys((obj as Record<string, unknown>)[k]);
    }
    return out;
  }
  return obj;
}

export function formatJsonText(
  raw: string,
  mode: 'format' | 'minify' | 'sort',
  indent: '2' | '4' | 't'
): { output?: string; summary?: string; error?: string } {
  const parsed = parseJsonSafely(raw);
  if (parsed.error !== undefined) {
    return { error: `JSON غير صحيح: ${parsed.error}` };
  }
  const value = mode === 'sort' ? sortJsonKeys(parsed.value) : parsed.value;
  const space = indent === 't' ? '\t' : Number(indent);
  const output = mode === 'minify' ? JSON.stringify(value) : JSON.stringify(value, null, space);
  const kind = Array.isArray(value)
    ? `مصفوفة (${value.length})`
    : typeof value === 'object' && value
    ? `كائن (${Object.keys(value as Record<string, unknown>).length} مفتاح)`
    : typeof value;
  return { output, summary: `JSON صحيح · ${kind} · ${output.length} حرف` };
}

// ============================================================================
// 7. Regex Engine
// ============================================================================
export interface RegexMatchChunk {
  text: string;
  matched: boolean;
  index?: number;
}

export interface RegexEvalResult {
  error?: string;
  count: number;
  chunks: RegexMatchChunk[];
  details: string[];
  replaced: string;
}

export function evaluateRegexMatches(
  pattern: string,
  flags: string,
  text: string,
  replaceWith = ''
): RegexEvalResult {
  if (!pattern) {
    return {
      count: 0,
      chunks: [{ text, matched: false }],
      details: [],
      replaced: '',
    };
  }
  let re: RegExp;
  try {
    const globalFlags = flags.includes('g') ? flags : `${flags}g`;
    re = new RegExp(pattern, globalFlags);
  } catch (err) {
    return {
      error: `التعبير غير صحيح: ${err instanceof Error ? err.message : 'خطأ في النمط'}`,
      count: 0,
      chunks: [{ text, matched: false }],
      details: [],
      replaced: '',
    };
  }

  const chunks: RegexMatchChunk[] = [];
  const details: string[] = [];
  let last = 0;
  let count = 0;
  let m: RegExpExecArray | null;
  re.lastIndex = 0;
  while ((m = re.exec(text)) && count < 2000) {
    count++;
    if (m[0] === '') re.lastIndex++;
    if (m.index > last) {
      chunks.push({ text: text.slice(last, m.index), matched: false });
    }
    chunks.push({ text: m[0], matched: true, index: count });
    last = m.index + m[0].length;
    if (count <= 50) {
      let d = `#${count} [${m.index}] "${m[0]}"`;
      for (let i = 1; i < m.length; i++) {
        d += `\n   $${i} = ${m[i] === undefined ? 'undefined' : `"${m[i]}"`}`;
      }
      if (m.groups) {
        d += `\n   groups: ${JSON.stringify(m.groups)}`;
      }
      details.push(d);
    }
  }
  if (last < text.length) {
    chunks.push({ text: text.slice(last), matched: false });
  }

  let replaced = '';
  if (replaceWith) {
    try {
      replaced = text.replace(new RegExp(pattern, flags), replaceWith);
    } catch {
      replaced = '';
    }
  }

  return { count, chunks, details, replaced };
}

// ============================================================================
// 8. Encode / Decode Engine
// ============================================================================
export type EncodeMode = 'b64' | 'b64u' | 'url' | 'html' | 'hex';

function bytesToBase64(str: string): string {
  const bytes = SHARED_ENCODER.encode(str);
  const chunk = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunk) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + chunk)));
  }
  return btoa(parts.join(''));
}

function base64ToUtf8(str: string): string {
  const clean = str.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(clean);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return SHARED_UTF8_DECODER.decode(arr);
}

function decodeHtmlEntitiesSafe(str: string): string {
  if (typeof document !== 'undefined') {
    const el = document.createElement('textarea');
    el.innerHTML = str;
    return el.value;
  }
  return str
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

export function encodeDecodeTransform(
  input: string,
  mode: EncodeMode,
  direction: 'encode' | 'decode'
): string {
  switch (mode) {
    case 'b64':
      return direction === 'encode' ? bytesToBase64(input) : base64ToUtf8(input);
    case 'b64u':
      return direction === 'encode'
        ? bytesToBase64(input).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
        : base64ToUtf8(input);
    case 'url':
      return direction === 'encode' ? encodeURIComponent(input) : decodeURIComponent(input);
    case 'html':
      return direction === 'encode'
        ? input.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
        : decodeHtmlEntitiesSafe(input);
    case 'hex':
      if (direction === 'encode') {
        const bytes = SHARED_ENCODER.encode(input);
        const out = new Array<string>(bytes.length);
        for (let i = 0; i < bytes.length; i++) {
          out[i] = bytes[i].toString(16).padStart(2, '0');
        }
        return out.join(' ');
      }
      if (!input.trim()) return '';
      return SHARED_UTF8_DECODER.decode(
        Uint8Array.from(
          input
            .trim()
            .split(/[\s,]+/)
            .map((h) => {
              if (!/^[0-9a-f]{1,2}$/i.test(h)) throw new Error('Hex غير صحيح');
              return parseInt(h, 16);
            })
        )
      );
  }
}

// ============================================================================
// 9. Hash / UUID / Password Engine
// ============================================================================
const toHex = (buf: ArrayBuffer): string => {
  const bytes = new Uint8Array(buf);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
};

export async function computeHashes(
  data: Uint8Array,
  hmacKey?: string
): Promise<Array<{ label: string; value: string }>> {
  const algos = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const;
  const viewBuffer =
    data.byteOffset === 0 && data.byteLength === data.buffer.byteLength && data.buffer instanceof ArrayBuffer
      ? data.buffer
      : data.slice().buffer;
  const keyBytes = hmacKey ? SHARED_ENCODER.encode(hmacKey) : null;

  return Promise.all(
    algos.map(async (algo) => {
      let digest: ArrayBuffer;
      if (keyBytes) {
        const key = await crypto.subtle.importKey(
          'raw',
          keyBytes,
          { name: 'HMAC', hash: algo },
          false,
          ['sign']
        );
        digest = await crypto.subtle.sign('HMAC', key, viewBuffer);
      } else {
        digest = await crypto.subtle.digest(algo, viewBuffer);
      }
      return {
        label: `${hmacKey ? 'HMAC-' : ''}${algo}`,
        value: toHex(digest),
      };
    })
  );
}

export function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = crypto.getRandomValues(new Uint8Array(1))[0] & 15;
    return (c === 'x' ? r : (r & 3) | 8).toString(16);
  });
}

export const PASSWORD_CHARSETS: Record<'a' | 'A' | '0' | '!', string> = {
  a: 'abcdefghijklmnopqrstuvwxyz',
  A: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  '0': '0123456789',
  '!': '!@#$%^&*()-_=+[]{};:,.?',
};

export function generateSecurePassword(
  length: number,
  enabledKeys: Array<'a' | 'A' | '0' | '!'>
): string {
  if (enabledKeys.length === 0) return '';
  const sets = enabledKeys.map((k) => PASSWORD_CHARSETS[k]);
  const all = sets.join('');
  const n = Math.max(6, Math.min(64, length));
  const rand = new Uint32Array(n * 2);
  crypto.getRandomValues(rand);
  const out: string[] = [];
  sets.forEach((s, i) => out.push(s[rand[i] % s.length]));
  for (let i = out.length; i < n; i++) {
    out.push(all[rand[i] % all.length]);
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = rand[i + n >= rand.length ? i : i + n] % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.join('');
}

// ============================================================================
// 10. JWT Decoder Engine
// ============================================================================
export interface JwtInspectionResult {
  header: string;
  payload: string;
  signature: string;
  statusMessage: string;
  statusKind: 'neutral' | 'good' | 'bad';
}

function decodeBase64UrlJson(part: string): Record<string, unknown> {
  let b64 = part.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return JSON.parse(SHARED_DECODER.decode(bytes)) as Record<string, unknown>;
}

export function inspectJwtToken(rawToken: string, nowMs = Date.now()): JwtInspectionResult {
  const token = rawToken.trim();
  if (!token) {
    return { header: '', payload: '', signature: '', statusMessage: '', statusKind: 'neutral' };
  }
  const parts = token.split('.');
  if (parts.length < 2) {
    return {
      header: '',
      payload: '',
      signature: '',
      statusMessage: 'هذا النص لا يطابق صيغة JWT',
      statusKind: 'bad',
    };
  }
  try {
    const hdr = decodeBase64UrlJson(parts[0]);
    const pay = decodeBase64UrlJson(parts[1]);
    const notes: string[] = [];
    const fmt = (sec: number) => new Date(sec * 1000).toLocaleString('en-GB');
    if (typeof pay.iat === 'number') notes.push(`صدر: ${fmt(pay.iat)}`);
    if (typeof pay.nbf === 'number') notes.push(`يبدأ: ${fmt(pay.nbf)}`);
    let statusKind: 'neutral' | 'good' | 'bad' = 'neutral';
    if (typeof pay.exp === 'number') {
      const leftMs = pay.exp * 1000 - nowMs;
      notes.push(
        `${leftMs < 0 ? 'منتهي منذ ' : 'ينتهي بعد '}${Math.abs(Math.round(leftMs / 60000))} دقيقة (${fmt(pay.exp)})`
      );
      statusKind = leftMs < 0 ? 'bad' : 'good';
    }
    return {
      header: JSON.stringify(hdr, null, 2),
      payload: JSON.stringify(pay, null, 2),
      signature: parts[2] || '(بدون توقيع)',
      statusMessage: notes.join(' · ') || 'تم فك الرمز بنجاح',
      statusKind,
    };
  } catch {
    return {
      header: '',
      payload: '',
      signature: '',
      statusMessage: 'تعذر فك التوكن: يجب أن يتكون من أجزاء Base64URL صحيحة مفصولة بنقطة',
      statusKind: 'bad',
    };
  }
}

// ============================================================================
// 11. Diff LCS Engine
// ============================================================================
export interface DiffLineItem {
  kind: '=' | '+' | '-';
  text: string;
}

export function computeLineDiff(
  aText: string,
  bText: string,
  ignoreWhitespace: boolean
): { lines: DiffLineItem[]; added: number; removed: number; error?: string } {
  const a = aText.split('\n');
  const b = bText.split('\n');
  const A = a.length;
  const B = b.length;
  if (A * B > 4e6) {
    return { lines: [], added: 0, removed: 0, error: 'النصوص كبيرة جدًا للمقارنة المباشرة' };
  }

  // Pre-normalize each line ONCE O(A + B) instead of O(A * B) inside the DP loop
  const normA = ignoreWhitespace ? a.map((s) => s.replace(/\s+/g, ' ').trim()) : a;
  const normB = ignoreWhitespace ? b.map((s) => s.replace(/\s+/g, ' ').trim()) : b;

  // Single flat typed buffer avoids A+1 separate heap allocations
  const stride = B + 1;
  const table = new Uint32Array((A + 1) * stride);
  for (let i = A - 1; i >= 0; i--) {
    const lineA = normA[i];
    const rowOff = i * stride;
    const nextRowOff = (i + 1) * stride;
    for (let j = B - 1; j >= 0; j--) {
      table[rowOff + j] =
        lineA === normB[j]
          ? table[nextRowOff + j + 1] + 1
          : Math.max(table[nextRowOff + j], table[rowOff + j + 1]);
    }
  }

  const lines: DiffLineItem[] = [];
  let i = 0;
  let j = 0;
  let added = 0;
  let removed = 0;
  while (i < A && j < B) {
    if (normA[i] === normB[j]) {
      lines.push({ kind: '=', text: a[i] });
      i++;
      j++;
    } else if (table[(i + 1) * stride + j] >= table[i * stride + j + 1]) {
      lines.push({ kind: '-', text: a[i] });
      removed++;
      i++;
    } else {
      lines.push({ kind: '+', text: b[j] });
      added++;
      j++;
    }
  }
  while (i < A) {
    lines.push({ kind: '-', text: a[i++] });
    removed++;
  }
  while (j < B) {
    lines.push({ kind: '+', text: b[j++] });
    added++;
  }
  return { lines, added, removed };
}

// ============================================================================
// 12. Base Converter Engine (BigInt)
// ============================================================================
export function parseBigIntBase(raw: string, base: number): bigint | null {
  let s = raw.trim().replace(/_/g, '').toLowerCase();
  let neg = false;
  if (s.startsWith('-')) {
    neg = true;
    s = s.slice(1);
  }
  let effBase = base;
  if (s.startsWith('0x')) {
    effBase = 16;
    s = s.slice(2);
  } else if (s.startsWith('0b')) {
    effBase = 2;
    s = s.slice(2);
  } else if (s.startsWith('0o')) {
    effBase = 8;
    s = s.slice(2);
  }
  if (!s) return null;
  let val = 0n;
  const B = BigInt(effBase);
  for (const ch of s) {
    const d = parseInt(ch, 36);
    if (Number.isNaN(d) || d >= effBase) {
      throw new Error(`الرقم "${ch}" غير موجود في النظام ذي الأساس ${effBase}`);
    }
    val = val * B + BigInt(d);
  }
  return neg ? -val : val;
}

export function formatBitGroups(val: bigint): string {
  const bin = (val < 0n ? -val : val).toString(2);
  const padded = bin.padStart(Math.ceil(bin.length / 4) * 4, '0');
  const grouped = padded.replace(/(.{4})/g, '$1 ').trim();
  return `${val < 0n ? '-' : ''}${grouped} (${bin.length} bit)`;
}

export type BitwiseOp = 'AND' | 'OR' | 'XOR' | '<<' | '>>';

export function computeBitwiseOp(a: bigint, b: bigint, op: BitwiseOp): bigint {
  switch (op) {
    case 'AND':
      return a & b;
    case 'OR':
      return a | b;
    case 'XOR':
      return a ^ b;
    case '<<':
      if (b < 0n || b > 10_000n) {
        throw new Error('قيمة الإزاحة يجب أن تكون بين 0 و 10000 بت');
      }
      return a << b;
    case '>>':
      if (b < 0n || b > 10_000n) {
        throw new Error('قيمة الإزاحة يجب أن تكون بين 0 و 10000 بت');
      }
      return a >> b;
  }
}

// ============================================================================
// 13. Timestamp & Date Diff Engine
// ============================================================================
export function parseTimestampInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  let n = Number(trimmed);
  if (Number.isNaN(n)) return 'رقم غير صحيح';
  if (Math.abs(n) < 1e11) n *= 1000;
  const d = new Date(n);
  if (Number.isNaN(d.getTime())) return 'التاريخ خارج النطاق المسموح';
  return `UTC: ${d.toISOString()}\nمحلي: ${d.toString()}\nISO: ${d.toISOString().slice(0, 10)}`;
}

export function formatDateTimeInput(val: string): string {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return 'تاريخ غير صالح';
  return `ثواني: ${Math.floor(d.getTime() / 1000)}\nملي ثانية: ${d.getTime()}\nUTC: ${d.toISOString()}`;
}

export function computeDateDiff(d1: string, d2: string): string {
  if (!d1 || !d2) return '';
  const A = new Date(d1);
  const B = new Date(d2);
  if (Number.isNaN(A.getTime()) || Number.isNaN(B.getTime())) return 'تاريخ غير صالح';
  const [early, late] = A.getTime() <= B.getTime() ? [A, B] : [B, A];
  const days = Math.round((late.getTime() - early.getTime()) / 864e5);
  let y = late.getFullYear() - early.getFullYear();
  let m = late.getMonth() - early.getMonth();
  let d = late.getDate() - early.getDate();
  if (d < 0) {
    m--;
    d += new Date(late.getFullYear(), late.getMonth(), 0).getDate();
  }
  if (m < 0) {
    y--;
    m += 12;
  }
  const weeks = Math.round((days / 7) * 10) / 10;
  return `${days} يوم (${weeks} أسبوع)\n= ${y} سنة و ${m} شهر و ${d} يوم`;
}

// ============================================================================
// 14. Color Converter & WCAG Contrast Engine
// ============================================================================
export function hexToRgb(raw: string): [number, number, number] | null {
  let h = raw.replace('#', '').trim();
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function rgbToHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}

export function rgbToHsl([r0, g0, b0]: [number, number, number]): [number, number, number] {
  const r = r0 / 255;
  const g = g0 / 255;
  const b = b0 / 255;
  const M = Math.max(r, g, b);
  const m = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (M + m) / 2;
  if (M !== m) {
    const d = M - m;
    s = l > 0.5 ? d / (2 - M - m) : d / (M + m);
    h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

export function hslToRgb(h: number, s0: number, l0: number): [number, number, number] {
  const s = s0 / 100;
  const l = l0 / 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
  };
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const f = (v: number) => {
    const n = v / 255;
    return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function computeContrastRatio(
  fg: [number, number, number],
  bg: [number, number, number]
): number {
  const L1 = relativeLuminance(fg);
  const L2 = relativeLuminance(bg);
  return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
}

// ============================================================================
// 15. PDF Page Range Parser
// ============================================================================
export function parsePdfPageRanges(spec: string, totalPages: number): number[] {
  const indices: number[] = [];
  const parts = spec.split(/[,،\s]+/).filter(Boolean);
  for (const part of parts) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) throw new Error(`نطاق غير صحيح: ${part}`);
    let a = Number(m[1]);
    let b = m[2] ? Number(m[2]) : a;
    if (a > b) [a, b] = [b, a];
    if (a < 1 || b > totalPages) {
      throw new Error(`الصفحات يجب أن تكون بين 1 و ${totalPages}`);
    }
    for (let i = a; i <= b; i++) {
      indices.push(i - 1);
    }
  }
  if (indices.length === 0) throw new Error('اكتب أرقام الصفحات المطلوبة');
  return indices;
}

// ============================================================================
// 16. CalcES / fx-991ES Scientific Calculator Engine
// ============================================================================
export type CalcAngleMode = 'D' | 'R' | 'G';
export type CalcNumberFormat = 'norm' | 'fix' | 'sci';

export const CALC_VARS = ['A', 'B', 'C', 'D', 'E', 'F', 'X', 'Y', 'M'] as const;
export const CALC_TOKEN_DISPLAY: Record<string, string> = {
  '×': '×',
  '÷': '÷',
  '-': '−',
  '⁄': '⁄',
  '²': '²',
  '³': '³',
  '⁻¹': '⁻¹',
  x10: '×10',
  'asin(': 'sin⁻¹(',
  'acos(': 'cos⁻¹(',
  'atan(': 'tan⁻¹(',
  '10^(': '10^(',
  'e^(': 'e^(',
  'Ran#': 'Ran#',
  nPr: 'P',
  nCr: 'C',
  Ans: 'Ans',
};

const CALC_FUNCS = new Set([
  'sin(',
  'cos(',
  'tan(',
  'asin(',
  'acos(',
  'atan(',
  'sinh(',
  'cosh(',
  'tanh(',
  'asinh(',
  'acosh(',
  'atanh(',
  'log(',
  'ln(',
  '√(',
  '∛(',
  'Abs(',
  '10^(',
  'e^(',
]);

export class CalcMathErr extends Error {}
export class CalcSynErr extends Error {}

export function calcEvalTokens(
  toks: string[],
  ang: CalcAngleMode,
  ans: number,
  mem: Record<string, number>
): number {
  const rad = { D: Math.PI / 180, R: 1, G: Math.PI / 200 }[ang];
  const T: string[] = [];
  for (const t of toks) {
    if (t === 'x10') T.push('×', '1', '0', '^');
    else T.push(t);
  }
  let idx = 0;
  const peek = () => T[idx];
  const next = () => T[idx++];
  const isNum = (t: string | undefined) => t !== undefined && /^[0-9.]$/.test(t);
  const startsPrimary = (t: string | undefined) =>
    t !== undefined &&
    (isNum(t) ||
      t === '(' ||
      t === 'π' ||
      t === 'e' ||
      t === 'Ans' ||
      t === 'Ran#' ||
      (CALC_VARS as readonly string[]).includes(t) ||
      CALC_FUNCS.has(t));

  function fact(v: number): number {
    if (v < 0 || !Number.isInteger(v) || v > 170) throw new CalcMathErr();
    let r = 1;
    for (let k = 2; k <= v; k++) r *= k;
    return r;
  }

  function nPr(n: number, r: number): number {
    if (!Number.isInteger(n) || !Number.isInteger(r) || r < 0 || r > n) throw new CalcMathErr();
    let x = 1;
    for (let k = 0; k < r; k++) x *= n - k;
    return x;
  }

  function nCr(n: number, r0: number): number {
    if (!Number.isInteger(n) || !Number.isInteger(r0) || r0 < 0 || r0 > n) throw new CalcMathErr();
    const r = Math.min(r0, n - r0);
    let x = 1;
    for (let k = 1; k <= r; k++) x = (x * (n - r + k)) / k;
    return Math.round(x);
  }

  function pw(b: number, e: number): number {
    if (b === 0 && e <= 0) throw new CalcMathErr();
    const r = Math.pow(b, e);
    if (Number.isNaN(r)) throw new CalcMathErr();
    return r;
  }

  function trig(f: (x: number) => number, v: number, n: 'sin' | 'cos' | 'tan'): number {
    const a = v * rad;
    if (ang === 'D') {
      const m = ((v % 360) + 360) % 360;
      if (n === 'sin') {
        if (m === 0 || m === 180) return 0;
        if (m === 90) return 1;
        if (m === 270) return -1;
      } else if (n === 'cos') {
        if (m === 90 || m === 270) return 0;
        if (m === 0) return 1;
        if (m === 180) return -1;
      } else if (n === 'tan') {
        if (m === 0 || m === 180) return 0;
        if (m === 90 || m === 270) throw new CalcMathErr();
        if (m === 45 || m === 225) return 1;
        if (m === 135 || m === 315) return -1;
      }
    }
    const r = f(a);
    return Math.abs(r) < 1e-15 ? 0 : r;
  }

  function fn(t: string, v: number): number {
    switch (t) {
      case 'sin(':
        return trig(Math.sin, v, 'sin');
      case 'cos(':
        return trig(Math.cos, v, 'cos');
      case 'tan(':
        return trig(Math.tan, v, 'tan');
      case 'asin(':
        if (Math.abs(v) > 1) throw new CalcMathErr();
        return Math.asin(v) / rad;
      case 'acos(':
        if (Math.abs(v) > 1) throw new CalcMathErr();
        return Math.acos(v) / rad;
      case 'atan(':
        return Math.atan(v) / rad;
      case 'sinh(':
        return Math.sinh(v);
      case 'cosh(':
        return Math.cosh(v);
      case 'tanh(':
        return Math.tanh(v);
      case 'asinh(':
        return Math.asinh(v);
      case 'acosh(':
        if (v < 1) throw new CalcMathErr();
        return Math.acosh(v);
      case 'atanh(':
        if (Math.abs(v) >= 1) throw new CalcMathErr();
        return Math.atanh(v);
      case 'log(':
        if (v <= 0) throw new CalcMathErr();
        return Math.log10(v);
      case 'ln(':
        if (v <= 0) throw new CalcMathErr();
        return Math.log(v);
      case '√(':
        if (v < 0) throw new CalcMathErr();
        return Math.sqrt(v);
      case '∛(':
        return Math.cbrt(v);
      case 'Abs(':
        return Math.abs(v);
      case '10^(':
        return Math.pow(10, v);
      case 'e^(':
        return Math.exp(v);
      default:
        throw new CalcSynErr();
    }
  }

  function expr(): number {
    let v = term();
    while (peek() === '+' || peek() === '-') {
      const o = next();
      const r = term();
      v = o === '+' ? v + r : v - r;
    }
    return v;
  }

  function term(): number {
    let v = perm();
    for (;;) {
      const t = peek();
      if (t === '×') {
        next();
        v *= perm();
      } else if (t === '÷') {
        next();
        const d = perm();
        if (d === 0) throw new CalcMathErr();
        v /= d;
      } else if (startsPrimary(t)) {
        v *= perm();
      } else {
        break;
      }
    }
    return v;
  }

  function perm(): number {
    let v = frac();
    while (peek() === 'nPr' || peek() === 'nCr') {
      const o = next();
      const r = frac();
      v = o === 'nPr' ? nPr(v, r) : nCr(v, r);
    }
    return v;
  }

  function frac(): number {
    let v = unary();
    while (peek() === '⁄') {
      next();
      const d = unary();
      if (d === 0) throw new CalcMathErr();
      v /= d;
    }
    return v;
  }

  function unary(): number {
    if (peek() === '-') {
      next();
      return -unary();
    }
    if (peek() === '+') {
      next();
      return unary();
    }
    return pow();
  }

  function pow(): number {
    let b = postfix();
    if (peek() === '^' || peek() === '^(') {
      const o = next();
      let e: number;
      if (o === '^(') {
        e = expr();
        if (peek() === ')') next();
      } else {
        e = unary();
      }
      b = pw(b, e);
    }
    return b;
  }

  function postfix(): number {
    let v = primary();
    for (;;) {
      const t = peek();
      if (t === '²') {
        next();
        v = v * v;
      } else if (t === '³') {
        next();
        v = v * v * v;
      } else if (t === '⁻¹') {
        next();
        if (v === 0) throw new CalcMathErr();
        v = 1 / v;
      } else if (t === '!') {
        next();
        v = fact(v);
      } else if (t === '°') {
        next();
        v = (v * (Math.PI / 180)) / rad;
      } else {
        break;
      }
    }
    if (peek() === '^(' || peek() === '^') {
      const o = next();
      let e: number;
      if (o === '^(') {
        e = expr();
        if (peek() === ')') next();
      } else {
        e = unary();
      }
      v = pw(v, e);
    }
    return v;
  }

  function primary(): number {
    const t = next();
    if (t === undefined) throw new CalcSynErr();
    if (isNum(t)) {
      let s = t;
      while (isNum(peek())) s += next();
      if ((s.match(/\./g) || []).length > 1 || s === '.') throw new CalcSynErr();
      return parseFloat(s);
    }
    if (t === '(') {
      const v = expr();
      if (peek() === ')') next();
      return v;
    }
    if (t === 'π') return Math.PI;
    if (t === 'e') return Math.E;
    if (t === 'Ans') return ans;
    if (t === 'Ran#') return Math.random();
    if ((CALC_VARS as readonly string[]).includes(t)) return mem[t] || 0;
    if (CALC_FUNCS.has(t)) {
      const v = expr();
      if (peek() === ')') next();
      return fn(t, v);
    }
    throw new CalcSynErr();
  }

  const out = expr();
  if (idx < T.length) throw new CalcSynErr();
  if (!Number.isFinite(out)) throw new CalcMathErr();
  return out;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    [x, y] = [y, x % y];
  }
  return x;
}

export function calcToFrac(x: number, maxq = 10000): [number, number] | null {
  if (!Number.isFinite(x)) return null;
  const neg = x < 0;
  const ax = Math.abs(x);
  let h1 = 1;
  let h0 = 0;
  let k1 = 0;
  let k0 = 1;
  let b = ax;
  for (let i = 0; i < 40; i++) {
    const a = Math.floor(b);
    const h2 = a * h1 + h0;
    const k2 = a * k1 + k0;
    if (k2 > maxq) break;
    h0 = h1;
    h1 = h2;
    k0 = k1;
    k1 = k2;
    if (Math.abs(ax - h1 / k1) <= Math.abs(ax) * 1e-13 + 1e-15) {
      return [neg ? -h1 : h1, k1];
    }
    const f = b - a;
    if (f < 1e-12) break;
    b = 1 / f;
  }
  if (k1 && Math.abs(ax - h1 / k1) <= Math.abs(ax) * 1e-13 + 1e-15) {
    return [neg ? -h1 : h1, k1];
  }
  return null;
}

export function calcSurd(x: number): { neg: boolean; a: number; b: number; c: number } | null {
  const neg = x < 0;
  const y = Math.abs(x);
  const fr = calcToFrac(y * y, 2000);
  if (!fr) return null;
  const [n, d] = fr;
  if (d > 200 || n > 1e6) return null;
  let nn = n * d;
  let out = 1;
  for (let s = Math.floor(Math.sqrt(nn)); s > 1; s--) {
    if (nn % (s * s) === 0) {
      out = s;
      nn /= s * s;
      break;
    }
  }
  if (nn === 1) return null;
  const g = gcd(out, d);
  return { neg, a: out / g, b: nn, c: d / g };
}

// ============================================================================
// 17. Touch Image Editor Geometry Helpers
// ============================================================================
export type ImageCropRatio = 'free' | '1:1' | '4:3' | '16:9' | '3:4';

export function clampImageZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.max(0.5, Math.min(5, Math.round(zoom * 1000) / 1000));
}

export function clampImagePan(
  panX: number,
  panY: number,
  maxOffset = 1200
): { x: number; y: number } {
  const safeX = Number.isFinite(panX) ? Math.max(-maxOffset, Math.min(maxOffset, panX)) : 0;
  const safeY = Number.isFinite(panY) ? Math.max(-maxOffset, Math.min(maxOffset, panY)) : 0;
  return { x: Math.round(safeX * 10) / 10, y: Math.round(safeY * 10) / 10 };
}

export function computeCropFrameBox(
  containerW: number,
  containerH: number,
  ratio: ImageCropRatio
): { x: number; y: number; width: number; height: number } {
  const w = Math.max(40, containerW);
  const h = Math.max(40, containerH);
  const padFactor = 0.86;
  if (ratio === 'free') {
    const bw = Math.round(w * padFactor);
    const bh = Math.round(h * padFactor);
    return {
      x: Math.round((w - bw) / 2),
      y: Math.round((h - bh) / 2),
      width: bw,
      height: bh,
    };
  }
  const [rw, rh] = ratio.split(':').map(Number);
  const targetRatio = rw / rh;
  let bw = w * padFactor;
  let bh = bw / targetRatio;
  if (bh > h * padFactor) {
    bh = h * padFactor;
    bw = bh * targetRatio;
  }
  return {
    x: Math.round((w - bw) / 2),
    y: Math.round((h - bh) / 2),
    width: Math.round(bw),
    height: Math.round(bh),
  };
}

// ============================================================================
// 18. Extended Scientific Calculator AST & Multi-Mode Math Engines (No eval)
// ============================================================================
const EXT_CALC_CONSTANTS = new Set(['pi', 'π', 'e', 'Ans', 'Ran#']);
const EXT_CALC_FUNCS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'asinh',
  'acosh',
  'atanh',
  'sqrt',
  '√',
  'cbrt',
  '∛',
  'nthroot',
  'abs',
  'log',
  'ln',
  'loga',
  'logbase',
  'exp',
  'npr',
  'ncr',
]);

type SciLexToken =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'paren'; value: '(' | ')' | ',' };

function lexSciExpression(raw: string): SciLexToken[] {
  const src = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁻¹/g, '^(-1)')
    .replace(/sin⁻¹/g, 'asin')
    .replace(/cos⁻¹/g, 'acos')
    .replace(/tan⁻¹/g, 'atan')
    .trim();

  const out: SciLexToken[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let s = '';
      while (i < src.length && /[0-9.]/.test(src[i])) {
        s += src[i++];
      }
      if ((s.match(/\./g) || []).length > 1 || s === '.') throw new CalcSynErr();
      out.push({ type: 'num', value: parseFloat(s) });
      continue;
    }
    if (ch === 'π' || ch === '√' || ch === '∛') {
      out.push({ type: 'ident', value: ch });
      i++;
      continue;
    }
    if (/[A-Za-z]/.test(ch)) {
      let id = '';
      while (i < src.length && /[A-Za-z0-9_#]/.test(src[i])) {
        id += src[i++];
      }
      if (id.length > 1 && /^[A-Za-z]+$/.test(id)) {
        const lower = id.toLowerCase();
        if (lower === 'pi' || lower === 'ans' || lower === 'ran#' || EXT_CALC_FUNCS.has(lower)) {
          out.push({
            type: 'ident',
            value: lower === 'ans' ? 'Ans' : lower === 'ran#' ? 'Ran#' : lower,
          });
          continue;
        }
        // Single-letter implicit variables like xy -> x * y
        if (id.split('').every((c) => /^[A-Fa-fXYMxy]$/.test(c))) {
          for (const letter of id) {
            out.push({ type: 'ident', value: letter });
          }
          continue;
        }
      }
      const lowerId = id.toLowerCase();
      if (lowerId === 'ans') out.push({ type: 'ident', value: 'Ans' });
      else if (lowerId === 'ran#') out.push({ type: 'ident', value: 'Ran#' });
      else if (EXT_CALC_FUNCS.has(lowerId)) out.push({ type: 'ident', value: lowerId });
      else out.push({ type: 'ident', value: id });
      continue;
    }
    if (ch === '(' || ch === ')' || ch === ',') {
      out.push({ type: 'paren', value: ch });
      i++;
      continue;
    }
    if ('+-*/^!%'.includes(ch)) {
      out.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    throw new CalcSynErr();
  }
  return out;
}

export function extractFormulaVariables(expression: string): string[] {
  try {
    const lexed = lexSciExpression(expression);
    const found = new Set<string>();
    for (const tok of lexed) {
      if (tok.type === 'ident') {
        const upper = tok.value.toUpperCase();
        if (
          !EXT_CALC_CONSTANTS.has(tok.value) &&
          !EXT_CALC_FUNCS.has(tok.value.toLowerCase()) &&
          (CALC_VARS as readonly string[]).includes(upper)
        ) {
          found.add(upper);
        }
      }
    }
    return Array.from(found);
  } catch {
    return [];
  }
}

export function sciEvalString(
  expression: string,
  options: { angleMode: CalcAngleMode; ans?: number; vars?: Record<string, number> }
): number {
  const toks = lexSciExpression(expression);
  if (toks.length === 0) throw new CalcSynErr();
  const rad = { D: Math.PI / 180, R: 1, G: Math.PI / 200 }[options.angleMode];
  const ans = options.ans ?? 0;
  const vars = options.vars ?? {};

  let pos = 0;
  const peek = () => toks[pos];
  const consume = () => toks[pos++];

  const factInt = (v: number): number => {
    if (v < 0 || !Number.isInteger(v) || v > 170) throw new CalcMathErr();
    let r = 1;
    for (let k = 2; k <= v; k++) r *= k;
    return r;
  };

  const trigSafe = (fn: (a: number) => number, v: number, kind: 'sin' | 'cos' | 'tan'): number => {
    if (options.angleMode === 'D') {
      const m = ((v % 360) + 360) % 360;
      if (kind === 'sin' && (m === 0 || m === 180)) return 0;
      if (kind === 'sin' && m === 90) return 1;
      if (kind === 'sin' && m === 270) return -1;
      if (kind === 'cos' && (m === 90 || m === 270)) return 0;
      if (kind === 'cos' && m === 0) return 1;
      if (kind === 'cos' && m === 180) return -1;
      if (kind === 'tan' && (m === 0 || m === 180)) return 0;
      if (kind === 'tan' && (m === 90 || m === 270)) throw new CalcMathErr();
      if (kind === 'tan' && (m === 45 || m === 225)) return 1;
      if (kind === 'tan' && (m === 135 || m === 315)) return -1;
    }
    const r = fn(v * rad);
    return Math.abs(r) < 1e-15 ? 0 : r;
  };

  const callFunc = (name: string, args: number[]): number => {
    const n = name.toLowerCase();
    if (args.length === 0) throw new CalcSynErr();
    const v = args[0];
    switch (n) {
      case 'sin':
        return trigSafe(Math.sin, v, 'sin');
      case 'cos':
        return trigSafe(Math.cos, v, 'cos');
      case 'tan':
        return trigSafe(Math.tan, v, 'tan');
      case 'asin':
        if (Math.abs(v) > 1) throw new CalcMathErr();
        return Math.asin(v) / rad;
      case 'acos':
        if (Math.abs(v) > 1) throw new CalcMathErr();
        return Math.acos(v) / rad;
      case 'atan':
        return Math.atan(v) / rad;
      case 'sinh':
        return Math.sinh(v);
      case 'cosh':
        return Math.cosh(v);
      case 'tanh':
        return Math.tanh(v);
      case 'asinh':
        return Math.asinh(v);
      case 'acosh':
        if (v < 1) throw new CalcMathErr();
        return Math.acosh(v);
      case 'atanh':
        if (Math.abs(v) >= 1) throw new CalcMathErr();
        return Math.atanh(v);
      case 'sqrt':
      case '√':
        if (v < 0) throw new CalcMathErr();
        return Math.sqrt(v);
      case 'cbrt':
      case '∛':
        return Math.cbrt(v);
      case 'nthroot': {
        if (args.length !== 2) throw new CalcSynErr();
        const root = args[0];
        const x = args[1];
        if (root === 0) throw new CalcMathErr();
        if (x < 0) {
          if (Number.isInteger(root) && Math.abs(root) % 2 === 1) {
            return -Math.pow(-x, 1 / root);
          }
          throw new CalcMathErr();
        }
        return Math.pow(x, 1 / root);
      }
      case 'abs':
        return Math.abs(v);
      case 'log':
        if (v <= 0) throw new CalcMathErr();
        return Math.log10(v);
      case 'ln':
        if (v <= 0) throw new CalcMathErr();
        return Math.log(v);
      case 'loga':
      case 'logbase': {
        if (args.length !== 2) throw new CalcSynErr();
        const [base, val] = args;
        if (base <= 0 || base === 1 || val <= 0) throw new CalcMathErr();
        return Math.log(val) / Math.log(base);
      }
      case 'exp':
        return Math.exp(v);
      case 'npr': {
        if (args.length !== 2) throw new CalcSynErr();
        const [nn, r] = args;
        if (!Number.isInteger(nn) || !Number.isInteger(r) || r < 0 || r > nn) throw new CalcMathErr();
        let res = 1;
        for (let k = 0; k < r; k++) res *= nn - k;
        return res;
      }
      case 'ncr': {
        if (args.length !== 2) throw new CalcSynErr();
        const [nn, r0] = args;
        if (!Number.isInteger(nn) || !Number.isInteger(r0) || r0 < 0 || r0 > nn) throw new CalcMathErr();
        const r = Math.min(r0, nn - r0);
        let res = 1;
        for (let k = 1; k <= r; k++) res = (res * (nn - r + k)) / k;
        return Math.round(res);
      }
      default:
        throw new CalcSynErr();
    }
  };

  const startsImplicit = (tok: SciLexToken | undefined): boolean => {
    if (!tok) return false;
    return tok.type === 'num' || tok.type === 'ident' || (tok.type === 'paren' && tok.value === '(');
  };

  function parseAddSub(): number {
    let val = parseMulDiv();
    while (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
      const op = consume().value;
      const right = parseMulDiv();
      val = op === '+' ? val + right : val - right;
    }
    return val;
  }

  function parseMulDiv(): number {
    let val = parseUnary();
    while (true) {
      const nextTok = peek();
      if (nextTok?.type === 'op' && (nextTok.value === '*' || nextTok.value === '/')) {
        const op = consume().value;
        const right = parseUnary();
        if (op === '/') {
          if (right === 0) throw new CalcMathErr();
          val /= right;
        } else {
          val *= right;
        }
      } else if (startsImplicit(nextTok)) {
        val *= parseUnary();
      } else {
        break;
      }
    }
    return val;
  }

  function parseUnary(): number {
    const t = peek();
    if (t?.type === 'op' && (t.value === '+' || t.value === '-')) {
      const op = consume().value;
      const right = parseUnary();
      return op === '-' ? -right : right;
    }
    return parsePow();
  }

  function parsePow(): number {
    let base = parsePostfix();
    if (peek()?.type === 'op' && peek()!.value === '^') {
      consume();
      const exp = parseUnary();
      if (base === 0 && exp <= 0) throw new CalcMathErr();
      const res = Math.pow(base, exp);
      if (Number.isNaN(res)) throw new CalcMathErr();
      base = res;
    }
    return base;
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (peek()?.type === 'op' && (peek()!.value === '!' || peek()!.value === '%')) {
      const op = consume().value;
      if (op === '!') {
        val = factInt(val);
      } else {
        val = val / 100;
      }
    }
    return val;
  }

  function parsePrimary(): number {
    const tok = consume();
    if (!tok) throw new CalcSynErr();
    if (tok.type === 'num') return tok.value;
    if (tok.type === 'paren' && tok.value === '(') {
      const v = parseAddSub();
      const close = consume();
      if (!close || close.type !== 'paren' || close.value !== ')') throw new CalcSynErr();
      return v;
    }
    if (tok.type === 'ident') {
      const rawName = String(tok.value);
      const lower = rawName.toLowerCase();
      if (lower === 'pi' || rawName === 'π') return Math.PI;
      if (rawName === 'e') return Math.E;
      if (rawName === 'Ans') return ans;
      if (rawName === 'Ran#') return Math.random();

      if (EXT_CALC_FUNCS.has(lower)) {
        const nextTok = peek();
        if (nextTok?.type === 'paren' && nextTok.value === '(') {
          consume();
          const args: number[] = [parseAddSub()];
          while (peek()?.type === 'paren' && peek()!.value === ',') {
            consume();
            args.push(parseAddSub());
          }
          const close = consume();
          if (!close || close.type !== 'paren' || close.value !== ')') throw new CalcSynErr();
          return callFunc(lower, args);
        }
        if (rawName === '√' || rawName === '∛') {
          const v = parsePrimary();
          return callFunc(lower, [v]);
        }
        throw new CalcSynErr();
      }

      const upper = rawName.toUpperCase();
      if ((CALC_VARS as readonly string[]).includes(upper)) {
        return vars[upper] ?? vars[rawName] ?? 0;
      }
      throw new CalcSynErr();
    }
    throw new CalcSynErr();
  }

  const out = parseAddSub();
  if (pos < toks.length) throw new CalcSynErr();
  if (!Number.isFinite(out)) throw new CalcMathErr();
  return out;
}

export function computeNumericalDerivative(
  expr: string,
  xVal: number,
  options: { angleMode: CalcAngleMode; ans?: number; vars?: Record<string, number> }
): number {
  if (!Number.isFinite(xVal)) throw new CalcMathErr();
  const h = 1e-5 * Math.max(1, Math.abs(xVal));
  const f = (x: number) =>
    sciEvalString(expr, {
      ...options,
      vars: { ...(options.vars || {}), X: x, x },
    });
  const d = (f(xVal + h) - f(xVal - h)) / (2 * h);
  if (!Number.isFinite(d)) throw new CalcMathErr();
  return Math.abs(d) < 1e-12 ? 0 : d;
}

export function computeDefiniteIntegral(
  expr: string,
  lower: number,
  upper: number,
  options: { angleMode: CalcAngleMode; ans?: number; vars?: Record<string, number> }
): number {
  if (!Number.isFinite(lower) || !Number.isFinite(upper)) throw new CalcMathErr();
  if (lower === upper) return 0;
  const n = 200; // even number of Simpson intervals
  const h = (upper - lower) / n;
  const f = (x: number) =>
    sciEvalString(expr, {
      ...options,
      vars: { ...(options.vars || {}), X: x, x },
    });
  let sum = f(lower) + f(upper);
  for (let i = 1; i < n; i++) {
    const x = lower + i * h;
    sum += (i % 2 === 0 ? 2 : 4) * f(x);
  }
  const res = (h / 3) * sum;
  if (!Number.isFinite(res)) throw new CalcMathErr();
  return Math.abs(res) < 1e-12 ? 0 : res;
}

// Complex Numbers
export interface ComplexVal {
  re: number;
  im: number;
}

export function complexAdd(a: ComplexVal, b: ComplexVal): ComplexVal {
  return { re: a.re + b.re, im: a.im + b.im };
}
export function complexSub(a: ComplexVal, b: ComplexVal): ComplexVal {
  return { re: a.re - b.re, im: a.im - b.im };
}
export function complexMul(a: ComplexVal, b: ComplexVal): ComplexVal {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  };
}
export function complexDiv(a: ComplexVal, b: ComplexVal): ComplexVal {
  const denom = b.re * b.re + b.im * b.im;
  if (denom === 0) throw new CalcMathErr();
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
}
export function complexConj(a: ComplexVal): ComplexVal {
  return { re: a.re, im: -a.im };
}
export function complexMag(a: ComplexVal): number {
  return Math.hypot(a.re, a.im);
}
export function complexArg(a: ComplexVal, angleMode: CalcAngleMode = 'D'): number {
  const rad = Math.atan2(a.im, a.re);
  if (angleMode === 'R') return rad;
  if (angleMode === 'G') return (rad * 200) / Math.PI;
  return (rad * 180) / Math.PI;
}

// Matrix (2x2 & 3x3)
export type NumMatrix = number[][];

export function matrixAdd(a: NumMatrix, b: NumMatrix): NumMatrix {
  return a.map((row, i) => row.map((v, j) => v + (b[i]?.[j] ?? 0)));
}
export function matrixSub(a: NumMatrix, b: NumMatrix): NumMatrix {
  return a.map((row, i) => row.map((v, j) => v - (b[i]?.[j] ?? 0)));
}
export function matrixMul(a: NumMatrix, b: NumMatrix): NumMatrix {
  const n = a.length;
  const m = b[0]?.length ?? n;
  const kLen = b.length;
  const out: NumMatrix = Array.from({ length: n }, () => Array(m).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      let s = 0;
      for (let k = 0; k < kLen; k++) s += a[i][k] * b[k][j];
      out[i][j] = Math.abs(s) < 1e-12 ? 0 : s;
    }
  }
  return out;
}
export function matrixTranspose(a: NumMatrix): NumMatrix {
  const rows = a.length;
  const cols = a[0]?.length ?? 0;
  return Array.from({ length: cols }, (_, j) =>
    Array.from({ length: rows }, (__, i) => a[i][j])
  );
}
export function matrixDet(a: NumMatrix): number {
  if (a.length === 2 && a[0].length === 2) {
    return a[0][0] * a[1][1] - a[0][1] * a[1][0];
  }
  if (a.length === 3 && a[0].length === 3) {
    return (
      a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) -
      a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) +
      a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0])
    );
  }
  throw new CalcMathErr();
}
export function matrixInverse(a: NumMatrix): NumMatrix {
  const det = matrixDet(a);
  if (Math.abs(det) < 1e-12) throw new CalcMathErr();
  if (a.length === 2) {
    return [
      [a[1][1] / det, -a[0][1] / det],
      [-a[1][0] / det, a[0][0] / det],
    ];
  }
  const c00 = a[1][1] * a[2][2] - a[1][2] * a[2][1];
  const c01 = -(a[1][0] * a[2][2] - a[1][2] * a[2][0]);
  const c02 = a[1][0] * a[2][1] - a[1][1] * a[2][0];
  const c10 = -(a[0][1] * a[2][2] - a[0][2] * a[2][1]);
  const c11 = a[0][0] * a[2][2] - a[0][2] * a[2][0];
  const c12 = -(a[0][0] * a[2][1] - a[0][1] * a[2][0]);
  const c20 = a[0][1] * a[1][2] - a[0][2] * a[1][1];
  const c21 = -(a[0][0] * a[1][2] - a[0][2] * a[1][0]);
  const c22 = a[0][0] * a[1][1] - a[0][1] * a[1][0];
  return [
    [c00 / det, c10 / det, c20 / det],
    [c01 / det, c11 / det, c21 / det],
    [c02 / det, c12 / det, c22 / det],
  ];
}

// Vector (2D / 3D)
export function vectorDot(a: number[], b: number[]): number {
  return a.reduce((acc, v, i) => acc + v * (b[i] ?? 0), 0);
}
export function vectorMag(a: number[]): number {
  return Math.hypot(...a);
}
export function vectorCross(a: number[], b: number[]): [number, number, number] {
  const ax = a[0] ?? 0;
  const ay = a[1] ?? 0;
  const az = a[2] ?? 0;
  const bx = b[0] ?? 0;
  const by = b[1] ?? 0;
  const bz = b[2] ?? 0;
  return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}
export function vectorAngle(a: number[], b: number[], angleMode: CalcAngleMode = 'D'): number {
  const ma = vectorMag(a);
  const mb = vectorMag(b);
  if (ma === 0 || mb === 0) throw new CalcMathErr();
  const cosTheta = Math.max(-1, Math.min(1, vectorDot(a, b) / (ma * mb)));
  const rad = Math.acos(cosTheta);
  if (angleMode === 'R') return rad;
  if (angleMode === 'G') return (rad * 200) / Math.PI;
  return (rad * 180) / Math.PI;
}

// 1-Variable Statistics
export interface SciStatsSummary {
  count: number;
  sum: number;
  mean: number;
  popStdDev: number;
  sampleStdDev: number;
  sampleVariance: number;
  min: number;
  median: number;
  max: number;
}

export function computeStatsSummary(values: number[]): SciStatsSummary | null {
  const clean = values.filter((v) => Number.isFinite(v));
  const n = clean.length;
  if (n === 0) return null;
  const sum = clean.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const sqDiff = clean.reduce((a, v) => a + (v - mean) ** 2, 0);
  const popStdDev = Math.sqrt(sqDiff / n);
  const sampleVariance = n > 1 ? sqDiff / (n - 1) : 0;
  const sampleStdDev = Math.sqrt(sampleVariance);
  const sorted = [...clean].sort((a, b) => a - b);
  const median =
    n % 2 === 1 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  return {
    count: n,
    sum,
    mean,
    popStdDev,
    sampleStdDev,
    sampleVariance,
    min: sorted[0],
    median,
    max: sorted[n - 1],
  };
}

