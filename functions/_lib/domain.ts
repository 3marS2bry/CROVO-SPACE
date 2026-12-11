// Edge-compatible domain validation and pricing rules (zero node:* Buffer usage)

export type OrderGrade = 'bac1' | 'bac2';
export type PlatformChoice = 'qureo' | 'financial';
export type QureoSectionChoice = 'java' | 'python';

export interface PricingConfig {
  qureoOfferPrice: number;
  qureoOldPrice: number;
  finOfferPrice: number;
  finOldPrice: number;
  bundleOfferPrice: number;
  bundleOldPrice: number;
  offerEndsAt: string;
  afterOfferMode: 'regular_price' | 'extended_offer';
}

export interface CalculatedOrderPricing {
  oldPrice: number;
  finalPrice: number;
  offerApplied: boolean;
  discountPercent: number;
  platformLabel: string;
  sectionDetails: string;
}

export function isOfferCurrentlyActive(config: PricingConfig, nowMs: number = Date.now()): boolean {
  if (config.afterOfferMode === 'extended_offer') return true;
  const endMs = Date.parse(config.offerEndsAt);
  if (!Number.isFinite(endMs)) return false;
  return nowMs < endMs;
}

export function calculateOrderPricing(
  input: {
    grade: OrderGrade;
    platforms: PlatformChoice[];
    qureoSection?: QureoSectionChoice;
  },
  config: PricingConfig,
  nowMs: number = Date.now()
): CalculatedOrderPricing {
  const uniquePlatforms = Array.from(new Set(input.platforms));
  if (uniquePlatforms.length === 0) {
    throw new Error('لازم تختار منصة واحدة على الأقل.');
  }

  if (input.qureoSection === 'python') {
    throw new Error('قسم Python متاح قريبًا ومش متاح للاشتراك دلوقتي.');
  }

  const hasQureo = uniquePlatforms.includes('qureo');
  const hasFinancial = uniquePlatforms.includes('financial');

  if (input.grade === 'bac1') {
    if (!hasQureo || hasFinancial) {
      throw new Error('أولى بكالوريا متاح لها منصة QUREO فقط.');
    }
  } else if (input.grade !== 'bac2') {
    throw new Error('السنة الدراسية المختارة غير صحيحة.');
  }

  if (hasQureo && input.grade === 'bac2' && input.qureoSection !== 'java') {
    throw new Error('لازم تختار قسم Java المتاح جوه منصة QUREO.');
  }

  let oldPrice = 0;
  let offerPrice = 0;
  let platformLabel = '';
  let sectionDetails = '';

  if (input.grade === 'bac1') {
    oldPrice = config.qureoOldPrice;
    offerPrice = config.qureoOfferPrice;
    platformLabel = 'QUREO';
    sectionDetails = 'منصة QUREO بالكامل للترمين (أولى بكالوريا)';
  } else if (hasQureo && hasFinancial) {
    oldPrice = config.bundleOldPrice;
    offerPrice = config.bundleOfferPrice;
    platformLabel = 'QUREO + ثقافة مالية';
    sectionDetails = 'QUREO (Java) + ثقافة مالية';
  } else if (hasQureo) {
    oldPrice = config.qureoOldPrice;
    offerPrice = config.qureoOfferPrice;
    platformLabel = 'QUREO (Java)';
    sectionDetails = 'Java (متاحة)';
  } else if (hasFinancial) {
    oldPrice = config.finOldPrice;
    offerPrice = config.finOfferPrice;
    platformLabel = 'ثقافة مالية';
    sectionDetails = 'مادة الثقافة المالية بالكامل';
  }

  const offerApplied = isOfferCurrentlyActive(config, nowMs);
  const finalPrice = offerApplied ? offerPrice : oldPrice;
  const discountPercent =
    offerApplied && oldPrice > finalPrice
      ? Math.round(((oldPrice - finalPrice) / oldPrice) * 100)
      : 0;

  return {
    oldPrice,
    finalPrice,
    offerApplied,
    discountPercent,
    platformLabel,
    sectionDetails,
  };
}

export interface ValidatedOrderInput {
  fullName: string;
  grade: OrderGrade;
  platforms: PlatformChoice[];
  qureoSection?: QureoSectionChoice;
  platformUsername: string;
  platformPassword: string;
  paymentMethod: string;
  clientRequestId?: string;
}

const ALLOWED_PAYMENT_METHODS = ['محفظة إلكترونية (كاش)', 'كاش', 'فودافون كاش', 'إنستا باي'];

export function validateOrderPayload(raw: Record<string, unknown>): ValidatedOrderInput {
  const fullName = typeof raw.fullName === 'string' ? raw.fullName.trim() : '';
  if (fullName.length < 2 || fullName.length > 100) {
    throw new Error('من فضلك اكتب اسمك بالكامل بشكل صحيح (حرفين على الأقل).');
  }

  const grade = raw.grade;
  if (grade !== 'bac1' && grade !== 'bac2') {
    throw new Error('اختيار السنة الدراسية غير صحيح.');
  }

  if (!Array.isArray(raw.platforms) || raw.platforms.length === 0) {
    throw new Error('لازم تختار المنصة اللي عاوز تشترك فيها.');
  }

  const platforms: PlatformChoice[] = [];
  for (const p of raw.platforms) {
    if (p === 'qureo' || p === 'financial') {
      platforms.push(p);
    } else {
      throw new Error('تم إرسال منصة غير معروفة.');
    }
  }

  const qureoSectionRaw = raw.qureoSection;
  let qureoSection: QureoSectionChoice | undefined;
  if (qureoSectionRaw !== undefined && qureoSectionRaw !== null && qureoSectionRaw !== '') {
    if (qureoSectionRaw === 'python') {
      throw new Error('قسم Python متاح قريبًا وغير متاح حالياً للاشتراك.');
    }
    if (qureoSectionRaw !== 'java') {
      throw new Error('القسم المختار داخل QUREO غير صالح.');
    }
    qureoSection = 'java';
  }

  if (grade === 'bac2' && platforms.includes('qureo') && qureoSection !== 'java') {
    qureoSection = 'java';
  }

  const platformUsername = typeof raw.platformUsername === 'string' ? raw.platformUsername.trim() : '';
  if (platformUsername.length < 2 || platformUsername.length > 120) {
    throw new Error('من فضلك اكتب اسم المستخدم بتاع المنصة بشكل صحيح.');
  }

  const platformPassword = typeof raw.platformPassword === 'string' ? raw.platformPassword : '';
  if (platformPassword.length < 1 || platformPassword.length > 200) {
    throw new Error('من فضلك اكتب كلمة السر بتاعة المنصة.');
  }

  const paymentMethodRaw =
    typeof raw.paymentMethod === 'string' ? raw.paymentMethod.trim() : 'محفظة إلكترونية (كاش)';
  const paymentMethod = ALLOWED_PAYMENT_METHODS.includes(paymentMethodRaw)
    ? paymentMethodRaw
    : 'محفظة إلكترونية (كاش)';

  const clientRequestId =
    typeof raw.clientRequestId === 'string' && /^[a-zA-Z0-9_-]{8,80}$/.test(raw.clientRequestId)
      ? raw.clientRequestId
      : undefined;

  return {
    fullName,
    grade,
    platforms: Array.from(new Set(platforms)),
    qureoSection,
    platformUsername,
    platformPassword,
    paymentMethod,
    clientRequestId,
  };
}

const BLOCKED_WORDS = [
  'كسم',
  'شرموط',
  'متناك',
  'خول',
  'عرص',
  'ابن الوسخة',
  'احا',
  'fuck',
  'bitch',
  'porn',
  'casino',
  'betting',
];

export function checkCommentModeration(text: string): { ok: boolean; reason?: string } {
  const normalized = text.toLowerCase().trim();
  if (!normalized) return { ok: false, reason: 'التعليق فاضي!' };

  for (const word of BLOCKED_WORDS) {
    if (normalized.includes(word)) {
      return { ok: false, reason: 'من فضلك التزم بأسلوب محترم في التعليق بدون ألفاظ مسيئة.' };
    }
  }

  const urlMatches = normalized.match(/https?:\/\/|www\./g);
  if (urlMatches && urlMatches.length > 0) {
    return { ok: false, reason: 'ممنوع إضافة روابط خارجية داخل التعليقات لمنع السبام.' };
  }

  if (/(.)\1{11,}/u.test(normalized)) {
    return { ok: false, reason: 'التعليق فيه تكرار حروف غير طبيعي.' };
  }

  return { ok: true };
}

export interface ValidatedImageData {
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  ext: 'png' | 'jpg' | 'webp';
  bytes: Uint8Array;
}

export function validateBase64Image(dataUrl: unknown, maxBytes = 1_500_000): ValidatedImageData | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    throw new Error('صيغة الصورة غير مدعومة. المسموح فقط PNG أو JPG أو WEBP.');
  }

  const mimeType = match[1] as 'image/png' | 'image/jpeg' | 'image/webp';
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  if (bytes.length === 0 || bytes.length > maxBytes) {
    throw new Error('حجم الصورة كبير جداً. الحد الأقصى للصورة الواحدة 1.5 ميجابايت.');
  }

  if (mimeType === 'image/png') {
    if (bytes.length < 8 || bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47) {
      throw new Error('ملف الصورة PNG غير سليم.');
    }
    return { mimeType, ext: 'png', bytes };
  }
  if (mimeType === 'image/jpeg') {
    if (bytes.length < 3 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
      throw new Error('ملف الصورة JPG غير سليم.');
    }
    return { mimeType, ext: 'jpg', bytes };
  }
  if (mimeType === 'image/webp') {
    const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    if (bytes.length < 12 || riff !== 'RIFF' || webp !== 'WEBP') {
      throw new Error('ملف الصورة WEBP غير سليم.');
    }
    return { mimeType, ext: 'webp', bytes };
  }

  return null;
}

export interface ValidatedCommentInput {
  authorName: string;
  grade: string;
  rating: number;
  content: string;
  contactPhone: string | null;
  showContactPublicly: boolean;
  moderationPending?: boolean;
  orderCode?: string;
  source?: 'standard' | 'post_whatsapp';
  targetType?: 'general' | 'lesson';
  targetGrade?: OrderGrade;
  targetSection?: 'js' | 'py' | 'fin';
  chapterNum?: number;
  lessonOrder?: number;
  lessonTitle?: string;
  questionKey?: string;
  avatarImage: ValidatedImageData | null;
  attachmentImage: ValidatedImageData | null;
  attachmentBeforeImage: ValidatedImageData | null;
  attachmentAfterImage: ValidatedImageData | null;
}

const ALLOWED_GRADES = [
  'أولى بكالوريا',
  'تانية بكالوريا',
  'أولى بكالوريا (جافا)',
  'تانية بكالوريا (جافا متقدمة)',
  'تانية بكالوريا - بايثون',
  'تانية بكالوريا - الثقافة المالية',
];

export function validateCommentPayload(raw: Record<string, unknown>): ValidatedCommentInput {
  const authorName = typeof raw.authorName === 'string' ? raw.authorName.trim() : '';
  if (authorName.length < 2 || authorName.length > 60) {
    throw new Error('من فضلك اكتب اسمك (من حرفين لـ 60 حرف).');
  }

  const gradeRaw = typeof raw.grade === 'string' ? raw.grade.trim() : 'أولى بكالوريا';
  const grade = ALLOWED_GRADES.includes(gradeRaw) ? gradeRaw : 'تانية بكالوريا';

  const ratingNum = typeof raw.rating === 'number' ? raw.rating : Number(raw.rating);
  if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    throw new Error('التقييم لازم يكون من 1 إلى 5 نجوم.');
  }

  const content = typeof raw.content === 'string' ? raw.content.trim() : '';
  if (content.length < 4 || content.length > 600) {
    throw new Error('التعليق لازم يكون بين 4 و 600 حرف.');
  }

  const modCheck = checkCommentModeration(`${authorName} ${content}`);
  if (!modCheck.ok) {
    throw new Error(modCheck.reason || 'المحتوى مرفوض للمخالفة.');
  }

  let contactPhone: string | null = null;
  if (typeof raw.contactPhone === 'string' && raw.contactPhone.trim()) {
    const cleaned = raw.contactPhone.trim().replace(/[\s-]/g, '');
    if (!/^\+?\d{8,15}$/.test(cleaned)) {
      throw new Error('رقم الهاتف غير صحيح. اكتب رقم موبايل صحيح أو اتركه فاضي.');
    }
    contactPhone = cleaned;
  }

  const avatarImage = raw.avatarDataUrl ? validateBase64Image(raw.avatarDataUrl, 1_000_000) : null;
  const legacyAttachment = raw.attachmentDataUrl ? validateBase64Image(raw.attachmentDataUrl, 1_500_000) : null;
  const attachmentBeforeImage = raw.attachmentBeforeDataUrl
    ? validateBase64Image(raw.attachmentBeforeDataUrl, 1_500_000)
    : legacyAttachment;
  const attachmentAfterImage = raw.attachmentAfterDataUrl
    ? validateBase64Image(raw.attachmentAfterDataUrl, 1_500_000)
    : null;

  const orderCodeRaw = typeof raw.orderCode === 'string' ? raw.orderCode.trim().toUpperCase() : '';
  const orderCode =
    orderCodeRaw && /^[A-Z0-9_-]{3,40}$/.test(orderCodeRaw) ? orderCodeRaw : undefined;
  const source: 'standard' | 'post_whatsapp' =
    raw.source === 'post_whatsapp' ? 'post_whatsapp' : 'standard';
  const moderationPending = Boolean(raw.moderationPending);

  const targetType: 'general' | 'lesson' =
    raw.targetType === 'lesson' ? 'lesson' : 'general';
  const targetGrade: OrderGrade | undefined =
    raw.targetGrade === 'bac1' || raw.targetGrade === 'bac2' ? raw.targetGrade : undefined;
  const targetSection: 'js' | 'py' | 'fin' | undefined =
    raw.targetSection === 'js' || raw.targetSection === 'py' || raw.targetSection === 'fin'
      ? raw.targetSection
      : undefined;
  const chapterNumRaw = Number(raw.chapterNum);
  const chapterNum =
    Number.isInteger(chapterNumRaw) && chapterNumRaw >= 1 && chapterNumRaw <= 200
      ? chapterNumRaw
      : undefined;
  const lessonOrderRaw = Number(raw.lessonOrder);
  const lessonOrder =
    Number.isInteger(lessonOrderRaw) && lessonOrderRaw >= 1 && lessonOrderRaw <= 100
      ? lessonOrderRaw
      : undefined;
  const lessonTitleRaw =
    typeof raw.lessonTitle === 'string' ? raw.lessonTitle.trim().slice(0, 160) : '';
  if (lessonTitleRaw) {
    const ltMod = checkCommentModeration(lessonTitleRaw);
    if (!ltMod.ok) {
      throw new Error(ltMod.reason || 'عنوان الدرس غير صالح.');
    }
  }
  const lessonTitle = lessonTitleRaw || undefined;
  const questionKeyRaw =
    typeof raw.questionKey === 'string' ? raw.questionKey.trim() : '';
  const questionKey =
    questionKeyRaw && /^[a-zA-Z0-9_-]{4,128}$/.test(questionKeyRaw)
      ? questionKeyRaw
      : undefined;

  return {
    authorName,
    grade,
    rating: ratingNum,
    content,
    contactPhone,
    showContactPublicly: false,
    moderationPending,
    ...(orderCode ? { orderCode } : {}),
    source,
    ...(targetType === 'lesson' && chapterNum
      ? {
          targetType: 'lesson',
          ...(targetGrade ? { targetGrade } : {}),
          ...(targetSection ? { targetSection } : {}),
          chapterNum,
          ...(lessonOrder ? { lessonOrder } : {}),
          ...(lessonTitle ? { lessonTitle } : {}),
          ...(questionKey ? { questionKey } : {}),
        }
      : { targetType: 'general' }),
    avatarImage,
    attachmentImage: attachmentBeforeImage,
    attachmentBeforeImage,
    attachmentAfterImage,
  };
}

export interface ValidatedQuestionReport {
  questionKey: string;
  grade: OrderGrade;
  section: 'js' | 'py' | 'fin';
  chapterNum: number;
  qIndex: number;
  questionTitle: string;
  description: string;
  reason?: string;
  suggestedSolution?: string;
}

export function validateQuestionReportPayload(raw: Record<string, unknown>): ValidatedQuestionReport {
  const questionKey = typeof raw.questionKey === 'string' ? raw.questionKey.trim() : '';
  if (!/^[a-zA-Z0-9_-]{4,60}$/.test(questionKey)) {
    throw new Error('معرّف السؤال غير صالح.');
  }

  const grade = raw.grade === 'bac2' ? 'bac2' : raw.grade === 'bac1' ? 'bac1' : null;
  if (!grade) {
    throw new Error('السنة الدراسية غير صالحة.');
  }

  const section = raw.section === 'py' || raw.section === 'fin' ? raw.section : raw.section === 'js' ? 'js' : null;
  if (!section) {
    throw new Error('القسم الدراسي غير صالح.');
  }

  const chapterNum = Number(raw.chapterNum);
  const qIndex = Number(raw.qIndex);
  if (
    !Number.isInteger(chapterNum) ||
    chapterNum < 1 ||
    chapterNum > 200 ||
    !Number.isInteger(qIndex) ||
    qIndex < 0 ||
    qIndex > 500
  ) {
    throw new Error('بيانات رقم الفصل أو السؤال غير صالحة.');
  }

  const questionTitle =
    typeof raw.questionTitle === 'string'
      ? raw.questionTitle.trim().slice(0, 180)
      : `السؤال ${qIndex + 1}`;
  const description = typeof raw.description === 'string' ? raw.description.trim() : '';
  if (description.length < 5 || description.length > 500) {
    throw new Error('من فضلك اشرح المشكلة في الإجابة بشكل واضح (5 أحرف على الأقل).');
  }

  const modCheck = checkCommentModeration(description);
  if (!modCheck.ok) {
    throw new Error(modCheck.reason || 'الوصف يحتوي على محتوى غير مسموح.');
  }

  const reason =
    typeof raw.reason === 'string' && raw.reason.trim() ? raw.reason.trim().slice(0, 120) : undefined;
  const suggestedSolutionRaw =
    typeof raw.suggestedSolution === 'string' && raw.suggestedSolution.trim()
      ? raw.suggestedSolution.trim().slice(0, 800)
      : undefined;
  if (suggestedSolutionRaw) {
    const solMod = checkCommentModeration(suggestedSolutionRaw);
    if (!solMod.ok) {
      throw new Error(solMod.reason || 'الإجابة المقترحة تحتوي على محتوى غير مسموح.');
    }
  }

  return {
    questionKey,
    grade,
    section,
    chapterNum,
    qIndex,
    questionTitle,
    description,
    ...(reason ? { reason } : {}),
    ...(suggestedSolutionRaw ? { suggestedSolution: suggestedSolutionRaw } : {}),
  };
}

export function formatOrderCode(clientRequestId?: string): string {
  if (clientRequestId && clientRequestId.trim().length >= 8) {
    const cleaned = clientRequestId.replace(/[^a-zA-Z0-9]/g, '');
    let hash = 2166136261;
    for (let i = 0; i < cleaned.length; i += 1) {
      hash ^= cleaned.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const hex = (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
    return `CRV-${hex.slice(0, 6)}`;
  }
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  const num = 100000 + (arr[0] % 900000);
  return `CRV-${num}`;
}

export type NewsColor = 'indigo' | 'sky' | 'emerald' | 'amber' | 'rose' | 'purple';
export type NewsSize = 'sm' | 'md' | 'lg';

export interface ValidatedNewsInput {
  title: string;
  content: string;
  color: NewsColor;
  size: NewsSize;
  isUrgent: boolean;
  displaySeconds: number;
  startsAt: string | null;
  endsAt: string | null;
  publishedAt: string | null;
  isActive: boolean;
  isDraft: boolean;
  showInTicker: boolean;
  sortOrder: number;
}

const VALID_NEWS_COLORS: Set<NewsColor> = new Set([
  'indigo',
  'sky',
  'emerald',
  'amber',
  'rose',
  'purple',
]);
const VALID_NEWS_SIZES: Set<NewsSize> = new Set(['sm', 'md', 'lg']);

function parseOptionalIso(val: unknown, label: string): string | null {
  if (val === undefined || val === null || val === '') return null;
  if (typeof val !== 'string') {
    throw new Error(`تاريخ ${label} غير صالح.`);
  }
  const trimmed = val.trim().slice(0, 64);
  if (!trimmed) return null;
  const parsed = Date.parse(trimmed);
  if (!Number.isFinite(parsed)) {
    throw new Error(`تاريخ ${label} غير صالح.`);
  }
  return new Date(parsed).toISOString();
}

export function validateNewsPayload(raw: Record<string, unknown>): ValidatedNewsInput {
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (title.length < 2 || title.length > 180) {
    throw new Error('عنوان الخبر لازم يكون بين حرفين و 180 حرف.');
  }

  const content = typeof raw.content === 'string' ? raw.content.trim() : '';
  if (content.length < 2 || content.length > 2000) {
    throw new Error('محتوى الخبر لازم يكون بين حرفين و 2000 حرف.');
  }

  const colorRaw = typeof raw.color === 'string' ? raw.color.trim() : 'indigo';
  const color: NewsColor = VALID_NEWS_COLORS.has(colorRaw as NewsColor)
    ? (colorRaw as NewsColor)
    : 'indigo';

  const sizeRaw = typeof raw.size === 'string' ? raw.size.trim() : 'md';
  const size: NewsSize = VALID_NEWS_SIZES.has(sizeRaw as NewsSize)
    ? (sizeRaw as NewsSize)
    : 'md';

  const isUrgent = Boolean(raw.isUrgent);
  const rawSeconds =
    raw.displaySeconds !== undefined && raw.displaySeconds !== null && raw.displaySeconds !== ''
      ? Number(raw.displaySeconds)
      : isUrgent
      ? 12
      : 0;
  const displaySeconds = Number.isFinite(rawSeconds)
    ? Math.max(0, Math.min(600, Math.round(rawSeconds)))
    : isUrgent
    ? 12
    : 0;

  const startsAt = parseOptionalIso(raw.startsAt, 'البداية');
  const endsAt = parseOptionalIso(raw.endsAt, 'النهاية');
  const publishedAt = parseOptionalIso(raw.publishedAt, 'النشر');
  if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) {
    throw new Error('تاريخ انتهاء الخبر لازم يكون بعد تاريخ البداية.');
  }

  const isDraft = Boolean(raw.isDraft);
  const isActive = isDraft ? false : raw.isActive === undefined ? true : Boolean(raw.isActive);
  const showInTicker = raw.showInTicker === undefined ? true : Boolean(raw.showInTicker);
  const rawOrder = Number(raw.sortOrder ?? 10);
  const sortOrder = Number.isFinite(rawOrder) ? Math.max(0, Math.min(9999, Math.round(rawOrder))) : 10;

  return {
    title,
    content,
    color,
    size,
    isUrgent,
    displaySeconds,
    startsAt,
    endsAt,
    publishedAt,
    isActive,
    isDraft,
    showInTicker,
    sortOrder,
  };
}

export function isNewsItemCurrentlyValid(
  item: {
    isActive: boolean;
    isDraft?: boolean;
    startsAt?: string | null;
    endsAt?: string | null;
    publishedAt?: string | null;
  },
  nowMs: number = Date.now()
): boolean {
  if (item.isDraft) return false;
  if (!item.isActive) return false;
  if (item.publishedAt) {
    const pubMs = Date.parse(item.publishedAt);
    if (Number.isFinite(pubMs) && nowMs < pubMs) return false;
  }
  if (item.startsAt) {
    const startMs = Date.parse(item.startsAt);
    if (Number.isFinite(startMs) && nowMs < startMs) return false;
  }
  if (item.endsAt) {
    const endMs = Date.parse(item.endsAt);
    if (Number.isFinite(endMs) && nowMs >= endMs) return false;
  }
  return true;
}

export type BookGrade = 'bac1' | 'bac2' | 'all';
export type BookSubject = 'js' | 'py' | 'fin' | 'general';

export interface ValidatedBookInput {
  title: string;
  description: string;
  grade: BookGrade;
  subject: BookSubject;
  category: string;
  coverUrl: string;
  pdfUrl: string;
  fileSize: string;
  isPublished: boolean;
  sortOrder: number;
}

export function validateBookPayload(raw: Record<string, unknown>): ValidatedBookInput {
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (title.length < 2 || title.length > 180) {
    throw new Error('عنوان الكتاب أو المذكرة يجب أن يكون بين حرفين و 180 حرف.');
  }

  const description = typeof raw.description === 'string' ? raw.description.trim() : '';
  if (description.length > 1200) {
    throw new Error('وصف الكتاب يجب ألا يتجاوز 1200 حرف.');
  }

  const gradeRaw = typeof raw.grade === 'string' ? raw.grade.trim() : 'all';
  const grade: BookGrade = gradeRaw === 'bac1' || gradeRaw === 'bac2' ? gradeRaw : 'all';

  const subjectRaw = typeof raw.subject === 'string' ? raw.subject.trim() : 'general';
  const subject: BookSubject =
    subjectRaw === 'js' || subjectRaw === 'py' || subjectRaw === 'fin' ? subjectRaw : 'general';

  const category = typeof raw.category === 'string' ? raw.category.trim().slice(0, 60) : '';

  const coverUrlRaw = typeof raw.coverUrl === 'string' ? raw.coverUrl.trim() : '';
  let coverUrl = '';
  if (coverUrlRaw) {
    if (
      coverUrlRaw.startsWith('https://') ||
      coverUrlRaw.startsWith('http://') ||
      coverUrlRaw.startsWith('/') ||
      /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(coverUrlRaw)
    ) {
      if (coverUrlRaw.length > 220_000) {
        throw new Error('حجم صورة الغلاف كبير جداً.');
      }
      coverUrl = coverUrlRaw;
    } else {
      throw new Error('رابط صورة الغلاف غير صالح.');
    }
  }

  const pdfUrlRaw = typeof raw.pdfUrl === 'string' ? raw.pdfUrl.trim() : '';
  if (!pdfUrlRaw) {
    throw new Error('يرجى إدخال رابط ملف PDF أو رفع ملف PDF.');
  }
  const isPdfDataUrl = /^data:application\/pdf;base64,[A-Za-z0-9+/=\r\n]+$/.test(pdfUrlRaw);
  const isHttpOrLocalUrl =
    pdfUrlRaw.startsWith('https://') || pdfUrlRaw.startsWith('http://') || pdfUrlRaw.startsWith('/');
  if (!isPdfDataUrl && !isHttpOrLocalUrl) {
    throw new Error('صيغة رابط أو ملف PDF غير صالحة.');
  }
  if (isPdfDataUrl && pdfUrlRaw.length > 58 * 1024 * 1024) {
    throw new Error('حجم ملف PDF يتجاوز الحد الأقصى المسموح (40 ميجابايت).');
  }
  if (isHttpOrLocalUrl && pdfUrlRaw.length > 1000) {
    throw new Error('رابط ملف PDF طويل جداً.');
  }

  const fileSize = typeof raw.fileSize === 'string' ? raw.fileSize.trim().slice(0, 32) : '';
  const isPublished = raw.isPublished === undefined ? true : Boolean(raw.isPublished);
  const rawOrder = Number(raw.sortOrder ?? 10);
  const sortOrder = Number.isFinite(rawOrder) ? Math.max(0, Math.min(9999, Math.round(rawOrder))) : 10;

  return {
    title,
    description,
    grade,
    subject,
    category,
    coverUrl,
    pdfUrl: pdfUrlRaw,
    fileSize,
    isPublished,
    sortOrder,
  };
}

