import { parsePdfPageRanges } from '../../utils/studentToolsLogic';

export type EditorTool =
  | 'select'
  | 'textSelect'
  | 'text'
  | 'note'
  | 'pen'
  | 'hl'
  | 'shape'
  | 'erase'
  | 'sign'
  | 'img';

export type ShapeKind = 'rect' | 'ell' | 'line' | 'arrow';
export type HlMode = 'rect' | 'free';
export type FontChoice = 'Cairo' | 'Georgia,serif' | 'ui-monospace,Menlo,monospace';

export interface Annot {
  id: string;
  type: 'text' | 'note' | 'path' | 'line' | 'arrow' | 'rect' | 'ell' | 'img';
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  sx?: number;
  sy?: number;
  pts?: number[][];
  text?: string;
  title?: string;
  size?: number;
  font?: FontChoice;
  bold?: number;
  color?: string | null;
  fill?: string | null;
  width?: number;
  alpha?: number;
  marker?: boolean;
  hl?: boolean;
  erase?: boolean;
  src?: string;
  el?: HTMLImageElement;
}

export interface PageState {
  id: string;
  sourceId: string;
  src: number; // 1-based page number inside sourceId PDF
  inh: number;
  extra: number;
  blank?: boolean;
  W?: number;
  H?: number;
  annots: Annot[];
}

export interface PropsState {
  color: string;
  fill: string | null;
  width: number;
  alpha: number;
  font: FontChoice;
  bold: number;
  shape: ShapeKind;
  hlm: HlMode;
  textSize: number;
}

export interface SearchHit {
  pageIndex: number;
  count: number;
  snippet: string;
}

export const A4_SIZE: [number, number] = [595.28, 841.89];

let uidCounter = 0;
export function createEditorUid(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}`;
}

export function normalizeArabicForSearch(raw: string): string {
  return raw
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // remove tashkeel & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function searchCachedPages(
  pageTexts: string[],
  rawQuery: string
): { hits: SearchHit[]; totalMatches: number } {
  const query = normalizeArabicForSearch(rawQuery);
  if (!query) return { hits: [], totalMatches: 0 };

  const hits: SearchHit[] = [];
  let totalMatches = 0;

  for (let i = 0; i < pageTexts.length; i++) {
    const rawPage = pageTexts[i] || '';
    const normPage = normalizeArabicForSearch(rawPage);
    if (!normPage) continue;

    let count = 0;
    let idx = normPage.indexOf(query);
    const firstMatchIdx = idx;
    while (idx !== -1) {
      count += 1;
      idx = normPage.indexOf(query, idx + query.length);
    }

    if (count > 0) {
      totalMatches += count;
      const start = Math.max(0, firstMatchIdx - 28);
      const end = Math.min(normPage.length, firstMatchIdx + query.length + 42);
      const snippet = `${start > 0 ? '...' : ''}${normPage.slice(start, end)}${
        end < normPage.length ? '...' : ''
      }`;
      hits.push({ pageIndex: i, count, snippet });
    }
  }

  return { hits, totalMatches };
}

export function isLikelyScannedPdf(totalExtractedChars: number, sampledPages: number): boolean {
  if (sampledPages <= 0) return false;
  return totalExtractedChars / sampledPages < 12;
}

export function filterPagesByRange(pages: PageState[], rangeSpec: string): PageState[] {
  const trimmed = rangeSpec.trim();
  if (!trimmed) return pages;
  const indices = parsePdfPageRanges(trimmed, pages.length);
  return indices.map((i) => pages[i]);
}

export function parseHexRgbTuple(hex: string): [number, number, number] | null {
  let clean = hex.replace('#', '').trim();
  if (clean.length === 3) clean = [...clean].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function isWinAnsiSafe(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 10 || code === 13) continue;
    if (code < 0x20 || code > 0x7e) return false;
  }
  return true;
}

export function canRenderAnnotAsNativeVector(a: Annot, pageTotalRotation: number): boolean {
  if (pageTotalRotation % 360 !== 0) return false;
  if (a.type === 'rect' || a.type === 'ell' || a.type === 'line') return true;
  if (a.type === 'img' && a.src) return true;
  if (a.type === 'text' && a.text && isWinAnsiSafe(a.text)) return true;
  return false;
}

export function dataUrlToBytes(u: string): Uint8Array {
  const base64 = u.split(',')[1] || '';
  if (typeof atob === 'function') {
    const b = atob(base64);
    const a = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return a;
  }
  return new Uint8Array(Buffer.from(base64, 'base64'));
}

export function classifyPdfOpenError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || '');
  const lower = msg.toLowerCase();
  if (lower.includes('password') || lower.includes('encrypted')) {
    return 'هذا الملف محمي بكلمة مرور ولا يمكن فتحه مباشرة بدون إزالة الحماية أولًا.';
  }
  if (lower.includes('invalid pdf') || lower.includes('corrupt') || lower.includes('header')) {
    return 'تعذر قراءة الملف: يبدو أن بنية ملف PDF تالفة أو غير مكتملة.';
  }
  return 'تعذر فتح الملف المحدد. تأكد من أنه ملف PDF صالح.';
}

export function estimateEditedPdfBytes(
  sourceSizes: Map<string, number>,
  targetPages: PageState[],
  totalSourcePagesMap: Map<string, number>
): number {
  let estimate = 0;
  for (const pg of targetPages) {
    if (pg.blank) {
      estimate += 3500;
    } else {
      const totalSrcBytes = sourceSizes.get(pg.sourceId) || 60_000;
      const srcCount = Math.max(1, totalSourcePagesMap.get(pg.sourceId) || 1);
      estimate += Math.round(totalSrcBytes / srcCount);
    }
    for (const a of pg.annots) {
      if (a.type === 'img' && a.src) {
        estimate += Math.round((a.src.length * 3) / 4);
      } else if (a.type === 'path' || a.type === 'arrow' || a.type === 'note' || a.type === 'text') {
        estimate += 1200;
      } else {
        estimate += 200;
      }
    }
  }
  return Math.max(4096, estimate);
}

export async function buildHybridExportPdf(params: {
  PDFLib: typeof import('pdf-lib');
  sources: Map<string, Uint8Array>;
  pages: PageState[];
  rangeSpec?: string;
  resolvePageDimensions?: (
    page: PageState
  ) => Promise<{ W: number; H: number; totalRotation: number }>;
  renderRasterOverlay?: (
    page: PageState,
    rasterAnnots: Annot[],
    dims: { W: number; H: number; totalRotation: number }
  ) => Promise<Uint8Array | null>;
  onProgress?: (current: number, total: number) => void;
  isCancelled?: () => boolean;
}): Promise<Uint8Array> {
  const {
    PDFLib,
    sources,
    pages,
    rangeSpec,
    resolvePageDimensions,
    renderRasterOverlay,
    onProgress,
    isCancelled,
  } = params;

  const targetPages = rangeSpec?.trim() ? filterPagesByRange(pages, rangeSpec) : pages;
  const loadedSrcDocs = new Map<string, any>();

  for (const pg of targetPages) {
    if (!pg.blank && !loadedSrcDocs.has(pg.sourceId)) {
      const bytes = sources.get(pg.sourceId);
      if (!bytes) {
        throw new Error('تعذر العثور على بيانات ملف PDF المصدري.');
      }
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      loadedSrcDocs.set(pg.sourceId, doc);
    }
  }

  const out = await PDFLib.PDFDocument.create();
  const fontCache = new Map<string, any>();
  const getFont = async (fontChoice?: FontChoice, bold?: number) => {
    const key = `${fontChoice || 'Cairo'}:${bold ? 1 : 0}`;
    if (fontCache.has(key)) return fontCache.get(key);
    let stdFont = PDFLib.StandardFonts.Helvetica;
    if (fontChoice?.includes('Georgia')) {
      stdFont = bold ? PDFLib.StandardFonts.TimesRomanBold : PDFLib.StandardFonts.TimesRoman;
    } else if (fontChoice?.includes('monospace')) {
      stdFont = bold ? PDFLib.StandardFonts.CourierBold : PDFLib.StandardFonts.Courier;
    } else {
      stdFont = bold ? PDFLib.StandardFonts.HelveticaBold : PDFLib.StandardFonts.Helvetica;
    }
    const embedded = await out.embedFont(stdFont);
    fontCache.set(key, embedded);
    return embedded;
  };

  const imageEmbedCache = new Map<string, any>();

  for (let i = 0; i < targetPages.length; i++) {
    if (isCancelled?.()) break;
    const pg = targetPages[i];
    onProgress?.(i + 1, targetPages.length);

    let outPage: any;
    if (pg.blank) {
      outPage = out.addPage([pg.W || A4_SIZE[0], pg.H || A4_SIZE[1]]);
    } else {
      const srcDoc = loadedSrcDocs.get(pg.sourceId);
      [outPage] = await out.copyPages(srcDoc, [pg.src - 1]);
      out.addPage(outPage);
    }

    if (pg.extra) {
      outPage.setRotation(PDFLib.degrees((outPage.getRotation().angle + pg.extra) % 360));
    }

    if (pg.annots.length === 0) continue;

    let W = pg.W || A4_SIZE[0];
    let H = pg.H || A4_SIZE[1];
    let totalRotation = pg.blank ? 0 : (pg.inh + pg.extra) % 360;

    if ((!pg.W || !pg.H) && resolvePageDimensions) {
      const dims = await resolvePageDimensions(pg);
      W = dims.W;
      H = dims.H;
      totalRotation = dims.totalRotation;
    } else if (!pg.blank) {
      const mb = outPage.getMediaBox();
      if (!pg.W || !pg.H) {
        totalRotation = outPage.getRotation().angle % 360;
        const swap = totalRotation % 180 !== 0;
        W = swap ? mb.height : mb.width;
        H = swap ? mb.width : mb.height;
      }
    }

    const mb = outPage.getMediaBox();
    const scaleX = mb.width / Math.max(1, W);
    const scaleY = mb.height / Math.max(1, H);
    const rasterAnnots: Annot[] = [];

    for (const a of pg.annots) {
      if (!canRenderAnnotAsNativeVector(a, totalRotation)) {
        rasterAnnots.push(a);
        continue;
      }

      const alpha = a.alpha == null ? 1 : Math.max(0, Math.min(1, a.alpha));

      if (a.type === 'rect') {
        const rx = (a.x || 0) * scaleX;
        const rw = (a.w || 0) * scaleX;
        const rh = (a.h || 0) * scaleY;
        const ry = mb.height - (a.y || 0) * scaleY - rh;
        const fillRgb = a.fill ? parseHexRgbTuple(a.fill) : null;
        const strokeRgb = a.color && (a.width || 0) > 0 && !a.hl && !a.erase ? parseHexRgbTuple(a.color) : null;
        outPage.drawRectangle({
          x: mb.x + rx,
          y: mb.y + ry,
          width: rw,
          height: rh,
          color: fillRgb ? PDFLib.rgb(...fillRgb) : undefined,
          opacity: fillRgb ? alpha : undefined,
          borderColor: strokeRgb ? PDFLib.rgb(...strokeRgb) : undefined,
          borderWidth: strokeRgb ? (a.width || 2) * scaleX : undefined,
          borderOpacity: strokeRgb ? alpha : undefined,
        });
      } else if (a.type === 'ell') {
        const rx = ((a.x || 0) + (a.w || 0) / 2) * scaleX;
        const ry = mb.height - ((a.y || 0) + (a.h || 0) / 2) * scaleY;
        const xScale = Math.max(0.5, ((a.w || 0) / 2) * scaleX);
        const yScale = Math.max(0.5, ((a.h || 0) / 2) * scaleY);
        const fillRgb = a.fill ? parseHexRgbTuple(a.fill) : null;
        const strokeRgb = (a.width || 0) > 0 ? parseHexRgbTuple(a.color || '#000000') : null;
        outPage.drawEllipse({
          x: mb.x + rx,
          y: mb.y + ry,
          xScale,
          yScale,
          color: fillRgb ? PDFLib.rgb(...fillRgb) : undefined,
          opacity: fillRgb ? alpha : undefined,
          borderColor: strokeRgb ? PDFLib.rgb(...strokeRgb) : undefined,
          borderWidth: strokeRgb ? (a.width || 2) * scaleX : undefined,
          borderOpacity: strokeRgb ? alpha : undefined,
        });
      } else if (a.type === 'line' && a.pts && a.pts.length >= 2) {
        const p = a.pts[0];
        const q = a.pts[1];
        const strokeRgb = parseHexRgbTuple(a.color || '#000000') || [0, 0, 0];
        outPage.drawLine({
          start: { x: mb.x + p[0] * scaleX, y: mb.y + mb.height - p[1] * scaleY },
          end: { x: mb.x + q[0] * scaleX, y: mb.y + mb.height - q[1] * scaleY },
          thickness: Math.max(0.5, (a.width || 4) * scaleX),
          color: PDFLib.rgb(...strokeRgb),
          opacity: alpha,
        });
      } else if (a.type === 'img' && a.src) {
        let embedded = imageEmbedCache.get(a.src);
        if (!embedded) {
          const imgBytes = dataUrlToBytes(a.src);
          embedded = a.src.startsWith('data:image/jpeg') || a.src.startsWith('data:image/jpg')
            ? await out.embedJpg(imgBytes)
            : await out.embedPng(imgBytes);
          imageEmbedCache.set(a.src, embedded);
        }
        const iw = (a.w || 0) * scaleX;
        const ih = (a.h || 0) * scaleY;
        const ix = (a.x || 0) * scaleX;
        const iy = mb.height - (a.y || 0) * scaleY - ih;
        outPage.drawImage(embedded, {
          x: mb.x + ix,
          y: mb.y + iy,
          width: iw,
          height: ih,
          opacity: alpha,
        });
      } else if (a.type === 'text' && a.text) {
        const font = await getFont(a.font, a.bold);
        const sz = (a.size || 20) * scaleY;
        const textRgb = parseHexRgbTuple(a.color || '#000000') || [0, 0, 0];
        const lines = a.text.split(/\r?\n/);
        lines.forEach((line, lineIdx) => {
          if (!line) return;
          const baselineY = mb.y + mb.height - ((a.y || 0) * scaleY + lineIdx * sz * 1.35 + sz * 0.85);
          outPage.drawText(line, {
            x: mb.x + (a.x || 0) * scaleX,
            y: baselineY,
            size: sz,
            font,
            color: PDFLib.rgb(...textRgb),
            opacity: alpha,
          });
        });
      }
    }

    if (rasterAnnots.length > 0 && renderRasterOverlay) {
      const pngBytes = await renderRasterOverlay(pg, rasterAnnots, {
        W,
        H,
        totalRotation,
      });
      if (pngBytes && pngBytes.length > 0) {
        const overlayPng = await out.embedPng(pngBytes);
        outPage.drawImage(overlayPng, {
          x: mb.x,
          y: mb.y,
          width: mb.width,
          height: mb.height,
        });
      }
    }
  }

  return new Uint8Array(await out.save());
}
