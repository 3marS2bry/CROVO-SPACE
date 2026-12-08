export type ToolCategory = 'pdf' | 'study' | 'dev';

export type ToolId =
  | 'pdf-editor'
  | 'pdf-merge'
  | 'pdf-split'
  | 'pdf-compress'
  | 'image-compress'
  | 'image-to-pdf'
  | 'calculator'
  | 'unit-converter'
  | 'gpa'
  | 'word-counter'
  | 'pomodoro'
  | 'markdown'
  | 'text'
  | 'json'
  | 'regex'
  | 'encode'
  | 'hash'
  | 'jwt'
  | 'diff'
  | 'base'
  | 'time'
  | 'color';

export interface StudentToolMeta {
  id: ToolId;
  name: string;
  description: string;
  category: ToolCategory;
  tags: string[];
  badge?: string;
  usesPdfEngine?: boolean;
}
