export type AcademicGrade = 'bac1' | 'bac2';

export type SectionType = 'js' | 'py' | 'fin';

export type CurriculumItemKind = 'lesson' | 'review' | 'exam';

export interface CurriculumExercise {
  order: number;
  title: string;
  kind: CurriculumItemKind;
  prompt: string;
  answer: string;
  code?: boolean;
  explanation?: string;
}

export interface CurriculumLesson {
  order: number;
  title: string;
  kind: CurriculumItemKind;
  exercises: CurriculumExercise[];
}

export interface CurriculumReviewSection {
  title: string;
  kind: 'review' | 'exam';
  matchedQuestionIndices: number[];
  extraExercises?: CurriculumExercise[];
  alignmentNote?: string;
}

export interface QuestionItem {
  q: string;
  a: string;
  code?: boolean;
  prompt?: string;
  explanation?: string;
  itemKind?: CurriculumItemKind;
  lessonOrder?: number;
  lessonTitle?: string;
}

export interface Chapter {
  num: number;
  title?: string;
  curriculumLevelCode?: number;
  chapterKind?: 'lessons' | 'comprehension_check';
  lessons?: CurriculumLesson[];
  reviewSection?: CurriculumReviewSection;
  qs: QuestionItem[];
}

export interface StudentStats {
  xp: number;
  level: number;
  streak: number;
  completedQuestions: Record<string, boolean>; // e.g., 'bac1-js-0-0': true
  lastStudyDate: string;
}

export interface StudentQuote {
  quote: string;
  author: string;
}

export interface ToolScreenshot {
  src: string;
  title: string;
  description: string;
  category: 'code' | 'exam' | 'platform';
}

export interface ToolVideo {
  src: string;
  title: string;
  description: string;
  tag: string;
}

export type NewsColor = 'indigo' | 'sky' | 'emerald' | 'amber' | 'rose' | 'purple';
export type NewsSize = 'sm' | 'md' | 'lg';
export type NewsPostType = 'text' | 'image' | 'gallery' | 'video_upload' | 'video_link' | 'hybrid';

export interface NewsItemRecord {
  id: string;
  title: string;
  content: string;
  color: NewsColor;
  size: NewsSize;
  isUrgent: boolean;
  displaySeconds: number;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  postType?: NewsPostType;
  images?: string[];
  imageAltTexts?: string[];
  videoUrl?: string;
  videoCoverUrl?: string;
  isDraft?: boolean;
  showInTicker?: boolean;
  sortOrder?: number;
  publishedAt?: string | null;
  scheduledAt?: string | null;
  category?: string;
}

export interface CommentLessonContext {
  targetType?: 'general' | 'lesson';
  targetGrade?: AcademicGrade;
  targetSection?: SectionType;
  chapterNum?: number;
  lessonOrder?: number;
  lessonTitle?: string;
  questionKey?: string;
}

export interface BookChapterEntry {
  title: string;
  page?: number;
  topics?: string[];
}

export interface BookItem {
  id: string;
  slug?: string;
  title: string;
  subtitle?: string;
  description: string;
  grade: 'bac1' | 'bac2' | 'all';
  subject: 'js' | 'py' | 'fin' | 'general';
  term?: 'full_year' | 'term1' | 'term2';
  language?: 'ar' | 'en';
  category?: string;
  coverUrl?: string;
  pdfUrl: string;
  fileSize?: string;
  pageCount?: number;
  originalFilename?: string;
  author?: string;
  curriculumLevel?: string;
  topics?: string[];
  chapters?: BookChapterEntry[];
  isOfficialTextbook?: boolean;
  downloadsCount: number;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt?: string;
}
