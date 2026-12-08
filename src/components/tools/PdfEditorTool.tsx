/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Download,
  Eraser,
  ExternalLink,
  FilePlus2,
  Highlighter,
  Image as ImageIcon,
  Layers,
  MousePointer2,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  Pencil,
  Plus,
  Redo2,
  RotateCw,
  Shapes,
  Trash2,
  Type as TypeIcon,
  Undo2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { formatBytesAr } from '../../utils/studentToolsLogic';
import { loadPdfJs, loadPdfLib } from './pdfLoader';

type EditorTool = 'select' | 'text' | 'pen' | 'hl' | 'shape' | 'erase' | 'sign' | 'img';
type ShapeKind = 'rect' | 'ell' | 'line' | 'arrow';
type HlMode = 'rect' | 'free';
type FontChoice = 'Cairo' | 'Georgia,serif' | 'ui-monospace,Menlo,monospace';

interface Annot {
  type: 'text' | 'path' | 'line' | 'arrow' | 'rect' | 'ell' | 'img';
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  sx?: number;
  sy?: number;
  pts?: number[][];
  text?: string;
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

interface PageState {
  src: number;
  inh: number;
  extra: number;
  blank?: boolean;
  W?: number;
  H?: number;
  annots: Annot[];
}

interface HistorySnapshot {
  s: PageState[];
  cur: number;
}

interface PropsState {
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

const A4: [number, number] = [595.28, 841.89];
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

function dataUrlToBytes(u: string): Uint8Array {
  const b = atob(u.split(',')[1]);
  const a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return a;
}

export const PdfEditorTool: React.FC = () => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const selBarRef = useRef<HTMLDivElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);

  const srcBytesRef = useRef<Uint8Array | null>(null);
  const pdfDocRef = useRef<any>(null);
  const pagesRef = useRef<PageState[]>([]);
  const curRef = useRef<number>(0);
  const toolRef = useRef<EditorTool>('select');
  const zoomRef = useRef<number>(1);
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
  const rafDrawRef = useRef<number>(0);
  const thumbsOpenRef = useRef<boolean>(true);
  const commitCooldownRef = useRef<boolean>(false);
  const outUrlRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pinchRef = useRef<{ d: number; z: number; n?: number } | null>(null);

  const [hasDoc, setHasDoc] = useState(false);
  const [fname, setFname] = useState('document');
  const [pageCount, setPageCount] = useState(0);
  const [curPage, setCurPage] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [activeTool, setActiveTool] = useState<EditorTool>('select');
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveLabel, setSaveLabel] = useState('حفظ وتصدير');
  const [zoomPct, setZoomPct] = useState(100);
  const [thumbsOpen, setThumbsOpen] = useState(true);
  const [recentColors, setRecentColors] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('crovoRecent');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [, setUiTick] = useState(0);

  const [textModal, setTextModal] = useState<{
    open: boolean;
    x: number;
    y: number;
    editing: Annot | null;
    value: string;
  }>({ open: false, x: 0, y: 0, editing: null, value: '' });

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

  const [pageThumbs, setPageThumbs] = useState<string[]>([]);
  const [loadingThumbs, setLoadingThumbs] = useState(false);

  const [pickerModal, setPickerModal] = useState<{
    open: boolean;
    h: number;
    s: number;
    v: number;
    hex: string;
    onDone: ((hex: string) => void) | null;
  }>({ open: false, h: 0, s: 1, v: 1, hex: '#000000', onDone: null });
  const pickerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pickerBoxRef = useRef<HTMLDivElement | null>(null);
  const pickerDownRef = useRef(false);

  const [saveResult, setSaveResult] = useState<{
    url: string;
    info: string;
    filename: string;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 2000);
  }, []);

  useEffect(() => {
    thumbsOpenRef.current = thumbsOpen;
  }, [thumbsOpen]);

  useEffect(() => {
    return () => {
      if (rafDrawRef.current) {
        window.cancelAnimationFrame(rafDrawRef.current);
        rafDrawRef.current = 0;
      }
      void pdfDocRef.current?.destroy?.();
      pdfDocRef.current = null;
      if (outUrlRef.current) URL.revokeObjectURL(outUrlRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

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
      window.setTimeout(() => {
        commitCooldownRef.current = false;
      }, 700);
    }
  }, [commit]);

  const measureBbox = useCallback((a: Annot) => {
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
    (ctx: CanvasRenderingContext2D, a: Annot, s: number, withSel: boolean) => {
      ctx.save();
      ctx.scale(s, s);
      ctx.globalAlpha = a.alpha == null ? 1 : a.alpha;

      if (a.type === 'text') {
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
        const hx = b.x + b.w + m;
        const hy = b.y + b.h + m;
        ctx.beginPath();
        ctx.arc(hx, hy, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#4F46E5';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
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
      pg.annots.forEach((a) => paintAnnot(octx, a, s, a === selRef.current));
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

  const showPage = useCallback(async () => {
    const pg = pagesRef.current[curRef.current];
    const stage = stageRef.current;
    const base = baseCanvasRef.current;
    const over = overCanvasRef.current;
    const box = pageBoxRef.current;
    if (!pg || !stage || !base || !over || !box) return;
    const bctx = base.getContext('2d');
    if (!bctx) return;

    const tok = ++renderTokRef.current;
    let pdfPage: any = null;
    if (pg.blank) {
      pg.W = A4[0];
      pg.H = A4[1];
    } else if (pdfDocRef.current) {
      pdfPage = await pdfDocRef.current.getPage(pg.src);
      const v = pdfPage.getViewport({ scale: 1, rotation: (pg.inh + pg.extra) % 360 });
      pg.W = v.width;
      pg.H = v.height;
    }
    if (tok !== renderTokRef.current || !pg.W || !pg.H) {
      pdfPage?.cleanup?.();
      return;
    }

    const avail = Math.min(Math.max(240, stage.clientWidth - 32), 920);
    const cssW = Math.max(220, avail) * zoomRef.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sc = Math.min((cssW / pg.W) * dpr, 3);

    base.width = Math.round(pg.W * sc);
    base.height = Math.round(pg.H * sc);
    over.width = base.width;
    over.height = base.height;
    box.style.width = `${cssW}px`;

    if (pg.blank) {
      bctx.fillStyle = '#FFFFFF';
      bctx.fillRect(0, 0, base.width, base.height);
    } else if (pdfPage) {
      try {
        const v = pdfPage.getViewport({
          scale: base.width / pg.W,
          rotation: (pg.inh + pg.extra) % 360,
        });
        await pdfPage.render({ canvasContext: bctx, viewport: v }).promise;
      } finally {
        pdfPage?.cleanup?.();
      }
    }

    if (tok !== renderTokRef.current) return;
    setCurPage(curRef.current);
    setPageCount(pagesRef.current.length);
    draw();
    setUiTick((t) => t + 1);
  }, [draw]);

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

  const openTextPrompt = useCallback((x: number, y: number, editing: Annot | null = null) => {
    setTextModal({
      open: true,
      x,
      y,
      editing,
      value: editing?.text || '',
    });
  }, []);

  const buildPageThumbnails = useCallback(async () => {
    setLoadingThumbs(true);
    const urls: string[] = [];
    const thumbCanvas = document.createElement('canvas');
    const g = thumbCanvas.getContext('2d', { alpha: false });
    const list = pagesRef.current;
    for (let i = 0; i < list.length; i++) {
      if (!thumbsOpenRef.current) break;
      const pg = list[i];
      let pdfPage: any = null;
      try {
        let W = A4[0];
        let H = A4[1];
        if (!pg.blank && pdfDocRef.current) {
          pdfPage = await pdfDocRef.current.getPage(pg.src);
          const v = pdfPage.getViewport({ scale: 1, rotation: (pg.inh + pg.extra) % 360 });
          W = v.width;
          H = v.height;
        }
        const sc = 135 / W;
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
          pg.annots.forEach((a) => paintAnnot(g, a, sc, false));
        }
        urls.push(thumbCanvas.toDataURL('image/jpeg', 0.72));
      } catch {
        urls.push('');
      } finally {
        pdfPage?.cleanup?.();
      }
      if (i % 2 === 1) {
        await new Promise((r) => window.setTimeout(r, 0));
      }
    }
    thumbCanvas.width = 0;
    thumbCanvas.height = 0;
    setPageThumbs(urls);
    setLoadingThumbs(false);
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

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setStatusMsg('جاري فتح الملف...');
    try {
      const pdfjsLib = await loadPdfJs();
      await pdfDocRef.current?.destroy?.();
      pdfDocRef.current = null;
      const bytes = new Uint8Array(await file.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      const loadedPages: PageState[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const p = await doc.getPage(i);
        loadedPages.push({ src: i, inh: p.rotate || 0, extra: 0, annots: [] });
        p.cleanup?.();
      }
      srcBytesRef.current = bytes;
      pdfDocRef.current = doc;
      pagesRef.current = loadedPages;
      curRef.current = 0;
      histRef.current = [];
      futRef.current = [];
      selRef.current = null;
      zoomRef.current = 1;
      setZoomPct(100);
      setFname(file.name.replace(/\.pdf$/i, '') || 'document');
      setStatusMsg('');
      setHasDoc(true);
      updHistButtons();
      toolRef.current = 'select';
      setActiveTool('select');
      window.setTimeout(() => void showPage(), 20);
      void buildPageThumbnails();
    } catch {
      setStatusMsg('تعذر فتح الملف، قد يكون محميًا بكلمة سر أو تالفًا');
    }
  };

  const handleNewBlankDoc = async () => {
    setStatusMsg('جاري إنشاء مستند فاضي...');
    try {
      const [PDFLib, pdfjsLib] = await Promise.all([loadPdfLib(), loadPdfJs()]);
      await pdfDocRef.current?.destroy?.();
      pdfDocRef.current = null;
      const d = await PDFLib.PDFDocument.create();
      d.addPage(A4);
      const bytes = new Uint8Array(await d.save());
      const doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      srcBytesRef.current = bytes;
      pdfDocRef.current = doc;
      pagesRef.current = [{ src: 1, inh: 0, extra: 0, annots: [] }];
      curRef.current = 0;
      histRef.current = [];
      futRef.current = [];
      selRef.current = null;
      zoomRef.current = 1;
      setZoomPct(100);
      setFname('document');
      setStatusMsg('');
      setHasDoc(true);
      updHistButtons();
      toolRef.current = 'select';
      setActiveTool('select');
      window.setTimeout(() => void showPage(), 20);
      void buildPageThumbnails();
    } catch {
      setStatusMsg('تعذر تهيئة محرر PDF حاليًا');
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
      if (pdfDocRef.current) void showPage();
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
    const f = (pg.W || A4[0]) / r.width;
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
      liveRef.current = { type: 'path', pts: [[x, y]], color: P.color, width: P.width, alpha: P.alpha };
      over?.setPointerCapture(e.pointerId);
      draw();
    } else if (t === 'hl') {
      const hc = P.color === '#000000' ? '#FFD400' : P.color;
      if (P.hlm === 'free') {
        liveRef.current = {
          type: 'path',
          pts: [[x, y]],
          color: hc,
          width: Math.max(P.width, 14),
          alpha: Math.min(P.alpha, 0.4),
          marker: true,
        };
      } else {
        liveRef.current = {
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
      openTextPrompt(x, y, null);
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
  }, [signModalOpen]);

  useEffect(() => {
    const cv = sigCanvasRef.current;
    if (!cv || !signModalOpen) return;
    const ctx = cv.getContext('2d');
    if (ctx) ctx.strokeStyle = signInk;
  }, [signInk, signModalOpen]);

  const clearSignature = () => {
    const cv = sigCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx?.clearRect(0, 0, cv.width, cv.height);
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
    t.width = Math.max(10, Math.round(b.x2 - b.x1 + pad * 2));
    t.height = Math.max(10, Math.round(b.y2 - b.y1 + pad * 2));
    const tctx = t.getContext('2d');
    tctx?.drawImage(cv, b.x1 - pad, b.y1 - pad, t.width, t.height, 0, 0, t.width, t.height);
    const dataUrl = t.toDataURL('image/png');
    setSignModalOpen(false);

    const img = new Image();
    img.onload = () => {
      commit();
      const pg = pagesRef.current[curRef.current];
      const w = 180;
      const h = (w * t.height) / t.width;
      const annot: Annot = {
        type: 'img',
        el: img,
        src: dataUrl,
        x: ((pg.W || A4[0]) - w) / 2,
        y: ((pg.H || A4[1]) - h) / 2,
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
    const fr = new FileReader();
    fr.onload = () => {
      const el = new Image();
      el.onload = () => {
        const cv = document.createElement('canvas');
        const m = Math.min(1, 1600 / Math.max(el.naturalWidth, el.naturalHeight));
        cv.width = Math.max(1, Math.round(el.naturalWidth * m));
        cv.height = Math.max(1, Math.round(el.naturalHeight * m));
        cv.getContext('2d')?.drawImage(el, 0, 0, cv.width, cv.height);
        const pngUrl = cv.toDataURL('image/png');
        const el2 = new Image();
        el2.onload = () => {
          commit();
          const pg = pagesRef.current[curRef.current];
          const pw = pg.W || A4[0];
          const ph = pg.H || A4[1];
          const w = Math.min(pw * 0.6, 300);
          const h = (w * cv.height) / cv.width;
          const annot: Annot = {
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
      el.src = String(fr.result);
    };
    fr.readAsDataURL(file);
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
    setPickerModal({
      open: true,
      h,
      s,
      v,
      hex: rgbToHex(...rgb),
      onDone,
    });
  };

  const rememberRecentColor = (hex: string) => {
    if (!PRESET_COLORS.includes(hex.toUpperCase()) && !recentColors.includes(hex)) {
      const next = [hex, ...recentColors].slice(0, 8);
      setRecentColors(next);
      try {
        localStorage.setItem('crovoRecent', JSON.stringify(next));
      } catch {
        // ignore storage failures
      }
    }
  };

  const handleSavePdf = async () => {
    if (!srcBytesRef.current || isSaving) return;
    setIsSaving(true);
    setSaveLabel('جاري التصدير...');
    try {
      const PDFLib = await loadPdfLib();
      const src = await PDFLib.PDFDocument.load(srcBytesRef.current, { ignoreEncryption: true });
      const out = await PDFLib.PDFDocument.create();

      for (let i = 0; i < pagesRef.current.length; i++) {
        const pg = pagesRef.current[i];
        setSaveLabel(`${i + 1}/${pagesRef.current.length}`);
        let page: any;
        if (pg.blank) {
          page = out.addPage(A4);
        } else {
          [page] = await out.copyPages(src, [pg.src - 1]);
          out.addPage(page);
        }
        if (pg.extra) {
          page.setRotation(PDFLib.degrees((page.getRotation().angle + pg.extra) % 360));
        }

        if (pg.annots.length > 0) {
          if (!pg.W || !pg.H) {
            if (pg.blank) {
              pg.W = A4[0];
              pg.H = A4[1];
            } else if (pdfDocRef.current) {
              const p = await pdfDocRef.current.getPage(pg.src);
              const v = p.getViewport({ scale: 1, rotation: (pg.inh + pg.extra) % 360 });
              pg.W = v.width;
              pg.H = v.height;
              p.cleanup?.();
            }
          }
          const W = pg.W || A4[0];
          const H = pg.H || A4[1];
          const S = Math.min(3.5, 4200 / Math.max(W, H));
          const total = pg.blank ? 0 : (pg.inh + pg.extra) % 360;

          const cv = document.createElement('canvas');
          cv.width = Math.round(W * S);
          cv.height = Math.round(H * S);
          const c = cv.getContext('2d');
          if (c) {
            pg.annots.forEach((a) => paintAnnot(c, a, S, false));
          }

          const un = document.createElement('canvas');
          const sw = total % 180 ? cv.height : cv.width;
          const sh = total % 180 ? cv.width : cv.height;
          un.width = sw;
          un.height = sh;
          const u = un.getContext('2d');
          if (u) {
            u.translate(sw / 2, sh / 2);
            u.rotate((-total * Math.PI) / 180);
            u.drawImage(cv, -cv.width / 2, -cv.height / 2);
          }
          const png = await out.embedPng(dataUrlToBytes(un.toDataURL('image/png')));
          cv.width = 0;
          cv.height = 0;
          un.width = 0;
          un.height = 0;
          const mb = page.getMediaBox();
          page.drawImage(png, { x: mb.x, y: mb.y, width: mb.width, height: mb.height });
        }
      }

      const data = await out.save();
      const blob = new Blob([data.slice().buffer], { type: 'application/pdf' });
      if (outUrlRef.current) URL.revokeObjectURL(outUrlRef.current);
      const url = URL.createObjectURL(blob);
      outUrlRef.current = url;
      setSaveResult({
        url,
        info: `${pagesRef.current.length} صفحة · ${formatBytesAr(blob.size)}`,
        filename: `${fname}-edited.pdf`,
      });
    } catch {
      showToast('حدث خطأ أثناء حفظ المستند');
    } finally {
      setIsSaving(false);
      setSaveLabel('حفظ وتصدير');
    }
  };

  const handlePageAction = async (action: 'rot' | 'dup' | 'mvL' | 'mvR' | 'blank' | 'del') => {
    const list = pagesRef.current;
    const pg = list[curRef.current];
    if (!pg) return;

    if (action === 'rot') {
      if (pg.annots.length > 0) {
        showToast('دوّر الصفحة قبل إضافة أي عناصر عليها');
        return;
      }
      commit();
      pg.extra = (pg.extra + 90) % 360;
    } else if (action === 'dup') {
      commit();
      list.splice(curRef.current + 1, 0, { ...pg, annots: pg.annots.map(cloneAnnot) });
      curRef.current++;
    } else if (action === 'mvL') {
      if (curRef.current < 1) return;
      commit();
      [list[curRef.current - 1], list[curRef.current]] = [list[curRef.current], list[curRef.current - 1]];
      curRef.current--;
    } else if (action === 'mvR') {
      if (curRef.current > list.length - 2) return;
      commit();
      [list[curRef.current + 1], list[curRef.current]] = [list[curRef.current], list[curRef.current + 1]];
      curRef.current++;
    } else if (action === 'blank') {
      commit();
      list.splice(curRef.current + 1, 0, { src: 1, blank: true, inh: 0, extra: 0, annots: [] });
      curRef.current++;
    } else if (action === 'del') {
      if (list.length < 2) {
        showToast('لا يمكن حذف الصفحة الوحيدة');
        return;
      }
      commit();
      list.splice(curRef.current, 1);
      curRef.current = Math.min(curRef.current, list.length - 1);
    }

    selRef.current = null;
    await showPage();
    await buildPageThumbnails();
  };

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
    : ['text', 'pen', 'hl', 'shape'].includes(activeTool);

  const currentColor = sel
    ? sel.hl
      ? sel.fill || '#FFD400'
      : sel.color || '#000000'
    : activeTool === 'hl' && P.color === '#000000'
    ? '#FFD400'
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

  return (
    <div className="clay-card p-3 sm:p-5 space-y-4 relative bg-[#EEF2F7]">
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

      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-black font-ios shadow-lg">
          {toastMsg}
        </div>
      )}

      {!hasDoc ? (
        <div className="py-10 sm:py-14 px-3 max-w-xl mx-auto text-center space-y-5">
          <div className="w-16 h-16 rounded-3xl clay-apple-blue text-white flex items-center justify-center mx-auto shadow-md">
            <Upload className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg sm:text-xl font-black font-decorative text-slate-900">
              محرر مستندات PDF الاحترافي
            </h2>
            <p className="text-xs sm:text-sm font-ios text-slate-600">
              حرر صفحاتك، أضف توقيعك، نصوصك، وأشكالَك الهندسية محليًا وبأمان تام دون رفع أي ملف للخارج.
            </p>
          </div>

          <label className="flex flex-col items-center justify-center gap-2 min-h-[175px] p-6 rounded-3xl clay-inset cursor-pointer hover:ring-2 hover:ring-indigo-400/60 transition">
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(e) => {
                void handleFileUpload(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <div className="text-sm sm:text-base font-black font-ios text-slate-900">
              اضغط لاختيار ملف PDF للتحرير أو اسحبه وأفلته هنا
            </div>
            <div className="text-xs font-ios text-slate-500">مستندات PDF بجميع الأحجام</div>
          </label>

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

          {statusMsg && (
            <p className="text-xs font-bold font-ios text-indigo-600 min-h-[18px]">{statusMsg}</p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Professional Top Action & Toolbar Header */}
          <div className="clay-inset px-4 py-3 rounded-2xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setThumbsOpen(!thumbsOpen)}
                title="لوحة المصغرات"
                aria-label="إظهار أو إخفاء مصغرات الصفحات"
                className="w-10 h-10 rounded-xl clay-btn flex items-center justify-center text-slate-700 hover:text-indigo-700 cursor-pointer shrink-0"
              >
                {thumbsOpen ? <PanelLeftClose className="w-5 h-5" /> : <PanelLeftOpen className="w-5 h-5" />}
              </button>

              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-black font-ios text-slate-900 truncate max-w-[160px] sm:max-w-[280px]">
                  {fname}.pdf
                </div>
                <div className="text-[11px] font-ios text-slate-500">
                  {pageCount} صفحة · نسبة العرض {zoomPct}%
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setHasDoc(false);
                  void pdfDocRef.current?.destroy?.();
                  pdfDocRef.current = null;
                  srcBytesRef.current = null;
                  pagesRef.current = [];
                  histRef.current = [];
                  futRef.current = [];
                  selRef.current = null;
                }}
                className="px-3 py-1.5 rounded-full clay-btn text-[11px] font-bold font-ios text-slate-600 cursor-pointer shrink-0"
              >
                فتح ملف آخر
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                disabled={!canUndo}
                onClick={handleUndo}
                title="تراجع"
                aria-label="تراجع"
                className="w-9 h-9 rounded-xl clay-btn flex items-center justify-center text-slate-700 disabled:opacity-30 cursor-pointer"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!canRedo}
                onClick={handleRedo}
                title="إعادة"
                aria-label="إعادة"
                className="w-9 h-9 rounded-xl clay-btn flex items-center justify-center text-slate-700 disabled:opacity-30 cursor-pointer"
              >
                <Redo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  zoomRef.current = Math.min(4, zoomRef.current * 1.25);
                  setZoomPct(Math.round(zoomRef.current * 100));
                  void showPage();
                }}
                title="تكبير"
                aria-label="تكبير"
                className="w-9 h-9 rounded-xl clay-btn flex items-center justify-center text-slate-700 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  zoomRef.current = Math.max(0.5, zoomRef.current / 1.25);
                  setZoomPct(Math.round(zoomRef.current * 100));
                  void showPage();
                }}
                title="تصغير"
                aria-label="تصغير"
                className="w-9 h-9 rounded-xl clay-btn flex items-center justify-center text-slate-700 cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleSavePdf()}
                className="min-h-[40px] px-5 rounded-xl clay-apple-blue text-xs sm:text-sm font-black font-ios text-white inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>{saveLabel}</span>
              </button>
            </div>
          </div>

          {/* Main Workspace Layout (Sidebar + Preview Canvas + Properties) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
            {/* Left/Sidebar: Thumbnails & Page Operations */}
            {thumbsOpen && (
              <div className="lg:col-span-3 clay-inset p-3.5 rounded-2xl space-y-3 max-h-[620px] flex flex-col">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black font-ios text-slate-800">إدارة وترتيب الصفحات</span>
                  <span className="text-[11px] font-mono font-bold text-indigo-600">{pageCount} صفحات</span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 pb-1">
                  <button
                    type="button"
                    onClick={() => void handlePageAction('rot')}
                    className="min-h-[34px] rounded-xl clay-btn text-[11px] font-bold font-ios inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <RotateCw className="w-3 h-3" />
                    <span>تدوير</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handlePageAction('dup')}
                    className="min-h-[34px] rounded-xl clay-btn text-[11px] font-bold font-ios inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>نسخ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handlePageAction('blank')}
                    className="min-h-[34px] rounded-xl clay-btn text-[11px] font-bold font-ios inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>فاضية</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handlePageAction('del')}
                    className="min-h-[34px] rounded-xl clay-btn text-[11px] font-bold font-ios text-rose-600 inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>حذف</span>
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
                  {loadingThumbs ? (
                    <div className="text-center py-10 text-xs font-bold font-ios text-slate-500">
                      جاري تجهيز المصغرات...
                    </div>
                  ) : (
                    pageThumbs.map((srcUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          curRef.current = idx;
                          selRef.current = null;
                          void showPage();
                        }}
                        className={`w-full clay-card p-2 rounded-xl text-center cursor-pointer transition ${
                          idx === curPage ? 'ring-2 ring-indigo-600 bg-white' : ''
                        }`}
                      >
                        {srcUrl ? (
                          <img src={srcUrl} alt={`صفحة ${idx + 1}`} className="w-full rounded-lg bg-white" />
                        ) : (
                          <div className="aspect-[3/4] rounded-lg bg-white" />
                        )}
                        <span className="block mt-1 text-[11px] font-black font-mono text-slate-700">
                          {idx + 1}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Center Stage: Document Viewer */}
            <div className={thumbsOpen ? 'lg:col-span-9 space-y-3' : 'lg:col-span-12 space-y-3'}>
              <div
                ref={stageRef}
                onScroll={() => {
                  if (selRef.current) placeBar();
                }}
                className="relative overflow-auto rounded-2xl bg-[#E2E8F2] p-4 sm:p-6 h-[58vh] min-h-[420px] max-h-[660px] shadow-inner flex items-center justify-center"
              >
                <div
                  ref={pageBoxRef}
                  dir="ltr"
                  className="relative mx-auto bg-white shadow-2xl rounded-sm"
                >
                  <canvas ref={baseCanvasRef} className="block w-full h-auto" />
                  <canvas
                    ref={overCanvasRef}
                    onPointerDown={handleCanvasPointerDown}
                    onPointerMove={handleCanvasPointerMove}
                    onPointerUp={endCanvasDrag}
                    onPointerCancel={endCanvasDrag}
                    onDoubleClick={() => {
                      if (toolRef.current === 'select' && selRef.current?.type === 'text') {
                        openTextPrompt(0, 0, selRef.current);
                      }
                    }}
                    style={{
                      touchAction: ['pen', 'hl', 'shape', 'erase', 'select'].includes(activeTool)
                        ? 'none'
                        : 'pan-x pan-y',
                    }}
                    className="absolute inset-0 w-full h-full cursor-crosshair"
                  />
                </div>

                {/* Floating Selection Bar */}
                <div
                  ref={selBarRef}
                  dir="ltr"
                  style={{ display: 'none' }}
                  className="absolute z-10 flex items-center gap-1 bg-white/95 backdrop-blur-sm rounded-full p-1 shadow-xl border border-slate-200"
                >
                  {sel?.type === 'text' && (
                    <button
                      type="button"
                      onClick={() => openTextPrompt(0, 0, sel)}
                      title="تعديل النص"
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

              {/* Page Pager Bar */}
              <div className="flex items-center justify-center gap-2">
                <div dir="ltr" className="clay-inset px-3 py-1.5 rounded-full inline-flex items-center gap-3">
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
                    className="w-8 h-8 rounded-full clay-btn flex items-center justify-center disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-black font-mono text-slate-800 min-w-[64px] text-center">
                    {curPage + 1} / {pageCount}
                  </span>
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
                    className="w-8 h-8 rounded-full clay-btn flex items-center justify-center disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Properties Inspector Panel */}
              {showPropsPanel && (
                <div className="clay-inset p-3.5 rounded-2xl space-y-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-[11px] font-black font-ios text-slate-500 min-w-[46px]">اللون</span>
                    <div dir="ltr" className="flex items-center gap-1.5 flex-wrap flex-1">
                      {allSwatches.map((c) => {
                        const isOn = currentColor.toLowerCase() === c.toLowerCase();
                        return (
                          <button
                            key={`c-${c}`}
                            type="button"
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
                            className={`w-6 h-6 rounded-full border border-slate-300 cursor-pointer ${
                              isOn ? 'ring-2 ring-indigo-600 ring-offset-2' : ''
                            }`}
                          />
                        );
                      })}
                      <button
                        type="button"
                        title="لون مخصص"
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
                        className="w-6 h-6 rounded-full border border-slate-300 bg-gradient-to-tr from-rose-500 via-amber-400 to-indigo-600 flex items-center justify-center cursor-pointer"
                      >
                        <span className="w-2.5 h-2.5 rounded-full bg-white" />
                      </button>
                    </div>
                  </div>

                  {isShapeProp && !isLineProp && (
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-[11px] font-black font-ios text-slate-500 min-w-[46px]">التعبئة</span>
                      <div dir="ltr" className="flex items-center gap-1.5 flex-wrap flex-1">
                        <button
                          type="button"
                          title="بدون تعبئة"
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
                          className={`w-6 h-6 rounded-full bg-white border border-slate-400 relative overflow-hidden cursor-pointer ${
                            (selRef.current ? selRef.current.fill : P.fill) === null
                              ? 'ring-2 ring-indigo-600 ring-offset-2'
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
                              className={`w-6 h-6 rounded-full border border-slate-300 cursor-pointer ${
                                isOn ? 'ring-2 ring-indigo-600 ring-offset-2' : ''
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {!(isHlProp && sel) && (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-black font-ios text-slate-500 min-w-[46px]">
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
                          className="flex-1 accent-indigo-600"
                        />
                        <span className="text-xs font-black font-mono text-slate-700 w-8 text-center">
                          {Math.round(currentSizeVal)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-black font-ios text-slate-500 min-w-[46px]">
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
                        className="flex-1 accent-indigo-600"
                      />
                      <span className="text-xs font-black font-mono text-slate-700 w-10 text-center">
                        {currentAlphaPct}%
                      </span>
                    </div>
                  </div>

                  {isTextProp && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-black font-ios text-slate-500 min-w-[46px]">الخط</span>
                      <div className="flex items-center gap-1 flex-wrap">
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
                            className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                              currentFont === f.id
                                ? 'clay-pill-active text-indigo-700'
                                : 'clay-btn text-slate-600'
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
                          className={`px-3 py-1 rounded-full text-xs font-black cursor-pointer ${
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
                      <span className="text-[11px] font-black font-ios text-slate-500 min-w-[46px]">الشكل</span>
                      <div className="flex items-center gap-1 flex-wrap">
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
                            className={`px-3 py-1 rounded-full text-xs font-bold font-ios cursor-pointer ${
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
                      <span className="text-[11px] font-black font-ios text-slate-500 min-w-[46px]">النمط</span>
                      <div className="flex items-center gap-1">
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
                            className={`px-3 py-1 rounded-full text-xs font-bold font-ios cursor-pointer ${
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
              )}

              {/* Bottom Editor Toolbar */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1">
                {(
                  [
                    { id: 'select', label: 'تحديد', icon: <MousePointer2 className="w-4 h-4" /> },
                    { id: 'text', label: 'نص', icon: <TypeIcon className="w-4 h-4" /> },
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
                      className={`min-w-[64px] min-h-[50px] px-3 rounded-2xl flex flex-col items-center justify-center gap-1 text-[11px] font-black font-ios shrink-0 transition cursor-pointer ${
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
            </div>
          </div>
        </div>
      )}

      {/* Text Input Modal */}
      {textModal.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="clay-card max-w-md w-full p-5 space-y-3 bg-[#EEF2F7]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black font-ios text-slate-900">
                {textModal.editing ? 'تعديل النص' : 'أضف نصًا'}
              </h3>
              <button
                type="button"
                onClick={() => setTextModal((prev) => ({ ...prev, open: false }))}
                className="w-8 h-8 rounded-full clay-btn flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              autoFocus
              value={textModal.value}
              onChange={(e) => setTextModal((prev) => ({ ...prev, value: e.target.value }))}
              placeholder="اكتب النص هنا..."
              className="w-full min-h-[115px] clay-inset rounded-2xl p-3 text-sm font-bold font-ios text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTextModal((prev) => ({ ...prev, open: false }))}
                className="flex-1 min-h-[42px] rounded-full clay-btn text-xs font-black font-ios text-slate-700 cursor-pointer"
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
                  } else {
                    const Pnow = propsRef.current;
                    const created: Annot = {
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
                className="flex-1 min-h-[42px] rounded-full clay-apple-blue text-xs font-black font-ios text-white cursor-pointer"
              >
                حفظ النص
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Signature Pad Modal */}
      {signModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="clay-card max-w-lg w-full p-5 space-y-3 bg-[#EEF2F7]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black font-ios text-slate-900">توقيعك بخط اليد</h3>
              <button
                type="button"
                onClick={() => {
                  setSignModalOpen(false);
                  selectTool('select');
                }}
                className="w-8 h-8 rounded-full clay-btn flex items-center justify-center cursor-pointer"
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
                    className={`w-6 h-6 rounded-full border border-slate-300 cursor-pointer ${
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
                className="flex-1 min-h-[42px] rounded-full clay-btn text-xs font-black font-ios text-slate-700 cursor-pointer"
              >
                مسح
              </button>
              <button
                type="button"
                onClick={addSignature}
                className="flex-1 min-h-[42px] rounded-full clay-apple-blue text-xs font-black font-ios text-white cursor-pointer"
              >
                إضافة التوقيع للمستند
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Color Picker Modal */}
      {pickerModal.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="clay-card max-w-sm w-full p-5 space-y-3 bg-[#EEF2F7]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black font-ios text-slate-900">اختر لونًا مخصصًا</h3>
              <button
                type="button"
                onClick={() => setPickerModal((prev) => ({ ...prev, open: false }))}
                className="w-8 h-8 rounded-full clay-btn flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              ref={pickerBoxRef}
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
                className="flex-1 min-h-[42px] rounded-full clay-btn text-xs font-black font-ios text-slate-700 cursor-pointer"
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
                className="flex-1 min-h-[42px] rounded-full clay-apple-blue text-xs font-black font-ios text-white cursor-pointer"
              >
                تم
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save Result Modal */}
      {saveResult && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="clay-card max-w-md w-full p-6 text-center space-y-4 bg-[#EEF2F7]">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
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
              className="w-full min-h-[40px] rounded-full clay-btn text-xs font-bold font-ios text-slate-600 cursor-pointer"
            >
              متابعة التعديل بالمحرر
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
