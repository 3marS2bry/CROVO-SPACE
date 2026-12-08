import {
  chaptersBac1Js,
  chaptersFin,
  chaptersJs,
  chaptersPy,
} from '../../src/data/chaptersData.ts';
import type { Chapter } from '../../src/types/index.ts';
import { type AdUnitConfig, buildDefaultAdUnits } from '../../src/utils/adSystem.ts';
import {
  DEFAULT_BACKUP_WHATSAPP_ENABLED,
  DEFAULT_BACKUP_WHATSAPP_NUMBER,
  DEFAULT_TELEGRAM_CHANNEL_URL,
  DEFAULT_TELEGRAM_CONTACT_URL,
  DEFAULT_TELEGRAM_GROUP_URL,
  OFFICIAL_WHATSAPP_DIGITS,
  PAYMENT_WALLET_NUMBER,
  sanitizeWhatsappDigits,
} from '../../src/config/contact.ts';

export type { AdUnitConfig };

export interface ToolVideoConfig {
  id: string;
  tag: string;
  title: string;
  description: string;
  src: string;
  visible: boolean;
}

export interface ToolServiceConfig {
  key: string;
  name: string;
  grade: string;
  description: string;
  isVisible: boolean;
}

export type AdWorkflowStatus = 'draft' | 'preview' | 'approved' | 'published' | 'archived';

export interface LibraryAdDraftConfig {
  title: string;
  subtitle: string;
  priceText: string;
  ctaText: string;
  ctaLink?: string;
  imageUrl?: string;
  delaySeconds?: number;
  cooldownHours?: number;
  templateMode?: 'classic' | 'rich_crovo';
  workflowStatus: AdWorkflowStatus;
  updatedAt?: string;
}

export interface PublicSiteConfig {
  id: 'public';
  qureoOldPrice: number;
  qureoOfferPrice: number;
  finOldPrice: number;
  finOfferPrice: number;
  bundleOldPrice: number;
  bundleOfferPrice: number;
  offerDurationHours: number;
  offerEndsAt: string;
  afterOfferMode: 'regular_price' | 'extended_offer';
  ordersEnabled: boolean;
  pollClosed: boolean;
  competitionMode: boolean;
  whatsappNumber: string;
  adminWhatsappDisplay: string;
  paymentWalletNumber: string;
  backupWhatsappNumber: string;
  backupWhatsappEnabled: boolean;
  telegramChannelUrl: string;
  telegramContactUrl: string;
  telegramGroupUrl: string;
  offerText: string;
  notificationsEnabled: boolean;
  notificationsIntervalDays: number;
  heroPromo: {
    enabled: boolean;
    title: string;
    subtitle: string;
  };
  promoBanner: {
    enabled: boolean;
    text: string;
  };
  libraryAd: {
    enabled: boolean;
    title: string;
    subtitle: string;
    priceText: string;
    ctaText: string;
    ctaLink?: string;
    imageUrl?: string;
    delaySeconds?: number;
    cooldownHours?: number;
    templateMode?: 'classic' | 'rich_crovo';
    workflowStatus?: AdWorkflowStatus;
    draft?: LibraryAdDraftConfig | null;
  };
  ads: AdUnitConfig[];
  toolServices: ToolServiceConfig[];
  toolVideos: ToolVideoConfig[];
  trackingStartedAt: string;
}

export const DEFAULT_TOOL_SERVICES: ToolServiceConfig[] = [
  {
    key: 'bac1_qureo',
    name: 'دعم وتنفيذ منصة QUREO (أولى بكالوريا)',
    grade: 'أولى بكالوريا',
    description: 'تغطية منظمة لمستويات الجافا في الترمين مع مراجعة الحلول خطوة بخطوة.',
    isVisible: true,
  },
  {
    key: 'bac2_qureo_java',
    name: 'دعم وتنفيذ QUREO قسم Java (تانية بكالوريا)',
    grade: 'تانية بكالوريا',
    description: 'مساعدة شاملة في فصول الجافا المتقدمة وتطبيقات المنصة المقررة.',
    isVisible: true,
  },
  {
    key: 'bac2_financial',
    name: 'إجابات ودعم الثقافة المالية (تانية بكالوريا)',
    grade: 'تانية بكالوريا',
    description: 'تنظيم ومراجعة الأسئلة والتدريبات النظرية الخاصة بالمنهج.',
    isVisible: true,
  },
  {
    key: 'bac2_bundle',
    name: 'باقة المنصتين (QUREO Java + الثقافة المالية)',
    grade: 'تانية بكالوريا',
    description: 'باقة الاشتراك الشاملة لطلاب تانية بكالوريا مع توفير مقارنة بالاشتراك الفردي.',
    isVisible: true,
  },
];

export const DEFAULT_TOOL_VIDEOS: ToolVideoConfig[] = [
  {
    id: 'vid_1',
    tag: 'أولى وتانية بكالوريا',
    title: 'استعراض آلية عمل أداة CROVO',
    description: 'عرض عملي لخطوات إدخال الحلول ومتابعة التقدم داخل واجهة المنصة.',
    src: '/media/videos/VID-20261031-WA0034.mp4',
    visible: true,
  },
  {
    id: 'vid_2',
    tag: 'تجربة عملية',
    title: 'خطوات استخدام المنصة والمكتبة',
    description: 'فيديو توضيحي يبيّن طريقة تنظيم الدروس والنسخ السريع للإجابات.',
    src: '/media/videos/VID-20261021-WA0025(1).mp4',
    visible: true,
  },
];

export function buildDefaultSiteConfig(whatsappFallback = OFFICIAL_WHATSAPP_DIGITS): PublicSiteConfig {
  const cleanPhone = sanitizeWhatsappDigits(whatsappFallback, OFFICIAL_WHATSAPP_DIGITS);
  const heroPromo = {
    enabled: true,
    title: 'أداة CROVO ومكتبة الحلول الموثوقة لطلاب البكالوريا',
    subtitle: 'إجابات منظمة ومحدثة + خدمة اشتراك ميسّرة عبر واتساب.',
  };
  const promoBanner = {
    enabled: true,
    text: 'حل ترم واحد بـ 49 ج · المنصة بالكامل (ترمين) بـ 99 ج · المنصتين معاً بـ 199 ج',
  };
  const libraryAd: PublicSiteConfig['libraryAd'] = {
    enabled: true,
    title: 'تحتاج مساعدة منظمة لإنهاء دروس المنصة بسرعة؟',
    subtitle: 'أداة CROVO متوفرة للاشتراك الميسّر مع متابعة مباشرة وتأكيد يدوي عبر واتساب.',
    priceText: 'ترم واحد بـ 49 ج · المنصة كاملة بـ 99 ج · المنصتين بـ 199 ج',
    ctaText: 'اشترك الآن في الأداة',
    ctaLink: '/#order-section',
    delaySeconds: 18,
    cooldownHours: 24,
    templateMode: 'rich_crovo',
    workflowStatus: 'published',
    draft: null,
  };

  return {
    id: 'public',
    qureoOldPrice: 99,
    qureoOfferPrice: 99,
    finOldPrice: 99,
    finOfferPrice: 99,
    bundleOldPrice: 199,
    bundleOfferPrice: 199,
    offerDurationHours: 48,
    offerEndsAt: new Date(Date.now() - 3600_000).toISOString(),
    afterOfferMode: 'regular_price',
    ordersEnabled: true,
    pollClosed: false,
    competitionMode: false,
    whatsappNumber: cleanPhone,
    adminWhatsappDisplay: cleanPhone,
    paymentWalletNumber: PAYMENT_WALLET_NUMBER,
    backupWhatsappNumber: DEFAULT_BACKUP_WHATSAPP_NUMBER,
    backupWhatsappEnabled: DEFAULT_BACKUP_WHATSAPP_ENABLED,
    telegramChannelUrl: DEFAULT_TELEGRAM_CHANNEL_URL,
    telegramContactUrl: DEFAULT_TELEGRAM_CONTACT_URL,
    telegramGroupUrl: DEFAULT_TELEGRAM_GROUP_URL,
    offerText: 'باقات الاشتراك المباشر في CROVO SPACE (ترم واحد 49 ج، المنصة كاملة 99 ج، المنصتين 199 ج)',
    notificationsEnabled: true,
    notificationsIntervalDays: 3,
    heroPromo,
    promoBanner,
    libraryAd,
    ads: buildDefaultAdUnits({ promoBanner, heroPromo, libraryAd }),
    toolServices: DEFAULT_TOOL_SERVICES,
    toolVideos: DEFAULT_TOOL_VIDEOS,
    trackingStartedAt: new Date('2026-01-01T00:00:00.000Z').toISOString(),
  };
}

export function getBundledChapters(
  grade: 'bac1' | 'bac2',
  section: 'js' | 'py' | 'fin'
): Chapter[] {
  if (grade === 'bac1') {
    return chaptersBac1Js;
  }
  if (section === 'py') return chaptersPy;
  if (section === 'fin') return chaptersFin;
  return chaptersJs;
}

export function getChapterSectionDefaultTitle(
  grade: 'bac1' | 'bac2',
  section: 'js' | 'py' | 'fin',
  num: number
): string {
  if (section === 'fin') return `الفصل ${num} — الثقافة المالية`;
  if (section === 'py') return `المستوى ${num} — Python`;
  return `المستوى ${num} — ${grade === 'bac1' ? 'أولى بكالوريا Java' : 'تانية بكالوريا Java'}`;
}
