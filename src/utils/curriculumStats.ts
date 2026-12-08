import { chaptersBac1Js, chaptersFin, chaptersJs, chaptersPy } from '../data/chaptersData.ts';

export interface PublishedCurriculumStats {
  totalChapters: number;
  totalQuestions: number;
  bac1JavaChapters: number;
  bac2JavaChapters: number;
  bac2PythonChapters: number;
  bac2FinancialChapters: number;
  questionsLabel: string;
  chaptersLabel: string;
}

let cachedStats: PublishedCurriculumStats | null = null;

export function getPublishedCurriculumStats(): PublishedCurriculumStats {
  if (cachedStats) return cachedStats;

  try {
    // Unique published tracks: QUREO Java (1..54), Python (1..25), Financial Culture (1..8)
    const totalChapters = chaptersJs.length + chaptersPy.length + chaptersFin.length;
    const countQs = (list: Array<{ qs: unknown[] }>) =>
      list.reduce((sum, ch) => sum + (Array.isArray(ch.qs) ? ch.qs.length : 0), 0);

    const totalQuestions = countQs(chaptersJs) + countQs(chaptersPy) + countQs(chaptersFin);

    if (totalChapters > 0 && totalQuestions > 0) {
      cachedStats = {
        totalChapters,
        totalQuestions,
        bac1JavaChapters: chaptersBac1Js.length,
        bac2JavaChapters: chaptersJs.length,
        bac2PythonChapters: chaptersPy.length,
        bac2FinancialChapters: chaptersFin.length,
        questionsLabel: `${totalQuestions} سؤال`,
        chaptersLabel: `${totalChapters} فصل`,
      };
      return cachedStats;
    }
  } catch {
    // Fallback below if chapter collections are temporarily unavailable
  }

  return {
    totalChapters: 0,
    totalQuestions: 0,
    bac1JavaChapters: 0,
    bac2JavaChapters: 0,
    bac2PythonChapters: 0,
    bac2FinancialChapters: 0,
    questionsLabel: 'مئات الأسئلة',
    chaptersLabel: 'عشرات الفصول',
  };
}
