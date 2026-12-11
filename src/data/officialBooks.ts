import type { BookItem } from '../types';

export const OFFICIAL_TEXTBOOKS: BookItem[] = [
  {
    id: 'book_ai_bac1_ar',
    slug: 'programming-ai-sec1-ar',
    title: 'كتاب البرمجة والذكاء الاصطناعي — الصف الأول الثانوي (عربي)',
    subtitle: 'كتاب السنة الدراسية كاملًا — الترم الأول والثاني (النسخة العربية)',
    description:
      'الكتاب الرسمي المعتمد في مادة البرمجة والذكاء الاصطناعي للصف الأول الثانوي باللغة العربية (الترمين الأول والثاني)، يشمل المعلومات وأخلاقياتها، الملكية الفكرية، أمن المعلومات والتشفير، الاتصالات، التمثيل الرقمي، مكونات الحاسب والدوائر المنطقية، قواعد البيانات، تحليل البيانات، المحاكاة، برمجة Python، والذكاء الاصطناعي التوليدي وتطوير الويب.',
    grade: 'bac1',
    subject: 'py',
    term: 'full_year',
    language: 'ar',
    category: 'الصف الأول الثانوي · عربي',
    pdfUrl: '/assets/aistudio/_________________________CrovoSpace__by________________3d044172.pdf',
    originalFilename: 'كتاب_البرمجه_اولى_ثانوي_(CrovoSpace)_by_عُـمـر_صَـبـري.pdf',
    fileSize: '6.59 MB',
    pageCount: 218,
    author: 'عُـمـر صَـبـري — CROVO SPACE',
    curriculumLevel: 'الصف الأول الثانوي (الترم الأول والثاني كاملًا)',
    topics: [
      'المعلومات وأخلاقياتها',
      'الحقوق والملكية الفكرية',
      'أمن المعلومات والتشفير',
      'تكنولوجيا المعلومات والمجتمع',
      'الاتصالات والشبكات',
      'التمثيل الرقمي للصوت والصور والفيديو',
      'مكونات الحاسب والدوائر المنطقية',
      'قواعد البيانات وتحليل البيانات والمحاكاة',
      'البرمجة بلغة Python',
      'الذكاء الاصطناعي التوليدي وHTML/CSS/JS',
    ],
    chapters: [
      { title: 'الوحدة 1: ما هي المعلومات؟ والمعلومات وأخلاقياتها', page: 7, topics: ['البيانات والمعلومات والمعرفة', 'أخلاقيات المعلومات'] },
      { title: 'الوحدة 2: القوانين والحقوق في مجتمع المعلومات والملكية الفكرية', page: 16, topics: ['البيانات الشخصية', 'حقوق الملكية الفكرية وحقوق المؤلف'] },
      { title: 'الوحدة 3: أمن المعلومات والتشفير والتوقيع الرقمي', page: 29, topics: ['كلمات المرور والمصادقة', 'التشفير وSSL/TLS'] },
      { title: 'الوحدة 4: تكنولوجيا المعلومات والمجتمع', page: 48, topics: ['تطور تكنولوجيا المعلومات', 'التقنيات الناشئة'] },
      { title: 'الوحدة 5: الاتصالات والإنترنت', page: 53, topics: ['تطوير وسائل الاتصال', 'الاتصال عبر الإنترنت'] },
      { title: 'الوحدة 6: تصميم المعلومات والتمثيل الرقمي', page: 61, topics: ['النظام الثنائي والسادس عشر', 'رقمنة الصوت والصور والفيديو'] },
      { title: 'الوحدة 7: الكمبيوترات والدوائر المنطقية والبرمجيات', page: 96, topics: ['المكونات الخمسة للحاسوب', 'البرمجيات والدوائر المنطقية'] },
      { title: 'الوحدة 8: الشبكات وبروتوكولات TCP/IP', page: 107, topics: ['عناوين IP وأسماء النطاقات', 'آلية عمل الويب والبريد'] },
      { title: 'الوحدة 9: قواعد البيانات ونظم المعلومات', page: 124, topics: ['قواعد البيانات العلائقية', 'نظم ERP'] },
      { title: 'الوحدة 10: تحليل البيانات والإحصاء والانحدار', page: 135, topics: ['مخططات الصندوق', 'الانحراف المعياري والانحدار'] },
      { title: 'الوحدة 11: المحاكاة والنمذجة وقوائم الانتظار', page: 153, topics: ['النماذج الاحتمالية', 'قوائم الانتظار Queues'] },
      { title: 'الوحدة 12: البرمجة والخوارزميات (Python)', page: 167, topics: ['المتغيرات والحلقات والتفرع', 'معالجة الأخطاء وهياكل البيانات'] },
      { title: 'الوحدة 13: الذكاء الاصطناعي التوليدي وتطبيقات الويب', page: 190, topics: ['الذكاء الاصطناعي التوليدي', 'HTML وCSS وJS وبناء التطبيقات'] },
    ],
    isOfficialTextbook: true,
    downloadsCount: 0,
    isPublished: true,
    sortOrder: 1,
    createdAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'book_ai_bac1_en',
    slug: 'programming-ai-sec1-en',
    title: 'Programming & AI Textbook — 1st Secondary (Languages)',
    subtitle: 'Full Academic Year English Edition — Terms 1 & 2 (202 Pages)',
    description:
      'The complete 1st Secondary English (Languages) Programming and Artificial Intelligence textbook covering Terms 1 & 2 across 13 chapters: Information Ethics, Intellectual Property, Cybersecurity & Encryption, Networking, Digital Representation, Logic Circuits, Databases, Data Analysis, Simulations, Python Programming, and Generative AI.',
    grade: 'bac1',
    subject: 'py',
    term: 'full_year',
    language: 'en',
    category: '1st Secondary · Languages',
    pdfUrl: '/assets/aistudio/______________________________CrovoSpace__by________________626605e0.pdf',
    originalFilename: 'كتاب_البرمجه_اولى_ثانوي_لغات_(CrovoSpace)_by_عُـمـر_صَـبـري.pdf',
    fileSize: '6.61 MB',
    pageCount: 202,
    author: 'عُـمـر صَـبـري — CROVO SPACE',
    curriculumLevel: '1st Secondary Languages (Full Year Curriculum)',
    topics: [
      'Information & Ethics',
      'Privacy & Intellectual Property',
      'Cybersecurity & Encryption',
      'IT & Society',
      'Digital Representation (Binary & Hex)',
      'Computer Architecture & Logic Circuits',
      'TCP/IP Networks & Databases',
      'Data Analysis & Simulations',
      'Python Programming',
      'Generative AI & Web Projects',
    ],
    chapters: [
      { title: 'Chapter 1: What is Information? & Information Ethics', page: 4, topics: ['Data, Information, Knowledge', 'Information Ethics'] },
      { title: 'Chapter 2: Regulations and Rights in Information Society', page: 12, topics: ['Personal Information', 'Intellectual Property Rights'] },
      { title: 'Chapter 3: Information Security & Cryptography', page: 24, topics: ['Threats & Countermeasures', 'Safety Technologies'] },
      { title: 'Chapter 4: Information Technology and Society', page: 42, topics: ['Development of IT'] },
      { title: 'Chapter 5: Communication & Internet', page: 46, topics: ['Communication Methods', 'Internet Communication'] },
      { title: 'Chapter 6: Information Design & Digitization', page: 53, topics: ['Binary & Hexadecimal', 'Sound, Image & Video Digitization'] },
      { title: 'Chapter 7: Computers, Software & Logic Circuits', page: 85, topics: ['Computer Configuration', 'Logic Circuits'] },
      { title: 'Chapter 8: Networks, IP & Communication Protocols', page: 95, topics: ['Computer Networks', 'Web Pages & Emails'] },
      { title: 'Chapter 9: Databases & Information Systems', page: 111, topics: ['Relational Databases', 'Information Systems'] },
      { title: 'Chapter 10: Data Analysis & Regression', page: 123, topics: ['Data Types & Analysis', 'Statistical Measures'] },
      { title: 'Chapter 11: Modeling, Simulations & Queues', page: 142, topics: ['Modeling', 'Queues'] },
      { title: 'Chapter 12: Programming (Python)', page: 155, topics: ['Algorithms', 'Python Basics & Applications'] },
      { title: 'Chapter 13: AI Programming & Generative AI', page: 176, topics: ['Generative AI', 'HTML/CSS/JS & App Projects'] },
    ],
    isOfficialTextbook: true,
    downloadsCount: 0,
    isPublished: true,
    sortOrder: 2,
    createdAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'book_ai_bac2_t1_ar',
    slug: 'programming-ai-bac2-term1-ar',
    title: 'كتاب البرمجة والذكاء الاصطناعي — تانية بكالوريا (الجزء 1 · عربي)',
    subtitle: 'الترم الأول — الفصول 1 إلى 4 (النسخة العربية · 95 صفحة)',
    description:
      'الجزء الأول (الترم الأول) من كتاب البرمجة والذكاء الاصطناعي للصف الثاني البكالوريا باللغة العربية، ويغطي الفصول من 1 إلى 4: تطور تكنولوجيا المعلومات وعمل الذكاء الاصطناعي وأخلاقياته، الأمن السيبراني والتشفير وإدارة المخاطر، بنية تطبيقات الويب والواجهة الأمامية، وتصميم الويب والوسائط وتجربة المستخدم.',
    grade: 'bac2',
    subject: 'general',
    term: 'term1',
    language: 'ar',
    category: 'تانية بكالوريا · ترم أول · عربي',
    pdfUrl: '/assets/aistudio/________________________________1__CrovoSpace__by________________e99bc6fe.pdf',
    originalFilename: 'كتاب_البرمجه_تانيه_بكالوريا_جزء_1_(CrovoSpace)_by_عُـمـر_صَـبـري.pdf',
    fileSize: '17.12 MB',
    pageCount: 95,
    author: 'عُـمـر صَـبـري — CROVO SPACE',
    curriculumLevel: 'الصف الثاني البكالوريا — الترم الأول (الفصول 1–4)',
    topics: [
      'تكنولوجيا المعلومات والمجتمع',
      'كيف يعمل الذكاء الاصطناعي وقضاياه الأخلاقية',
      'الأمن السيبراني والتشفير والمصادقة',
      'تصميم أمن الشبكات وإدارة المخاطر',
      'بنية تطبيقات الويب وطرق الاتصال',
      'أساسيات تكنولوجيا الواجهة الأمامية Frontend',
      'تصميم المواقع والوسائط وتجربة المستخدم UX',
    ],
    chapters: [
      {
        title: 'الفصل 1: تكنولوجيا المعلومات والمجتمع',
        page: 4,
        topics: [
          '1-1 تطور تكنولوجيا المعلومات والتحول الاجتماعي',
          '1-2 كيف يعمل الذكاء الاصطناعي',
          '1-3 الذكاء الاصطناعي في الحياة اليومية والصناعة',
          '1-4 القضايا الأخلاقية للذكاء الاصطناعي',
        ],
      },
      {
        title: 'الفصل 2: الأمن السيبراني',
        page: 31,
        topics: [
          '2-1 تقنيات التشفير والمصادقة',
          '2-2 تصميم أمن الشبكات',
          '2-3 الاستجابة للحوادث وإدارة المخاطر',
        ],
      },
      {
        title: 'الفصل 3: تطبيقات الويب',
        page: 50,
        topics: [
          '3-1 البنية العامة لتطبيقات الويب',
          '3-2 طرق الاتصال في تطبيقات الويب',
          '3-3 أساسيات تكنولوجيا الواجهة الأمامية',
        ],
      },
      {
        title: 'الفصل 4: تصميم الويب والوسائط',
        page: 68,
        topics: [
          '4-1 أنواع الوسائط وخصائصها',
          '4-2 تصميم المعلومات وتجربة المستخدم للمواقع',
          '4-3 أساليب تقييم المواقع الإلكترونية',
          '4-4 عملية التحسين التكراري للمواقع',
        ],
      },
    ],
    isOfficialTextbook: true,
    downloadsCount: 0,
    isPublished: true,
    sortOrder: 3,
    createdAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'book_ai_bac2_t1_en',
    slug: 'programming-ai-bac2-term1-en',
    title: 'Programming & AI — 2nd Baccalaureate Part 1 (Languages)',
    subtitle: 'Term 1 — Chapters 1–4 · English Languages Edition (104 Pages)',
    description:
      'Term 1 textbook (Chapters 1 to 4) for 2nd Year Egyptian Baccalaureate (Languages / English), covering Information Technology & AI Ethics, Cybersecurity & Network Security Design, Web Application Architecture & Frontend Technology, and Web & Media Design with UX evaluation.',
    grade: 'bac2',
    subject: 'general',
    term: 'term1',
    language: 'en',
    category: '2nd Baccalaureate · Term 1 · Languages',
    pdfUrl: '/assets/aistudio/________________________________1_______CrovoSpace__by________________f77de121.pdf',
    originalFilename: 'كتاب_البرمجه_تانيه_بكالوريا_جزء_1_لغات_(CrovoSpace)_by_عُـمـر_صَـبـري.pdf',
    fileSize: '24.52 MB',
    pageCount: 104,
    author: 'عُـمـر صَـبـري — CROVO SPACE',
    curriculumLevel: '2nd Baccalaureate — Term 1 (Chapters 1–4)',
    topics: [
      'Information Technology & Society',
      'How AI Works & Ethical Issues with AI',
      'Cybersecurity & Cryptographic Authentication',
      'Network Security Design & Risk Management',
      'Web Applications & Communication Methods',
      'Fundamentals of Frontend Technology',
      'Web & Media Design, UX & Evaluation',
    ],
    chapters: [
      {
        title: 'Chapter 1: Information Technology and Society',
        page: 4,
        topics: [
          '1-1 Development of Information Technology & Social Transformation',
          '1-2 How AI Works',
          '1-3 AI in Daily Life and Industry',
          '1-4 Ethical Issues with AI',
        ],
      },
      {
        title: 'Chapter 2: Cybersecurity',
        page: 33,
        topics: [
          '2-1 Cryptographic Technologies and Authentication',
          '2-2 Network Security Design',
          '2-3 Incident Response and Risk Management',
        ],
      },
      {
        title: 'Chapter 3: Web Applications',
        page: 55,
        topics: [
          '3-1 Overall Structure of Web Applications',
          '3-2 Web Application Communication Methods',
          '3-3 Fundamentals of Frontend Technology',
        ],
      },
      {
        title: 'Chapter 4: Web and Media Design',
        page: 75,
        topics: [
          '4-1 Types and Characteristics of Media',
          '4-2 Information Design and UX for Websites',
          '4-3 Methods for Evaluating Websites',
          '4-4 Iterative Improvement Process for Websites',
        ],
      },
    ],
    isOfficialTextbook: true,
    downloadsCount: 0,
    isPublished: true,
    sortOrder: 4,
    createdAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'book_ai_bac2_t2_ar',
    slug: 'programming-ai-bac2-term2-ar',
    title: 'كتاب البرمجة والذكاء الاصطناعي — تانية بكالوريا (الجزء 2 · عربي)',
    subtitle: 'الترم الثاني — الفصول 5 إلى 7 (النسخة العربية · 77 صفحة)',
    description:
      'الجزء الثاني (الترم الثاني) من كتاب البرمجة والذكاء الاصطناعي للصف الثاني البكالوريا باللغة العربية، ويضم الفصول من 5 إلى 7: جمع البيانات وتنقيتها والبيانات المفتوحة وواجهات API، الاستدلال الإحصائي وتحليل الانحدار والتمثيل المرئي، وأساسيات التعلم الآلي والشبكات العصبية ونماذج اللغة الكبيرة LLM والذكاء الاصطناعي التوليدي.',
    grade: 'bac2',
    subject: 'py',
    term: 'term2',
    language: 'ar',
    category: 'تانية بكالوريا · ترم ثاني · عربي',
    pdfUrl: '/assets/aistudio/________________________________2__CrovoSpace__by________________527e86ea.pdf',
    originalFilename: 'كتاب_البرمجه_تانيه_بكالوريا_جزء_2_(CrovoSpace)_by_عُـمـر_صَـبـري.pdf',
    fileSize: '19.53 MB',
    pageCount: 77,
    author: 'عُـمـر صَـبـري — CROVO SPACE',
    curriculumLevel: 'الصف الثاني البكالوريا — الترم الثاني (الفصول 5–7)',
    topics: [
      'طرق جمع البيانات وتنقيتها وتحويلها',
      'البيانات المفتوحة وواجهات برمجة التطبيقات APIs',
      'الاستدلال الإحصائي وتحليل الانحدار',
      'تمثيل البيانات المرئي والتواصل',
      'أساسيات التعلم الآلي Machine Learning',
      'الشبكات العصبية والتعلم العميق',
      'نماذج اللغة الكبيرة LLM والذكاء الاصطناعي التوليدي',
    ],
    chapters: [
      {
        title: 'الفصل 5: جمع البيانات وتنقيتها',
        page: 4,
        topics: [
          '5-1 طرق جمع البيانات',
          '5-2 تنقية البيانات وتحويلها',
          '5-3 البيانات المفتوحة وواجهات برمجة التطبيقات',
        ],
      },
      {
        title: 'الفصل 6: التحليل والتواصل',
        page: 26,
        topics: [
          '6-1 الاستدلال الإحصائي',
          '6-2 استخدام تحليل الانحدار وتقييمه',
          '6-3 تمثيل البيانات المرئي والتواصل',
        ],
      },
      {
        title: 'الفصل 7: التعلم الآلي والذكاء الاصطناعي',
        page: 50,
        topics: [
          '7-1 أساسيات التعلم الآلي',
          '7-2 الشبكات العصبية والتعلم العميق',
          '7-3 نماذج اللغة الكبيرة والذكاء الاصطناعي التوليدي',
        ],
      },
    ],
    isOfficialTextbook: true,
    downloadsCount: 0,
    isPublished: true,
    sortOrder: 5,
    createdAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'book_ai_bac2_t2_en',
    slug: 'programming-ai-bac2-term2-en',
    title: 'Programming & AI — 2nd Baccalaureate Part 2 (Languages)',
    subtitle: 'Term 2 — Chapters 5–7 · English Languages Edition (88 Pages)',
    description:
      'Term 2 textbook (Chapters 5 to 7) for 2nd Year Egyptian Baccalaureate (Languages / English), covering Data Collection, Cleaning & Open Data APIs, Statistical Inference, Regression Evaluation & Data Visualization, and Machine Learning, Neural Networks, Deep Learning, LLMs & Generative AI.',
    grade: 'bac2',
    subject: 'py',
    term: 'term2',
    language: 'en',
    category: '2nd Baccalaureate · Term 2 · Languages',
    pdfUrl: '/assets/aistudio/________________________________2_______CrovoSpace__by________________ea49d909.pdf',
    originalFilename: 'كتاب_البرمجه_تانيه_بكالوريا_جزء_2_لغات_(CrovoSpace)_by_عُـمـر_صَـبـري.pdf',
    fileSize: '17.80 MB',
    pageCount: 88,
    author: 'عُـمـر صَـبـري — CROVO SPACE',
    curriculumLevel: '2nd Baccalaureate — Term 2 (Chapters 5–7)',
    topics: [
      'Data Collection & Cleaning',
      'Open Data and APIs',
      'Statistical Inference & Regression Analysis',
      'Data Visualization & Communication',
      'Basics of Machine Learning',
      'Neural Networks & Deep Learning',
      'Large Language Models (LLM) & Generative AI',
    ],
    chapters: [
      {
        title: 'Chapter 5: Data Collection and Cleaning',
        page: 4,
        topics: [
          '5-1 Methods of Data Collection',
          '5-2 Data Cleaning and Transformation',
          '5-3 Open Data and APIs',
        ],
      },
      {
        title: 'Chapter 6: Analysis and Communication',
        page: 29,
        topics: [
          '6-1 Statistical Inference',
          '6-2 Use and Evaluation of Regression Analysis',
          '6-3 Data Visualization and Communication',
        ],
      },
      {
        title: 'Chapter 7: Machine Learning and Artificial Intelligence',
        page: 57,
        topics: [
          '7-1 The Basics of Machine Learning',
          '7-2 Neural Networks and Deep Learning',
          '7-3 Large Language Models (LLM) and Generative AI',
        ],
      },
    ],
    isOfficialTextbook: true,
    downloadsCount: 0,
    isPublished: true,
    sortOrder: 6,
    createdAt: '2026-09-01T00:00:00.000Z',
  },
];

export function mergeBooksWithOfficialCatalog(remoteBooks: BookItem[]): BookItem[] {
  const byId = new Map<string, BookItem>();
  const byPdfUrl = new Map<string, BookItem>();

  for (const rb of remoteBooks) {
    if (!rb || !rb.id) continue;
    byId.set(rb.id, rb);
    if (rb.pdfUrl) byPdfUrl.set(rb.pdfUrl, rb);
  }

  const merged: BookItem[] = [];
  const consumedRemoteIds = new Set<string>();

  for (const official of OFFICIAL_TEXTBOOKS) {
    const match = byId.get(official.id) || byPdfUrl.get(official.pdfUrl);
    if (match) {
      consumedRemoteIds.add(match.id);
      merged.push({
        ...official,
        ...match,
        slug: match.slug || official.slug,
        subtitle: match.subtitle || official.subtitle,
        term: match.term || official.term,
        language: match.language || official.language,
        pageCount: match.pageCount || official.pageCount,
        originalFilename: match.originalFilename || official.originalFilename,
        author: match.author || official.author,
        curriculumLevel: match.curriculumLevel || official.curriculumLevel,
        topics: match.topics?.length ? match.topics : official.topics,
        chapters: match.chapters?.length ? match.chapters : official.chapters,
        isOfficialTextbook: true,
        downloadsCount: Math.max(official.downloadsCount || 0, match.downloadsCount || 0),
      });
    } else {
      merged.push(official);
    }
  }

  for (const rb of remoteBooks) {
    if (!rb || !rb.id || consumedRemoteIds.has(rb.id)) continue;
    merged.push(rb);
  }

  return merged.sort((a, b) => {
    const ao = typeof a.sortOrder === 'number' ? a.sortOrder : 10;
    const bo = typeof b.sortOrder === 'number' ? b.sortOrder : 10;
    if (ao !== bo) return ao - bo;
    return Date.parse(b.createdAt || '') - Date.parse(a.createdAt || '');
  });
}

export function resolveBookBySlugOrId(books: BookItem[], identifier: string): BookItem | null {
  if (!identifier) return null;
  const clean = identifier.trim().toLowerCase();
  return (
    books.find(
      (b) =>
        (b.slug && b.slug.toLowerCase() === clean) ||
        b.id.toLowerCase() === clean
    ) || null
  );
}
