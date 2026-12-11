/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eraser,
  ExternalLink,
  FilePlus2,
  FileUp,
  Highlighter,
  Image as ImageIcon,
  Layers,
  Maximize2,
  MessageSquarePlus,
  MousePointer2,
  MoveHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  Pencil,
  Plus,
  Redo2,
  RotateCw,
  Scissors,
  Search,
  Shapes,
  SlidersHorizontal,
  Square,
  TextCursorInput,
  Trash2,
  Type as TypeIcon,
  Undo2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { formatBytesAr } from '../../utils/studentToolsLogic';
import { ToolAlert, ToolConfirmDialog, ToolDropzone, ToolProgressBar, useCopyState } from './ToolShell';
import { loadPdfJs, loadPdfLib } from './pdfLoader';
import {
  A4_SIZE,
  type Annot,
  type EditorTool,
  type FontChoice,
  type HlMode,
  type PageState,
  type PropsState,
  type ShapeKind,
  buildHybridExportPdf,
  classifyPdfOpenError,
  createEditorUid,
  dataUrlToBytes,
  estimateEditedPdfBytes,
  filterPagesByRange,
  isLikelyScannedPdf,
  searchCachedPages,
} from './pdfEditorExport';

interface HistorySnapshot {
  s: PageState[];
  cur: number;
}

type SidebarTab = 'pages' | 'search' | 'notes';
type FitMode = 'width' | 'page' | 'custom';

const PRESET_COLORS = [
  '#000000',
  '#FFFFFF',
  '#F4212E',
  '#FF7A00',
  '#FFD400',
  '#00BA7C',
  '#3B82F6',
  '#6366F1',
  '#F91880',
];
const SIG_INKS = ['#0B1B4D', '#000000', '#3B82F6', '#F4212E'];

function cloneAnnot(a: Annot): Annot {
  return {
    ...a,
    pts: a.pts ? a.pts.map((p) => p.slice()) : undefined,
  };
}

function clonePages(list: PageState[]): PageState[] {
  return list.map((p) => ({
    ...p,
    annots: p.annots.map(cloneAnnot),
  }));
}

function fontCss(a: Annot): string {
  const family = a.font === 'Cairo' ? 'Cairo, Tahoma, sans-serif' : a.font || 'Cairo, Tahoma, sans-serif';
  return `${a.bold ? '800 ' : '600 '}${a.size || 20}px ${family}`;
}

function hexToRgb(h: string): [number, number, number] | null {
  let clean = h.replace('#', '').trim();
  if (clean.length === 3) clean = [...clean].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [f(5) * 255, f(3) * 255, f(1) * 255];
}

function rgbToHsv(r0: number, g0: number, b0: number): [number, number, number] {
  const r = r0 / 255;
  const g = g0 / 255;
  const b = b0 / 255;
  const M = Math.max(r, g, b);
  const m = Math.min(r, g, b);
  const d = M - m;
  let h = 0;
  if (d) {
    h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, M ? d / M : 0, M];
}

export interface PdfEditorToolProps {
  initialPdfUrl?: string;
  initialPdfName?: string;
  initialPage?: number;
  embeddedMode?: boolean;
  onCloseEditor?: () => void;
}

export const PdfEditorTool: React.FC<PdfEditorToolProps> = ({
  initialPdfUrl,
  initialPdfName,
  initialPage,
  embeddedMode = false,
  onCloseEditor,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);
  const overCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const selBarRef = useRef<HTMLDivElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const mergePdfInputRef = useRef<HTMLInputElement | null>(null);

  const sourcesBytesRef = useRef<Map<string, Uint8Array>>(new Map());
  const sourceSizesRef = useRef<Map<string, number>>(new Map());
  const sourcePageCountsRef = useRef<Map<string, number>>(new Map());
  const sourceDocsRef = useRef<Map<string, any>>(new Map());
  const pageTextCacheRef = useRef<Map<string, string>>(new Map());

  const pagesRef = useRef<PageState[]>([]);
  const curRef = useRef<number>(0);
  const toolRef = useRef<EditorTool>('select');
  const zoomRef = useRef<number>(1);
  const fitModeRef = useRef<FitMode>('width');
  const selRef = useRef<Annot | null>(null);
  const propsRef = useRef<PropsState>({
    color: '#000000',
    fill: null,
    width: 4,
    alpha: 1,
    font: 'Cairo',
    bold: 0,
    shape: 'rect',
    hlm: 'rect',
    textSize: 22,
  });
  const histRef = useRef<HistorySnapshot[]>([]);
  const futRef = useRef<HistorySnapshot[]>([]);
  const liveRef = useRef<Annot | null>(null);
  const dragRef = useRef<{
    mode: 'rs' | 'mv';
    b?: { x: number; y: number; w: number; h: number };
    size?: number;
    pts?: number[][];
    x?: number;
    y?: number;
    ox?: number;
    oy?: number;
    moved?: boolean;
  } | null>(null);
  const renderTokRef = useRef<number>(0);
  const activeRenderTaskRef = useRef<any>(null);
  const lastRenderedPageIdRef = useRef<string | null>(null);
  const thumbTokRef = useRef<number>(0);
  const rafDrawRef = useRef<number>(0);
  const sidebarOpenRef = useRef<boolean>(true);
  const commitCooldownRef = useRef<boolean>(false);
  const outUrlRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const commitCooldownTimerRef = useRef<number | null>(null);
  const showPageTimerRef = useRef<number | null>(null);
  const mountedRef = useRef<boolean>(true);

  const [hasDoc, setHasDoc] = useState(false);
  const [fname, setFname] = useState('document');
  const [pageCount, setPageCount] = useState(0);
  const [curPage, setCurPage] = useState(0);
  const [jumpInput, setJumpInput] = useState('1');
  const [openError, setOpenError] = useState<string | null>(null);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [activeTool, setActiveTool] = useState<EditorTool>('select');
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [zoomPct, setZoomPct] = useState(100);
  const [fitMode, setFitMode] = useState<FitMode>('width');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('pages');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [propsSheetOpen, setPropsSheetOpen] = useState(false);
  const [isScannedDoc, setIsScannedDoc] = useState(false);
  const [currentPageText, setCurrentPageText] = useState('');

  // Multi-select & drag-drop page management
  const [selectedPageIds, setSelectedPageIds] = useState<Set<string>>(() => new Set());
  const [draggedPageIdx, setDraggedPageIdx] = useState<number | null>(null);
  const [batchDeleteConfirmOpen, setBatchDeleteConfirmOpen] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTextsVersion, setSearchTextsVersion] = useState(0);
  const [activeHitCursor, setActiveHitCursor] = useState(0);

  // Recent colors & UI ticks
  const [recentColors, setRecentColors] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('crovoRecent');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [, setUiTick] = useState(0);
  const { copiedKey, triggerCopy } = useCopyState();

  // Text & Note modal
  const [textModal, setTextModal] = useState<{
    open: boolean;
    kind: 'text' | 'note';
    x: number;
    y: number;
    editing: Annot | null;
    title: string;
    value: string;
  }>({ open: false, kind: 'text', x: 0, y: 0, editing: null, title: '', value: '' });

  // Signature modal
  const [signModalOpen, setSignModalOpen] = useState(false);
  const [signInk, setSignInk] = useState('#0B1B4D');
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sigStateRef = useRef<{
    drawing: boolean;
    hasInk: boolean;
    bounds: { x1: number; y1: number; x2: number; y2: number };
  }>({
    drawing: false,
    hasInk: false,
    bounds: { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 },
  });

  // Page thumbnails
  const [pageThumbs, setPageThumbs] = useState<string[]>([]);
  const [loadingThumbs, setLoadingThumbs] = useState(false);

  // Custom HSV Color Picker modal
  const [pickerModal, setPickerModal] = useState<{
    open: boolean;
    h: number;
    s: number;
    v: number;
    hex: string;
    onDone: ((hex: string) => void) | null;
  }>({ open: false, h: 0, s: 1, v: 1, hex: '#000000', onDone: null });
  const pickerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pickerDownRef = useRef(false);

  // Save & Export modal
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportName, setExportName] = useState('document-edited');
  const [exportScope, setExportScope] = useState<'all' | 'custom'>('all');
  const [exportRangeSpec, setExportRangeSpec] = useState('1-1');
  const [exportError, setExportError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveProgress, setSaveProgress] = useState(0);
  const [saveResult, setSaveResult] = useState<{
    url: string;
    info: string;
    filename: string;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 2200);
  }, []);

  useEffect(() => {
    sidebarOpenRef.current = sidebarOpen || mobileDrawerOpen;
  }, [sidebarOpen, mobileDrawerOpen]);

  const cleanupAllDocs = useCallback(async () => {
    const docs = Array.from(sourceDocsRef.current.values());
    sourceDocsRef.current.clear();
    sourcesBytesRef.current.clear();
    sourceSizesRef.current.clear();
    sourcePageCountsRef.current.clear();
    pageTextCacheRef.current.clear();
    for (const d of docs) {
      try {
        await d?.destroy?.();
      } catch {
        // ignore cleanup errors
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      try {
        activeRenderTaskRef.current?.cancel?.();
      } catch {
        // ignore cancel error
      }
      activeRenderTaskRef.current = null;
      if (rafDrawRef.current) window.cancelAnimationFrame(rafDrawRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (commitCooldownTimerRef.current !== null) window.clearTimeout(commitCooldownTimerRef.current);
      if (showPageTimerRef.current !== null) window.clearTimeout(showPageTimerRef.current);
      if (baseCanvasRef.current) {
        baseCanvasRef.current.width = 0;
        baseCanvasRef.current.height = 0;
      }
      if (overCanvasRef.current) {
        overCanvasRef.current.width = 0;
        overCanvasRef.current.height = 0;
      }
      if (sigCanvasRef.current) {
        sigCanvasRef.current.width = 0;
        sigCanvasRef.current.height = 0;
      }
      if (pickerCanvasRef.current) {
        pickerCanvasRef.current.width = 0;
        pickerCanvasRef.current.height = 0;
      }
      void cleanupAllDocs();
      pagesRef.current = [];
      histRef.current = [];
      futRef.current = [];
      if (outUrlRef.current) {
        URL.revokeObjectURL(outUrlRef.current);
        outUrlRef.current = null;
      }
    };
  }, [cleanupAllDocs]);

  const updHistButtons = useCallback(() => {
    setCanUndo(histRef.current.length > 0);
    setCanRedo(futRef.current.length > 0);
  }, []);

  const commit = useCallback(() => {
    histRef.current.push({ s: clonePages(pagesRef.current), cur: curRef.current });
    if (histRef.current.length > 40) histRef.current.shift();
    futRef.current = [];
    updHistButtons();
  }, [updHistButtons]);

  const commit0 = useCallback(() => {
    if (!commitCooldownRef.current) {
      commit();
      commitCooldownRef.current = true;
      if (commitCooldownTimerRef.current !== null) window.clearTimeout(commitCooldownTimerRef.current);
      commitCooldownTimerRef.current = window.setTimeout(() => {
        commitCooldownTimerRef.current = null;
        commitCooldownRef.current = false;
      }, 700);
    }
  }, [commit]);

  const measureBbox = useCallback((a: Annot) => {
    if (a.type === 'note') {
      return { x: (a.x || 0) - 14, y: (a.y || 0) - 14, w: 28, h: 28 };
    }
    const over = overCanvasRef.current;
    const octx = over?.getContext('2d');
    if (a.type === 'text') {
      const sz = a.size || 20;
      const ls = (a.text || '').split('\n');
      let w = 0;
      if (octx) {
        octx.save();
        octx.font = fontCss(a);
        ls.forEach((l) => {
          w = Math.max(w, octx.measureText(l).width);
        });
        octx.restore();
      } else {
        w = Math.max(...ls.map((l) => l.length * sz * 0.6));
      }
      return { x: a.x || 0, y: a.y || 0, w: Math.max(w, 12), h: Math.max(sz, ls.length * sz * 1.35) };
    }
    if (a.pts && a.pts.length) {
      let x1 = 1e9;
      let y1 = 1e9;
      let x2 = -1e9;
      let y2 = -1e9;
      a.pts.forEach((p) => {
        x1 = Math.min(x1, p[0]);
        y1 = Math.min(y1, p[1]);
        x2 = Math.max(x2, p[0]);
        y2 = Math.max(y2, p[1]);
      });
      return { x: x1, y: y1, w: Math.max(x2 - x1, 1), h: Math.max(y2 - y1, 1) };
    }
    return { x: a.x || 0, y: a.y || 0, w: a.w || 0, h: a.h || 0 };
  }, []);

  const paintAnnot = useCallback(
    (ctx: CanvasRenderingContext2D, a: Annot, s: number, withSel: boolean, noteIndex?: number) => {
      ctx.save();
      ctx.scale(s, s);
      ctx.globalAlpha = a.alpha == null ? 1 : a.alpha;

      if (a.type === 'note') {
        const cx = a.x || 0;
        const cy = a.y || 0;
        ctx.fillStyle = a.color || '#F59E0B';
        ctx.beginPath();
        ctx.arc(cx, cy, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 11px Cairo, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(noteIndex || '★'), cx, cy + 0.5);
      } else if (a.type === 'text') {
        ctx.font = fontCss(a);
        ctx.textBaseline = 'top';
        ctx.fillStyle = a.color || '#000000';
        const sz = a.size || 20;
        (a.text || '').split('\n').forEach((l, i) => {
          ctx.fillText(l, a.x || 0, (a.y || 0) + i * sz * 1.35);
        });
      } else if (a.type === 'path' && a.pts && a.pts.length) {
        ctx.strokeStyle = a.color || '#000000';
        ctx.lineWidth = a.width || 4;
        ctx.lineCap = a.marker ? 'butt' : 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        a.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        if (a.pts.length === 1) ctx.lineTo(a.pts[0][0] + 0.01, a.pts[0][1]);
        ctx.stroke();
      } else if ((a.type === 'line' || a.type === 'arrow') && a.pts && a.pts.length >= 2) {
        const p = a.pts[0];
        const q = a.pts[1];
        const w = a.width || 4;
        ctx.strokeStyle = a.color || '#000000';
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(q[0], q[1]);
        ctx.stroke();
        if (a.type === 'arrow') {
          const ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
          const L = Math.max(10, w * 4);
          ctx.beginPath();
          ctx.moveTo(q[0], q[1]);
          ctx.lineTo(q[0] - L * Math.cos(ang - 0.45), q[1] - L * Math.sin(ang - 0.45));
          ctx.moveTo(q[0], q[1]);
          ctx.lineTo(q[0] - L * Math.cos(ang + 0.45), q[1] - L * Math.sin(ang + 0.45));
          ctx.stroke();
        }
      } else if (a.type === 'rect') {
        const x = a.x || 0;
        const y = a.y || 0;
        const w = a.w || 0;
        const h = a.h || 0;
        if (a.fill) {
          ctx.fillStyle = a.fill;
          ctx.fillRect(x, y, w, h);
        }
        if (a.color && (a.width || 0) > 0 && !a.hl && !a.erase) {
          ctx.strokeStyle = a.color;
          ctx.lineWidth = a.width || 2;
          ctx.strokeRect(x, y, w, h);
        }
      } else if (a.type === 'ell') {
        const x = a.x || 0;
        const y = a.y || 0;
        const w = a.w || 0;
        const h = a.h || 0;
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, Math.max(w / 2, 0.1), Math.max(h / 2, 0.1), 0, 0, Math.PI * 2);
        if (a.fill) {
          ctx.fillStyle = a.fill;
          ctx.fill();
        }
        if ((a.width || 0) > 0) {
          ctx.strokeStyle = a.color || '#000000';
          ctx.lineWidth = a.width || 2;
          ctx.stroke();
        }
      } else if (a.type === 'img') {
        if (a.el && a.el.complete) {
          ctx.drawImage(a.el, a.x || 0, a.y || 0, a.w || 0, a.h || 0);
        }
      }
      ctx.restore();

      if (withSel) {
        const b = measureBbox(a);
        const m = 6;
        ctx.save();
        ctx.scale(s, s);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#000000';
        ctx.strokeRect(b.x - m, b.y - m, b.w + 2 * m, b.h + 2 * m);
        ctx.strokeStyle = '#FFFFFF';
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(b.x - m, b.y - m, b.w + 2 * m, b.h + 2 * m);
        ctx.setLineDash([]);
        if (a.type !== 'note') {
          const hx = b.x + b.w + m;
          const hy = b.y + b.h + m;
          ctx.beginPath();
          ctx.arc(hx, hy, 9, 0, Math.PI * 2);
          ctx.fillStyle = '#4F46E5';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
        }
        ctx.restore();
      }
    },
    [measureBbox]
  );

  const placeBar = useCallback(() => {
    const bar = selBarRef.current;
    const over = overCanvasRef.current;
    const stage = stageRef.current;
    const sel = selRef.current;
    const pg = pagesRef.current[curRef.current];
    if (!bar || !over || !stage) return;
    if (!sel || !pg || !pg.W) {
      bar.style.display = 'none';
      return;
    }
    const r = over.getBoundingClientRect();
    const st = stage.getBoundingClientRect();
    const bb = measureBbox(sel);
    const f = r.width / pg.W;
    bar.style.display = 'flex';
    const barW = bar.offsetWidth || 152;
    const barH = bar.offsetHeight || 40;
    let x = r.left - st.left + stage.scrollLeft + (bb.x + bb.w / 2) * f - barW / 2;
    let y = r.top - st.top + stage.scrollTop + bb.y * f - barH - 12;
    if (y < stage.scrollTop + 6) {
      y = r.top - st.top + stage.scrollTop + (bb.y + bb.h) * f + 18;
    }
    x = Math.max(6, Math.min(x, stage.scrollWidth - barW - 6));
    bar.style.left = `${x}px`;
    bar.style.top = `${y}px`;
  }, [measureBbox]);

  const draw = useCallback(
    (skipBar = false) => {
      const over = overCanvasRef.current;
      const pg = pagesRef.current[curRef.current];
      if (!over || !pg || !pg.W) return;
      const octx = over.getContext('2d');
      if (!octx) return;
      octx.clearRect(0, 0, over.width, over.height);
      const s = over.width / pg.W;
      let noteCounter = 0;
      pg.annots.forEach((a) => {
        if (a.type === 'note') noteCounter += 1;
        paintAnnot(octx, a, s, a === selRef.current, a.type === 'note' ? noteCounter : undefined);
      });
      if (liveRef.current) paintAnnot(octx, liveRef.current, s, false);
      if (!skipBar) {
        placeBar();
      }
    },
    [paintAnnot, placeBar]
  );

  const scheduleDraw = useCallback(
    (skipBar = true) => {
      if (rafDrawRef.current) return;
      rafDrawRef.current = window.requestAnimationFrame(() => {
        rafDrawRef.current = 0;
        draw(skipBar);
      });
    },
    [draw]
  );

  const populateTextLayer = useCallback(
    (pdfjsLib: any, textLayerEl: HTMLDivElement, textContent: any, viewport: any) => {
      textLayerEl.innerHTML = '';
      if (!textContent?.items) return;
      const fragments = document.createDocumentFragment();
      const extractedPieces: string[] = [];

      for (const item of textContent.items) {
        const str = typeof item.str === 'string' ? item.str : '';
        if (!str) continue;
        extractedPieces.push(str);

        const tx = pdfjsLib.Util.transform(viewport.transform, item.transform);
        const fontHeight = Math.hypot(tx[2], tx[3]) || Math.abs(tx[0]) || 12;
        const angle = Math.atan2(tx[1], tx[0]);

        const span = document.createElement('span');
        span.textContent = str;
        span.style.position = 'absolute';
        span.style.left = `${tx[4]}px`;
        span.style.top = `${tx[5] - fontHeight}px`;
        span.style.fontSize = `${fontHeight}px`;
        span.style.fontFamily = 'sans-serif';
        span.style.color = 'transparent';
        span.style.whiteSpace = 'pre';
        span.style.transformOrigin = '0% 100%';
        span.style.lineHeight = '1';
        if (Math.abs(angle) > 0.01) {
          span.style.transform = `rotate(${angle}rad)`;
        }
        fragments.appendChild(span);
      }

      textLayerEl.appendChild(fragments);
      return extractedPieces.join(' ');
    },
    []
  );

  const showPage = useCallback(async () => {
    const pg = pagesRef.current[curRef.current];
    const stage = stageRef.current;
    const base = baseCanvasRef.current;
    const over = overCanvasRef.current;
    const box = pageBoxRef.current;
    const tLayer = textLayerRef.current;
    if (!pg || !stage || !base || !over || !box) return;
    const bctx = base.getContext('2d');
    if (!bctx) return;

    const tok = ++renderTokRef.current;
    try {
      activeRenderTaskRef.current?.cancel?.();
    } catch {
      // ignore cancel errors
    }
    activeRenderTaskRef.current = null;

    const isSamePage = lastRenderedPageIdRef.current === pg.id;
    const prevScrollLeft = isSamePage ? stage.scrollLeft : 0;
    const prevScrollTop = isSamePage ? stage.scrollTop : 0;

    let pdfPage: any = null;
    const pdfDoc = !pg.blank ? sourceDocsRef.current.get(pg.sourceId) : null;

    if (pg.blank) {
      pg.W = pg.W || A4_SIZE[0];
      pg.H = pg.H || A4_SIZE[1];
    } else if (pdfDoc) {
      pdfPage = await pdfDoc.getPage(pg.src);
      const v = pdfPage.getViewport({ scale: 1, rotation: (pg.inh + pg.extra) % 360 });
      pg.W = v.width;
      pg.H = v.height;
    }

    if (tok !== renderTokRef.current || !pg.W || !pg.H) {
      pdfPage?.cleanup?.();
      return;
    }

    const maxDesktopW = 1280;
    const availW = Math.max(220, stage.clientWidth - 20);
    const availH = Math.max(240, stage.clientHeight - 20);
    let cssW = Math.min(availW, maxDesktopW);
    if (fitModeRef.current === 'page') {
      const byHeight = (availH * pg.W) / pg.H;
      cssW = Math.min(availW, byHeight);
      zoomRef.current = Math.max(
        0.4,
        Math.min(3, cssW / Math.max(220, Math.min(availW, maxDesktopW)))
      );
    } else if (fitModeRef.current === 'width') {
      cssW = Math.min(availW, maxDesktopW);
      zoomRef.current = 1;
    } else {
      cssW = Math.min(availW, maxDesktopW) * zoomRef.current;
    }
    const cssH = (cssW * pg.H) / pg.W;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sc = Math.min((cssW / pg.W) * dpr, 3);

    base.width = Math.round(pg.W * sc);
    base.height = Math.round(pg.H * sc);
    over.width = base.width;
    over.height = base.height;
    box.style.width = `${cssW}px`;
    box.style.height = `${cssH}px`;

    if (tLayer) {
      tLayer.innerHTML = '';
    }

    if (pg.blank) {
      bctx.fillStyle = '#FFFFFF';
      bctx.fillRect(0, 0, base.width, base.height);
      setCurrentPageText('');
    } else if (pdfPage) {
      try {
        const renderViewport = pdfPage.getViewport({
          scale: base.width / pg.W,
          rotation: (pg.inh + pg.extra) % 360,
        });
        const renderTask = pdfPage.render({ canvasContext: bctx, viewport: renderViewport });
        activeRenderTaskRef.current = renderTask;
        try {
          await renderTask.promise;
        } catch (renderErr: unknown) {
          const errName = (renderErr as { name?: string })?.name;
          if (errName === 'RenderingCancelledException' || tok !== renderTokRef.current) {
            return;
          }
          throw renderErr;
        } finally {
          if (activeRenderTaskRef.current === renderTask) {
            activeRenderTaskRef.current = null;
          }
        }

        if (tok === renderTokRef.current && tLayer) {
          const pdfjsLib = await loadPdfJs();
          const cssViewport = pdfPage.getViewport({
            scale: cssW / pg.W,
            rotation: (pg.inh + pg.extra) % 360,
          });
          const tc = await pdfPage.getTextContent();
          if (tok === renderTokRef.current && textLayerRef.current) {
            const plain = populateTextLayer(pdfjsLib, textLayerRef.current, tc, cssViewport) || '';
            setCurrentPageText(plain);
            const cacheKey = `${pg.sourceId}:${pg.src}`;
            if (!pageTextCacheRef.current.has(cacheKey)) {
              pageTextCacheRef.current.set(cacheKey, plain);
              setSearchTextsVersion((v) => v + 1);
            }
          }
        }
      } finally {
        pdfPage?.cleanup?.();
      }
    }

    if (tok !== renderTokRef.current) return;
    lastRenderedPageIdRef.current = pg.id;
    window.requestAnimationFrame(() => {
      if (!stageRef.current) return;
      if (isSamePage) {
        stageRef.current.scrollLeft = prevScrollLeft;
        stageRef.current.scrollTop = prevScrollTop;
      } else {
        stageRef.current.scrollLeft = 0;
        stageRef.current.scrollTop = 0;
      }
    });
    setCurPage(curRef.current);
    setJumpInput(String(curRef.current + 1));
    setPageCount(pagesRef.current.length);
    setZoomPct(Math.round(zoomRef.current * 100));
    draw();
    setUiTick((t) => t + 1);
  }, [draw, populateTextLayer]);

  const indexAllPagesTextInBackground = useCallback(async (list: PageState[]) => {
    let totalChars = 0;
    let sampled = 0;
    for (let i = 0; i < list.length; i++) {
      if (!mountedRef.current) return;
      const pg = list[i];
      if (pg.blank) continue;
      const cacheKey = `${pg.sourceId}:${pg.src}`;
      let txt = pageTextCacheRef.current.get(cacheKey);
      if (txt === undefined) {
        const doc = sourceDocsRef.current.get(pg.sourceId);
        if (!doc) continue;
        let pdfPage: any = null;
        try {
          pdfPage = await doc.getPage(pg.src);
          const tc = await pdfPage.getTextContent();
          txt = (tc.items || []).map((it: any) => it.str || '').join(' ');
          pageTextCacheRef.current.set(cacheKey, txt || '');
        } catch {
          txt = '';
        } finally {
          pdfPage?.cleanup?.();
        }
      }
      totalChars += (txt || '').trim().length;
      sampled += 1;
      if (i % 6 === 5) {
        setSearchTextsVersion((v) => v + 1);
        await new Promise((r) => window.setTimeout(r, 0));
      }
    }
    if (mountedRef.current) {
      setSearchTextsVersion((v) => v + 1);
      setIsScannedDoc(isLikelyScannedPdf(totalChars, Math.min(sampled, list.length)));
    }
  }, []);

  const restoreHistory = useCallback(
    (snap: HistorySnapshot) => {
      pagesRef.current = clonePages(snap.s);
      curRef.current = Math.min(snap.cur, pagesRef.current.length - 1);
      selRef.current = null;
      void showPage();
    },
    [showPage]
  );

  const handleUndo = useCallback(() => {
    if (!histRef.current.length) return;
    futRef.current.push({ s: clonePages(pagesRef.current), cur: curRef.current });
    const prev = histRef.current.pop();
    if (prev) restoreHistory(prev);
    updHistButtons();
  }, [restoreHistory, updHistButtons]);

  const handleRedo = useCallback(() => {
    if (!futRef.current.length) return;
    histRef.current.push({ s: clonePages(pagesRef.current), cur: curRef.current });
    const next = futRef.current.pop();
    if (next) restoreHistory(next);
    updHistButtons();
  }, [restoreHistory, updHistButtons]);

  const openTextOrNoteModal = useCallback(
    (kind: 'text' | 'note', x: number, y: number, editing: Annot | null = null) => {
      setTextModal({
        open: true,
        kind,
        x,
        y,
        editing,
        title: editing?.title || '',
        value: editing?.text || '',
      });
    },
    []
  );

  const buildPageThumbnails = useCallback(async () => {
    if (!mountedRef.current) return;
    const tok = ++thumbTokRef.current;
    setLoadingThumbs(true);
    const urls: string[] = [];
    const thumbCanvas = document.createElement('canvas');
    const g = thumbCanvas.getContext('2d', { alpha: false });
    const list = pagesRef.current;
    const maxThumbs = list.length > 60 ? 36 : list.length;
    try {
      for (let i = 0; i < maxThumbs; i++) {
        if (!mountedRef.current || tok !== thumbTokRef.current || !sidebarOpenRef.current) break;
        const pg = list[i];
        let pdfPage: any = null;
        try {
          let W = pg.W || A4_SIZE[0];
          let H = pg.H || A4_SIZE[1];
          const doc = !pg.blank ? sourceDocsRef.current.get(pg.sourceId) : null;
          if (!pg.blank && doc) {
            pdfPage = await doc.getPage(pg.src);
            const v = pdfPage.getViewport({ scale: 1, rotation: (pg.inh + pg.extra) % 360 });
            W = v.width;
            H = v.height;
          }
          const sc = 128 / W;
          thumbCanvas.width = Math.max(1, Math.round(W * sc));
          thumbCanvas.height = Math.max(1, Math.round(H * sc));
          if (g) {
            g.fillStyle = '#FFFFFF';
            g.fillRect(0, 0, thumbCanvas.width, thumbCanvas.height);
            if (pdfPage) {
              await pdfPage.render({
                canvasContext: g,
                viewport: pdfPage.getViewport({ scale: sc, rotation: (pg.inh + pg.extra) % 360 }),
              }).promise;
            }
            let nIdx = 0;
            pg.annots.forEach((a) => {
              if (a.type === 'note') nIdx += 1;
              paintAnnot(g, a, sc, false, a.type === 'note' ? nIdx : undefined);
            });
          }
          urls.push(thumbCanvas.toDataURL('image/jpeg', 0.72));
        } catch {
          urls.push('');
        } finally {
          pdfPage?.cleanup?.();
        }
        if (i % 2 === 1) await new Promise((r) => window.setTimeout(r, 0));
      }
    } finally {
      thumbCanvas.width = 0;
      thumbCanvas.height = 0;
      if (mountedRef.current && tok === thumbTokRef.current) {
        setPageThumbs(urls);
        setLoadingThumbs(false);
      }
    }
  }, [paintAnnot]);

  const selectTool = useCallback(
    (t: EditorTool) => {
      toolRef.current = t;
      selRef.current = null;
      setActiveTool(t);
      if (t === 'sign') {
        setSignModalOpen(true);
      } else if (t === 'img') {
        imgInputRef.current?.click();
      }
      if (pagesRef.current.length) {
        draw();
        setUiTick((x) => x + 1);
      }
    },
    [draw]
  );

  const loadPdfFromBytes = useCallback(
    async (bytes: Uint8Array, rawName: string, targetPage = 1) => {
      setOpenError(null);
      setLoadingMsg('جاري فتح المستند وتجهيز المحرك المحلي...');
      try {
        const pdfjsLib = await loadPdfJs();
        if (!mountedRef.current) return;
        await cleanupAllDocs();

        const doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
        if (!mountedRef.current) {
          await doc.destroy?.();
          return;
        }

        const sourceId = createEditorUid('src');
        sourcesBytesRef.current.set(sourceId, bytes);
        sourceSizesRef.current.set(sourceId, bytes.byteLength);
        sourcePageCountsRef.current.set(sourceId, doc.numPages);
        sourceDocsRef.current.set(sourceId, doc);

        const loadedPages: PageState[] = [];
        for (let i = 1; i <= doc.numPages; i++) {
          if (!mountedRef.current) return;
          const p = await doc.getPage(i);
          loadedPages.push({
            id: createEditorUid('pg'),
            sourceId,
            src: i,
            inh: p.rotate || 0,
            extra: 0,
            annots: [],
          });
          p.cleanup?.();
          if (i % 25 === 0) await new Promise((r) => window.setTimeout(r, 0));
        }

        const baseName = rawName.replace(/\.pdf$/i, '') || 'document';
        const safeInitialIdx = Math.max(0, Math.min(loadedPages.length - 1, Math.round(targetPage) - 1));
        pagesRef.current = loadedPages;
        curRef.current = safeInitialIdx;
        histRef.current = [];
        futRef.current = [];
        selRef.current = null;
        zoomRef.current = 1;
        fitModeRef.current = 'width';
        setFitMode('width');
        setZoomPct(100);
        setFname(baseName);
        setExportName(`${baseName}-edited`);
        setSelectedPageIds(new Set());
        setIsScannedDoc(false);
        setLoadingMsg('');
        setHasDoc(true);
        updHistButtons();
        toolRef.current = 'select';
        setActiveTool('select');

        if (showPageTimerRef.current !== null) window.clearTimeout(showPageTimerRef.current);
        showPageTimerRef.current = window.setTimeout(() => {
          showPageTimerRef.current = null;
          if (mountedRef.current) void showPage();
        }, 25);

        void buildPageThumbnails();
        void indexAllPagesTextInBackground(loadedPages);
      } catch (err) {
        if (mountedRef.current) {
          setLoadingMsg('');
          setOpenError(classifyPdfOpenError(err));
        }
      }
    },
    [buildPageThumbnails, cleanupAllDocs, indexAllPagesTextInBackground, showPage, updHistButtons]
  );

  const preloadedUrlRef = useRef<string | null>(null);
  useEffect(() => {
    if (!initialPdfUrl || preloadedUrlRef.current === initialPdfUrl) return;
    preloadedUrlRef.current = initialPdfUrl;
    const ac = new AbortController();
    setOpenError(null);
    setHasDoc(false);
    setLoadingMsg('جاري تحميل ملف الكتاب داخل محرر PDF المباشر...');
    (async () => {
      try {
        const res = await fetch(initialPdfUrl, { signal: ac.signal });
        if (!res.ok) {
          throw new Error(`تعذر تحميل الملف (${res.status})`);
        }
        const buf = await res.arrayBuffer();
        if (ac.signal.aborted || !mountedRef.current) return;
        await loadPdfFromBytes(
          new Uint8Array(buf),
          initialPdfName || 'textbook.pdf',
          initialPage || 1
        );
      } catch (err) {
        if (ac.signal.aborted || !mountedRef.current) return;
        setLoadingMsg('');
        setOpenError(err instanceof Error ? err.message : 'تعذر فتح الكتاب للتحرير المباشر.');
      }
    })();
    return () => {
      ac.abort();
    };
  }, [initialPdfUrl, initialPdfName, initialPage, loadPdfFromBytes]);

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setOpenError(null);
    setLoadingMsg('جاري فتح المستند وتجهيز المحرك المحلي...');
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!mountedRef.current) return;
      await loadPdfFromBytes(bytes, file.name, 1);
    } catch (err) {
      if (mountedRef.current) {
        setLoadingMsg('');
        setOpenError(classifyPdfOpenError(err));
      }
    }
  };

  const handleImportMergePdf = async (file: File | undefined) => {
    if (!file || !hasDoc) return;
    try {
      const pdfjsLib = await loadPdfJs();
      const bytes = new Uint8Array(await file.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      if (!mountedRef.current) {
        await doc.destroy?.();
        return;
      }
      const sourceId = createEditorUid('src');
      sourcesBytesRef.current.set(sourceId, bytes);
      sourceSizesRef.current.set(sourceId, bytes.byteLength);
      sourcePageCountsRef.current.set(sourceId, doc.numPages);
      sourceDocsRef.current.set(sourceId, doc);

      const newPages: PageState[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const p = await doc.getPage(i);
        newPages.push({
          id: createEditorUid('pg'),
          sourceId,
          src: i,
          inh: p.rotate || 0,
          extra: 0,
          annots: [],
        });
        p.cleanup?.();
      }

      commit();
      pagesRef.current.splice(curRef.current + 1, 0, ...newPages);
      curRef.current += 1;
      selRef.current = null;
      showToast(`تمت إضافة ${newPages.length} صفحة بنجاح`);
      await showPage();
      void buildPageThumbnails();
      void indexAllPagesTextInBackground(pagesRef.current);
    } catch (err) {
      showToast(classifyPdfOpenError(err));
    }
  };

  const handleNewBlankDoc = async () => {
    setOpenError(null);
    setLoadingMsg('جاري إنشاء مستند A4 فاضي...');
    try {
      const [PDFLib, pdfjsLib] = await Promise.all([loadPdfLib(), loadPdfJs()]);
      if (!mountedRef.current) return;
      await cleanupAllDocs();

      const d = await PDFLib.PDFDocument.create();
      d.addPage(A4_SIZE);
      const bytes = new Uint8Array(await d.save());
      if (!mountedRef.current) return;
      const doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      if (!mountedRef.current) {
        await doc.destroy?.();
        return;
      }

      const sourceId = createEditorUid('src');
      sourcesBytesRef.current.set(sourceId, bytes);
      sourceSizesRef.current.set(sourceId, bytes.byteLength);
      sourcePageCountsRef.current.set(sourceId, 1);
      sourceDocsRef.current.set(sourceId, doc);

      pagesRef.current = [
        { id: createEditorUid('pg'), sourceId, src: 1, inh: 0, extra: 0, blank: true, W: A4_SIZE[0], H: A4_SIZE[1], annots: [] },
      ];
      curRef.current = 0;
      histRef.current = [];
      futRef.current = [];
      selRef.current = null;
      zoomRef.current = 1;
      fitModeRef.current = 'width';
      setFitMode('width');
      setZoomPct(100);
      setFname('document');
      setExportName('document-edited');
      setSelectedPageIds(new Set());
      setIsScannedDoc(false);
      setLoadingMsg('');
      setHasDoc(true);
      updHistButtons();
      toolRef.current = 'select';
      setActiveTool('select');

      if (showPageTimerRef.current !== null) window.clearTimeout(showPageTimerRef.current);
      showPageTimerRef.current = window.setTimeout(() => {
        showPageTimerRef.current = null;
        if (mountedRef.current) void showPage();
      }, 25);
      void buildPageThumbnails();
    } catch {
      if (mountedRef.current) {
        setLoadingMsg('');
        setOpenError('تعذر تهيئة محرر PDF حاليًا.');
      }
    }
  };

  const handleDeleteSelected = useCallback(() => {
    const sel = selRef.current;
    const pg = pagesRef.current[curRef.current];
    if (!sel || !pg) return;
    commit();
    const idx = pg.annots.indexOf(sel);
    if (idx !== -1) pg.annots.splice(idx, 1);
    selRef.current = null;
    draw();
    setUiTick((x) => x + 1);
  }, [commit, draw]);

  const handleDuplicateSelected = useCallback(() => {
    const sel = selRef.current;
    const pg = pagesRef.current[curRef.current];
    if (!sel || !pg) return;
    commit();
    const copy = cloneAnnot(sel);
    copy.id = createEditorUid('an');
    if (copy.pts) {
      copy.pts = copy.pts.map((p) => [p[0] + 16, p[1] + 16]);
    } else {
      copy.x = (copy.x || 0) + 16;
      copy.y = (copy.y || 0) + 16;
    }
    pg.annots.push(copy);
    selRef.current = copy;
    draw();
    setUiTick((x) => x + 1);
  }, [commit, draw]);

  const handleBringToFront = useCallback(() => {
    const sel = selRef.current;
    const pg = pagesRef.current[curRef.current];
    if (!sel || !pg) return;
    commit();
    const idx = pg.annots.indexOf(sel);
    if (idx !== -1) {
      pg.annots.splice(idx, 1);
      pg.annots.push(sel);
    }
    draw();
    showToast('تم النقل للأمام');
  }, [commit, draw, showToast]);

  useEffect(() => {
    if (!hasDoc) return;
    const onResize = () => {
      if (pagesRef.current.length) void showPage();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('textarea,input')) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selRef.current) {
        e.preventDefault();
        handleDeleteSelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [hasDoc, showPage, handleDeleteSelected, handleUndo, handleRedo]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const over = overCanvasRef.current!;
    const r = over.getBoundingClientRect();
    const pg = pagesRef.current[curRef.current];
    const f = (pg.W || A4_SIZE[0]) / r.width;
    return [(e.clientX - r.left) * f, (e.clientY - r.top) * f];
  };

  const hitTest = (x: number, y: number): Annot | null => {
    const over = overCanvasRef.current;
    const pg = pagesRef.current[curRef.current];
    if (!over || !pg || !pg.W) return null;
    const tol = (10 * pg.W) / over.getBoundingClientRect().width;
    for (let i = pg.annots.length - 1; i >= 0; i--) {
      const a = pg.annots[i];
      const b = measureBbox(a);
      const m = (a.pts ? (a.width || 4) / 2 : 0) + tol;
      if (x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + b.h + m) {
        return a;
      }
    }
    return null;
  };

  const onResizeHandle = (a: Annot, x: number, y: number): boolean => {
    if (a.type === 'note') return false;
    const over = overCanvasRef.current;
    const pg = pagesRef.current[curRef.current];
    if (!over || !pg || !pg.W) return false;
    const b = measureBbox(a);
    const f = pg.W / over.getBoundingClientRect().width;
    return Math.hypot(x - (b.x + b.w + 6), y - (b.y + b.h + 6)) < 22 * f;
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!hasDoc) return;
    const [x, y] = getCanvasPoint(e);
    const t = toolRef.current;
    const P = propsRef.current;
    const over = overCanvasRef.current;

    if (t === 'select') {
      const currentSel = selRef.current;
      if (currentSel && onResizeHandle(currentSel, x, y)) {
        commit();
        dragRef.current = {
          mode: 'rs',
          b: measureBbox(currentSel),
          size: currentSel.size,
          pts: currentSel.pts ? currentSel.pts.map((p) => p.slice()) : undefined,
        };
        over?.setPointerCapture(e.pointerId);
        return;
      }
      const found = hitTest(x, y);
      selRef.current = found;
      if (found) {
        commit();
        dragRef.current = {
          mode: 'mv',
          x,
          y,
          ox: found.x || 0,
          oy: found.y || 0,
          pts: found.pts ? found.pts.map((p) => p.slice()) : undefined,
          moved: false,
        };
        over?.setPointerCapture(e.pointerId);
      }
      draw();
      setUiTick((v) => v + 1);
      return;
    }

    if (t === 'pen') {
      liveRef.current = {
        id: createEditorUid('an'),
        type: 'path',
        pts: [[x, y]],
        color: P.color,
        width: P.width,
        alpha: P.alpha,
      };
      over?.setPointerCapture(e.pointerId);
      draw();
    } else if (t === 'hl') {
      const hc = P.color === '#000000' ? '#FFD400' : P.color;
      if (P.hlm === 'free') {
        liveRef.current = {
          id: createEditorUid('an'),
          type: 'path',
          pts: [[x, y]],
          color: hc,
          width: Math.max(P.width, 14),
          alpha: Math.min(P.alpha, 0.4),
          marker: true,
        };
      } else {
        liveRef.current = {
          id: createEditorUid('an'),
          type: 'rect',
          x,
          y,
          w: 0,
          h: 0,
          sx: x,
          sy: y,
          fill: hc,
          color: null,
          width: 0,
          alpha: Math.min(P.alpha, 0.4),
          hl: true,
        };
      }
      over?.setPointerCapture(e.pointerId);
    } else if (t === 'erase') {
      liveRef.current = {
        id: createEditorUid('an'),
        type: 'rect',
        x,
        y,
        w: 0,
        h: 0,
        sx: x,
        sy: y,
        fill: '#FFFFFF',
        color: null,
        width: 0,
        alpha: 1,
        erase: true,
      };
      over?.setPointerCapture(e.pointerId);
    } else if (t === 'shape') {
      const s = P.shape;
      if (s === 'line' || s === 'arrow') {
        liveRef.current = {
          id: createEditorUid('an'),
          type: s,
          pts: [
            [x, y],
            [x, y],
          ],
          color: P.color,
          width: P.width,
          alpha: P.alpha,
        };
      } else {
        liveRef.current = {
          id: createEditorUid('an'),
          type: s,
          x,
          y,
          w: 0,
          h: 0,
          sx: x,
          sy: y,
          color: P.color,
          fill: P.fill,
          width: P.width,
          alpha: P.alpha,
        };
      }
      over?.setPointerCapture(e.pointerId);
    } else if (t === 'text') {
      openTextOrNoteModal('text', x, y, null);
    } else if (t === 'note') {
      openTextOrNoteModal('note', x, y, null);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!hasDoc) return;
    const [x, y] = getCanvasPoint(e);
    const drag = dragRef.current;
    const sel = selRef.current;
    if (drag && sel) {
      if (drag.mode === 'rs' && drag.b) {
        const b = drag.b;
        const nw = Math.max(4, x - b.x);
        const nh = Math.max(4, y - b.y);
        const sx = nw / b.w;
        const sy = nh / b.h;
        if (sel.type === 'text') {
          sel.size = Math.max(6, (drag.size || 20) * Math.max(sx, 0.1));
        } else if (sel.type === 'img') {
          const f = Math.max(sx, sy);
          sel.w = b.w * f;
          sel.h = b.h * f;
        } else if (sel.pts && drag.pts) {
          sel.pts = drag.pts.map((p) => [b.x + (p[0] - b.x) * sx, b.y + (p[1] - b.y) * sy]);
        } else {
          sel.w = nw;
          sel.h = nh;
        }
        scheduleDraw(true);
        return;
      }
      const dx = x - (drag.x || 0);
      const dy = y - (drag.y || 0);
      if (Math.abs(dx) + Math.abs(dy) > 1) drag.moved = true;
      if (sel.pts && drag.pts) {
        sel.pts = drag.pts.map((p) => [p[0] + dx, p[1] + dy]);
      } else {
        sel.x = (drag.ox || 0) + dx;
        sel.y = (drag.oy || 0) + dy;
      }
      scheduleDraw(true);
      return;
    }

    const live = liveRef.current;
    if (!live) return;
    if (live.type === 'path' && live.pts) {
      live.pts.push([x, y]);
    } else if (live.pts) {
      live.pts[1] = [x, y];
    } else {
      const sx = live.sx || 0;
      const sy = live.sy || 0;
      live.x = Math.min(sx, x);
      live.y = Math.min(sy, y);
      live.w = Math.abs(x - sx);
      live.h = Math.abs(y - sy);
    }
    scheduleDraw(true);
  };

  const endCanvasDrag = () => {
    if (rafDrawRef.current) {
      window.cancelAnimationFrame(rafDrawRef.current);
      rafDrawRef.current = 0;
    }
    const drag = dragRef.current;
    if (drag) {
      if (drag.mode === 'mv' && !drag.moved && histRef.current.length) {
        histRef.current.pop();
        updHistButtons();
      }
      dragRef.current = null;
      draw(false);
      return;
    }
    const live = liveRef.current;
    if (live) {
      const ok =
        live.type === 'path' ||
        (live.pts
          ? Math.hypot(live.pts[1][0] - live.pts[0][0], live.pts[1][1] - live.pts[0][1]) > 4
          : (live.w || 0) > 3 && (live.h || 0) > 3);
      if (ok) {
        commit();
        delete live.sx;
        delete live.sy;
        pagesRef.current[curRef.current].annots.push(live);
      }
      liveRef.current = null;
      draw(false);
    }
  };

  useEffect(() => {
    if (!signModalOpen) return;
    const cv = sigCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = signInk;
    sigStateRef.current = {
      drawing: false,
      hasInk: false,
      bounds: { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 },
    };
  }, [signModalOpen, signInk]);

  const clearSignature = () => {
    const cv = sigCanvasRef.current;
    if (!cv) return;
    cv.getContext('2d')?.clearRect(0, 0, cv.width, cv.height);
    sigStateRef.current = {
      drawing: false,
      hasInk: false,
      bounds: { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 },
    };
  };

  const addSignature = () => {
    const cv = sigCanvasRef.current;
    const st = sigStateRef.current;
    if (!cv || !st.hasInk) {
      setSignModalOpen(false);
      selectTool('select');
      return;
    }
    const b = st.bounds;
    const pad = 10;
    const t = document.createElement('canvas');
    const tW = Math.max(10, Math.round(b.x2 - b.x1 + pad * 2));
    const tH = Math.max(10, Math.round(b.y2 - b.y1 + pad * 2));
    t.width = tW;
    t.height = tH;
    let dataUrl = '';
    try {
      const tctx = t.getContext('2d');
      tctx?.drawImage(cv, b.x1 - pad, b.y1 - pad, tW, tH, 0, 0, tW, tH);
      dataUrl = t.toDataURL('image/png');
    } finally {
      t.width = 0;
      t.height = 0;
    }
    setSignModalOpen(false);

    const img = new Image();
    img.onload = () => {
      if (!mountedRef.current || !pagesRef.current.length) return;
      commit();
      const pg = pagesRef.current[curRef.current];
      const w = 180;
      const h = (w * tH) / tW;
      const annot: Annot = {
        id: createEditorUid('an'),
        type: 'img',
        el: img,
        src: dataUrl,
        x: ((pg.W || A4_SIZE[0]) - w) / 2,
        y: ((pg.H || A4_SIZE[1]) - h) / 2,
        w,
        h,
      };
      pg.annots.push(annot);
      toolRef.current = 'select';
      setActiveTool('select');
      selRef.current = annot;
      draw();
      setUiTick((v) => v + 1);
    };
    img.src = dataUrl;
  };

  const handleImagePick = (file: File | undefined) => {
    if (!file) {
      selectTool('select');
      return;
    }
    const objUrl = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => {
      URL.revokeObjectURL(objUrl);
      if (!mountedRef.current) return;
      const cv = document.createElement('canvas');
      const m = Math.min(1, 1600 / Math.max(el.naturalWidth, el.naturalHeight));
      const cW = Math.max(1, Math.round(el.naturalWidth * m));
      const cH = Math.max(1, Math.round(el.naturalHeight * m));
      cv.width = cW;
      cv.height = cH;
      let pngUrl = '';
      try {
        cv.getContext('2d')?.drawImage(el, 0, 0, cW, cH);
        pngUrl = cv.toDataURL('image/png');
      } finally {
        cv.width = 0;
        cv.height = 0;
        el.src = '';
      }
      const el2 = new Image();
      el2.onload = () => {
        if (!mountedRef.current || !pagesRef.current.length) return;
        commit();
        const pg = pagesRef.current[curRef.current];
        const pw = pg.W || A4_SIZE[0];
        const ph = pg.H || A4_SIZE[1];
        const w = Math.min(pw * 0.6, 300);
        const h = (w * cH) / cW;
        const annot: Annot = {
          id: createEditorUid('an'),
          type: 'img',
          el: el2,
          src: pngUrl,
          x: (pw - w) / 2,
          y: (ph - h) / 2,
          w,
          h,
        };
        pg.annots.push(annot);
        toolRef.current = 'select';
        setActiveTool('select');
        selRef.current = annot;
        draw();
        setUiTick((v) => v + 1);
      };
      el2.src = pngUrl;
    };
    el.onerror = () => {
      URL.revokeObjectURL(objUrl);
      if (mountedRef.current) {
        showToast('تعذرت قراءة الصورة المحددة');
        selectTool('select');
      }
    };
    el.src = objUrl;
  };

  useEffect(() => {
    if (!pickerModal.open) return;
    const cc = pickerCanvasRef.current;
    if (!cc) return;
    const g = cc.getContext('2d');
    if (!g) return;
    const w = cc.width;
    const hh = cc.height;
    g.fillStyle = `hsl(${pickerModal.h}, 100%, 50%)`;
    g.fillRect(0, 0, w, hh);
    const a = g.createLinearGradient(0, 0, w, 0);
    a.addColorStop(0, '#fff');
    a.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = a;
    g.fillRect(0, 0, w, hh);
    const b = g.createLinearGradient(0, 0, 0, hh);
    b.addColorStop(0, 'rgba(0,0,0,0)');
    b.addColorStop(1, '#000');
    g.fillStyle = b;
    g.fillRect(0, 0, w, hh);
  }, [pickerModal.open, pickerModal.h]);

  const openColorPicker = (initColor: string, onDone: (hex: string) => void) => {
    const rgb = hexToRgb(initColor) || [0, 0, 0];
    const [h, s, v] = rgbToHsv(...rgb);
    setPickerModal({ open: true, h, s, v, hex: rgbToHex(...rgb), onDone });
  };

  const rememberRecentColor = (hex: string) => {
    if (!PRESET_COLORS.includes(hex.toUpperCase()) && !recentColors.includes(hex)) {
      const next = [hex, ...recentColors].slice(0, 8);
      setRecentColors(next);
      try {
        localStorage.setItem('crovoRecent', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
    }
  };

  const renderRasterOverlayForExport = useCallback(
    async (
      pg: PageState,
      rasterAnnots: Annot[],
      dims: { W: number; H: number; totalRotation: number }
    ): Promise<Uint8Array | null> => {
      const S = Math.min(3, 3600 / Math.max(dims.W, dims.H));
      const cv = document.createElement('canvas');
      const un = document.createElement('canvas');
      try {
        cv.width = Math.max(1, Math.round(dims.W * S));
        cv.height = Math.max(1, Math.round(dims.H * S));
        const c = cv.getContext('2d');
        if (c) {
          let noteIdx = 0;
          rasterAnnots.forEach((a) => {
            if (a.type === 'note') noteIdx += 1;
            paintAnnot(c, a, S, false, a.type === 'note' ? noteIdx : undefined);
          });
        }
        const rot = dims.totalRotation % 360;
        const sw = rot % 180 ? cv.height : cv.width;
        const sh = rot % 180 ? cv.width : cv.height;
        un.width = sw;
        un.height = sh;
        const u = un.getContext('2d');
        if (u) {
          u.translate(sw / 2, sh / 2);
          u.rotate((-rot * Math.PI) / 180);
          u.drawImage(cv, -cv.width / 2, -cv.height / 2);
        }
        return dataUrlToBytes(un.toDataURL('image/png'));
      } finally {
        cv.width = 0;
        cv.height = 0;
        un.width = 0;
        un.height = 0;
      }
    },
    [paintAnnot]
  );

  const resolvePageDimsForExport = useCallback(async (pg: PageState) => {
    if (pg.blank) return { W: pg.W || A4_SIZE[0], H: pg.H || A4_SIZE[1], totalRotation: 0 };
    const doc = sourceDocsRef.current.get(pg.sourceId);
    if (doc) {
      const p = await doc.getPage(pg.src);
      const totalRot = (pg.inh + pg.extra) % 360;
      const v = p.getViewport({ scale: 1, rotation: totalRot });
      pg.W = v.width;
      pg.H = v.height;
      p.cleanup?.();
      return { W: v.width, H: v.height, totalRotation: totalRot };
    }
    return { W: pg.W || A4_SIZE[0], H: pg.H || A4_SIZE[1], totalRotation: (pg.inh + pg.extra) % 360 };
  }, []);

  const runExportPages = async (pagesToExport: PageState[], outputNameBase: string) => {
    if (isSaving || pagesToExport.length === 0) return;
    setIsSaving(true);
    setSaveProgress(10);
    setExportError(null);
    try {
      const PDFLib = await loadPdfLib();
      if (!mountedRef.current) return;
      const outBytes = await buildHybridExportPdf({
        PDFLib,
        sources: sourcesBytesRef.current,
        pages: pagesToExport,
        resolvePageDimensions: resolvePageDimsForExport,
        renderRasterOverlay: renderRasterOverlayForExport,
        onProgress: (cur, tot) => {
          if (mountedRef.current) {
            setSaveProgress(Math.round(15 + (cur / Math.max(1, tot)) * 80));
          }
        },
        isCancelled: () => !mountedRef.current,
      });
      if (!mountedRef.current) return;
      setSaveProgress(100);
      const blob = new Blob([outBytes.slice().buffer], { type: 'application/pdf' });
      if (outUrlRef.current) URL.revokeObjectURL(outUrlRef.current);
      const url = URL.createObjectURL(blob);
      outUrlRef.current = url;
      const safeName = (outputNameBase.trim() || `${fname}-edited`).replace(/\.pdf$/i, '') + '.pdf';
      setExportModalOpen(false);
      setSaveResult({
        url,
        info: `${pagesToExport.length} صفحة · ${formatBytesAr(blob.size)}`,
        filename: safeName,
      });
    } catch (err) {
      if (mountedRef.current) {
        const msg = err instanceof Error ? err.message : 'حدث خطأ أثناء تصدير مستند PDF.';
        setExportError(msg);
        showToast(msg);
      }
    } finally {
      if (mountedRef.current) {
        setIsSaving(false);
        setSaveProgress(0);
      }
    }
  };

  const handleConfirmExport = () => {
    setExportError(null);
    let targetPages = pagesRef.current;
    if (exportScope === 'custom') {
      try {
        targetPages = filterPagesByRange(pagesRef.current, exportRangeSpec);
      } catch (err) {
        setExportError(err instanceof Error ? err.message : 'نطاق الصفحات غير صحيح.');
        return;
      }
    }
    void runExportPages(targetPages, exportName);
  };

  const handleExtractSelectedPages = () => {
    const selected = pagesRef.current.filter((p) => selectedPageIds.has(p.id));
    if (selected.length === 0) return;
    void runExportPages(selected, `${fname}-extracted`);
  };

  const handlePageAction = async (action: 'rot' | 'dup' | 'mvUp' | 'mvDown' | 'blank' | 'del', targetIndex?: number) => {
    const list = pagesRef.current;
    const idx = targetIndex ?? curRef.current;
    const pg = list[idx];
    if (!pg) return;

    if (action === 'rot') {
      if (pg.annots.length > 0) {
        showToast('لتفادي انزياح التعليقات، دوّر الصفحة قبل إضافة عناصر عليها');
        return;
      }
      commit();
      pg.extra = (pg.extra + 90) % 360;
      pg.W = undefined;
      pg.H = undefined;
    } else if (action === 'dup') {
      commit();
      list.splice(idx + 1, 0, {
        ...pg,
        id: createEditorUid('pg'),
        annots: pg.annots.map((a) => ({ ...cloneAnnot(a), id: createEditorUid('an') })),
      });
      curRef.current = idx + 1;
    } else if (action === 'mvUp') {
      if (idx < 1) return;
      commit();
      [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
      if (curRef.current === idx) curRef.current = idx - 1;
      else if (curRef.current === idx - 1) curRef.current = idx;
    } else if (action === 'mvDown') {
      if (idx > list.length - 2) return;
      commit();
      [list[idx + 1], list[idx]] = [list[idx], list[idx + 1]];
      if (curRef.current === idx) curRef.current = idx + 1;
      else if (curRef.current === idx + 1) curRef.current = idx;
    } else if (action === 'blank') {
      commit();
      list.splice(idx + 1, 0, {
        id: createEditorUid('pg'),
        sourceId: 'blank',
        src: 1,
        blank: true,
        W: A4_SIZE[0],
        H: A4_SIZE[1],
        inh: 0,
        extra: 0,
        annots: [],
      });
      curRef.current = idx + 1;
    } else if (action === 'del') {
      if (list.length < 2) {
        showToast('لا يمكن حذف الصفحة الوحيدة');
        return;
      }
      commit();
      list.splice(idx, 1);
      curRef.current = Math.min(curRef.current, list.length - 1);
    }

    selRef.current = null;
    await showPage();
    void buildPageThumbnails();
  };

  const handleReorderDrop = async (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    const list = pagesRef.current;
    if (fromIdx >= list.length || toIdx >= list.length) return;
    commit();
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    if (curRef.current === fromIdx) curRef.current = toIdx;
    selRef.current = null;
    setDraggedPageIdx(null);
    await showPage();
    void buildPageThumbnails();
  };

  const handleBatchRotate = async () => {
    if (selectedPageIds.size === 0) return;
    const list = pagesRef.current;
    const targets = list.filter((p) => selectedPageIds.has(p.id));
    const skipped = targets.filter((p) => p.annots.length > 0).length;
    if (skipped === targets.length) {
      showToast('دوّر الصفحات قبل إضافة عناصر عليها');
      return;
    }
    commit();
    for (const p of targets) {
      if (p.annots.length === 0) {
        p.extra = (p.extra + 90) % 360;
        p.W = undefined;
        p.H = undefined;
      }
    }
    if (skipped > 0) showToast(`تم تدوير الصفحات بدون عناصر (${skipped} صفحة لم تُدوّر)`);
    selRef.current = null;
    await showPage();
    void buildPageThumbnails();
  };

  const handleBatchDeleteConfirmed = async () => {
    setBatchDeleteConfirmOpen(false);
    const list = pagesRef.current;
    const remaining = list.filter((p) => !selectedPageIds.has(p.id));
    if (remaining.length === 0) {
      showToast('يجب الإبقاء على صفحة واحدة على الأقل في المستند');
      return;
    }
    commit();
    pagesRef.current = remaining;
    curRef.current = Math.min(curRef.current, remaining.length - 1);
    setSelectedPageIds(new Set());
    selRef.current = null;
    await showPage();
    void buildPageThumbnails();
  };

  const togglePageSelection = (pageId: string) => {
    setSelectedPageIds((prev) => {
      const next = new Set(prev);
      if (next.has(pageId)) next.delete(pageId);
      else next.add(pageId);
      return next;
    });
  };

  // Search computation from cached page text
  const searchResults = useMemo(() => {
    void searchTextsVersion;
    const texts = pagesRef.current.map((pg) =>
      pg.blank ? '' : pageTextCacheRef.current.get(`${pg.sourceId}:${pg.src}`) || ''
    );
    return searchCachedPages(texts, searchQuery);
  }, [searchQuery, searchTextsVersion, pageCount]);

  useEffect(() => {
    setActiveHitCursor(0);
  }, [searchQuery]);

  const jumpToSearchHit = (cursor: number) => {
    if (searchResults.hits.length === 0) return;
    const wrapped = (cursor + searchResults.hits.length) % searchResults.hits.length;
    setActiveHitCursor(wrapped);
    const hit = searchResults.hits[wrapped];
    curRef.current = hit.pageIndex;
    selRef.current = null;
    void showPage();
  };

  // All sticky notes across pages
  const allNotes = useMemo(() => {
    const out: Array<{ pageIndex: number; annot: Annot; indexInPage: number }> = [];
    pagesRef.current.forEach((pg, pageIndex) => {
      let n = 0;
      pg.annots.forEach((annot) => {
        if (annot.type === 'note') {
          n += 1;
          out.push({ pageIndex, annot, indexInPage: n });
        }
      });
    });
    return out;
  }, [pageCount, curPage, activeTool, canUndo]);

  const estimatedBytes = useMemo(() => {
    if (!hasDoc) return 0;
    let target = pagesRef.current;
    if (exportScope === 'custom') {
      try {
        target = filterPagesByRange(pagesRef.current, exportRangeSpec);
      } catch {
        target = pagesRef.current;
      }
    }
    return estimateEditedPdfBytes(sourceSizesRef.current, target, sourcePageCountsRef.current);
  }, [hasDoc, exportModalOpen, exportScope, exportRangeSpec, pageCount, canUndo]);

  const sel = selRef.current;
  const P = propsRef.current;
  const activeKind = sel
    ? sel.hl
      ? 'hl'
      : sel.erase
      ? 'erase'
      : sel.type
    : activeTool === 'text'
    ? 'text'
    : activeTool === 'note'
    ? 'note'
    : activeTool === 'pen'
    ? 'path'
    : activeTool === 'hl'
    ? 'hl'
    : activeTool === 'shape'
    ? P.shape
    : activeTool === 'erase'
    ? 'erase'
    : '';
  const isTextProp = activeKind === 'text';
  const isLineProp = activeKind === 'line' || activeKind === 'arrow';
  const isShapeProp = activeKind === 'rect' || activeKind === 'ell' || isLineProp;
  const isHlProp = activeKind === 'hl';
  const showPropsPanel = sel
    ? !(sel.type === 'img' || sel.erase)
    : ['text', 'note', 'pen', 'hl', 'shape'].includes(activeTool);

  const currentColor = sel
    ? sel.hl
      ? sel.fill || '#FFD400'
      : sel.color || '#000000'
    : activeTool === 'hl' && P.color === '#000000'
    ? '#FFD400'
    : activeTool === 'note' && P.color === '#000000'
    ? '#F59E0B'
    : P.color;

  const currentSizeVal = sel
    ? isTextProp
      ? sel.size || 22
      : sel.width || 4
    : isTextProp
    ? P.textSize
    : P.width;

  const currentAlphaPct = Math.round((sel ? (sel.alpha == null ? 1 : sel.alpha) : P.alpha) * 100);
  const currentFont = sel && sel.type === 'text' ? sel.font || 'Cairo' : P.font;
  const currentBold = Boolean(sel && sel.type === 'text' ? sel.bold : P.bold);
  const allSwatches = Array.from(new Set([...PRESET_COLORS, ...recentColors]));

  const handleZoomTo = (nextZoom: number, nextFit: FitMode = 'custom') => {
    fitModeRef.current = nextFit;
    setFitMode(nextFit);
    zoomRef.current = Math.max(0.45, Math.min(4, nextZoom));
    setZoomPct(Math.round(zoomRef.current * 100));
    void showPage();
  };

  const renderPropertiesControls = () => (
    <div className="space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[11px] font-black font-ios text-slate-500 min-w-[44px]">اللون</span>
        <div dir="ltr" className="flex items-center gap-1.5 flex-wrap flex-1">
          {allSwatches.map((c) => {
            const isOn = currentColor.toLowerCase() === c.toLowerCase();
            return (
              <button
                key={`c-${c}`}
                type="button"
                aria-label={`لون ${c}`}
                onClick={() => {
                  if (selRef.current) {
                    commit0();
                    if (selRef.current.hl) selRef.current.fill = c;
                    else selRef.current.color = c;
                    draw();
                  } else {
                    propsRef.current.color = c;
                  }
                  setUiTick((v) => v + 1);
                }}
                style={{ background: c }}
                className={`w-7 h-7 rounded-full border border-slate-300 cursor-pointer ${
                  isOn ? 'ring-2 ring-indigo-600 ring-offset-1' : ''
                }`}
              />
            );
          })}
          <button
            type="button"
            title="لون مخصص"
            aria-label="اختيار لون مخصص"
            onClick={() =>
              openColorPicker(currentColor, (c) => {
                rememberRecentColor(c);
                if (selRef.current) {
                  commit0();
                  if (selRef.current.hl) selRef.current.fill = c;
                  else selRef.current.color = c;
                  draw();
                } else {
                  propsRef.current.color = c;
                }
                setUiTick((v) => v + 1);
              })
            }
            className="w-7 h-7 rounded-full border border-slate-300 bg-gradient-to-tr from-rose-500 via-amber-400 to-indigo-600 flex items-center justify-center cursor-pointer"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-white" />
          </button>
        </div>
      </div>

      {isShapeProp && !isLineProp && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-black font-ios text-slate-500 min-w-[44px]">التعبئة</span>
          <div dir="ltr" className="flex items-center gap-1.5 flex-wrap flex-1">
            <button
              type="button"
              title="بدون تعبئة"
              aria-label="بدون تعبئة"
              onClick={() => {
                if (selRef.current) {
                  commit0();
                  selRef.current.fill = null;
                  draw();
                } else {
                  propsRef.current.fill = null;
                }
                setUiTick((v) => v + 1);
              }}
              className={`w-7 h-7 rounded-full bg-white border border-slate-400 relative overflow-hidden cursor-pointer ${
                (selRef.current ? selRef.current.fill : P.fill) === null
                  ? 'ring-2 ring-indigo-600 ring-offset-1'
                  : ''
              }`}
            >
              <span className="absolute inset-0 m-auto w-full h-0.5 bg-rose-600 rotate-45" />
            </button>
            {allSwatches.map((c) => {
              const activeFill = selRef.current ? selRef.current.fill : P.fill;
              const isOn = activeFill && activeFill.toLowerCase() === c.toLowerCase();
              return (
                <button
                  key={`f-${c}`}
                  type="button"
                  aria-label={`تعبئة ${c}`}
                  onClick={() => {
                    if (selRef.current) {
                      commit0();
                      selRef.current.fill = c;
                      draw();
                    } else {
                      propsRef.current.fill = c;
                    }
                    setUiTick((v) => v + 1);
                  }}
                  style={{ background: c }}
                  className={`w-7 h-7 rounded-full border border-slate-300 cursor-pointer ${
                    isOn ? 'ring-2 ring-indigo-600 ring-offset-1' : ''
                  }`}
                />
              );
            })}
          </div>
        </div>
      )}

      {activeKind !== 'note' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {!(isHlProp && sel) && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black font-ios text-slate-500 min-w-[44px]">
                {isTextProp ? 'الحجم' : 'السمك'}
              </span>
              <input
                dir="ltr"
                type="range"
                min={isTextProp ? 8 : 1}
                max={isTextProp ? 120 : isHlProp ? 60 : 40}
                value={Math.round(currentSizeVal)}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (selRef.current) {
                    commit0();
                    if (selRef.current.type === 'text') selRef.current.size = v;
                    else selRef.current.width = v;
                    draw();
                  } else if (activeTool === 'text') {
                    propsRef.current.textSize = v;
                  } else {
                    propsRef.current.width = v;
                  }
                  setUiTick((x) => x + 1);
                }}
                className="flex-1 min-w-0 accent-indigo-600"
              />
              <span className="text-xs font-black font-mono text-slate-700 w-8 text-center">
                {Math.round(currentSizeVal)}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-black font-ios text-slate-500 min-w-[44px]">
              الشفافية
            </span>
            <input
              dir="ltr"
              type="range"
              min={10}
              max={100}
              value={currentAlphaPct}
              onChange={(e) => {
                const pct = Number(e.target.value);
                if (selRef.current) {
                  commit0();
                  selRef.current.alpha = pct / 100;
                  draw();
                } else {
                  propsRef.current.alpha = pct / 100;
                }
                setUiTick((x) => x + 1);
              }}
              className="flex-1 min-w-0 accent-indigo-600"
            />
            <span className="text-xs font-black font-mono text-slate-700 w-10 text-center">
              {currentAlphaPct}%
            </span>
          </div>
        </div>
      )}

      {isTextProp && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-black font-ios text-slate-500 min-w-[44px]">الخط</span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'Cairo', label: 'Cairo' },
                { id: 'Georgia,serif', label: 'Serif' },
                { id: 'ui-monospace,Menlo,monospace', label: 'Mono' },
              ] as Array<{ id: FontChoice; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  if (selRef.current && selRef.current.type === 'text') {
                    commit0();
                    selRef.current.font = f.id;
                    draw();
                  } else {
                    propsRef.current.font = f.id;
                  }
                  setUiTick((v) => v + 1);
                }}
                className={`min-h-[36px] px-3 rounded-full text-xs font-bold cursor-pointer ${
                  currentFont === f.id ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-600'
                }`}
              >
                {f.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                if (selRef.current && selRef.current.type === 'text') {
                  commit0();
                  selRef.current.bold = selRef.current.bold ? 0 : 1;
                  draw();
                } else {
                  propsRef.current.bold = propsRef.current.bold ? 0 : 1;
                }
                setUiTick((v) => v + 1);
              }}
              className={`min-h-[36px] px-3 rounded-full text-xs font-black cursor-pointer ${
                currentBold ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-600'
              }`}
            >
              B
            </button>
          </div>
        </div>
      )}

      {activeTool === 'shape' && !sel && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-black font-ios text-slate-500 min-w-[44px]">الشكل</span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'rect', label: 'مستطيل' },
                { id: 'ell', label: 'دائرة' },
                { id: 'line', label: 'خط' },
                { id: 'arrow', label: 'سهم' },
              ] as Array<{ id: ShapeKind; label: string }>
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  propsRef.current.shape = s.id;
                  setUiTick((v) => v + 1);
                }}
                className={`min-h-[36px] px-3 rounded-full text-xs font-bold font-ios cursor-pointer ${
                  P.shape === s.id ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-600'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {activeTool === 'hl' && !sel && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-black font-ios text-slate-500 min-w-[44px]">النمط</span>
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'rect', label: 'مستطيل' },
                { id: 'free', label: 'ماركر حر' },
              ] as Array<{ id: HlMode; label: string }>
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  propsRef.current.hlm = m.id;
                  setUiTick((v) => v + 1);
                }}
                className={`min-h-[36px] px-3 rounded-full text-xs font-bold font-ios cursor-pointer ${
                  P.hlm === m.id ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-600'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderSidebarPanelContent = (isMobileSheet = false) => (
    <div className="flex flex-col h-full gap-3">
      {/* Sidebar Tabs */}
      <div className="grid grid-cols-3 gap-1.5 shrink-0">
        {(
          [
            ['pages', `الصفحات (${pageCount})`],
            ['search', 'البحث'],
            ['notes', `ملاحظات (${allNotes.length})`],
          ] as Array<[SidebarTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSidebarTab(id)}
            className={`min-h-[40px] px-2 rounded-xl text-[11px] font-black font-ios cursor-pointer truncate ${
              sidebarTab === id ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-600'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: Pages Management */}
      {sidebarTab === 'pages' && (
        <>
          <div className="grid grid-cols-2 gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void handlePageAction('rot')}
              className="min-h-[38px] rounded-xl clay-btn text-[11px] font-bold font-ios inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>تدوير</span>
            </button>
            <button
              type="button"
              onClick={() => void handlePageAction('dup')}
              className="min-h-[38px] rounded-xl clay-btn text-[11px] font-bold font-ios inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>نسخ</span>
            </button>
            <button
              type="button"
              onClick={() => void handlePageAction('blank')}
              className="min-h-[38px] rounded-xl clay-btn text-[11px] font-bold font-ios inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>صفحة فاضية</span>
            </button>
            <button
              type="button"
              onClick={() => mergePdfInputRef.current?.click()}
              className="min-h-[38px] rounded-xl clay-purple-soft text-[11px] font-black font-ios inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>دمج PDF</span>
            </button>
          </div>

          {/* Selection & Batch Actions */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 px-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (selectedPageIds.size === pagesRef.current.length) {
                  setSelectedPageIds(new Set());
                } else {
                  setSelectedPageIds(new Set(pagesRef.current.map((p) => p.id)));
                }
              }}
              className="text-[11px] font-bold font-ios text-indigo-700 inline-flex items-center gap-1 cursor-pointer min-h-[32px]"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>{selectedPageIds.size === pagesRef.current.length ? 'إلغاء التحديد' : 'تحديد الكل'}</span>
            </button>
            {selectedPageIds.size > 0 && (
              <span className="text-[11px] font-black font-ios text-slate-600">
                محدد: {selectedPageIds.size}
              </span>
            )}
          </div>

          {selectedPageIds.size > 0 && (
            <div className="grid grid-cols-3 gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleBatchRotate()}
                className="min-h-[36px] rounded-xl clay-btn text-[10px] font-black font-ios text-slate-700 inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" />
                <span>تدوير المحدد</span>
              </button>
              <button
                type="button"
                onClick={handleExtractSelectedPages}
                className="min-h-[36px] rounded-xl clay-apple-blue text-[10px] font-black font-ios text-white inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Scissors className="w-3 h-3" />
                <span>استخراج PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setBatchDeleteConfirmOpen(true)}
                className="min-h-[36px] rounded-xl clay-btn text-[10px] font-black font-ios text-rose-600 inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>حذف المحدد</span>
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 min-h-0">
            {loadingThumbs && pageThumbs.length === 0 ? (
              <div className="text-center py-8 text-xs font-bold font-ios text-slate-500">
                جاري تجهيز مصغرات الصفحات...
              </div>
            ) : (
              pagesRef.current.map((pgItem, idx) => {
                const isSelected = selectedPageIds.has(pgItem.id);
                const srcUrl = pageThumbs[idx] || '';
                const noteCnt = pgItem.annots.filter((a) => a.type === 'note').length;
                return (
                  <div
                    key={pgItem.id}
                    draggable
                    onDragStart={() => setDraggedPageIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedPageIdx !== null) void handleReorderDrop(draggedPageIdx, idx);
                    }}
                    className={`clay-card p-2 rounded-xl transition flex items-center gap-2 ${
                      idx === curPage ? 'ring-2 ring-indigo-600 bg-white' : ''
                    } ${draggedPageIdx === idx ? 'opacity-50' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => togglePageSelection(pgItem.id)}
                      aria-label={`تحديد صفحة ${idx + 1}`}
                      className="w-8 h-8 rounded-lg clay-btn flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-indigo-600" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        curRef.current = idx;
                        selRef.current = null;
                        void showPage();
                        if (isMobileSheet) setMobileDrawerOpen(false);
                      }}
                      className="flex-1 min-w-0 flex items-center gap-2 text-right cursor-pointer"
                    >
                      {srcUrl ? (
                        <img
                          src={srcUrl}
                          alt={`صفحة ${idx + 1}`}
                          className="w-12 h-16 object-cover rounded-lg bg-white border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-16 rounded-lg bg-white border border-slate-200 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-black font-ios text-slate-900">
                          صفحة {idx + 1}
                        </div>
                        <div className="text-[10px] font-ios text-slate-500">
                          {pgItem.blank ? 'صفحة A4 مضافة' : `${pgItem.annots.length} عنصر`}
                          {noteCnt > 0 ? ` · ${noteCnt} ملاحظة` : ''}
                        </div>
                      </div>
                    </button>

                    <div className="flex flex-col gap-1 shrink-0">
                       <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => void handlePageAction('mvUp', idx)}
                        aria-label={`تحريك صفحة ${idx + 1} للأعلى`}
                        className="min-w-[36px] min-h-[36px] w-9 h-9 rounded-xl clay-btn flex items-center justify-center disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx >= pageCount - 1}
                        onClick={() => void handlePageAction('mvDown', idx)}
                        aria-label={`تحريك صفحة ${idx + 1} للأسفل`}
                        className="min-w-[36px] min-h-[36px] w-9 h-9 rounded-xl clay-btn flex items-center justify-center disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {/* Tab 2: Document Search */}
      {sidebarTab === 'search' && (
        <div className="flex flex-col flex-1 min-h-0 space-y-3">
          {isScannedDoc && (
            <ToolAlert tone="warning">
              يبدو أن هذا المستند مصور (Scan بدون طبقة نصية). البحث وتحديد النص لا يعملان بدون OCR.
            </ToolAlert>
          )}
          <div className="flex items-center gap-1.5">
            <div className="flex-1 min-w-0 clay-inset rounded-xl px-3 min-h-[42px] flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث داخل المستند..."
                className="w-full min-w-0 bg-transparent text-xs sm:text-sm font-ios text-slate-900 outline-none"
              />
            </div>
          </div>

          {searchQuery.trim() && (
            <div className="flex items-center justify-between gap-2 text-xs font-bold font-ios">
              <span className="text-slate-600">
                {searchResults.hits.length > 0
                  ? `${searchResults.totalMatches} نتيجة في ${searchResults.hits.length} صفحة`
                  : 'لا توجد نتائج مطابقة'}
              </span>
              {searchResults.hits.length > 0 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => jumpToSearchHit(activeHitCursor - 1)}
                    aria-label="النتيجة السابقة"
                    className="w-8 h-8 rounded-lg clay-btn flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <span className="font-mono text-[11px] text-indigo-700 px-1">
                    {activeHitCursor + 1}/{searchResults.hits.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => jumpToSearchHit(activeHitCursor + 1)}
                    aria-label="النتيجة التالية"
                    className="w-8 h-8 rounded-lg clay-btn flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
            {searchResults.hits.map((hit, idx) => (
              <button
                key={`${hit.pageIndex}-${idx}`}
                type="button"
                onClick={() => {
                  jumpToSearchHit(idx);
                  if (isMobileSheet) setMobileDrawerOpen(false);
                }}
                className={`w-full clay-card p-2.5 rounded-xl text-right space-y-1 cursor-pointer ${
                  idx === activeHitCursor ? 'ring-2 ring-indigo-500 bg-white' : ''
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-black font-ios text-indigo-700">
                  <span>صفحة {hit.pageIndex + 1}</span>
                  <span>{hit.count} تطابق</span>
                </div>
                <p className="text-[11px] font-ios text-slate-600 line-clamp-2 leading-relaxed">
                  {hit.snippet}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Sticky Notes List */}
      {sidebarTab === 'notes' && (
        <div className="flex flex-col flex-1 min-h-0 space-y-2.5">
          <p className="text-[11px] font-ios text-slate-500">
            اختر أداة «ملاحظة» ثم انقر في أي موضع بالصفحة لإضافة تعليق.
          </p>
          <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
            {allNotes.length === 0 ? (
              <div className="clay-inset p-5 rounded-2xl text-center text-xs font-bold font-ios text-slate-500">
                لا توجد ملاحظات بعد في هذا المستند.
              </div>
            ) : (
              allNotes.map((item) => (
                <div
                  key={item.annot.id}
                  className="clay-card p-2.5 rounded-xl space-y-1.5 text-right"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        curRef.current = item.pageIndex;
                        selRef.current = item.annot;
                        toolRef.current = 'select';
                        setActiveTool('select');
                        void showPage();
                        if (isMobileSheet) setMobileDrawerOpen(false);
                      }}
                      className="text-xs font-black font-ios text-indigo-700 flex items-center gap-1.5 cursor-pointer"
                    >
                      <span
                        className="w-5 h-5 rounded-full text-white text-[10px] flex items-center justify-center shrink-0"
                        style={{ backgroundColor: item.annot.color || '#F59E0B' }}
                      >
                        {item.indexInPage}
                      </span>
                      <span>
                        {item.annot.title || `ملاحظة — صفحة ${item.pageIndex + 1}`}
                      </span>
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          curRef.current = item.pageIndex;
                          openTextOrNoteModal('note', item.annot.x || 80, item.annot.y || 80, item.annot);
                        }}
                        aria-label="تعديل الملاحظة"
                        className="min-w-[36px] min-h-[36px] w-9 h-9 rounded-xl clay-btn flex items-center justify-center text-slate-600 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          commit();
                          const pg = pagesRef.current[item.pageIndex];
                          if (pg) {
                            pg.annots = pg.annots.filter((a) => a !== item.annot);
                            if (selRef.current === item.annot) selRef.current = null;
                            draw();
                            setUiTick((v) => v + 1);
                          }
                        }}
                        aria-label="حذف الملاحظة"
                        className="min-w-[36px] min-h-[36px] w-9 h-9 rounded-xl clay-btn flex items-center justify-center text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs font-ios text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {item.annot.text}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="clay-card p-2.5 sm:p-4 space-y-3 relative bg-[#EEF2F7]">
      <input
        ref={imgInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          handleImagePick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={mergePdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        onChange={(e) => {
          void handleImportMergePdf(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {toastMsg && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-black font-ios shadow-lg max-w-[90vw] text-center"
        >
          {toastMsg}
        </div>
      )}

      {!hasDoc ? (
        embeddedMode && (loadingMsg || openError) ? (
          <div className="py-12 px-4 max-w-lg mx-auto text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl clay-apple-blue text-white flex items-center justify-center mx-auto shadow-md">
              <PenLine className="w-6 h-6" />
            </div>
            <h2 className="text-base sm:text-lg font-black font-ios text-slate-900">
              {initialPdfName || 'محرر PDF المباشر'}
            </h2>
            {loadingMsg && (
              <p className="text-xs sm:text-sm font-bold font-ios text-indigo-700 animate-pulse">
                {loadingMsg}
              </p>
            )}
            {openError && <ToolAlert tone="error">{openError}</ToolAlert>}
            {onCloseEditor && (
              <button
                type="button"
                onClick={onCloseEditor}
                className="min-h-[42px] px-5 rounded-full clay-btn text-xs font-bold font-ios text-slate-700 cursor-pointer"
              >
                العودة للمعاينة
              </button>
            )}
          </div>
        ) : (
        <div className="py-8 sm:py-12 px-2 max-w-xl mx-auto text-center space-y-5">
          <div className="w-16 h-16 rounded-3xl clay-apple-blue text-white flex items-center justify-center mx-auto shadow-md">
            <Upload className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg sm:text-xl font-black font-decorative text-slate-900">
              محرر مستندات PDF الاحترافي
            </h2>
            <p className="text-xs sm:text-sm font-ios text-slate-600 leading-relaxed">
              تعديل وترتيب ودمج الصفحات، إضافة النصوص والملاحظات والتظليل والتوقيع اليدوي وتحديد ونسخ النص مع الحفاظ على جودة PDF النصية محليًا 100%.
            </p>
          </div>

          <ToolDropzone
            accept="application/pdf,.pdf"
            title="اختر ملف PDF للتحرير أو اسحبه وأفلته هنا"
            subtitle="يدعم جميع الملفات · يمكنك أيضًا استيراد صفحات إضافية ودمجها لاحقًا"
            icon={<Upload className="w-5 h-5 text-indigo-700" />}
            onFiles={(files) => {
              void handleFileUpload(files?.[0]);
            }}
          />

          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => void handleNewBlankDoc()}
              className="min-h-[46px] px-6 rounded-full clay-btn text-xs sm:text-sm font-black font-ios text-indigo-700 inline-flex items-center gap-2 cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>بدء مستند A4 فاضي</span>
            </button>
          </div>

          {loadingMsg && (
            <p className="text-xs font-bold font-ios text-indigo-700">{loadingMsg}</p>
          )}
          {openError && <ToolAlert tone="error">{openError}</ToolAlert>}
        </div>
        )
      ) : (
        <div className="space-y-2.5 sm:space-y-3">
          {/* Unified Workspace Top Toolbar */}
          <div className="clay-inset px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-2xl flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              {/* Desktop Sidebar toggle */}
              <button
                type="button"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                title="لوحة الصفحات والبحث"
                aria-label="إظهار أو إخفاء اللوحة الجانبية"
                className="hidden lg:inline-flex w-10 h-10 rounded-xl clay-btn items-center justify-center text-slate-700 hover:text-indigo-700 cursor-pointer shrink-0"
              >
                {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
              </button>

              {/* Mobile Drawer button */}
              <button
                type="button"
                onClick={() => {
                  setSidebarTab('pages');
                  setMobileDrawerOpen(true);
                }}
                aria-label="فتح الصفحات والبحث والملاحظات"
                className="lg:hidden min-h-[40px] px-2.5 rounded-xl clay-btn inline-flex items-center gap-1 text-xs font-black font-ios text-slate-700 cursor-pointer shrink-0"
              >
                <Layers className="w-4 h-4 text-indigo-600" />
                <span>الصفحات</span>
              </button>

              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-black font-ios text-slate-900 truncate max-w-[175px] sm:max-w-[320px]">
                  {fname}.pdf
                </div>
                <div className="text-[10px] sm:text-[11px] font-ios text-slate-500">
                  {pageCount} صفحة · {zoomPct}%
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
              <button
                type="button"
                disabled={!canUndo}
                onClick={handleUndo}
                title="تراجع"
                aria-label="تراجع"
                className="w-10 h-10 rounded-xl clay-btn flex items-center justify-center text-slate-700 disabled:opacity-30 cursor-pointer"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!canRedo}
                onClick={handleRedo}
                title="إعادة"
                aria-label="إعادة"
                className="w-10 h-10 rounded-xl clay-btn flex items-center justify-center text-slate-700 disabled:opacity-30 cursor-pointer"
              >
                <Redo2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => handleZoomTo(zoomRef.current / 1.2)}
                title="تصغير"
                aria-label="تصغير"
                className="w-10 h-10 rounded-xl clay-btn flex items-center justify-center text-slate-700 cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleZoomTo(zoomRef.current * 1.2)}
                title="تكبير"
                aria-label="تكبير"
                className="w-10 h-10 rounded-xl clay-btn flex items-center justify-center text-slate-700 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => handleZoomTo(1, fitMode === 'width' ? 'page' : 'width')}
                title={fitMode === 'width' ? 'ملاءمة الصفحة بالكامل' : 'ملاءمة العرض'}
                aria-label="تبديل وضع الملاءمة"
                className={`hidden sm:inline-flex min-h-[40px] px-3 rounded-xl text-[11px] font-bold font-ios items-center gap-1 cursor-pointer ${
                  fitMode !== 'custom' ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-600'
                }`}
              >
                {fitMode === 'page' ? (
                  <Maximize2 className="w-3.5 h-3.5" />
                ) : (
                  <MoveHorizontal className="w-3.5 h-3.5" />
                )}
                <span>{fitMode === 'page' ? 'الصفحة' : 'العرض'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSidebarTab('search');
                  if (window.innerWidth < 1024) setMobileDrawerOpen(true);
                  else setSidebarOpen(true);
                }}
                aria-label="بحث في المستند"
                className="w-10 h-10 rounded-xl clay-btn flex items-center justify-center text-slate-700 cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>

              {embeddedMode && onCloseEditor ? (
                <button
                  type="button"
                  onClick={onCloseEditor}
                  className="hidden sm:inline-flex min-h-[40px] px-3 rounded-xl clay-btn text-xs font-bold font-ios text-slate-700 cursor-pointer items-center"
                >
                  العودة للمعاينة
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setHasDoc(false);
                    void cleanupAllDocs();
                    pagesRef.current = [];
                    histRef.current = [];
                    futRef.current = [];
                    selRef.current = null;
                  }}
                  className="hidden sm:inline-flex min-h-[40px] px-3 rounded-xl clay-btn text-xs font-bold font-ios text-slate-600 cursor-pointer items-center"
                >
                  ملف آخر
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setExportError(null);
                  setExportModalOpen(true);
                }}
                className="min-h-[40px] px-3 sm:px-4 rounded-xl clay-apple-blue text-xs sm:text-sm font-black font-ios text-white inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>تصدير</span>
              </button>
            </div>
          </div>

          {isScannedDoc && (
            <ToolAlert tone="warning">
              هذا المستند ممسوح ضوئيًا (صور بدون نص قابل للنسخ). أدوات الرسم والتوقيع وتنظيم الصفحات تعمل بالكامل، ولا تتوفر ميزة OCR محليًا.
            </ToolAlert>
          )}

          {activeTool === 'textSelect' && (
            <ToolAlert
              tone="info"
              action={
                <button
                  type="button"
                  disabled={!currentPageText.trim()}
                  onClick={() => void triggerCopy(currentPageText, 'page-txt')}
                  className="min-h-[34px] px-3 rounded-full bg-white text-indigo-700 font-black text-[11px] font-ios inline-flex items-center gap-1 disabled:opacity-45 cursor-pointer"
                >
                  {copiedKey === 'page-txt' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'page-txt' ? 'تم النسخ' : 'نسخ نص الصفحة'}</span>
                </button>
              }
            >
              وضع تحديد النص مفعّل: ظلّل أي عبارة على الصفحة لنسخها مباشرة.
            </ToolAlert>
          )}

          {/* Main Workspace Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
            {/* Desktop Sidebar (Pages / Search / Notes) */}
            {sidebarOpen && (
              <aside className="hidden lg:flex lg:col-span-3 clay-inset p-3 rounded-2xl h-[68dvh] sm:h-[75dvh] min-h-[440px] max-h-[840px] flex-col">
                {renderSidebarPanelContent(false)}
              </aside>
            )}

            {/* Document Canvas Stage Column */}
            <div className={`${sidebarOpen ? 'lg:col-span-9' : 'lg:col-span-12'} space-y-2.5 min-w-0`}>
              <div
                ref={stageRef}
                onScroll={() => {
                  if (selRef.current) placeBar();
                }}
                className="relative overflow-auto rounded-2xl bg-[#DFE6F1] p-2 sm:p-4 h-[68dvh] sm:h-[75dvh] min-h-[440px] max-h-[840px] shadow-inner flex items-start justify-center"
              >
                <div
                  ref={pageBoxRef}
                  dir="ltr"
                  className="relative my-auto bg-white shadow-xl rounded-sm overflow-hidden shrink-0"
                >
                  <canvas ref={baseCanvasRef} className="block w-full h-auto" />
                  <div
                    ref={textLayerRef}
                    className={`absolute inset-0 overflow-hidden leading-none ${
                      activeTool === 'textSelect'
                        ? 'z-20 pointer-events-auto select-text cursor-text'
                        : 'z-0 pointer-events-none select-none'
                    }`}
                  />
                  <canvas
                    ref={overCanvasRef}
                    onPointerDown={handleCanvasPointerDown}
                    onPointerMove={handleCanvasPointerMove}
                    onPointerUp={endCanvasDrag}
                    onPointerCancel={endCanvasDrag}
                    onDoubleClick={() => {
                      if (toolRef.current === 'select' && selRef.current) {
                        if (selRef.current.type === 'text') {
                          openTextOrNoteModal('text', 0, 0, selRef.current);
                        } else if (selRef.current.type === 'note') {
                          openTextOrNoteModal('note', 0, 0, selRef.current);
                        }
                      }
                    }}
                    style={{
                      touchAction: ['pen', 'hl', 'shape', 'erase', 'select'].includes(activeTool)
                        ? 'none'
                        : 'pan-x pan-y',
                    }}
                    className={`absolute inset-0 w-full h-full z-10 ${
                      activeTool === 'textSelect' ? 'pointer-events-none' : 'cursor-crosshair'
                    }`}
                  />
                </div>

                {/* Floating Selection Bar */}
                <div
                  ref={selBarRef}
                  dir="ltr"
                  style={{ display: 'none' }}
                  className="absolute z-30 flex items-center gap-1 bg-white/95 rounded-full p-1 shadow-xl border border-slate-200"
                >
                  {(sel?.type === 'text' || sel?.type === 'note') && (
                    <button
                      type="button"
                      onClick={() =>
                        openTextOrNoteModal(
                          sel.type === 'note' ? 'note' : 'text',
                          0,
                          0,
                          sel
                        )
                      }
                      title="تعديل"
                      className="w-8 h-8 rounded-full clay-btn flex items-center justify-center text-slate-700 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleDuplicateSelected}
                    title="تكرار"
                    className="w-8 h-8 rounded-full clay-btn flex items-center justify-center text-slate-700 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleBringToFront}
                    title="للأمام"
                    className="w-8 h-8 rounded-full clay-btn flex items-center justify-center text-slate-700 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    title="حذف"
                    className="w-8 h-8 rounded-full clay-btn flex items-center justify-center text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Compact Pager + Quick Mobile Properties Trigger */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div dir="ltr" className="clay-inset px-2.5 py-1 rounded-full inline-flex items-center gap-2 mx-auto sm:mx-0">
                  <button
                    type="button"
                    disabled={curPage <= 0}
                    onClick={() => {
                      if (curRef.current > 0) {
                        curRef.current--;
                        selRef.current = null;
                        void showPage();
                      }
                    }}
                    aria-label="الصفحة السابقة"
                    className="w-10 h-10 rounded-full clay-btn flex items-center justify-center disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const n = Math.max(1, Math.min(pageCount, Math.round(Number(jumpInput) || 1)));
                      curRef.current = n - 1;
                      selRef.current = null;
                      void showPage();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-black font-mono text-slate-800"
                  >
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, pageCount)}
                      value={jumpInput}
                      onChange={(e) => setJumpInput(e.target.value)}
                      onBlur={() => {
                        const n = Math.max(1, Math.min(pageCount, Math.round(Number(jumpInput) || 1)));
                        if (n - 1 !== curRef.current) {
                          curRef.current = n - 1;
                          selRef.current = null;
                          void showPage();
                        } else {
                          setJumpInput(String(curRef.current + 1));
                        }
                      }}
                      aria-label="رقم الصفحة"
                      className="w-11 min-h-[36px] text-center bg-white/80 rounded-lg py-1 outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                    <span>/ {pageCount}</span>
                  </form>
                  <button
                    type="button"
                    disabled={curPage >= pageCount - 1}
                    onClick={() => {
                      if (curRef.current < pagesRef.current.length - 1) {
                        curRef.current++;
                        selRef.current = null;
                        void showPage();
                      }
                    }}
                    aria-label="الصفحة التالية"
                    className="w-10 h-10 rounded-full clay-btn flex items-center justify-center disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {showPropsPanel && (
                  <button
                    type="button"
                    onClick={() => setPropsSheetOpen(true)}
                    className="lg:hidden min-h-[40px] px-3.5 rounded-full clay-purple-soft text-xs font-black font-ios inline-flex items-center gap-1.5 cursor-pointer mx-auto sm:mx-0"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>خصائص الأداة</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setHasDoc(false);
                    void cleanupAllDocs();
                    pagesRef.current = [];
                    histRef.current = [];
                    futRef.current = [];
                    selRef.current = null;
                  }}
                  className="sm:hidden min-h-[40px] px-3 rounded-full clay-btn text-[11px] font-bold font-ios text-slate-600 cursor-pointer mx-auto"
                >
                  فتح ملف آخر
                </button>
              </div>

              {/* Desktop Inline Properties Inspector */}
              {showPropsPanel && (
                <div className="hidden lg:block clay-inset p-3.5 rounded-2xl">
                  {renderPropertiesControls()}
                </div>
              )}

              {/* Scrollable Editor Tool Dock */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-0.5">
                {(
                  [
                    { id: 'select', label: 'تحديد', icon: <MousePointer2 className="w-4 h-4" /> },
                    { id: 'textSelect', label: 'نسخ نص', icon: <TextCursorInput className="w-4 h-4" /> },
                    { id: 'text', label: 'نص', icon: <TypeIcon className="w-4 h-4" /> },
                    { id: 'note', label: 'ملاحظة', icon: <MessageSquarePlus className="w-4 h-4" /> },
                    { id: 'pen', label: 'قلم', icon: <Pencil className="w-4 h-4" /> },
                    { id: 'hl', label: 'تظليل', icon: <Highlighter className="w-4 h-4" /> },
                    { id: 'shape', label: 'أشكال', icon: <Shapes className="w-4 h-4" /> },
                    { id: 'erase', label: 'تغطية', icon: <Eraser className="w-4 h-4" /> },
                    { id: 'sign', label: 'توقيع', icon: <PenLine className="w-4 h-4" /> },
                    { id: 'img', label: 'صورة', icon: <ImageIcon className="w-4 h-4" /> },
                  ] as Array<{ id: EditorTool; label: string; icon: React.ReactNode }>
                ).map((btn) => {
                  const isOn = activeTool === btn.id;
                  return (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => selectTool(btn.id)}
                      className={`min-w-[60px] min-h-[48px] px-2.5 rounded-2xl flex flex-col items-center justify-center gap-1 text-[11px] font-black font-ios shrink-0 transition cursor-pointer ${
                        isOn
                          ? 'clay-apple-blue text-white shadow-md'
                          : 'clay-btn text-slate-600 hover:text-indigo-700'
                      }`}
                    >
                      {btn.icon}
                      <span>{btn.label}</span>
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] font-ios text-slate-500 text-center">
                النصوص والتغطية تُضاف كطبقة تعليقات فوق صفحات PDF الأصلية دون حذف أو تعديل تدفق النص الأصلي داخل الملف، بينما يحافظ التصدير على النص الأصلي قابلًا للتحديد والبحث.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Drawer Bottom Sheet (Pages / Search / Notes) */}
      {mobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-end justify-center lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDrawerOpen(false);
          }}
        >
          <div className="clay-card w-full h-[80dvh] rounded-t-3xl p-4 bg-[#EEF2F7] flex flex-col gap-3 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)]">
            <div className="flex items-center justify-between shrink-0">
              <h3 className="text-sm font-black font-ios text-slate-900">إدارة المستند</h3>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-full clay-btn flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 flex flex-col">{renderSidebarPanelContent(true)}</div>
          </div>
        </div>
      )}

      {/* Mobile Properties Bottom Sheet */}
      {propsSheetOpen && showPropsPanel && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-end justify-center lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPropsSheetOpen(false);
          }}
        >
          <div className="clay-card w-full max-h-[75dvh] overflow-y-auto rounded-t-3xl p-4 bg-[#EEF2F7] space-y-3 pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black font-ios text-slate-900">خصائص الأداة</h3>
              <button
                type="button"
                onClick={() => setPropsSheetOpen(false)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-full clay-btn flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderPropertiesControls()}
            <button
              type="button"
              onClick={() => setPropsSheetOpen(false)}
              className="w-full min-h-[44px] clay-apple-blue rounded-2xl text-xs font-black font-ios text-white cursor-pointer"
            >
              تطبيق وإغلاق
            </button>
          </div>
        </div>
      )}

      {/* Text / Sticky Note Input Modal */}
      {textModal.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="clay-card max-w-md w-full rounded-t-3xl sm:rounded-3xl p-5 space-y-3 bg-[#EEF2F7] pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] sm:pb-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black font-ios text-slate-900">
                {textModal.kind === 'note'
                  ? textModal.editing
                    ? 'تعديل الملاحظة'
                    : 'إضافة ملاحظة جديدة'
                  : textModal.editing
                  ? 'تعديل النص'
                  : 'إضافة نص جديد'}
              </h3>
              <button
                type="button"
                onClick={() => setTextModal((prev) => ({ ...prev, open: false }))}
                className="w-9 h-9 rounded-full clay-btn flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {textModal.kind === 'note' && (
              <input
                type="text"
                value={textModal.title}
                onChange={(e) => setTextModal((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="عنوان الملاحظة (اختياري)..."
                className="w-full min-h-[42px] clay-inset rounded-xl px-3.5 text-xs sm:text-sm font-bold font-ios text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
              />
            )}

            <textarea
              autoFocus
              value={textModal.value}
              onChange={(e) => setTextModal((prev) => ({ ...prev, value: e.target.value }))}
              placeholder={textModal.kind === 'note' ? 'اكتب تعليقك أو ملاحظتك...' : 'اكتب النص هنا...'}
              className="w-full min-h-[115px] clay-inset rounded-2xl p-3 text-sm font-bold font-ios text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTextModal((prev) => ({ ...prev, open: false }))}
                className="flex-1 min-h-[44px] rounded-full clay-btn text-xs font-black font-ios text-slate-700 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  const trimmed = textModal.value.replace(/\s+$/, '');
                  setTextModal((prev) => ({ ...prev, open: false }));
                  if (!trimmed.trim()) return;
                  commit();
                  if (textModal.editing) {
                    textModal.editing.text = trimmed;
                    if (textModal.kind === 'note') {
                      textModal.editing.title = textModal.title.trim() || undefined;
                    }
                  } else {
                    const Pnow = propsRef.current;
                    const created: Annot =
                      textModal.kind === 'note'
                        ? {
                            id: createEditorUid('note'),
                            type: 'note',
                            title: textModal.title.trim() || undefined,
                            text: trimmed,
                            x: textModal.x,
                            y: textModal.y,
                            color: Pnow.color === '#000000' ? '#F59E0B' : Pnow.color,
                            alpha: 1,
                          }
                        : {
                            id: createEditorUid('an'),
                            type: 'text',
                            text: trimmed,
                            x: textModal.x,
                            y: textModal.y,
                            size: Pnow.textSize,
                            color: Pnow.color,
                            font: Pnow.font,
                            bold: Pnow.bold,
                            alpha: Pnow.alpha,
                          };
                    pagesRef.current[curRef.current].annots.push(created);
                    toolRef.current = 'select';
                    setActiveTool('select');
                    selRef.current = created;
                  }
                  draw();
                  setUiTick((v) => v + 1);
                }}
                className="flex-1 min-h-[44px] rounded-full clay-apple-blue text-xs font-black font-ios text-white cursor-pointer"
              >
                حفظ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Signature Pad Modal */}
      {signModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="clay-card max-w-lg w-full rounded-t-3xl sm:rounded-3xl p-5 space-y-3 bg-[#EEF2F7] pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] sm:pb-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black font-ios text-slate-900">توقيعك بخط اليد</h3>
              <button
                type="button"
                onClick={() => {
                  setSignModalOpen(false);
                  selectTool('select');
                }}
                className="w-9 h-9 rounded-full clay-btn flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <canvas
              ref={sigCanvasRef}
              width={900}
              height={400}
              onPointerDown={(e) => {
                const cv = sigCanvasRef.current;
                if (!cv) return;
                const ctx = cv.getContext('2d');
                if (!ctx) return;
                const r = cv.getBoundingClientRect();
                const x = ((e.clientX - r.left) * cv.width) / r.width;
                const y = ((e.clientY - r.top) * cv.height) / r.height;
                sigStateRef.current.drawing = true;
                sigStateRef.current.hasInk = true;
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x + 0.1, y);
                ctx.stroke();
                const b = sigStateRef.current.bounds;
                b.x1 = Math.max(0, Math.min(b.x1, x - 5));
                b.y1 = Math.max(0, Math.min(b.y1, y - 5));
                b.x2 = Math.min(cv.width, Math.max(b.x2, x + 5));
                b.y2 = Math.min(cv.height, Math.max(b.y2, y + 5));
                cv.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const st = sigStateRef.current;
                const cv = sigCanvasRef.current;
                if (!st.drawing || !cv) return;
                const ctx = cv.getContext('2d');
                if (!ctx) return;
                const r = cv.getBoundingClientRect();
                const x = ((e.clientX - r.left) * cv.width) / r.width;
                const y = ((e.clientY - r.top) * cv.height) / r.height;
                ctx.lineTo(x, y);
                ctx.stroke();
                const b = st.bounds;
                b.x1 = Math.max(0, Math.min(b.x1, x - 5));
                b.y1 = Math.max(0, Math.min(b.y1, y - 5));
                b.x2 = Math.min(cv.width, Math.max(b.x2, x + 5));
                b.y2 = Math.min(cv.height, Math.max(b.y2, y + 5));
              }}
              onPointerUp={() => {
                sigStateRef.current.drawing = false;
              }}
              style={{ touchAction: 'none' }}
              className="w-full h-44 bg-white rounded-2xl clay-inset block shadow-inner"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold font-ios text-slate-600">لون الحبر</span>
              <div dir="ltr" className="flex items-center gap-2">
                {SIG_INKS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setSignInk(col)}
                    style={{ background: col }}
                    className={`w-7 h-7 rounded-full border border-slate-300 cursor-pointer ${
                      signInk === col ? 'ring-2 ring-indigo-600 ring-offset-2' : ''
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={clearSignature}
                className="flex-1 min-h-[44px] rounded-full clay-btn text-xs font-black font-ios text-slate-700 cursor-pointer"
              >
                مسح
              </button>
              <button
                type="button"
                onClick={addSignature}
                className="flex-1 min-h-[44px] rounded-full clay-apple-blue text-xs font-black font-ios text-white cursor-pointer"
              >
                إضافة التوقيع للمستند
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Color Picker Modal */}
      {pickerModal.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="clay-card max-w-sm w-full p-5 space-y-3 bg-[#EEF2F7]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black font-ios text-slate-900">اختر لونًا مخصصًا</h3>
              <button
                type="button"
                onClick={() => setPickerModal((prev) => ({ ...prev, open: false }))}
                className="w-9 h-9 rounded-full clay-btn flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              onPointerDown={(e) => {
                pickerDownRef.current = true;
                const r = e.currentTarget.getBoundingClientRect();
                const s = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
                const v = 1 - Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
                const hex = rgbToHex(...hsvToRgb(pickerModal.h, s, v));
                setPickerModal((prev) => ({ ...prev, s, v, hex }));
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!pickerDownRef.current) return;
                const r = e.currentTarget.getBoundingClientRect();
                const s = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
                const v = 1 - Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
                const hex = rgbToHex(...hsvToRgb(pickerModal.h, s, v));
                setPickerModal((prev) => ({ ...prev, s, v, hex }));
              }}
              onPointerUp={() => {
                pickerDownRef.current = false;
              }}
              style={{ touchAction: 'none' }}
              className="relative h-40 rounded-2xl overflow-hidden clay-inset cursor-crosshair"
            >
              <canvas ref={pickerCanvasRef} width={300} height={160} className="w-full h-full block" />
              <div
                style={{
                  left: `${pickerModal.s * 100}%`,
                  top: `${(1 - pickerModal.v) * 100}%`,
                }}
                className="absolute w-4 h-4 rounded-full border-2 border-white shadow -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              />
            </div>

            <input
              dir="ltr"
              type="range"
              min={0}
              max={360}
              value={Math.round(pickerModal.h)}
              onChange={(e) => {
                const h = Number(e.target.value);
                const hex = rgbToHex(...hsvToRgb(h, pickerModal.s, pickerModal.v));
                setPickerModal((prev) => ({ ...prev, h, hex }));
              }}
              className="w-full accent-indigo-600"
            />

            <div dir="ltr" className="flex items-center gap-2">
              <div
                style={{ background: pickerModal.hex }}
                className="w-11 h-11 rounded-xl border border-slate-300 shrink-0"
              />
              <input
                type="text"
                maxLength={7}
                value={pickerModal.hex}
                onChange={(e) => {
                  let val = e.target.value.trim();
                  if (!val.startsWith('#')) val = `#${val}`;
                  const parsed = hexToRgb(val);
                  if (parsed) {
                    const [h, s, v] = rgbToHsv(...parsed);
                    setPickerModal((prev) => ({ ...prev, h, s, v, hex: val.toUpperCase() }));
                  } else {
                    setPickerModal((prev) => ({ ...prev, hex: val.toUpperCase() }));
                  }
                }}
                className="flex-1 clay-inset rounded-xl px-3 py-2 text-sm font-mono font-bold text-slate-900 outline-none"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPickerModal((prev) => ({ ...prev, open: false }))}
                className="flex-1 min-h-[44px] rounded-full clay-btn text-xs font-black font-ios text-slate-700 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosen = pickerModal.hex;
                  const cb = pickerModal.onDone;
                  setPickerModal((prev) => ({ ...prev, open: false }));
                  cb?.(chosen);
                }}
                className="flex-1 min-h-[44px] rounded-full clay-apple-blue text-xs font-black font-ios text-white cursor-pointer"
              >
                تم
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Export Settings Modal */}
      {exportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="clay-card max-w-md w-full rounded-t-3xl sm:rounded-3xl p-5 space-y-4 bg-[#EEF2F7] pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] sm:pb-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black font-ios text-slate-900">تصدير وحفظ ملف PDF</h3>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setExportModalOpen(false)}
                className="w-9 h-9 rounded-full clay-btn flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold font-ios text-slate-600 block">اسم الملف الصادر</label>
              <div className="flex items-center gap-1.5" dir="ltr">
                <input
                  type="text"
                  value={exportName}
                  onChange={(e) => setExportName(e.target.value)}
                  className="flex-1 min-w-0 min-h-[44px] clay-inset rounded-xl px-3 text-xs sm:text-sm font-mono font-bold text-slate-900 outline-none"
                />
                <span className="text-xs font-mono font-bold text-slate-500 shrink-0">.pdf</span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold font-ios text-slate-600 block">نطاق الصفحات</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setExportScope('all')}
                  className={`min-h-[42px] rounded-xl text-xs font-black font-ios cursor-pointer ${
                    exportScope === 'all' ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-600'
                  }`}
                >
                  كل الصفحات ({pageCount})
                </button>
                <button
                  type="button"
                  onClick={() => setExportScope('custom')}
                  className={`min-h-[42px] rounded-xl text-xs font-black font-ios cursor-pointer ${
                    exportScope === 'custom' ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-600'
                  }`}
                >
                  نطاق مخصص
                </button>
              </div>
              {exportScope === 'custom' && (
                <input
                  type="text"
                  dir="ltr"
                  value={exportRangeSpec}
                  onChange={(e) => setExportRangeSpec(e.target.value)}
                  placeholder={`مثال: 1-3, ${pageCount}`}
                  className="w-full min-h-[44px] clay-inset rounded-xl px-3.5 text-xs sm:text-sm font-mono font-bold text-slate-900 outline-none"
                />
              )}
            </div>

            <div className="clay-inset px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs font-ios">
              <span className="text-slate-600 font-bold">الحجم التقديري التقريبي</span>
              <span className="font-mono font-black text-indigo-700">{formatBytesAr(estimatedBytes)}</span>
            </div>

            {exportError && <ToolAlert tone="error">{exportError}</ToolAlert>}
            {isSaving && <ToolProgressBar value={saveProgress} label="جاري بناء الملف مع الحفاظ على النصوص..." />}

            <div className="flex gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setExportModalOpen(false)}
                className="flex-1 min-h-[44px] rounded-full clay-btn text-xs font-black font-ios text-slate-700 cursor-pointer disabled:opacity-45"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleConfirmExport}
                className="flex-1 min-h-[44px] rounded-full clay-apple-blue text-xs font-black font-ios text-white inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Download className="w-4 h-4" />
                <span>{isSaving ? 'جاري الحفظ...' : 'بدء التصدير'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Delete Confirmation */}
      <ToolConfirmDialog
        open={batchDeleteConfirmOpen}
        title="حذف الصفحات المحددة؟"
        description={`سيتم حذف ${selectedPageIds.size} صفحة من نسخة التحرير الحالية (يمكنك التراجع فورًا باستخدام زر تراجع).`}
        confirmLabel="حذف المحدد"
        onConfirm={() => void handleBatchDeleteConfirmed()}
        onCancel={() => setBatchDeleteConfirmOpen(false)}
      />

      {/* Save Result Modal */}
      {saveResult && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="clay-card max-w-md w-full rounded-t-3xl sm:rounded-3xl p-6 text-center space-y-4 bg-[#EEF2F7] pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] sm:pb-6">
            <div>
              <h3 className="text-lg font-black font-ios text-slate-900">ملف PDF جاهز للتنزيل</h3>
              <p className="text-xs font-ios text-slate-600 mt-1">{saveResult.info}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={saveResult.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[120px] min-h-[44px] clay-apple-blue rounded-full px-4 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-4 h-4" />
                <span>فتح بالمتصفح</span>
              </a>
              <a
                href={saveResult.url}
                download={saveResult.filename}
                className="flex-1 min-w-[120px] min-h-[44px] clay-btn rounded-full px-4 text-xs sm:text-sm font-black font-ios text-indigo-700 inline-flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>تنزيل الملف</span>
              </a>
            </div>
            <button
              type="button"
              onClick={() => setSaveResult(null)}
              className="w-full min-h-[44px] rounded-full clay-btn text-xs font-bold font-ios text-slate-600 cursor-pointer"
            >
              متابعة التعديل بالمحرر
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
