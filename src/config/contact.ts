// Canonical single source of truth for CROVO SPACE contact & payment channels.
// IMPORTANT:
// - Official WhatsApp Support/Order number: +994402062827 (digits: 994402062827)
// - Payment Wallet Transfer number ONLY: 01550324450 (NEVER used as a WhatsApp destination)
// - Optional Backup WhatsApp: disabled by default; configurable from Admin Dashboard

export const OFFICIAL_WHATSAPP_NUMBER = '+994402062827';
export const OFFICIAL_WHATSAPP_DIGITS = '994402062827';
export const PAYMENT_WALLET_NUMBER = '01550324450';

export const DEFAULT_BACKUP_WHATSAPP_NUMBER = '';
export const DEFAULT_BACKUP_WHATSAPP_ENABLED = false;

export const DEFAULT_TELEGRAM_CHANNEL_URL = 'https://t.me/CrovoSpace';
export const DEFAULT_TELEGRAM_CONTACT_URL = 'https://t.me/omarsaabry';
export const DEFAULT_TELEGRAM_GROUP_URL = '';

const LEGACY_WALLET_OR_PLACEHOLDER_DIGITS = new Set([
  '01550324450',
  '201550324450',
  '201000000000',
  '01000000000',
]);

export interface ContactConfigLike {
  whatsappNumber?: string | null;
  adminWhatsappDisplay?: string | null;
  backupWhatsappNumber?: string | null;
  backupWhatsappEnabled?: boolean | null;
  paymentWalletNumber?: string | null;
  telegramChannelUrl?: string | null;
  telegramContactUrl?: string | null;
  telegramGroupUrl?: string | null;
}

export function normalizeWhatsappDigitsInput(raw: string | undefined | null): string {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 24);
  if (!digits) return '';
  if (digits.startsWith('0') && digits.length === 11) {
    return `2${digits}`;
  }
  return digits;
}

export function sanitizeWhatsappDigits(
  raw: string | undefined | null,
  fallback = OFFICIAL_WHATSAPP_DIGITS
): string {
  const normalized = normalizeWhatsappDigitsInput(raw);
  if (
    !normalized ||
    normalized.length < 8 ||
    LEGACY_WALLET_OR_PLACEHOLDER_DIGITS.has(normalized)
  ) {
    return fallback;
  }
  return normalized;
}

export function sanitizeOptionalBackupWhatsappDigits(
  raw: string | undefined | null
): string {
  const normalized = normalizeWhatsappDigitsInput(raw);
  if (
    !normalized ||
    normalized.length < 8 ||
    LEGACY_WALLET_OR_PLACEHOLDER_DIGITS.has(normalized)
  ) {
    return '';
  }
  return normalized;
}

export function formatWhatsappDisplay(raw: string | undefined | null): string {
  const digits = sanitizeWhatsappDigits(raw, OFFICIAL_WHATSAPP_DIGITS);
  return `+${digits}`;
}

export function resolveActiveWhatsappDigits(cfg?: ContactConfigLike | null): string {
  const candidate = cfg?.adminWhatsappDisplay || cfg?.whatsappNumber;
  return sanitizeWhatsappDigits(candidate, OFFICIAL_WHATSAPP_DIGITS);
}

export function resolveBackupWhatsappDigits(cfg?: ContactConfigLike | null): string {
  if (!cfg?.backupWhatsappEnabled) return '';
  return sanitizeOptionalBackupWhatsappDigits(cfg.backupWhatsappNumber);
}

export function resolvePaymentWalletNumber(cfg?: ContactConfigLike | null): string {
  const digits = String(cfg?.paymentWalletNumber || '').replace(/\D/g, '').slice(0, 24);
  return digits.length >= 6 ? digits : PAYMENT_WALLET_NUMBER;
}

export function sanitizeTelegramUrl(
  raw: string | undefined | null,
  fallback = DEFAULT_TELEGRAM_CHANNEL_URL
): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return fallback;
  const candidate = trimmed.startsWith('@')
    ? `https://t.me/${trimmed.slice(1)}`
    : /^t\.me\//i.test(trimmed)
      ? `https://${trimmed}`
      : trimmed;
  try {
    const parsed = new URL(candidate);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 't.me' || parsed.hostname === 'telegram.me') &&
      parsed.pathname.length > 1
    ) {
      return `https://t.me${parsed.pathname.replace(/\/+$/, '')}`;
    }
  } catch {
    // Fallback below
  }
  return fallback;
}

export function resolveTelegramChannelUrl(cfg?: ContactConfigLike | null): string {
  return sanitizeTelegramUrl(cfg?.telegramChannelUrl, DEFAULT_TELEGRAM_CHANNEL_URL);
}

export function resolveTelegramContactUrl(cfg?: ContactConfigLike | null): string {
  return sanitizeTelegramUrl(cfg?.telegramContactUrl, DEFAULT_TELEGRAM_CONTACT_URL);
}

export function sanitizeOptionalTelegramGroupUrl(raw: string | undefined | null): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  return sanitizeTelegramUrl(trimmed, '');
}

export function resolveOptionalTelegramGroupUrl(cfg?: ContactConfigLike | null): string {
  return sanitizeOptionalTelegramGroupUrl(cfg?.telegramGroupUrl);
}

export function buildDirectWhatsappUrl(rawPhone: string | undefined | null, text?: string): string {
  const digits = sanitizeWhatsappDigits(rawPhone, OFFICIAL_WHATSAPP_DIGITS);
  if (text && text.trim()) {
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }
  return `https://wa.me/${digits}`;
}

export function buildTelegramChatUrl(rawTelegramUrl: string | undefined | null, text?: string): string {
  const baseUrl = sanitizeTelegramUrl(rawTelegramUrl, DEFAULT_TELEGRAM_CONTACT_URL);
  if (text && text.trim()) {
    return `${baseUrl}?text=${encodeURIComponent(text)}`;
  }
  return baseUrl;
}
