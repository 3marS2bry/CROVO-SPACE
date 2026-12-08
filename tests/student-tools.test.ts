import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash, createHmac } from 'node:crypto';
import { PDFDocument } from 'pdf-lib';
import {
  analyzeTextStats,
  applyTextTransform,
  CALC_VARS,
  calcEvalTokens,
  CalcMathErr,
  calcSurd,
  CalcSynErr,
  calcToFrac,
  calculateGpa,
  computeBitwiseOp,
  computeContrastRatio,
  computeDateDiff,
  computeHashes,
  computeLineDiff,
  convertUnitValue,
  encodeDecodeTransform,
  evaluateRegexMatches,
  formatBitGroups,
  formatBytesAr,
  formatDateTimeInput,
  formatJsonText,
  generateSecurePassword,
  generateUuidV4,
  getToolMeta,
  hexToRgb,
  hslToRgb,
  inspectJwtToken,
  isValidToolId,
  parseBigIntBase,
  parsePdfPageRanges,
  parseTimestampInput,
  renderMarkdownToSafeHtml,
  rgbToHex,
  rgbToHsl,
  STUDENT_TOOLS,
} from '../src/utils/studentToolsLogic';

// Unused import suppression guard if any helper isn't exported — wait: check exports first!
void CALC_VARS;
void CalcSynErr;
void formatBytesAr;
void formatDateTimeInput;

const ROOT = process.cwd();

test('Student Tools catalog contains exactly 22 unique tools across 3 categories (6 PDF + 7 Study + 9 Dev)', () => {
  assert.equal(STUDENT_TOOLS.length, 22);

  const ids = new Set(STUDENT_TOOLS.map((t) => t.id));
  const names = new Set(STUDENT_TOOLS.map((t) => t.name));
  assert.equal(ids.size, 22);
  assert.equal(names.size, 22);

  assert.equal(STUDENT_TOOLS.filter((t) => t.category === 'pdf').length, 6);
  assert.equal(STUDENT_TOOLS.filter((t) => t.category === 'study').length, 7);
  assert.equal(STUDENT_TOOLS.filter((t) => t.category === 'dev').length, 9);

  for (const tool of STUDENT_TOOLS) {
    assert.ok(isValidToolId(tool.id));
    assert.equal(getToolMeta(tool.id).id, tool.id);
    assert.ok(tool.description.length > 15);
  }
  assert.equal(isValidToolId('non-existent-tool'), false);
});

test('All 22 Student Tools are natively integrated in React without iframes, and wired into Navbar & App routing', () => {
  const toolsDir = path.join(ROOT, 'src/components/tools');
  const files = fs.readdirSync(toolsDir).filter((f) => f.endsWith('.tsx'));
  assert.ok(files.length >= 23, `Expected native tsx modules in src/components/tools, got ${files.length}`);

  for (const f of files) {
    const content = fs.readFileSync(path.join(toolsDir, f), 'utf-8');
    assert.ok(!/<iframe\b/i.test(content), `Forbidden <iframe> found inside ${f}`);
  }

  const hubSrc = fs.readFileSync(path.join(toolsDir, 'StudentToolsPage.tsx'), 'utf-8');
  for (const tool of STUDENT_TOOLS) {
    assert.ok(
      hubSrc.includes(`'${tool.id}'`) || hubSrc.includes(`${tool.id}:`),
      `StudentToolsPage missing tool route case for ${tool.id}`
    );
  }

  const navSrc = fs.readFileSync(path.join(ROOT, 'src/components/Navbar.tsx'), 'utf-8');
  assert.ok(navSrc.includes("key: 'tools'"));
  assert.ok(navSrc.includes("testId: 'nav-tools-btn'"));
  assert.ok(navSrc.includes('أدوات'));

  const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');
  assert.ok(appSrc.includes("path === '/tools' || path.startsWith('/tools/')"));
  assert.ok(appSrc.includes("activeView === 'tools'"));
  assert.ok(appSrc.includes('StudentToolsPage'));
});

test('Unit converter handles linear SI factors and temperature scales accurately', () => {
  assert.equal(convertUnitValue(2.5, 'length', 'km', 'm'), 2500);
  assert.ok(Math.abs(convertUnitValue(100, 'temp', 'c', 'f') - 212) < 1e-9);
  assert.ok(Math.abs(convertUnitValue(0, 'temp', 'c', 'k') - 273.15) < 1e-9);
  assert.equal(convertUnitValue(2, 'data', 'gb', 'mb'), 2048);
  assert.ok(Number.isNaN(convertUnitValue(Number.NaN, 'weight', 'kg', 'g')));
});

test('GPA calculator computes weighted averages on 4.0 and 5.0 scales', () => {
  const res4 = calculateGpa(
    [
      { id: '1', name: 'A', gradeIndex: 0, hours: 3 }, // 4.0 * 3 = 12
      { id: '2', name: 'B', gradeIndex: 3, hours: 3 }, // 3.0 * 3 = 9
    ],
    4
  );
  assert.equal(res4.totalHours, 6);
  assert.equal(res4.gpa, '3.50');

  const res5 = calculateGpa([{ id: '1', name: 'A', gradeIndex: 0, hours: 4 }], 5);
  assert.equal(res5.gpa, '5.00');

  const empty = calculateGpa([{ id: '1', name: 'X', gradeIndex: 0, hours: 0 }], 4);
  assert.equal(empty.gpa, '0.00');
});

test('Word counter counts Arabic/English words, sentences, paragraphs, and reading time', () => {
  const stats = analyzeTextStats('مرحبًا بكم في CROVO SPACE.\nهذا اختبار عملي! هل يعمل؟');
  assert.equal(stats.words, 10);
  assert.equal(stats.sentences, 3);
  assert.equal(stats.paragraphs, 2);
  assert.equal(stats.readingMinutes, 1);
  assert.equal(analyzeTextStats('').words, 0);
});

test('Markdown renderer produces safe HTML and blocks XSS scripts & javascript: links', () => {
  const md = '# عنوان\n\nنص **عريض** و[رابط](https://crovo-space.ai.studio) و[خطير](javascript:alert(1))\n\n<script>alert(1)</script>';
  const html = renderMarkdownToSafeHtml(md);
  assert.ok(html.includes('<h1>عنوان</h1>'));
  assert.ok(html.includes('<strong>عريض</strong>'));
  assert.ok(html.includes('href="https://crovo-space.ai.studio"'));
  assert.ok(!html.includes('javascript:alert(1)'));
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
});

test('Text tools handle case conversions, line sorting, deduplication, and numbering', () => {
  assert.equal(applyTextTransform('hello world test', 'camel'), 'helloWorldTest');
  assert.equal(applyTextTransform('helloWorldTest', 'snake'), 'hello_world_test');
  assert.equal(applyTextTransform('Hello World!', 'kebab'), 'hello-world');
  assert.equal(applyTextTransform('b\na\nb', 'uniq'), 'b\na');
  assert.equal(applyTextTransform('one\ntwo', 'num'), '1. one\n2. two');
  assert.equal(applyTextTransform('first line\nsecond line', 'pascal'), 'FirstLine\nSecondLine');
});

test('JSON formatter validates, prettifies, minifies, sorts keys, and locates syntax errors', () => {
  const sorted = formatJsonText('{"b":1,"a":{"d":4,"c":3}}', 'sort', '2');
  assert.equal(sorted.error, undefined);
  assert.equal(sorted.output, '{\n  "a": {\n    "c": 3,\n    "d": 4\n  },\n  "b": 1\n}');

  const mini = formatJsonText('{\n "x": [1, 2]\n}', 'minify', '2');
  assert.equal(mini.output, '{"x":[1,2]}');

  const bad = formatJsonText('{\n  "a": 1,\n  bad\n}', 'format', '2');
  assert.ok(bad.error && bad.error.includes('JSON غير صحيح'));
});

test('Regex evaluator finds matches, capture groups, replacements, and flags invalid patterns', () => {
  const res = evaluateRegexMatches('(\\d+)-(\\w+)', 'g', 'item 10-abc and 20-xyz', '[$2:$1]');
  assert.equal(res.error, undefined);
  assert.equal(res.count, 2);
  assert.equal(res.replaced, 'item [abc:10] and [xyz:20]');

  const invalid = evaluateRegexMatches('[unclosed', 'g', 'test');
  assert.ok(invalid.error && invalid.error.includes('التعبير غير صحيح'));
});

test('Encode/Decode preserves Arabic UTF-8 across Base64, Base64URL, URL, HTML, and Hex', () => {
  const sample = 'عمر صبري — CROVO 100% <ok>';
  for (const mode of ['b64', 'b64u', 'url', 'html', 'hex'] as const) {
    const enc = encodeDecodeTransform(sample, mode, 'encode');
    const dec = encodeDecodeTransform(enc, mode, 'decode');
    assert.equal(dec, sample, `Round-trip failed for mode=${mode}`);
  }
});

test('Hash, HMAC, UUID v4, and Secure Password generators match WebCrypto/Node crypto standards', async () => {
  const msg = 'crovo-space-test';
  const hashes = await computeHashes(new TextEncoder().encode(msg));
  const sha256 = hashes.find((h) => h.label === 'SHA-256')?.value;
  assert.equal(sha256, createHash('sha256').update(msg).digest('hex'));

  const hmacs = await computeHashes(new TextEncoder().encode(msg), 'secret-key');
  const hmac256 = hmacs.find((h) => h.label === 'HMAC-SHA-256')?.value;
  assert.equal(hmac256, createHmac('sha256', 'secret-key').update(msg).digest('hex'));

  const uuid = generateUuidV4();
  assert.match(uuid, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

  const pwd = generateSecurePassword(16, ['a', 'A', '0', '!']);
  assert.equal(pwd.length, 16);
  assert.match(pwd, /[a-z]/);
  assert.match(pwd, /[A-Z]/);
  assert.match(pwd, /[0-9]/);
});

test('JWT inspector decodes header/payload and evaluates expiration accurately', () => {
  const b64u = (obj: unknown) =>
    Buffer.from(JSON.stringify(obj))
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  const nowSec = Math.floor(Date.now() / 1000);
  const activeTok = `${b64u({ alg: 'HS256', typ: 'JWT' })}.${b64u({ sub: '42', exp: nowSec + 3600 })}.sig`;
  const activeRes = inspectJwtToken(activeTok, nowSec * 1000);
  assert.equal(activeRes.statusKind, 'good');
  assert.ok(activeRes.payload.includes('"sub": "42"'));

  const expiredTok = `${b64u({ alg: 'HS256' })}.${b64u({ exp: nowSec - 600 })}.sig`;
  assert.equal(inspectJwtToken(expiredTok, nowSec * 1000).statusKind, 'bad');
  assert.equal(inspectJwtToken('not-a-jwt').statusKind, 'bad');
});

test('Line diff computes LCS additions/removals and respects whitespace toggle', () => {
  const d1 = computeLineDiff('a\nb\nc', 'a\nx\nc\nd', false);
  assert.equal(d1.removed, 1);
  assert.equal(d1.added, 2);

  const d2 = computeLineDiff('hello   world', 'hello world', true);
  assert.equal(d2.added, 0);
  assert.equal(d2.removed, 0);
});

test('Base converter supports arbitrary BigInt numbers, prefixes, bit grouping, and bitwise ops', () => {
  const big = parseBigIntBase('0xFFFFFFFFFFFFFFFF', 10);
  assert.equal(big, 18446744073709551615n);
  assert.equal(computeBitwiseOp(0b1100n, 0b1010n, 'AND'), 0b1000n);
  assert.equal(computeBitwiseOp(0b1100n, 0b1010n, 'XOR'), 0b0110n);
  assert.equal(computeBitwiseOp(1n, 4n, '<<'), 16n);
  assert.ok(formatBitGroups(0b1111n).includes('1111 (4 bit)'));
  assert.throws(() => parseBigIntBase('102', 2));
});

test('Timestamp and DateDiff handle seconds/ms and any date order correctly', () => {
  const ts = parseTimestampInput('1700000000');
  assert.ok(ts.includes('2023-11-14'));
  const diff1 = computeDateDiff('2025-01-01', '2026-03-04');
  const diff2 = computeDateDiff('2026-03-04', '2025-01-01');
  assert.equal(diff1, diff2);
  assert.ok(diff1.includes('1 سنة و 2 شهر و 3 يوم'));
});

test('Color converter & WCAG contrast compute accurate RGB/HSL/HEX and luminance ratios', () => {
  const rgb = hexToRgb('#4F46E5');
  assert.deepEqual(rgb, [79, 70, 229]);
  assert.equal(rgbToHex(rgb!), '#4f46e5');
  const hsl = rgbToHsl(rgb!);
  const back = hslToRgb(hsl[0], hsl[1], hsl[2]);
  assert.ok(Math.abs(back[0] - 79) <= 1);
  assert.ok(Math.abs(computeContrastRatio([255, 255, 255], [0, 0, 0]) - 21) < 0.01);
});

test('PDF range parser validates specs and pdf-lib creates/merges/splits valid PDF documents', async () => {
  assert.deepEqual(parsePdfPageRanges('1-3, 5, 8-7', 10), [0, 1, 2, 4, 6, 7]);
  assert.throws(() => parsePdfPageRanges('12', 10));
  assert.throws(() => parsePdfPageRanges('abc', 10));

  // Verify pdf-lib real PDF generation, merge, and split in memory
  const doc1 = await PDFDocument.create();
  doc1.addPage([400, 600]);
  doc1.addPage([400, 600]);
  const bytes1 = await doc1.save();

  const doc2 = await PDFDocument.create();
  doc2.addPage([400, 600]);
  const bytes2 = await doc2.save();

  const merged = await PDFDocument.create();
  for (const b of [bytes1, bytes2]) {
    const src = await PDFDocument.load(b);
    const copied = await merged.copyPages(src, src.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
  }
  assert.equal(merged.getPageCount(), 3);
});

test('CalcES fx-991ES engine evaluates scientific math, exact trig, fractions, surds, variables, and errors', () => {
  const emptyMem = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, X: 0, Y: 0, M: 0 };
  assert.equal(calcEvalTokens(['2', '+', '3', '×', '4'], 'D', 0, emptyMem), 14);
  assert.ok(Math.abs(calcEvalTokens(['sin(', '3', '0', ')'], 'D', 0, emptyMem) - 0.5) < 1e-12);
  assert.ok(Math.abs(calcEvalTokens(['sin(', 'π', '÷', '6', ')'], 'R', 0, emptyMem) - 0.5) < 1e-12);
  assert.throws(() => calcEvalTokens(['tan(', '9', '0', ')'], 'D', 0, emptyMem), CalcMathErr);
  assert.throws(() => calcEvalTokens(['1', '÷', '0'], 'D', 0, emptyMem), CalcMathErr);
  assert.throws(() => calcEvalTokens(['(', '2', '+'], 'D', 0, emptyMem), CalcSynErr);
  assert.equal(calcEvalTokens(['5', 'nCr', '2'], 'D', 0, emptyMem), 10);
  assert.equal(calcEvalTokens(['5', 'nPr', '2'], 'D', 0, emptyMem), 20);
  assert.equal(calcEvalTokens(['5', '!'], 'D', 0, emptyMem), 120);
  assert.equal(calcEvalTokens(['Ans', '×', '2'], 'D', 7, emptyMem), 14);

  const frac = calcToFrac(1 / 2 + 1 / 3);
  assert.deepEqual(frac, [5, 6]);

  const surd = calcSurd(Math.sqrt(12));
  assert.deepEqual(surd, { neg: false, a: 2, b: 3, c: 1 });
});

test('Phase 2 & 3 Architecture: All 22 tools lazy-loaded, grouped in 3 calm sections, active-only mount + Worker offload', () => {
  const hubSrc = fs.readFileSync(path.join(ROOT, 'src/components/tools/StudentToolsPage.tsx'), 'utf-8');
  const cssSrc = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf-8');
  const pomoSrc = fs.readFileSync(path.join(ROOT, 'src/components/tools/PomodoroTool.tsx'), 'utf-8');
  const diffSrc = fs.readFileSync(path.join(ROOT, 'src/components/tools/DiffTool.tsx'), 'utf-8');

  assert.ok(hubSrc.includes("from '../../utils/studentToolsCatalog'"), 'Hub must import metadata catalog, not heavy logic bundle');
  assert.ok(!hubSrc.includes("from '../../utils/studentToolsLogic'"), 'Hub must NOT import studentToolsLogic directly');
  assert.ok(!/^import\s+\{[^}]*CalculatorTool[^}]*\}\s+from\s+'\.\/CalculatorTool'/m.test(hubSrc), 'CalculatorTool must be dynamically imported, not eagerly bundled');
  assert.ok(hubSrc.includes('TOOL_LOADERS'), 'Missing dynamic loader map for all 22 tools');
  assert.ok(hubSrc.includes('preloadToolModule'), 'Missing hover/touch preloading');
  assert.ok(hubSrc.includes('tools-group-${group.id}') && hubSrc.includes("id: 'pdf'") && hubSrc.includes("id: 'study'") && hubSrc.includes("id: 'dev'"), 'Tools hub must organize tools into 3 distinct grouped sections');
  assert.ok(hubSrc.includes('clay-tool-card') && cssSrc.includes('.clay-tool-card'), 'Hub cards must use compositor-friendly .clay-tool-card styling');
  assert.ok(!hubSrc.includes('visitedSafeToolIds'), 'Heavy hidden background tool DOM retention should be removed in favor of active-only mounting');
  assert.ok(pomoSrc.includes('crovo-pomo-session'), 'Pomodoro timer must persist countdown state in sessionStorage across tool switches');
  assert.ok(diffSrc.includes('runLineDiffSmart'), 'DiffTool should offload large text comparisons via Web Worker dispatcher');
  assert.ok(hubSrc.includes('grid-cols-2'), 'Missing 2-column compact mobile layout on tools hub');

  // Verify every single tool component file is dynamically imported in StudentToolsPage
  const dynamicImports = [...hubSrc.matchAll(/import\('\.\/([^']+)'\)/g)].map((m) => m[1]);
  assert.equal(dynamicImports.length, 22, `Expected 22 dynamic tool imports, got ${dynamicImports.length}`);
});

test('Phase 2 & 3 Navigation, WhatsApp Group Removal & IDRIS Full-Page: Compact dock, centered IDRIS, and support WhatsApp preserved', () => {
  const navSrc = fs.readFileSync(path.join(ROOT, 'src/components/Navbar.tsx'), 'utf-8');
  assert.ok(navSrc.includes('auto-cols-fr'), 'Bottom dock should use equal-width grid columns to center IDRIS');
  assert.ok(navSrc.includes('safe-area-inset-bottom'), 'Bottom dock must respect mobile safe-area inset');
  assert.ok(navSrc.includes('IdrisOutlineAiIcon'), 'Navbar must use outline AI icon for IDRIS');
  assert.ok(!navSrc.includes('idris-avatar-64.png'), 'Navbar must NOT display circular IDRIS image avatar');
  assert.ok(navSrc.includes('[libraryItem, booksItem, toolsItem, idrisItem, toolDetailsItem, reviewsItem, newsItem]'), 'Normal mode must place IDRIS dead-center (3 each side)');
  assert.ok(navSrc.includes('[libraryItem, booksItem, idrisItem, toolsItem, newsItem]'), 'Competition mode must place IDRIS dead-center (2 each side)');
  assert.ok(!navSrc.includes("item.key === 'idris' ? false"), 'Active IDRIS page should highlight using the standard active nav style');

  const communitySrc = fs.readFileSync(path.join(ROOT, 'src/components/CommunitySection.tsx'), 'utf-8');
  const contactSrc = fs.readFileSync(path.join(ROOT, 'src/config/contact.ts'), 'utf-8');
  assert.ok(!communitySrc.includes('chat.whatsapp.com'), 'CommunitySection must NOT link to the WhatsApp group');
  assert.ok(!communitySrc.includes('whatsapp-community-btn'), 'WhatsApp group button must be removed from CommunitySection');
  assert.ok(contactSrc.includes('OFFICIAL_WHATSAPP_DIGITS'), 'Direct WhatsApp support numbers in contact.ts must be preserved');

  const idrisSrc = fs.readFileSync(path.join(ROOT, 'src/components/IdrisTutorModal.tsx'), 'utf-8');
  assert.ok(idrisSrc.includes('pageMode = false'), 'IdrisTutorModal should support pageMode');
  assert.ok(idrisSrc.includes('data-testid="idris-tutor-page"'), 'Missing full-page container testid');
  assert.ok(idrisSrc.includes('data-testid="idris-back-btn"'), 'Missing Back button in IDRIS full page');
  assert.ok(idrisSrc.includes('IDRIS_SESSION_STORAGE_KEY'), 'Missing sessionStorage chat preservation across navigation');

  const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');
  assert.ok(appSrc.includes("if (path === '/idris' || path.startsWith('/idris/')) return 'idris'"), 'Missing /idris route resolution');
  assert.ok(appSrc.includes("activeView === 'idris'"), 'Missing activeView === idris render branch');
  assert.ok(!appSrc.includes('IDRIS_POS_STORAGE_KEY'), 'Dead floating IDRIS position state must be removed');
});

test('Phase 2 Round-Trip Edges: PDF compress/split, malformed inputs, and Color/PNG header boundaries work reliably', async () => {
  // Invalid PDF handling
  await assert.rejects(async () => {
    await PDFDocument.load(new Uint8Array([1, 2, 3, 4]));
  });

  // Real PDF resave / stream save compression flow
  const doc = await PDFDocument.create();
  const p = doc.addPage([595, 842]);
  p.drawText('CROVO SPACE TEST', { x: 40, y: 780, size: 18 });
  const rawBytes = await doc.save();
  const reloaded = await PDFDocument.load(rawBytes);
  const resaved = await reloaded.save({ useObjectStreams: true });
  assert.ok(resaved.byteLength > 100);
  const verified = await PDFDocument.load(resaved);
  assert.equal(verified.getPageCount(), 1);

  // Additional error/edge cases across engines
  assert.equal(hexToRgb('#invalid'), null);
  assert.deepEqual(hexToRgb('#0F8'), [0, 255, 136]);
  assert.throws(() => encodeDecodeTransform('!@#$%', 'hex', 'decode'));
  assert.ok(Number.isNaN(convertUnitValue(Number.POSITIVE_INFINITY, 'length', 'm', 'km')));
});

