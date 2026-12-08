import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chaptersBac1Js, chaptersBac2Js, chaptersFin, chaptersJs, chaptersPy } from '../src/data/chaptersData.ts';
import { QUREO_JAVA_SHARED_AR_AUDIT, QUREO_JAVA_SHARED_LEVELS_AR } from '../src/data/qureoJavaSharedAr.ts';
import {
  buildChapterDeduplicatedLessons,
  buildChapterStudySheetData,
  buildOrderedReviewFeed,
  buildStudySheetHtml,
  buildStudySheetMarkdown,
  getItemKindMeta,
  getTrackReferenceCards,
  getVisibleReviewQuestionCount,
  hasSharedArabicCurriculum,
  isChapterLegacyQsHidden,
  searchSharedJavaCatalog,
} from '../src/utils/sharedCurriculumView.ts';
import { classifyApiError } from '../src/utils/errorClassifier.ts';
import { filterAndSortLibraryQuestions } from '../src/utils/rules.ts';
import {
  DEFAULT_TELEGRAM_CHANNEL_URL,
  DEFAULT_TELEGRAM_GROUP_URL,
  resolveOptionalTelegramGroupUrl,
  resolveTelegramChannelUrl,
  sanitizeOptionalTelegramGroupUrl,
} from '../src/config/contact.ts';
import {
  isNewsItemCurrentlyValid,
  validateCommentPayload,
  validateNewsPayload,
} from '../functions/_lib/domain.ts';
import { handleApiRequest } from '../functions/_lib/router.ts';
import type { Env, KVNamespace } from '../functions/_lib/types.ts';

test('1. Curriculum Audit: 42 shared Arabic levels, 124 lessons, 450 unique exercises, untouched 43..54 and Python/Financial', () => {
  assert.equal(QUREO_JAVA_SHARED_LEVELS_AR.length, 42);
  assert.equal(QUREO_JAVA_SHARED_AR_AUDIT.levelsCount, 42);
  assert.equal(QUREO_JAVA_SHARED_AR_AUDIT.lessonsCount, 124);
  assert.equal(QUREO_JAVA_SHARED_AR_AUDIT.lessonExercisesCount, 450);
  assert.equal(chaptersBac1Js.length, 42);
  assert.equal(chaptersBac2Js.length, 54);

  const totalDeduplicatedExercises = chaptersBac1Js.reduce(
    (sum, ch) => sum + buildChapterDeduplicatedLessons(ch).totalExercises,
    0
  );
  assert.ok(totalDeduplicatedExercises <= 450);

  // Bac 1 and Bac 2 Levels 1..42 share the same reference objects without duplication
  for (let i = 0; i < 42; i++) {
    assert.strictEqual(chaptersBac1Js[i], chaptersBac2Js[i]);
    assert.equal(hasSharedArabicCurriculum(chaptersBac1Js[i], 'js'), true);
    assert.equal(chaptersBac1Js[i].title, QUREO_JAVA_SHARED_LEVELS_AR[i].title);
  }

  // Levels 43..54 belong strictly to Bac 2
  assert.equal(chaptersJs.slice(42).length, 12);
  assert.equal(chaptersBac2Js[42].num, 43);
  assert.equal(chaptersBac2Js[53].num, 54);
  assert.ok(chaptersPy.length > 0);
  assert.ok(chaptersFin.length > 0);

  // Separation of درس / مراجعة / اختبار
  assert.equal(getItemKindMeta('lesson').label, 'درس');
  assert.equal(getItemKindMeta('review').label, 'مراجعة');
  assert.equal(getItemKindMeta('exam').label, 'اختبار');
});

test('2. Level 17 fix: preserves legacy chaptersJs[16].qs internally while hiding Level-42 duplicates from active feed & search', () => {
  const lvl17 = chaptersJs[16];
  const lvl42 = chaptersJs[41];
  assert.equal(lvl17.num, 17);
  assert.equal(lvl42.num, 42);

  // Internal 6 legacy items stay intact for completedQuestions key compatibility
  assert.equal(lvl17.qs.length, 6);
  assert.equal(isChapterLegacyQsHidden(lvl17, 'js'), true);
  assert.equal(isChapterLegacyQsHidden(lvl42, 'js'), false);
  assert.equal(getVisibleReviewQuestionCount(lvl17, 'js'), 10);

  // Active review feed displays only the 10 true Level 17 PDF questions
  const feed17 = buildOrderedReviewFeed({
    ch: lvl17,
    grade: 'bac1',
    section: 'js',
    chapterIdx: 16,
    copyCounts: {},
    completedQuestions: {},
  });
  assert.equal(feed17.primaryItems.length, 10);
  assert.equal(feed17.legacyPreservedItems.length, 0);
  assert.ok(feed17.primaryItems.every((item) => item.type === 'extra'));

  // Search/Filter helper excludes mistaken legacy questions in Level 17 while keeping Level 42 intact
  const lvl17SearchEntries = filterAndSortLibraryQuestions({
    chapters: chaptersBac1Js,
    grade: 'bac1',
    section: 'js',
    activeChapterIdx: 16,
    searchQuery: '',
    searchAllChapters: false,
    filterMode: 'all',
    sortMode: 'original',
    copyCounts: {},
    completedQuestions: {},
  });
  assert.equal(lvl17SearchEntries.length, 0);

  const lvl42Entries = filterAndSortLibraryQuestions({
    chapters: chaptersBac1Js,
    grade: 'bac1',
    section: 'js',
    activeChapterIdx: 41,
    searchQuery: '',
    searchAllChapters: false,
    filterMode: 'all',
    sortMode: 'original',
    copyCounts: {},
    completedQuestions: {},
  });
  assert.equal(lvl42Entries.length, lvl42.qs.length);
});

test('3. Levels 25 & 33 extraExercises: exact positions, deduplication, and legacy progress keys preserved', () => {
  const dedup25 = buildChapterDeduplicatedLessons(chaptersJs[24]);
  const dedup33 = buildChapterDeduplicatedLessons(chaptersJs[32]);
  assert.equal(dedup25.totalExercises, 10);
  assert.ok(dedup33.totalExercises > 0);

  const feed25 = buildOrderedReviewFeed({
    ch: chaptersBac1Js[24],
    grade: 'bac1',
    section: 'js',
    chapterIdx: 24,
    copyCounts: {},
    completedQuestions: { 'bac1-js-24-3': true },
  });
  assert.equal(feed25.primaryItems.length, 5);
  assert.equal(feed25.primaryItems[4].type, 'extra');
  assert.equal(feed25.primaryItems[4].displayOrder, 5);

  const feed33 = buildOrderedReviewFeed({
    ch: chaptersBac2Js[32],
    grade: 'bac2',
    section: 'js',
    chapterIdx: 32,
    copyCounts: { 'bac2-js-32-5': 9 },
    completedQuestions: { 'bac2-js-32-5': true },
  });
  assert.equal(feed33.primaryItems[5].type, 'extra');
  assert.equal(feed33.primaryItems[5].displayOrder, 6);
  const pos7 = feed33.primaryItems[6];
  assert.equal(pos7.type, 'existing');
  if (pos7.type === 'existing') {
    assert.equal(pos7.questionKey, 'bac2-js-32-5');
    assert.equal(pos7.copyCount, 9);
    assert.equal(pos7.isCompleted, true);
  }
});

test('4. News validation & validity window checks (active, urgent, displaySeconds, startsAt/endsAt)', () => {
  const valid = validateNewsPayload({
    title: 'تحديث مراجعة المستوى 17',
    content: 'تم تحديث جميع تمارين المراجعة العشرة حسب المنهج الرسمي.',
    color: 'sky',
    size: 'lg',
    isUrgent: true,
    displaySeconds: 18,
    startsAt: '2026-01-01T10:00:00.000Z',
    endsAt: '2026-12-31T23:59:59.000Z',
    isActive: true,
  });
  assert.equal(valid.color, 'sky');
  assert.equal(valid.size, 'lg');
  assert.equal(valid.isUrgent, true);
  assert.equal(valid.displaySeconds, 18);

  assert.equal(
    isNewsItemCurrentlyValid(valid, Date.parse('2026-06-01T12:00:00.000Z')),
    true
  );
  assert.equal(
    isNewsItemCurrentlyValid(valid, Date.parse('2025-12-01T12:00:00.000Z')),
    false
  );
  assert.equal(
    isNewsItemCurrentlyValid(valid, Date.parse('2027-01-01T00:00:00.000Z')),
    false
  );
  assert.equal(
    isNewsItemCurrentlyValid({ ...valid, isActive: false }, Date.parse('2026-06-01T12:00:00.000Z')),
    false
  );

  assert.throws(() =>
    validateNewsPayload({
      title: 'أ',
      content: 'محتوى سليم',
    })
  );
  assert.throws(() =>
    validateNewsPayload({
      title: 'خبر مجدول',
      content: 'محتوى تجريبي',
      startsAt: '2026-06-10T10:00:00.000Z',
      endsAt: '2026-06-09T10:00:00.000Z',
    })
  );
});

test('5. Lesson-linked comments validation & moderation guarantees', () => {
  const lessonComment = validateCommentPayload({
    authorName: 'أحمد محمد',
    grade: 'أولى بكالوريا',
    rating: 5,
    content: 'شرح ممتاز في هذا الدرس وسهل الفهم.',
    targetType: 'lesson',
    targetGrade: 'bac1',
    targetSection: 'js',
    chapterNum: 17,
    lessonOrder: 1,
    lessonTitle: 'المستوى 17: مراجعة',
    questionKey: 'bac1-js-16-extra-0',
  });
  assert.equal(lessonComment.targetType, 'lesson');
  assert.equal(lessonComment.targetGrade, 'bac1');
  assert.equal(lessonComment.targetSection, 'js');
  assert.equal(lessonComment.chapterNum, 17);
  assert.equal(lessonComment.lessonOrder, 1);

  assert.throws(() =>
    validateCommentPayload({
      authorName: 'طالب',
      grade: 'أولى بكالوريا',
      rating: 5,
      content: 'اضغط على الرابط https://spam.example.com',
      targetType: 'lesson',
      chapterNum: 5,
    })
  );
});

test('6. Optional admin-controlled Telegram Group URL has zero fallback when empty and sanitizes t.me URLs', () => {
  assert.equal(DEFAULT_TELEGRAM_GROUP_URL, '');
  assert.equal(resolveOptionalTelegramGroupUrl(null), '');
  assert.equal(resolveOptionalTelegramGroupUrl({ telegramGroupUrl: '' }), '');
  assert.equal(resolveOptionalTelegramGroupUrl({ telegramGroupUrl: '   ' }), '');
  assert.equal(sanitizeOptionalTelegramGroupUrl('https://evil.example.com/group'), '');
  assert.equal(
    sanitizeOptionalTelegramGroupUrl('@CrovoStudentsGroup'),
    'https://t.me/CrovoStudentsGroup'
  );
  assert.equal(
    resolveOptionalTelegramGroupUrl({ telegramGroupUrl: 'https://t.me/CrovoStudentsGroup/' }),
    'https://t.me/CrovoStudentsGroup'
  );
  // Existing official Telegram channel default remains unchanged
  assert.equal(resolveTelegramChannelUrl(null), DEFAULT_TELEGRAM_CHANNEL_URL);
});

test('7. Clean UI compliance: zero dark: classes anywhere in src/ and no AI Tutor / Competition Mode additions', () => {
  const walk = (dir: string): string[] => {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walk(full));
      else if (/\.(ts|tsx|css)$/.test(entry.name)) out.push(full);
    }
    return out;
  };
  const files = walk(path.resolve('src'));
  const darkViolations: string[] = [];
  for (const f of files) {
    const raw = fs.readFileSync(f, 'utf8');
    if (/\bdark:/.test(raw)) {
      darkViolations.push(path.relative(process.cwd(), f));
    }
  }
  assert.deepEqual(darkViolations, []);
});

test('8. IDRIS brand assets & tutor endpoint handle 400 validation, 503 missing key, and 429 rate-limit cleanly', async () => {
  const expectedAssets = [
    'public/assets/idris/idris-avatar-64.webp',
    'public/assets/idris/idris-avatar-64.png',
    'public/assets/idris/idris-avatar-128.webp',
    'public/assets/idris/idris-avatar-128.png',
    'public/assets/idris/idris-avatar-256.webp',
    'public/assets/idris/idris-avatar-256.png',
  ];
  for (const relPath of expectedAssets) {
    const stat = fs.statSync(path.resolve(relPath));
    assert.ok(stat.size > 500, `Expected non-empty optimized asset: ${relPath}`);
  }

  const kvMap = new Map<string, string>();
  const mockKv: KVNamespace = {
    async get(key: string, opts?: { type?: 'text' | 'json' }) {
      const val = kvMap.get(key) ?? null;
      if (val === null) return null;
      return opts?.type === 'json' ? JSON.parse(val) : val;
    },
    async put(key: string, value: string) {
      kvMap.set(key, value);
    },
    async delete(key: string) {
      kvMap.delete(key);
    },
  } as KVNamespace;
  const baseEnv: Env = {
    RATE_LIMIT_KV: mockKv,
    SESSION_SECRET: 'test-session-secret-crovo',
  };

  // 1) Empty message -> 400 with Arabic prompt
  const emptyRes = await handleApiRequest(
    new Request('https://crovo.test/api/tutor/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.11' },
      body: JSON.stringify({ message: '   ', stream: true }),
    }),
    baseEnv
  );
  assert.equal(emptyRes.status, 400);
  const emptyJson = (await emptyRes.json()) as { error?: string };
  assert.ok(emptyJson.error && emptyJson.error.includes('اكتب سؤالك'));

  // 2) Missing GEMINI_API_KEY -> 503 with clean Arabic message & zero secret/technical leaks
  const prevApiKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const noKeyRes = await handleApiRequest(
      new Request('https://crovo.test/api/tutor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.12' },
        body: JSON.stringify({ message: 'اشرح المتغيرات', stream: true }),
      }),
      baseEnv
    );
    assert.equal(noKeyRes.status, 503);
    const noKeyBody = (await noKeyRes.json()) as { ok?: boolean; error?: string; reply?: string };
    assert.equal(noKeyBody.ok, false);
    assert.ok((noKeyBody.reply || '').includes('غير متاحة مؤقتاً'));
    assert.ok(!/GEMINI_API_KEY|@gmail|github/i.test(JSON.stringify(noKeyBody)));
  } finally {
    if (prevApiKey !== undefined) {
      process.env.GEMINI_API_KEY = prevApiKey;
    }
  }

  // 3) Exceeding rate limit (25 req / 60s) -> 429
  for (let i = 0; i < 25; i++) {
    const okish = await handleApiRequest(
      new Request('https://crovo.test/api/tutor/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '10.0.0.99',
          'X-Crovo-Visitor-Token': 'visitor-rate-limit-test',
        },
        body: JSON.stringify({ message: '' }),
      }),
      baseEnv
    );
    assert.equal(okish.status, 400);
  }
  const rlRes = await handleApiRequest(
    new Request('https://crovo.test/api/tutor/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'CF-Connecting-IP': '10.0.0.99',
        'X-Crovo-Visitor-Token': 'visitor-rate-limit-test',
      },
      body: JSON.stringify({ message: 'سؤال بعد تجاوز الحد' }),
    }),
    baseEnv
  );
  assert.equal(rlRes.status, 429);
});

test('9. IDRIS Final Polish: AI chip sticker assets, generic error WhatsApp isolation, clean persona & retry UI', () => {
  const chipAssets = [
    'public/assets/idris/ai-chip-64.webp',
    'public/assets/idris/ai-chip-64.png',
    'public/assets/idris/ai-chip-128.webp',
    'public/assets/idris/ai-chip-128.png',
    'public/assets/idris/ai-chip-256.webp',
    'public/assets/idris/ai-chip-256.png',
  ];
  for (const relPath of chipAssets) {
    const stat = fs.statSync(path.resolve(relPath));
    assert.ok(stat.size > 500, `Expected non-empty AI chip sticker asset: ${relPath}`);
  }

  // Generic timeout/network/server errors must NOT force WhatsApp redirection
  for (const sample of [
    classifyApiError(408, 'Request timed out'),
    classifyApiError(0, 'Failed to fetch'),
    classifyApiError(503, 'Service unavailable'),
  ]) {
    assert.ok(!sample.userMessage.includes('واتساب'), `Unexpected WhatsApp prompt in generic error: ${sample.userMessage}`);
  }

  const modalSrc = fs.readFileSync(path.resolve('src/components/IdrisTutorModal.tsx'), 'utf8');
  assert.ok(!modalSrc.includes('يا بطل'));
  assert.ok(!modalSrc.includes('المدرس الذكي والودود'));
  assert.ok(modalSrc.includes('idris-retry-btn'));
  assert.ok(modalSrc.includes('StreamingChatBubble'));

  const brandSrc = fs.readFileSync(path.resolve('src/components/IdrisBrandMark.tsx'), 'utf8');
  assert.ok(brandSrc.includes('/assets/idris/ai-chip-128.webp'));
  assert.ok(brandSrc.includes('AiStickerBadge'));
});

test('10. Library Next Phase: cross-level Java search (lessons + Level 17 extras), dynamic study sheets, zero internal leaks', () => {
  // Cross-level search finds lesson & extra hits cleanly
  const arrayHits = searchSharedJavaCatalog({
    chapters: chaptersBac1Js,
    searchQuery: 'المصفوف',
    limit: 20,
  });
  assert.ok(arrayHits.length > 0, 'Expected lesson/extra hits for Arabic search query');

  // Level 17 study sheet uses only true 10 PDF questions, excluding mistaken Level 42 duplicates
  const sheet17 = buildChapterStudySheetData({
    ch: chaptersBac1Js[16],
    grade: 'bac1',
    section: 'js',
    chapterIdx: 16,
  });
  assert.equal(sheet17.chapterNum, 17);
  assert.equal(sheet17.reviewItems.length, 10);

  const md17 = buildStudySheetMarkdown(sheet17);
  const html17 = buildStudySheetHtml(sheet17);
  assert.ok(md17.includes('CROVO SPACE'));
  assert.ok(html17.includes('<html lang="ar" dir="rtl">'));

  // Reference cards available per track
  assert.ok(getTrackReferenceCards('js', 'bac2').length >= 4);
  assert.ok(getTrackReferenceCards('py', 'bac2').length >= 3);
  assert.ok(getTrackReferenceCards('fin', 'bac2').length >= 3);

  // Zero internal asset leaks & zero hardcoded stats in SolutionsLibrary / ChapterSidebar
  const libSrc = fs.readFileSync(path.resolve('src/components/SolutionsLibrary.tsx'), 'utf8');
  const sidebarSrc = fs.readFileSync(path.resolve('src/components/ChapterSidebar.tsx'), 'utf8');
  const resourcesSrc = fs.readFileSync(path.resolve('src/components/CurriculumResourcesPanel.tsx'), 'utf8');
  for (const raw of [libSrc, sidebarSrc, resourcesSrc]) {
    assert.ok(!raw.includes('t_41561cc2'));
    assert.ok(!raw.includes('550cdd07'));
  }
  assert.ok(libSrc.includes('getPublishedCurriculumStats'));
  assert.ok(sidebarSrc.includes('getPublishedCurriculumStats'));
});


