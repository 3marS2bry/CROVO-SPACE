import {
  AcademicGrade,
  Chapter,
  CurriculumExercise,
  CurriculumItemKind,
  CurriculumLesson,
  QuestionItem,
  SectionType,
} from '../types/index.ts';
import { buildQuestionKey } from './rules.ts';

export type LibraryContentMode = 'all' | 'lessons' | 'reviews';

export interface DeduplicatedLessonView {
  order: number;
  title: string;
  kind: CurriculumItemKind;
  exercises: CurriculumExercise[];
}

export type OrderedReviewEntry =
  | {
      type: 'existing';
      displayOrder: number;
      qIdx: number;
      question: QuestionItem;
      questionKey: string;
      copyCount: number;
      isCompleted: boolean;
      kind: CurriculumItemKind;
    }
  | {
      type: 'extra';
      displayOrder: number;
      extraKey: string;
      exercise: CurriculumExercise;
      kind: CurriculumItemKind;
    };

export interface OrderedReviewFeedResult {
  sectionTitle: string;
  sectionKind: 'review' | 'exam';
  alignmentNote?: string;
  primaryItems: OrderedReviewEntry[];
  legacyPreservedItems: OrderedReviewEntry[];
}

function normalizeSignatureText(value?: string): string {
  return (value || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

export function getExerciseSignature(prompt?: string, answer?: string): string {
  return `${normalizeSignatureText(prompt)}||${normalizeSignatureText(answer)}`;
}

export function getItemKindMeta(kind: CurriculumItemKind): {
  label: string;
  badgeClass: string;
} {
  if (kind === 'exam') {
    return {
      label: 'اختبار',
      badgeClass: 'bg-rose-100/90 text-rose-700 border border-rose-200/80',
    };
  }
  if (kind === 'review') {
    return {
      label: 'مراجعة',
      badgeClass: 'bg-amber-100/90 text-amber-800 border border-amber-200/80',
    };
  }
  return {
    label: 'درس',
    badgeClass: 'bg-indigo-100/90 text-indigo-700 border border-indigo-200/80',
  };
}

export function isChapterLegacyQsHidden(ch: Chapter | undefined, section: SectionType): boolean {
  return Boolean(
    ch &&
      section === 'js' &&
      ch.reviewSection &&
      ch.reviewSection.matchedQuestionIndices.length === 0 &&
      (ch.reviewSection.extraExercises?.length ?? 0) > 0
  );
}

export function getVisibleReviewQuestionCount(ch: Chapter | undefined, section: SectionType): number {
  if (!ch) return 0;
  if (isChapterLegacyQsHidden(ch, section)) {
    return ch.reviewSection?.extraExercises?.length || 0;
  }
  const extraCount =
    section === 'js' && ch.reviewSection?.extraExercises?.length
      ? ch.reviewSection.extraExercises.filter((ex) => {
          const existingSigs = new Set(
            ch.qs.map((item) => getExerciseSignature(item.prompt || item.q, item.a))
          );
          return !existingSigs.has(getExerciseSignature(ex.prompt, ex.answer));
        }).length
      : 0;
  return ch.qs.length + extraCount;
}

export function hasSharedArabicCurriculum(ch: Chapter | undefined, section: SectionType): boolean {
  return Boolean(
    ch &&
      section === 'js' &&
      ch.num <= 42 &&
      ((ch.lessons && ch.lessons.length > 0) || ch.reviewSection)
  );
}

export function buildChapterDeduplicatedLessons(
  ch: Chapter,
  searchQuery = ''
): {
  lessons: DeduplicatedLessonView[];
  totalExercises: number;
} {
  const sourceLessons: CurriculumLesson[] = ch.lessons || [];
  const q = searchQuery.trim().toLowerCase();

  // Track exact prompt+answer signatures already present in active ch.qs so nothing already in existing questions duplicates.
  // For Level 17 (legacy ch.qs holds mistaken Level 42 items hidden from students), do not deduplicate lessons against them.
  const hideLegacy = isChapterLegacyQsHidden(ch, 'js');
  const existingQuestionSigs = new Set(
    hideLegacy
      ? []
      : ch.qs.map((item) => getExerciseSignature(item.prompt || item.q, item.a))
  );

  const lessons: DeduplicatedLessonView[] = [];
  let totalExercises = 0;

  for (const lesson of sourceLessons) {
    const filteredExercises: CurriculumExercise[] = [];
    for (const ex of lesson.exercises) {
      const sig = getExerciseSignature(ex.prompt, ex.answer);
      if (sig !== '||' && existingQuestionSigs.has(sig)) {
        continue;
      }

      if (q) {
        const hay = `${lesson.title} ${ex.title} ${ex.prompt} ${ex.answer} ${ex.explanation || ''}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }

      filteredExercises.push(ex);
      totalExercises++;
    }

    if (!q || filteredExercises.length > 0 || lesson.title.toLowerCase().includes(q)) {
      lessons.push({
        order: lesson.order,
        title: lesson.title,
        kind: lesson.kind,
        exercises: filteredExercises,
      });
    }
  }

  return { lessons, totalExercises };
}

export function buildOrderedReviewFeed(params: {
  ch: Chapter;
  grade: AcademicGrade;
  section: SectionType;
  chapterIdx: number;
  copyCounts: Record<string, number>;
  completedQuestions: Record<string, boolean>;
  searchQuery?: string;
}): OrderedReviewFeedResult {
  const { ch, grade, section, chapterIdx, copyCounts, completedQuestions } = params;
  const q = (params.searchQuery || '').trim().toLowerCase();
  const reviewSec = ch.reviewSection;

  const sectionTitle = reviewSec?.title || `مراجعة المستوى ${ch.num}`;
  const sectionKind: 'review' | 'exam' = reviewSec?.kind || 'review';
  const alignmentNote = reviewSec?.alignmentNote;

  const existingEntries: Array<OrderedReviewEntry & { type: 'existing' }> = ch.qs.map((item, qIdx) => {
    const questionKey = buildQuestionKey(grade, section, chapterIdx, qIdx);
    const kind: CurriculumItemKind = item.itemKind || sectionKind;
    return {
      type: 'existing',
      displayOrder: qIdx + 1,
      qIdx,
      question: item,
      questionKey,
      copyCount: copyCounts[questionKey] || 0,
      isCompleted: Boolean(completedQuestions[questionKey]),
      kind,
    };
  });

  const extraList = reviewSec?.extraExercises || [];

  const matchesSearchExisting = (entry: OrderedReviewEntry & { type: 'existing' }) => {
    if (!q) return true;
    const item = entry.question;
    const hay = `${item.q} ${item.a} ${item.prompt || ''} ${item.explanation || ''} ${item.lessonTitle || ''} ${ch.title || ''} ${ch.num}`.toLowerCase();
    return hay.includes(q);
  };

  const matchesSearchExtra = (ex: CurriculumExercise) => {
    if (!q) return true;
    const hay = `${ex.title} ${ex.prompt} ${ex.answer} ${ex.explanation || ''} ${sectionTitle} ${ch.title || ''} ${ch.num}`.toLowerCase();
    return hay.includes(q);
  };

  // Case 1: Level 17 — legacy ch.qs holds mistaken Level 42 duplicates.
  // Keep ch.qs untouched internally for key compatibility, but hide them completely from active student display
  // and render ONLY the 10 true PDF questions from extraExercises.
  if (isChapterLegacyQsHidden(ch, section)) {
    const primaryItems: OrderedReviewEntry[] = extraList
      .filter(matchesSearchExtra)
      .map((ex) => ({
        type: 'extra',
        displayOrder: ex.order,
        extraKey: `extra-${ch.num}-${ex.order}`,
        exercise: ex,
        kind: ex.kind || sectionKind,
      }));

    return {
      sectionTitle,
      sectionKind,
      alignmentNote,
      primaryItems,
      legacyPreservedItems: [],
    };
  }

  // Case 2: Standard or interleaved extraExercises (e.g., Level 25 Q5 after Q4; Level 33 Q6 between Q5 and Q7)
  if (extraList.length === 0) {
    return {
      sectionTitle,
      sectionKind,
      alignmentNote,
      primaryItems: existingEntries.filter(matchesSearchExisting),
      legacyPreservedItems: [],
    };
  }

  const existingSigs = new Set(
    ch.qs.map((item) => getExerciseSignature(item.prompt || item.q, item.a))
  );
  const dedupedExtras = extraList.filter(
    (ex) => !existingSigs.has(getExerciseSignature(ex.prompt, ex.answer))
  );

  // Determine displayOrder of existing items accounting for interleaved extra orders (e.g. order 6 in Level 33)
  const extraOrders = dedupedExtras.map((e) => e.order).sort((a, b) => a - b);
  const combined: OrderedReviewEntry[] = [];

  for (const entry of existingEntries) {
    // Compute exact display slot in curriculum sequence
    let slot = entry.qIdx + 1;
    for (const eo of extraOrders) {
      if (eo <= slot) {
        slot += 1;
      }
    }
    const adjusted: OrderedReviewEntry & { type: 'existing' } = {
      ...entry,
      displayOrder: slot,
    };
    if (matchesSearchExisting(adjusted)) {
      combined.push(adjusted);
    }
  }

  for (const ex of dedupedExtras) {
    if (!matchesSearchExtra(ex)) continue;
    combined.push({
      type: 'extra',
      displayOrder: ex.order,
      extraKey: `extra-${ch.num}-${ex.order}`,
      exercise: ex,
      kind: ex.kind || sectionKind,
    });
  }

  combined.sort((a, b) => a.displayOrder - b.displayOrder);

  return {
    sectionTitle,
    sectionKind,
    alignmentNote,
    primaryItems: combined,
    legacyPreservedItems: [],
  };
}

export interface SharedJavaCatalogSearchHit {
  uniqueKey: string;
  source: 'lesson' | 'extra';
  chapterIdx: number;
  chapterNum: number;
  levelName?: string;
  lessonOrder: number;
  lessonTitle: string;
  kind: CurriculumItemKind;
  exercise: CurriculumExercise;
}

export function searchSharedJavaCatalog(params: {
  chapters: Chapter[];
  searchQuery: string;
  limit?: number;
}): SharedJavaCatalogSearchHit[] {
  const q = params.searchQuery.trim().toLowerCase();
  if (!q) return [];

  const limit = typeof params.limit === 'number' && params.limit > 0 ? params.limit : 60;
  const hits: SharedJavaCatalogSearchHit[] = [];

  for (let chapterIdx = 0; chapterIdx < params.chapters.length; chapterIdx++) {
    const ch = params.chapters[chapterIdx];
    if (!ch) continue;
    const chapterLabel = `المستوى ${ch.num}`;

    if (Array.isArray(ch.lessons) && ch.lessons.length > 0) {
      const { lessons } = buildChapterDeduplicatedLessons(ch, q);
      for (const lesson of lessons) {
        if (lesson.exercises.length === 0) continue;
        for (let exIdx = 0; exIdx < lesson.exercises.length; exIdx++) {
          const ex = lesson.exercises[exIdx];
          hits.push({
            uniqueKey: `hit-lesson-${ch.num}-${lesson.order}-${ex.order}-${exIdx}`,
            source: 'lesson',
            chapterIdx,
            chapterNum: ch.num,
            levelName: ch.title,
            lessonOrder: lesson.order,
            lessonTitle: lesson.title,
            kind: ex.kind || lesson.kind,
            exercise: ex,
          });
          if (hits.length >= limit) return hits;
        }
      }
    }

    const extraList = ch.reviewSection?.extraExercises || [];
    if (extraList.length > 0) {
      const hideLegacy = isChapterLegacyQsHidden(ch, 'js');
      const existingSigs = new Set(
        hideLegacy
          ? []
          : ch.qs.map((item) => getExerciseSignature(item.prompt || item.q, item.a))
      );
      const sectionTitle = ch.reviewSection?.title || `مراجعة ${chapterLabel}`;
      const sectionKind: CurriculumItemKind = ch.reviewSection?.kind || 'review';

      for (const ex of extraList) {
        const sig = getExerciseSignature(ex.prompt, ex.answer);
        if (!hideLegacy && existingSigs.has(sig)) continue;
        const hay = `${ex.title} ${ex.prompt} ${ex.answer} ${ex.explanation || ''} ${sectionTitle} ${ch.title || ''} ${chapterLabel} ${ch.num}`.toLowerCase();
        if (!hay.includes(q)) continue;
        hits.push({
          uniqueKey: `hit-extra-${ch.num}-${ex.order}`,
          source: 'extra',
          chapterIdx,
          chapterNum: ch.num,
          levelName: ch.title,
          lessonOrder: ex.order,
          lessonTitle: sectionTitle,
          kind: ex.kind || sectionKind,
          exercise: ex,
        });
        if (hits.length >= limit) return hits;
      }
    }
  }

  return hits;
}

export interface StudySheetReviewItem {
  order: number;
  label: string;
  prompt: string;
  answer: string;
  isCode: boolean;
  explanation?: string;
}

export interface ChapterStudySheet {
  gradeLabel: string;
  subjectLabel: string;
  chapterNum: number;
  chapterTitle: string;
  lessons: DeduplicatedLessonView[];
  reviewTitle: string;
  reviewItems: StudySheetReviewItem[];
}

export function buildChapterStudySheetData(params: {
  ch: Chapter;
  grade: AcademicGrade;
  section: SectionType;
  chapterIdx: number;
}): ChapterStudySheet {
  const { ch, grade, section, chapterIdx } = params;
  const gradeLabel = grade === 'bac1' ? 'أولى بكالوريا' : 'تانية بكالوريا';
  const subjectLabel =
    section === 'js'
      ? 'البرمجة بلغة Java (QUREO)'
      : section === 'py'
      ? 'البرمجة بلغة Python (QUREO)'
      : 'الثقافة المالية';

  const unitWord = section === 'js' ? 'المستوى' : 'الفصل';
  const chapterTitle = ch.title ? `${unitWord} ${ch.num}: ${ch.title}` : `${unitWord} ${ch.num}`;

  const lessons = hasSharedArabicCurriculum(ch, section)
    ? buildChapterDeduplicatedLessons(ch, '').lessons
    : [];

  let reviewTitle = section === 'js' ? `مراجعة وتقييم ${unitWord} ${ch.num}` : `إجابات ${unitWord} ${ch.num}`;
  const reviewItems: StudySheetReviewItem[] = [];

  if (hasSharedArabicCurriculum(ch, section)) {
    const feed = buildOrderedReviewFeed({
      ch,
      grade,
      section,
      chapterIdx,
      copyCounts: {},
      completedQuestions: {},
    });
    reviewTitle = feed.sectionTitle;
    for (const entry of feed.primaryItems) {
      if (entry.type === 'existing') {
        reviewItems.push({
          order: entry.displayOrder,
          label: entry.question.q,
          prompt: entry.question.prompt || entry.question.q,
          answer: entry.question.a,
          isCode: Boolean(entry.question.code),
          explanation: entry.question.explanation,
        });
      } else {
        reviewItems.push({
          order: entry.displayOrder,
          label: entry.exercise.title,
          prompt: entry.exercise.prompt,
          answer: entry.exercise.answer,
          isCode: Boolean(entry.exercise.code),
          explanation: entry.exercise.explanation,
        });
      }
    }
  } else {
    ch.qs.forEach((item, idx) => {
      reviewItems.push({
        order: idx + 1,
        label: item.q,
        prompt: item.prompt || item.q,
        answer: item.a,
        isCode: Boolean(item.code),
        explanation: item.explanation,
      });
    });
  }

  return {
    gradeLabel,
    subjectLabel,
    chapterNum: ch.num,
    chapterTitle,
    lessons,
    reviewTitle,
    reviewItems,
  };
}

export function buildStudySheetMarkdown(sheet: ChapterStudySheet): string {
  const lines: string[] = [
    `# ${sheet.chapterTitle}`,
    `**المنصة:** CROVO SPACE · **الصف:** ${sheet.gradeLabel} · **المادة:** ${sheet.subjectLabel}`,
    '',
  ];

  if (sheet.lessons.length > 0) {
    lines.push('## الدروس الرسمية');
    for (const lesson of sheet.lessons) {
      lines.push(`### ${lesson.order}. ${lesson.title}`);
      for (const ex of lesson.exercises) {
        lines.push(`- **${ex.title}:** ${ex.prompt}`);
        if (ex.answer) {
          lines.push(ex.code ? `\n\`\`\`\n${ex.answer}\n\`\`\`\n` : `  - **الحل:** ${ex.answer}`);
        }
        if (ex.explanation) {
          lines.push(`  - *الشرح:* ${ex.explanation}`);
        }
      }
      lines.push('');
    }
  }

  lines.push(`## ${sheet.reviewTitle}`);
  for (const item of sheet.reviewItems) {
    lines.push(`### ${item.order}. ${item.label}`);
    if (item.prompt && item.prompt !== item.label) {
      lines.push(item.prompt);
    }
    if (item.isCode) {
      lines.push('```');
      lines.push(item.answer);
      lines.push('```');
    } else {
      lines.push(`**الإجابة:** ${item.answer}`);
    }
    if (item.explanation) {
      lines.push(`*الشرح:* ${item.explanation}`);
    }
    lines.push('');
  }

  lines.push('---');
  lines.push('تم التوليد من مكتبة CROVO SPACE التعليمية — تطوير عمر صبري.');
  return lines.join('\n');
}

function escapeHtmlSafe(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildStudySheetHtml(sheet: ChapterStudySheet): string {
  const lessonSections = sheet.lessons
    .map(
      (lesson) => `
      <section class="card">
        <h3>${lesson.order}. ${escapeHtmlSafe(lesson.title)}</h3>
        ${lesson.exercises
          .map(
            (ex) => `
          <div class="item">
            <div class="label">${escapeHtmlSafe(ex.title)}</div>
            ${ex.prompt ? `<p class="prompt">${escapeHtmlSafe(ex.prompt)}</p>` : ''}
            ${
              ex.answer
                ? ex.code
                  ? `<pre dir="ltr">${escapeHtmlSafe(ex.answer)}</pre>`
                  : `<div class="answer">${escapeHtmlSafe(ex.answer)}</div>`
                : ''
            }
            ${ex.explanation ? `<div class="note">${escapeHtmlSafe(ex.explanation)}</div>` : ''}
          </div>`
          )
          .join('')}
      </section>`
    )
    .join('');

  const reviewSections = sheet.reviewItems
    .map(
      (item) => `
      <div class="item">
        <div class="label">${item.order}. ${escapeHtmlSafe(item.label)}</div>
        ${item.prompt && item.prompt !== item.label ? `<p class="prompt">${escapeHtmlSafe(item.prompt)}</p>` : ''}
        ${
          item.isCode
            ? `<pre dir="ltr">${escapeHtmlSafe(item.answer)}</pre>`
            : `<div class="answer">${escapeHtmlSafe(item.answer)}</div>`
        }
        ${item.explanation ? `<div class="note">${escapeHtmlSafe(item.explanation)}</div>` : ''}
      </div>`
    )
    .join('');

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtmlSafe(sheet.chapterTitle)} — CROVO SPACE</title>
  <style>
    body { font-family: Tahoma, Arial, sans-serif; background: #f4f7fb; color: #0f172a; margin: 0; padding: 24px; line-height: 1.7; }
    .wrap { max-width: 860px; margin: 0 auto; background: #fff; border-radius: 20px; padding: 28px; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08); }
    .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 14px; margin-bottom: 20px; }
    .meta { color: #4f46e5; font-weight: bold; font-size: 13px; }
    h1 { margin: 6px 0 0; font-size: 22px; }
    h2 { font-size: 18px; color: #312e81; margin-top: 24px; }
    h3 { font-size: 15px; color: #1e293b; margin: 0 0 10px; }
    .card, .item { border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px; margin-bottom: 12px; background: #f8fafc; }
    .label { font-weight: bold; font-size: 13px; color: #4338ca; margin-bottom: 4px; }
    .prompt { margin: 4px 0 8px; white-space: pre-line; font-size: 13px; }
    .answer { background: #eef2ff; padding: 10px 12px; border-radius: 10px; font-weight: bold; white-space: pre-line; }
    pre { background: #0f172a; color: #e2e8f0; padding: 12px; border-radius: 10px; overflow-x: auto; text-align: left; font-size: 12.5px; }
    .note { margin-top: 8px; background: #fffbeb; border: 1px solid #fde68a; padding: 8px 10px; border-radius: 8px; font-size: 12.5px; }
    .footer { margin-top: 28px; text-align: center; font-size: 12px; color: #64748b; }
    @media print { body { background: #fff; padding: 0; } .wrap { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="header">
      <div class="meta">CROVO SPACE · ${escapeHtmlSafe(sheet.gradeLabel)} · ${escapeHtmlSafe(sheet.subjectLabel)}</div>
      <h1>${escapeHtmlSafe(sheet.chapterTitle)}</h1>
    </div>
    ${sheet.lessons.length > 0 ? `<h2>الدروس الرسمية</h2>${lessonSections}` : ''}
    <h2>${escapeHtmlSafe(sheet.reviewTitle)}</h2>
    ${reviewSections}
    <div class="footer">CROVO SPACE — تطوير عمر صبري</div>
  </div>
</body>
</html>`;
}

export interface TrackReferenceCard {
  id: string;
  title: string;
  syntax?: string;
  summary: string;
  suggestedLevelNum: number;
}

export function getTrackReferenceCards(
  section: SectionType,
  grade: AcademicGrade
): TrackReferenceCard[] {
  if (section === 'py') {
    return [
      {
        id: 'py-print-vars',
        title: 'الطباعة والمتغيرات في Python',
        syntax: 'name = "CROVO"\nprint("أهلاً", name)',
        summary: 'استخدم print() لطباعة النتائج على الشاشة، ولا تحتاج المتغيرات لتعريف النوع مسبقاً.',
        suggestedLevelNum: 1,
      },
      {
        id: 'py-if-loops',
        title: 'الشروط والحلقات (if / for / while)',
        syntax: 'for i in range(5):\n    if i % 2 == 0:\n        print(i)',
        summary: 'انتبه للمسافات البادئة (Indentation) والنقطتين الرأسيتين (:) بعد الشرط أو الحلقة.',
        suggestedLevelNum: 6,
      },
      {
        id: 'py-lists-funcs',
        title: 'القوائم والدوال (Lists & def)',
        syntax: 'def sum_list(nums):\n    return sum(nums)',
        summary: 'تُعرّف الدالة بكلمة def وتُخزن العناصر داخل أقواس مربعة [] مع فهرس يبدأ من 0.',
        suggestedLevelNum: 12,
      },
    ];
  }

  if (section === 'fin') {
    return [
      {
        id: 'fin-budget',
        title: 'الميزانية والتدفق النقدي',
        summary: 'قارن بين الدخل الثابت والمتغير مقابل المصروفات الأساسية والكمالية لتحديد صافي الادخار.',
        suggestedLevelNum: 1,
      },
      {
        id: 'fin-saving-invest',
        title: 'الادخار مقابل الاستثمار والمخاطر',
        summary: 'الادخار يركز على الأمان والسيولة القريبة، بينما الاستثمار يسعى لنمو المال مع تقييم المخاطر والعائد.',
        suggestedLevelNum: 3,
      },
      {
        id: 'fin-trade-tax',
        title: 'المعاملات الرقمية والالتزامات المالية',
        summary: 'مراجعة الفواتير، العقود، والتمييز بين القروض الإنتاجية والاستهلاكية والحساب الصحيح للنسب.',
        suggestedLevelNum: 5,
      },
    ];
  }

  const cards: TrackReferenceCard[] = [
    {
      id: 'js-console-vars',
      title: 'أمر الطباعة والمتغيرات (console.log / let)',
      syntax: 'let score = 100;\nconsole.log(score);',
      summary: 'استخدم console.log() لإظهار القيم والرسائل النصية بين علامتي تنصيص، وlet لتعريف المتغيرات.',
      suggestedLevelNum: 1,
    },
    {
      id: 'js-conditions',
      title: 'الجمل الشرطية والمقارنة (if / else)',
      syntax: 'if (score >= 50) {\n  console.log("ناجح");\n} else {\n  console.log("حاول مجدداً");\n}',
      summary: 'تستخدم علامات المقارنة === و>= و&& و|| للتحقق من تحقق الشرط قبل تنفيذ الكود.',
      suggestedLevelNum: 12,
    },
    {
      id: 'js-loops-arrays',
      title: 'الحلقات التكرارية والمصفوفات (for / array)',
      syntax: 'let items = [10, 20, 30];\nfor (let i = 0; i < items.length; i++) {\n  console.log(items[i]);\n}',
      summary: 'تُسهل الحلقة for المرور على عناصر المصفوفة من الفهرس 0 حتى items.length - 1.',
      suggestedLevelNum: 22,
    },
  ];

  if (grade === 'bac2') {
    cards.push({
      id: 'js-dom-advanced',
      title: 'الدوال والمتقدم في المستويات (43–54)',
      syntax: 'function calcTotal(a, b) {\n  return a + b;\n}',
      summary: 'تنظيم الكود في دوال قابلة لإعادة الاستخدام والتعامل مع الكائنات والأحداث في المستويات المتقدمة.',
      suggestedLevelNum: 43,
    });
  }

  return cards;
}
