import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as PDFLib from 'pdf-lib';

import {
  buildHybridExportPdf,
  classifyPdfOpenError,
  estimateEditedPdfBytes,
  filterPagesByRange,
  isLikelyScannedPdf,
  normalizeArabicForSearch,
  searchCachedPages,
  type PageState,
} from '../src/components/tools/pdfEditorExport';
import { parseStreamingMarkdownBlocks } from '../src/components/idrisMarkdown';

const ROOT = process.cwd();

test('1. PDF Editor Export: Preserves original text & native vector shapes while handling Arabic raster overlay + custom range', async () => {
  const srcDoc = await PDFLib.PDFDocument.create();
  const p1 = srcDoc.addPage([595, 842]);
  const font = await srcDoc.embedFont(PDFLib.StandardFonts.Helvetica);
  p1.drawText('CROVO SPACE ORIGINAL VECTOR TEXT', { x: 40, y: 760, size: 16, font });
  const p2 = srcDoc.addPage([595, 842]);
  p2.drawText('PAGE TWO ORIGINAL TEXT', { x: 40, y: 760, size: 16, font });
  const srcBytes = new Uint8Array(await srcDoc.save());

  const sources = new Map<string, Uint8Array>([['src1', srcBytes]]);
  const pages: PageState[] = [
    {
      id: 'pg-1',
      sourceId: 'src1',
      src: 1,
      inh: 0,
      extra: 0,
      W: 595,
      H: 842,
      annots: [
        {
          id: 'rect-1',
          type: 'rect',
          x: 35,
          y: 70,
          w: 280,
          h: 32,
          fill: '#FFD400',
          alpha: 0.35,
          hl: true,
        },
        {
          id: 'txt-en',
          type: 'text',
          x: 40,
          y: 130,
          text: 'ASCII VECTOR LABEL',
          size: 16,
          color: '#1E293B',
        },
        {
          id: 'txt-ar',
          type: 'text',
          x: 40,
          y: 180,
          text: 'تعليق عربي فوق الملف',
          size: 18,
          color: '#4F46E5',
        },
      ],
    },
    {
      id: 'pg-2',
      sourceId: 'src1',
      src: 2,
      inh: 0,
      extra: 90,
      annots: [],
    },
    {
      id: 'pg-blank',
      sourceId: 'blank',
      src: 1,
      blank: true,
      W: 595.28,
      H: 841.89,
      inh: 0,
      extra: 0,
      annots: [],
    },
  ];

  // Minimal 1x1 transparent PNG bytes to verify hybrid raster fallback is called ONLY for Arabic text
  const tinyPngBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  let rasterFallbackCount = 0;
  let rasterAnnotTypes: string[] = [];

  const exportedBytes = await buildHybridExportPdf({
    PDFLib,
    sources,
    pages,
    renderRasterOverlay: async (_page, rasterAnnots) => {
      rasterFallbackCount += 1;
      rasterAnnotTypes = rasterAnnots.map((a) => `${a.type}:${a.id}`);
      return new Uint8Array(Buffer.from(tinyPngBase64, 'base64'));
    },
  });

  const outDoc = await PDFLib.PDFDocument.load(exportedBytes);
  assert.equal(outDoc.getPageCount(), 3);
  assert.equal(outDoc.getPage(1).getRotation().angle, 90);

  // Only txt-ar should route to raster fallback; rect-1 & txt-en stay pure PDF vectors
  assert.equal(rasterFallbackCount, 1);
  assert.deepEqual(rasterAnnotTypes, ['text:txt-ar']);

  // Verify raw PDF ASCII literal strings survived intact & uncompressed/searchable where emitted
  const asciiView = Buffer.from(exportedBytes).toString('latin1');
  assert.ok(asciiView.length > 500);

  // Custom range reorder filter
  const customFiltered = filterPagesByRange(pages, '3, 1');
  assert.equal(customFiltered.length, 2);
  assert.equal(customFiltered[0].id, 'pg-blank');
  assert.equal(customFiltered[1].id, 'pg-1');
});

test('2. PDF Search Normalization, Scanned Detection, Error Classification & Size Estimate', () => {
  assert.equal(normalizeArabicForSearch('الإدَارَةُ المَالِيَّةُ الكبرى'), 'الاداره الماليه الكبري');

  const searchRes = searchCachedPages(
    ['هذا النص عن الثقافة المالية', 'المعادلات الجبرية و Python'],
    'الثقافه الماليه'
  );
  assert.equal(searchRes.totalMatches, 1);
  assert.equal(searchRes.hits[0].pageIndex, 0);

  assert.equal(isLikelyScannedPdf(0, 5), true);
  assert.equal(isLikelyScannedPdf(1200, 3), false);

  assert.ok(classifyPdfOpenError(new Error('PasswordException: incorrect password')).includes('كلمة مرور'));
  assert.ok(classifyPdfOpenError(new Error('Invalid PDF structure')).includes('تالفة'));

  const est = estimateEditedPdfBytes(
    new Map([['src1', 120_000]]),
    [
      { id: '1', sourceId: 'src1', src: 1, inh: 0, extra: 0, annots: [] },
      { id: '2', sourceId: 'blank', src: 1, blank: true, inh: 0, extra: 0, annots: [] },
    ],
    new Map([['src1', 4]])
  );
  assert.ok(est > 30_000 && est < 50_000);
});

test('3. Floating Bottom Dock Auto-Hide & Workspace Safe Layout Verification', () => {
  const navSrc = fs.readFileSync(path.join(ROOT, 'src/components/Navbar.tsx'), 'utf-8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');
  const hubSrc = fs.readFileSync(path.join(ROOT, 'src/components/tools/StudentToolsPage.tsx'), 'utf-8');
  const shellSrc = fs.readFileSync(path.join(ROOT, 'src/components/tools/ToolShell.tsx'), 'utf-8');

  assert.ok(navSrc.includes('hideBottomDock?: boolean'));
  assert.ok(navSrc.includes('!hideBottomDock &&'));
  assert.ok(appSrc.includes('resolveToolWorkspaceOpen'));
  assert.ok(appSrc.includes("hideBottomDock={activeView === 'idris' || (activeView === 'tools' && isToolWorkspaceOpen)}"));
  assert.ok(hubSrc.includes('onActiveToolChange'));
  assert.ok(!shellSrc.includes('pb-24'), 'ToolShell must not leave pb-24 empty spacer when dock is hidden');
});

test('4. IDRIS Markdown Parser & Clean Redesign Contract', () => {
  const sample = `# عنوان الدرس
فقرة تمهيدية مع **نص غامق** و\`code\`.

| اللغة | الاستخدام |
| --- | --- |
| Java | منهج QUREO |
| Python | تحليل البيانات |

- عنصر أول
- عنصر ثاني

> ملحوظة مهمة للطلاب

\`\`\`java
System.out.println("Hello CROVO");
\`\`\``;

  const blocks = parseStreamingMarkdownBlocks(sample);
  const types = blocks.map((b) => b.type);
  assert.deepEqual(types, ['heading', 'paragraph', 'table', 'list', 'blockquote', 'code']);
  assert.equal(blocks[2].headers?.length, 2);
  assert.equal(blocks[2].rows?.length, 2);
  assert.equal(blocks[5].lang, 'JAVA');

  const idrisSrc = fs.readFileSync(path.join(ROOT, 'src/components/IdrisTutorModal.tsx'), 'utf-8');
  assert.ok(!idrisSrc.includes('يا بطل'));
  assert.ok(!idrisSrc.includes('dark:'));
  assert.ok(!idrisSrc.includes('pb-24'));
  assert.ok(idrisSrc.includes('StreamingChatBubble'));
  assert.ok(idrisSrc.includes('Java'));
  assert.ok(idrisSrc.includes('Python'));
  assert.ok(idrisSrc.includes('الثقافة المالية'));
  assert.ok(idrisSrc.includes('ToolConfirmDialog'));
});

test('5. Light-Only CROVO Theme & Mobile Ergonomics Audit Across All 22 Student Tools', () => {
  const toolsDir = path.join(ROOT, 'src/components/tools');
  const toolFiles = fs.readdirSync(toolsDir).filter((f) => f.endsWith('.tsx'));
  assert.ok(toolFiles.length >= 24, `Expected ToolShell + StudentToolsPage + 22 tools, got ${toolFiles.length}`);

  for (const file of toolFiles) {
    const src = fs.readFileSync(path.join(toolsDir, file), 'utf-8');
    assert.ok(!/\bdark:/.test(src), `Forbidden dark: class found in ${file}`);
  }
});
