import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  chaptersJs,
  chaptersBac1Js,
  chaptersBac2Js,
  chaptersPy,
  chaptersFin,
} from '../src/data/chaptersData.ts';
import {
  QUREO_JAVA_SHARED_AR_AUDIT,
  QUREO_JAVA_SHARED_LEVELS_AR,
} from '../src/data/qureoJavaSharedAr.ts';
import { buildQuestionKey, getLibrarySectionTotals } from '../src/utils/rules.ts';
import { getPublishedCurriculumStats } from '../src/utils/curriculumStats.ts';

function parseTmdArabicTrack() {
  const mdPath = path.resolve(process.cwd(), 'public/assets/aistudio/t_41561cc2.md');
  const lines = fs.readFileSync(mdPath, 'utf8').split(/\r?\n/);
  const arStart = lines.findIndex((l) => l.includes('اولي بكالوريا عربي'));
  assert.ok(arStart !== -1, 'Arabic section header missing in t_41561cc2.md');

  const levels: Array<{ code: number; num: number; name: string; lessons: Array<{ order: number; title: string }> }> = [];
  let current: (typeof levels)[number] | null = null;

  for (const line of lines.slice(arStart + 1)) {
    const lvlMatch = line.trim().match(/^📌\s*المستوى:\s*(\d+)\s*\|\s*الاسم:\s*(.+)$/);
    if (lvlMatch) {
      if (current) levels.push(current);
      const code = Number(lvlMatch[1]);
      current = {
        code,
        num: code - 90000,
        name: lvlMatch[2].trim(),
        lessons: [],
      };
      continue;
    }
    const lessonMatch = line.match(/^\s*(\d+)\.\s*(.+)$/);
    if (lessonMatch && current) {
      current.lessons.push({
        order: Number(lessonMatch[1]),
        title: lessonMatch[2].trim(),
      });
    }
  }
  if (current) levels.push(current);
  return levels;
}

test('1 & 2. All 42 shared QUREO Java Arabic levels and 124 lessons exist in order and match t.md verbatim', () => {
  const expected = parseTmdArabicTrack();
  assert.equal(expected.length, 42);
  assert.equal(QUREO_JAVA_SHARED_LEVELS_AR.length, 42);
  assert.equal(chaptersBac1Js.length, 42);

  let totalLessons = 0;
  for (let i = 0; i < 42; i++) {
    const exp = expected[i];
    const ch = chaptersBac1Js[i];
    const shared = QUREO_JAVA_SHARED_LEVELS_AR[i];

    assert.equal(ch.num, i + 1);
    assert.equal(ch.num, exp.num);
    assert.equal(ch.curriculumLevelCode, exp.code);
    assert.equal(ch.title, exp.name);
    assert.equal(shared.title, exp.name);
    assert.ok(Array.isArray(ch.lessons));
    assert.equal(ch.lessons.length, exp.lessons.length);

    for (let j = 0; j < exp.lessons.length; j++) {
      assert.equal(ch.lessons[j].order, exp.lessons[j].order);
      assert.equal(ch.lessons[j].title, exp.lessons[j].title);
      totalLessons++;
    }
  }

  assert.equal(totalLessons, 124);
  // Verbatim duplicate lesson name check in Level 12 (90012)
  assert.equal(chaptersBac1Js[11].lessons?.[0].title, 'ما هي الدالة؟');
  assert.equal(chaptersBac1Js[11].lessons?.[2].title, 'ما هي الدالة؟');
});

test('3, 4 & 5. All 260 existing questions (195 code, 65 text) remain in exact order and classification', () => {
  const totalQs = chaptersBac1Js.reduce((sum, ch) => sum + ch.qs.length, 0);
  const codeQs = chaptersBac1Js.reduce((sum, ch) => sum + ch.qs.filter((q) => Boolean(q.code)).length, 0);
  const textQs = chaptersBac1Js.reduce((sum, ch) => sum + ch.qs.filter((q) => !q.code).length, 0);

  assert.equal(totalQs, 260);
  assert.equal(codeQs, 195);
  assert.equal(textQs, 65);
  assert.equal(QUREO_JAVA_SHARED_AR_AUDIT.existingSharedQuestionsCount, 260);

  // Verify every existing question kept non-empty q & a
  for (const ch of chaptersBac1Js) {
    assert.ok(ch.qs.length > 0);
    for (const item of ch.qs) {
      assert.ok(item.q.length > 0);
      assert.ok(item.a.length > 0);
    }
  }
});

test('6 & 7. Lesson/review/exam classifications and question index links are valid with zero broken indices', () => {
  const validKinds = new Set(['lesson', 'review', 'exam']);
  let matchedCount = 0;
  let lessonExercisesCount = 0;

  for (const ch of chaptersBac1Js) {
    assert.ok(ch.lessons && ch.lessons.length > 0);
    for (const lesson of ch.lessons) {
      assert.ok(validKinds.has(lesson.kind));
      assert.ok(lesson.exercises.length > 0, `Level ${ch.num} lesson ${lesson.title} should have exercises`);
      for (const ex of lesson.exercises) {
        assert.ok(validKinds.has(ex.kind));
        assert.ok(ex.prompt.length > 0 || ex.answer.length > 0);
        lessonExercisesCount++;
      }
    }

    assert.ok(ch.reviewSection);
    assert.ok(ch.reviewSection.kind === 'review' || ch.reviewSection.kind === 'exam');

    for (const qIdx of ch.reviewSection.matchedQuestionIndices) {
      assert.ok(Number.isInteger(qIdx) && qIdx >= 0 && qIdx < ch.qs.length);
      assert.ok(ch.qs[qIdx].prompt && ch.qs[qIdx].prompt!.length > 0);
      assert.ok(ch.qs[qIdx].itemKind === 'review' || ch.qs[qIdx].itemKind === 'exam');
      matchedCount++;
    }
  }

  assert.equal(matchedCount, 254);
  assert.equal(lessonExercisesCount, 450);
  assert.equal(QUREO_JAVA_SHARED_AR_AUDIT.unmatchedOrExtraPdfReviewCount, 12);
});

test('8. Shared levels 1-42 are NOT duplicated between bac1 and bac2 (single shared object reference)', () => {
  assert.equal(chaptersBac2Js.length, 54);
  for (let i = 0; i < 42; i++) {
    assert.strictEqual(chaptersBac1Js[i], chaptersBac2Js[i]);
    assert.strictEqual(chaptersBac1Js[i], chaptersJs[i]);
  }
  // Progress keys remain stable for both grades
  assert.equal(buildQuestionKey('bac1', 'js', 0, 0), 'bac1-js-0-0');
  assert.equal(buildQuestionKey('bac2', 'js', 0, 0), 'bac2-js-0-0');
});

test('9 & 10. Levels 43-54, Python, Financial Culture, and published curriculum stats are untouched', () => {
  const levels43to54 = chaptersJs.filter((ch) => ch.num >= 43);
  assert.equal(levels43to54.length, 12);
  assert.equal(levels43to54.reduce((s, c) => s + c.qs.length, 0), 69);
  for (const ch of levels43to54) {
    assert.equal(ch.lessons, undefined);
    assert.equal(ch.reviewSection, undefined);
    assert.equal(ch.curriculumLevelCode, undefined);
  }

  assert.deepEqual(getLibrarySectionTotals(chaptersPy), { totalChapters: 25, totalQuestions: 154 });
  assert.deepEqual(getLibrarySectionTotals(chaptersFin), { totalChapters: 8, totalQuestions: 120 });

  const stats = getPublishedCurriculumStats();
  assert.equal(stats.bac1JavaChapters, 42);
  assert.equal(stats.bac2JavaChapters, 54);
  assert.equal(stats.bac2PythonChapters, 25);
  assert.equal(stats.bac2FinancialChapters, 8);
  assert.equal(stats.totalChapters, 87);
  assert.equal(stats.totalQuestions, 603);
});
