import type { StudentToolMeta, ToolCategory, ToolId } from '../components/tools/toolTypes';

export const TOOL_CATEGORIES: Array<{ id: 'all' | ToolCategory; label: string; description: string }> = [
  { id: 'all', label: 'جميع الأدوات', description: 'كل الأدوات الـ22 في مكان واحد' },
  { id: 'pdf', label: 'PDF والملفات', description: 'تحرير، دمج، تقسيم، ضغط ملفات PDF والصور' },
  { id: 'study', label: 'المذاكرة والإنتاجية', description: 'آلة حاسبة علمية، وحدات، معدل، بومودورو، نصوص' },
  { id: 'dev', label: 'أدوات المبرمجين', description: 'JSON، Regex، ترميز، تشفير، JWT، Diff، أنظمة العد، ألوان' },
];

export const STUDENT_TOOLS: StudentToolMeta[] = [
  // PDF & Files (6)
  {
    id: 'pdf-editor',
    name: 'محرر PDF',
    description: 'نصوص، رسم، تظليل، توقيع، صور، وترتيب الصفحات.',
    category: 'pdf',
    tags: ['pdf', 'editor', 'تحرير', 'توقيع', 'تظليل', 'صفحات', 'مستند'],
    usesPdfEngine: true,
  },
  {
    id: 'pdf-merge',
    name: 'دمج PDF',
    description: 'جمع عدة ملفات ومذكرات PDF في ملف واحد بالترتيب.',
    category: 'pdf',
    tags: ['pdf', 'merge', 'دمج', 'جمع', 'ملفات'],
    usesPdfEngine: true,
  },
  {
    id: 'pdf-split',
    name: 'تقسيم PDF',
    description: 'استخراج نطاق صفحات محدد أو فصل كل صفحة مستقلًا.',
    category: 'pdf',
    tags: ['pdf', 'split', 'تقسيم', 'استخراج', 'صفحات'],
    usesPdfEngine: true,
  },
  {
    id: 'pdf-compress',
    name: 'ضغط PDF',
    description: 'تقليل حجم ملفات PDF بـ 3 مستويات جودة محليًا.',
    category: 'pdf',
    tags: ['pdf', 'compress', 'ضغط', 'تصغير', 'حجم'],
    usesPdfEngine: true,
  },
  {
    id: 'image-compress',
    name: 'ضغط الصور',
    description: 'تصغير حجم الصور بصيغة JPG أو WebP دفعة واحدة.',
    category: 'pdf',
    tags: ['image', 'compress', 'صور', 'ضغط', 'jpg', 'webp'],
  },
  {
    id: 'image-to-pdf',
    name: 'تحويل الصور إلى PDF',
    description: 'تحويل الصور إلى ملف PDF مرتب بمقاس A4 أو الأصلي.',
    category: 'pdf',
    tags: ['image', 'pdf', 'تحويل', 'صور', 'a4'],
    usesPdfEngine: true,
  },

  // Study & Productivity (7)
  {
    id: 'calculator',
    name: 'الحاسبة العلمية',
    description: 'حاسبة علمية متقدمة للكسور والجذور والتكامل والمشتقات والأعداد المركبة والمصفوفات والإحصاء.',
    category: 'study',
    tags: ['calculator', 'scientific', 'حاسبة', 'رياضيات', 'علمية', 'تكامل', 'مصفوفات'],
  },
  {
    id: 'unit-converter',
    name: 'محول الوحدات',
    description: 'تحويل فوري للطول والوزن والحرارة والسرعة والبيانات.',
    category: 'study',
    tags: ['unit', 'converter', 'وحدات', 'تحويل', 'فيزياء', 'حرارة', 'طول'],
  },
  {
    id: 'gpa',
    name: 'GPA',
    description: 'حساب المعدل الفصلي والتراكمي على مقياس 4.0 أو 5.0.',
    category: 'study',
    tags: ['gpa', 'معدل', 'تراكمي', 'درجات', 'ساعات', 'جامعة'],
  },
  {
    id: 'word-counter',
    name: 'عداد الكلمات',
    description: 'حساب الكلمات والحروف والجمل والفقرات وزمن القراءة.',
    category: 'study',
    tags: ['word', 'counter', 'كلمات', 'حروف', 'جمل', 'قراءة'],
  },
  {
    id: 'pomodoro',
    name: 'Pomodoro',
    description: 'مؤقت جلسات المذاكرة 25/5/15 مع تنبيه وإحصاء يومي.',
    category: 'study',
    tags: ['pomodoro', 'timer', 'بومودورو', 'مؤقت', 'مذاكرة', 'تركيز'],
  },
  {
    id: 'markdown',
    name: 'Markdown',
    description: 'تحرير ومعاينة نصوص Markdown مع إخراج HTML آمن.',
    category: 'study',
    tags: ['markdown', 'md', 'ماركداون', 'محرر', 'html'],
  },
  {
    id: 'text',
    name: 'أدوات النصوص',
    description: 'تحويل حالة الحروف، Slug، ترتيب الأسطر، وإزالة المكرر.',
    category: 'study',
    tags: ['text', 'case', 'نصوص', 'ترتيب', 'camelCase', 'slug'],
  },

  // Developer Tools (9)
  {
    id: 'json',
    name: 'JSON',
    description: 'تنسيق وضغط وترتيب مفاتيح JSON وكشف موضع الأخطاء.',
    category: 'dev',
    tags: ['json', 'format', 'minify', 'تنسيق', 'مفاتيح'],
  },
  {
    id: 'regex',
    name: 'Regex',
    description: 'اختبار التعابير النمطية مع تلوين التطابق والاستبدال.',
    category: 'dev',
    tags: ['regex', 'regexp', 'تعبير', 'نمطي', 'تطابق'],
  },
  {
    id: 'encode',
    name: 'Encode',
    description: 'ترميز وفك Base64 وURL وHTML وHex بدعم العربية.',
    category: 'dev',
    tags: ['encode', 'decode', 'base64', 'url', 'hex', 'html', 'ترميز'],
  },
  {
    id: 'hash',
    name: 'Hash',
    description: 'حساب SHA-1/256/512 وHMAC وتوليد UUID وكلمات مرور.',
    category: 'dev',
    tags: ['hash', 'sha256', 'hmac', 'uuid', 'password', 'تشفير', 'كلمة مرور'],
  },
  {
    id: 'jwt',
    name: 'JWT',
    description: 'قراءة Header وPayload وفحص صلاحية رموز JWT محليًا.',
    category: 'dev',
    tags: ['jwt', 'token', 'decode', 'صلاحية'],
  },
  {
    id: 'diff',
    name: 'Diff',
    description: 'مقارنة نصين أو كودين سطرًا بسطر وإبراز الفروقات.',
    category: 'dev',
    tags: ['diff', 'compare', 'مقارنة', 'فروقات', 'كود'],
  },
  {
    id: 'base',
    name: 'Base',
    description: 'التحويل بين أنظمة العد 2–36 مع العمليات البتية.',
    category: 'dev',
    tags: ['base', 'binary', 'hex', 'octal', 'decimal', 'bitwise', 'عد'],
  },
  {
    id: 'time',
    name: 'Timestamp',
    description: 'تحويل Unix Timestamp وحساب الفرق الدقيق بين تاريخين.',
    category: 'dev',
    tags: ['time', 'timestamp', 'unix', 'date', 'تاريخ', 'وقت'],
  },
  {
    id: 'color',
    name: 'Color',
    description: 'تحويل HEX/RGB/HSL وفحص تباين WCAG وتوليد التدرجات.',
    category: 'dev',
    tags: ['color', 'hex', 'rgb', 'hsl', 'wcag', 'ألوان', 'تباين'],
  },
];

export function isValidToolId(id: string | null | undefined): id is ToolId {
  return Boolean(id && STUDENT_TOOLS.some((t) => t.id === id));
}

export function getToolMeta(id: ToolId): StudentToolMeta {
  return STUDENT_TOOLS.find((t) => t.id === id) || STUDENT_TOOLS[0];
}
