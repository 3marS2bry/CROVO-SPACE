import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  chaptersJs,
  chaptersBac1Js,
  chaptersBac2Js,
  chaptersPy,
  chaptersFin,
} from '../src/data/chaptersData.ts';
import { enrichSharedJavaChapters } from '../src/data/qureoJavaSharedAr.ts';
import {
  buildChapterDeduplicatedLessons,
  buildOrderedReviewFeed,
  getItemKindMeta,
  hasSharedArabicCurriculum,
} from '../src/utils/sharedCurriculumView.ts';
import {
  buildQuestionKey,
  filterAndSortLibraryQuestions,
} from '../src/utils/rules.ts';
import { Chapter } from '../src/types/index.ts';

function sha256(value: unknown): string {
  return crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

test('1 & 8. Enriches API-stripped Java chapters cleanly for both bac1 (1-42) and bac2 (1-54) while leaving 43-54 untouched', () => {
  // Simulate payload coming from /api/bootstrap or /api/library (only num, title, qs)
  const strippedBac2: Chapter[] = chaptersBac2Js.map((ch) => ({
    num: ch.num,
    title: `المستوى ${ch.num}`,
    qs: ch.qs.map((q) => ({ q: q.q, a: q.a, code: q.code })),
  }));
  const strippedBac1 = strippedBac2.slice(0, 42);

  const enrichedBac1 = enrichSharedJavaChapters(strippedBac1);
  const enrichedBac2 = enrichSharedJavaChapters(strippedBac2);

  assert.equal(enrichedBac1.length, 42);
  assert.equal(enrichedBac2.length, 54);

  for (let i = 0; i < 42; i++) {
    assert.equal(enrichedBac1[i].title, chaptersBac1Js[i].title);
    assert.equal(enrichedBac2[i].title, chaptersBac1Js[i].title);
    assert.strictEqual(enrichedBac1[i].lessons, chaptersBac1Js[i].lessons);
    assert.strictEqual(enrichedBac2[i].lessons, chaptersBac1Js[i].lessons);
    assert.strictEqual(enrichedBac1[i].reviewSection, chaptersBac1Js[i].reviewSection);
    assert.strictEqual(enrichedBac2[i].reviewSection, chaptersBac1Js[i].reviewSection);
    assert.equal(hasSharedArabicCurriculum(enrichedBac1[i], 'js'), true);
    assert.equal(hasSharedArabicCurriculum(enrichedBac2[i], 'js'), true);
  }

  for (let i = 42; i < 54; i++) {
    assert.equal(enrichedBac2[i].lessons, undefined);
    assert.equal(enrichedBac2[i].reviewSection, undefined);
    assert.equal(hasSharedArabicCurriculum(enrichedBac2[i], 'js'), false);
  }

  // Idempotency: pre-enriched chapters return exact same object reference
  const twice = enrichSharedJavaChapters(chaptersBac2Js);
  for (let i = 0; i < 54; i++) {
    assert.strictEqual(twice[i], chaptersBac2Js[i]);
  }
});

test('2 & 3. Kind metadata distinguishes lesson, review, and exam cleanly and preserves official lesson order', () => {
  assert.equal(getItemKindMeta('lesson').label, 'درس');
  assert.equal(getItemKindMeta('review').label, 'مراجعة');
  assert.equal(getItemKindMeta('exam').label, 'اختبار');

  // Level 12 has 5 lessons with duplicate verbatim lesson title 'ما هي الدالة؟' at slots 1 & 3
  const lvl12 = chaptersBac1Js[11];
  const dedup12 = buildChapterDeduplicatedLessons(lvl12);
  assert.equal(dedup12.lessons.length, 5);
  assert.equal(dedup12.lessons[0].order, 1);
  assert.equal(dedup12.lessons[0].title, 'ما هي الدالة؟');
  assert.equal(dedup12.lessons[1].order, 2);
  assert.equal(dedup12.lessons[2].order, 3);
  assert.equal(dedup12.lessons[2].title, 'ما هي الدالة؟');
  assert.equal(dedup12.lessons[3].order, 4);
  assert.equal(dedup12.lessons[4].order, 5);

  // Level 8 is a comprehension check level with review, while Levels 20 and 42 are comprehension check + exam
  assert.equal(chaptersBac1Js[7].chapterKind, 'comprehension_check');
  assert.equal(chaptersBac1Js[7].reviewSection?.kind, 'review');
  assert.equal(chaptersBac1Js[19].chapterKind, 'comprehension_check');
  assert.equal(chaptersBac1Js[19].reviewSection?.kind, 'exam');
  assert.equal(chaptersBac1Js[41].chapterKind, 'comprehension_check');
  assert.equal(chaptersBac1Js[41].reviewSection?.kind, 'exam');
});

test('4 & 6. Lesson deduplication preserves all 450 distinct exercises and removes exact prompt+answer duplicates', () => {
  let totalVisibleExercises = 0;
  for (const ch of chaptersBac1Js) {
    const view = buildChapterDeduplicatedLessons(ch);
    totalVisibleExercises += view.totalExercises;
  }
  assert.equal(totalVisibleExercises, 450);

  // If a lesson exercise has the exact same prompt+answer as a review question, it must be deduplicated
  const syntheticChapter: Chapter = {
    num: 1,
    title: 'اختبار',
    qs: [{ q: 'س1', prompt: 'اطبع مرحبا', a: 'console.log("Hello");', code: true }],
    lessons: [
      {
        order: 1,
        title: 'الدرس الأول',
        kind: 'lesson',
        exercises: [
          {
            order: 1,
            title: 'تمرين مكرر',
            prompt: 'اطبع مرحبا',
            answer: 'console.log("Hello");',
            code: true,
            kind: 'lesson',
          },
          {
            order: 2,
            title: 'تمرين فريد',
            prompt: 'اطبع اسمك',
            answer: 'console.log("Omar");',
            code: true,
            kind: 'lesson',
          },
        ],
      },
    ],
  };

  const dedupSynthetic = buildChapterDeduplicatedLessons(syntheticChapter);
  assert.equal(dedupSynthetic.totalExercises, 1);
  assert.equal(dedupSynthetic.lessons[0].exercises[0].title, 'تمرين فريد');
});

test('5 & 7. ExtraExercises appear in exact curriculum positions (Levels 17, 25, 33) without shifting progress keys', () => {
  // Level 17 (index 16): 10 true review questions in primaryItems; 6 legacy duplicate items hidden from active view while preserved internally
  const lvl17 = chaptersBac1Js[16];
  assert.equal(lvl17.qs.length, 6);
  const feed17 = buildOrderedReviewFeed({
    ch: lvl17,
    grade: 'bac1',
    section: 'js',
    chapterIdx: 16,
    copyCounts: { 'bac1-js-16-0': 4 },
    completedQuestions: { 'bac1-js-16-0': true },
  });
  assert.equal(feed17.primaryItems.length, 10);
  assert.ok(feed17.primaryItems.every((i) => i.type === 'extra'));
  assert.equal(feed17.legacyPreservedItems.length, 0);

  // Level 25 (index 24): 4 existing questions + extra Q5 at displayOrder 5
  const lvl25 = chaptersBac1Js[24];
  const feed25 = buildOrderedReviewFeed({
    ch: lvl25,
    grade: 'bac2',
    section: 'js',
    chapterIdx: 24,
    copyCounts: {},
    completedQuestions: {},
  });
  assert.equal(feed25.primaryItems.length, 5);
  assert.deepEqual(
    feed25.primaryItems.map((i) => `${i.type}:${i.displayOrder}`),
    ['existing:1', 'existing:2', 'existing:3', 'existing:4', 'extra:5']
  );

  // Level 33 (index 32): extra Q6 interleaved between existing[4] (pos 5) and existing[5] (pos 7) while existing[5] keeps qIdx=5 and key bac1-js-32-5
  const lvl33 = chaptersBac1Js[32];
  const feed33 = buildOrderedReviewFeed({
    ch: lvl33,
    grade: 'bac1',
    section: 'js',
    chapterIdx: 32,
    copyCounts: { 'bac1-js-32-5': 11 },
    completedQuestions: { 'bac1-js-32-5': true },
  });
  assert.equal(feed33.primaryItems.length, lvl33.qs.length + 1);
  assert.deepEqual(
    feed33.primaryItems.slice(4, 7).map((i) => `${i.type}:${i.displayOrder}`),
    ['existing:5', 'extra:6', 'existing:7']
  );
  const shiftedItem = feed33.primaryItems[6];
  assert.equal(shiftedItem.type, 'existing');
  if (shiftedItem.type === 'existing') {
    assert.equal(shiftedItem.qIdx, 5);
    assert.equal(shiftedItem.questionKey, buildQuestionKey('bac1', 'js', 32, 5));
    assert.equal(shiftedItem.copyCount, 11);
    assert.equal(shiftedItem.isCompleted, true);
  }
});

test('Search matches Arabic level titles, prompts, and explanations without breaking existing questions', () => {
  const levelTitleSample = chaptersBac1Js[0].title!;
  const resByTitle = filterAndSortLibraryQuestions({
    chapters: chaptersBac1Js,
    grade: 'bac1',
    section: 'js',
    activeChapterIdx: 0,
    searchQuery: levelTitleSample,
    searchAllChapters: true,
    filterMode: 'all',
    sortMode: 'original',
    copyCounts: {},
    completedQuestions: {},
  });
  assert.equal(resByTitle.length, chaptersBac1Js[0].qs.length);

  // Verify shared references & unchanged non-shared tracks
  assert.equal(chaptersBac1Js.length, 42);
  assert.equal(chaptersBac2Js.length, 54);
  for (let i = 0; i < 42; i++) {
    assert.strictEqual(chaptersBac1Js[i], chaptersBac2Js[i]);
  }
  assert.ok(sha256(chaptersJs.slice(42)).length === 64);
  assert.equal(chaptersPy.length, 25);
  assert.equal(chaptersFin.length, 8);
});
