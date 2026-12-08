import type { Env } from './types.ts';
import type { PublicSiteConfig } from './defaults.ts';
import { getEmergencyStateValueD1, setEmergencyStateValueD1 } from './d1Repo.ts';
import {
  PAYMENT_WALLET_NUMBER,
  sanitizeOptionalBackupWhatsappDigits,
  sanitizeOptionalTelegramGroupUrl,
  sanitizeTelegramUrl,
  sanitizeWhatsappDigits,
} from '../../src/config/contact.ts';

export type SiteMode = 'operational' | 'degraded' | 'emergency' | 'maintenance';

export interface EmergencyBannerConfig {
  enabled: boolean;
  text: string;
  severity: 'info' | 'warning' | 'danger';
}

export interface EmergencyControlState {
  siteMode: SiteMode;
  emergencyBanner: EmergencyBannerConfig;
  pollClosed: boolean;
  updatedAt: string;
  updatedBy: string;
  version: number;
}

export interface EmergencyConfigSnapshot {
  version: number;
  updatedAt: string;
  updatedBy: string;
  note: string;
  state: EmergencyControlState;
}

export interface ContactOverrideState {
  whatsappNumber?: string;
  adminWhatsappDisplay?: string;
  backupWhatsappNumber?: string;
  backupWhatsappEnabled?: boolean;
  paymentWalletNumber?: string;
  telegramChannelUrl?: string;
  telegramContactUrl?: string;
  telegramGroupUrl?: string;
  ordersEnabled?: boolean;
  pollClosed?: boolean;
  competitionMode?: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface EmergencyStoreAdapter {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

export const EMERGENCY_CONFIG_KV_KEY = 'cfg:emergency:v1';
export const EMERGENCY_ROLLBACKS_KV_KEY = 'cfg:emergency:rollbacks:v1';
export const CONTACT_OVERRIDE_KV_KEY = 'cfg:contact:v1';

const DEFAULT_EMERGENCY_STATE: EmergencyControlState = {
  siteMode: 'operational',
  emergencyBanner: {
    enabled: false,
    text: 'المكتبة التعليمية تعمل بصورة طبيعية ومستقرة.',
    severity: 'info',
  },
  pollClosed: false,
  updatedAt: new Date('2026-01-01T00:00:00.000Z').toISOString(),
  updatedBy: 'system',
  version: 1,
};

let memoryEmergencyStateCache: EmergencyControlState = { ...DEFAULT_EMERGENCY_STATE };
let memoryRollbackHistoryCache: EmergencyConfigSnapshot[] = [];
let memoryContactOverrideFallback: ContactOverrideState | null = null;

export function resetEmergencyConfigForTest(): void {
  memoryEmergencyStateCache = { ...DEFAULT_EMERGENCY_STATE };
  memoryRollbackHistoryCache = [];
  memoryContactOverrideFallback = null;
}

async function readStoreRaw(
  env: Env & { EMERGENCY_STORE?: EmergencyStoreAdapter },
  key: string
): Promise<{ foundStore: boolean; raw: string | null }> {
  if (env.DB) {
    const val = await getEmergencyStateValueD1<unknown>(env.DB, key).catch(() => null);
    if (val !== null && val !== undefined) {
      return { foundStore: true, raw: typeof val === 'string' ? val : JSON.stringify(val) };
    }
    if (!env.EMERGENCY_STORE && !env.RATE_LIMIT_KV) {
      return { foundStore: true, raw: null };
    }
  }
  if (env.EMERGENCY_STORE) {
    const raw = await env.EMERGENCY_STORE.get(key).catch(() => null);
    if (raw) return { foundStore: true, raw };
    if (!env.RATE_LIMIT_KV) return { foundStore: true, raw: null };
  }
  if (env.RATE_LIMIT_KV) {
    const raw = await env.RATE_LIMIT_KV.get(key, { type: 'text' }).catch(() => null);
    return { foundStore: true, raw };
  }
  return { foundStore: false, raw: null };
}

async function writeStoreRaw(
  env: Env & { EMERGENCY_STORE?: EmergencyStoreAdapter },
  key: string,
  value: string
): Promise<void> {
  if (env.DB) {
    let parsed: unknown = value;
    try {
      parsed = JSON.parse(value);
    } catch {
      parsed = value;
    }
    await setEmergencyStateValueD1(env.DB, key, parsed);
  }
  if (env.EMERGENCY_STORE) {
    await env.EMERGENCY_STORE.put(key, value).catch(() => {});
  }
  if (env.RATE_LIMIT_KV) {
    await env.RATE_LIMIT_KV.put(key, value).catch(() => {});
  }
}

export async function loadEmergencyConfig(
  env: Env & { EMERGENCY_STORE?: EmergencyStoreAdapter }
): Promise<{
  state: EmergencyControlState;
  rollbacks: EmergencyConfigSnapshot[];
}> {
  try {
    const stateRes = await readStoreRaw(env, EMERGENCY_CONFIG_KV_KEY);
    if (stateRes.raw) {
      const parsed = JSON.parse(stateRes.raw) as Partial<EmergencyControlState>;
      if (parsed && typeof parsed === 'object') {
        const nextState: EmergencyControlState = {
          siteMode:
            parsed.siteMode === 'degraded' ||
            parsed.siteMode === 'emergency' ||
            parsed.siteMode === 'maintenance'
              ? parsed.siteMode
              : 'operational',
          emergencyBanner: {
            ...DEFAULT_EMERGENCY_STATE.emergencyBanner,
            ...(parsed.emergencyBanner || {}),
          },
          pollClosed: Boolean(parsed.pollClosed),
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : DEFAULT_EMERGENCY_STATE.updatedAt,
          updatedBy: typeof parsed.updatedBy === 'string' ? parsed.updatedBy : 'system',
          version: typeof parsed.version === 'number' ? parsed.version : 1,
        };
        if (!stateRes.foundStore) {
          memoryEmergencyStateCache = nextState;
        }
        const rbRes = await readStoreRaw(env, EMERGENCY_ROLLBACKS_KV_KEY);
        const rollbacks = rbRes.raw ? (JSON.parse(rbRes.raw) as EmergencyConfigSnapshot[]) : [];
        return {
          state: nextState,
          rollbacks: Array.isArray(rollbacks) ? rollbacks : [],
        };
      }
    } else if (stateRes.foundStore) {
      return {
        state: { ...DEFAULT_EMERGENCY_STATE },
        rollbacks: [],
      };
    }

    const rbRes = await readStoreRaw(env, EMERGENCY_ROLLBACKS_KV_KEY);
    if (rbRes.raw) {
      const parsedList = JSON.parse(rbRes.raw) as EmergencyConfigSnapshot[];
      if (Array.isArray(parsedList)) {
        memoryRollbackHistoryCache = parsedList;
      }
    }
  } catch {
    // Fall back cleanly
  }

  return {
    state: memoryEmergencyStateCache,
    rollbacks: memoryRollbackHistoryCache,
  };
}

export async function saveEmergencyConfig(
  env: Env & { EMERGENCY_STORE?: EmergencyStoreAdapter },
  patch: Partial<EmergencyControlState>,
  actor: string,
  note = 'update_emergency_config'
): Promise<{ state: EmergencyControlState; rollbacks: EmergencyConfigSnapshot[] }> {
  const loaded = await loadEmergencyConfig(env);
  const current = loaded.state;
  const nextVersion = (current.version || 1) + 1;
  const nextState: EmergencyControlState = {
    ...current,
    ...patch,
    emergencyBanner: {
      ...current.emergencyBanner,
      ...(patch.emergencyBanner || {}),
    },
    updatedAt: new Date().toISOString(),
    updatedBy: actor.slice(0, 160),
    version: nextVersion,
  };

  const snapshot: EmergencyConfigSnapshot = {
    version: current.version,
    updatedAt: current.updatedAt,
    updatedBy: current.updatedBy,
    note,
    state: current,
  };

  const nextRollbacks = [snapshot, ...loaded.rollbacks].slice(0, 15);

  if (!env.DB && !env.EMERGENCY_STORE && !env.RATE_LIMIT_KV) {
    memoryEmergencyStateCache = nextState;
    memoryRollbackHistoryCache = nextRollbacks;
  }

  await writeStoreRaw(env, EMERGENCY_CONFIG_KV_KEY, JSON.stringify(nextState));
  await writeStoreRaw(env, EMERGENCY_ROLLBACKS_KV_KEY, JSON.stringify(nextRollbacks));

  return { state: nextState, rollbacks: nextRollbacks };
}

export async function rollbackEmergencyConfig(
  env: Env & { EMERGENCY_STORE?: EmergencyStoreAdapter },
  targetVersion: number,
  actor: string
): Promise<{ state: EmergencyControlState; rollbacks: EmergencyConfigSnapshot[] } | null> {
  const { state, rollbacks } = await loadEmergencyConfig(env);
  const found = rollbacks.find((r) => r.version === targetVersion);
  if (!found) return null;

  const targetState: EmergencyControlState = {
    ...found.state,
    version: state.version + 1,
    updatedAt: new Date().toISOString(),
    updatedBy: `${actor} (rollback v${targetVersion})`.slice(0, 160),
  };

  return saveEmergencyConfig(env, targetState, actor, `Rollback to version ${targetVersion}`);
}

export async function loadContactOverride(
  env: Env & { EMERGENCY_STORE?: EmergencyStoreAdapter }
): Promise<ContactOverrideState | null> {
  try {
    const res = await readStoreRaw(env, CONTACT_OVERRIDE_KV_KEY);
    if (res.raw) {
      const parsed = JSON.parse(res.raw) as Partial<ContactOverrideState>;
      if (parsed && typeof parsed === 'object' && typeof parsed.updatedAt === 'string') {
        return {
          ...(typeof parsed.whatsappNumber === 'string' ? { whatsappNumber: parsed.whatsappNumber } : {}),
          ...(typeof parsed.adminWhatsappDisplay === 'string'
            ? { adminWhatsappDisplay: parsed.adminWhatsappDisplay }
            : {}),
          ...(typeof parsed.backupWhatsappNumber === 'string'
            ? { backupWhatsappNumber: parsed.backupWhatsappNumber }
            : {}),
          ...(typeof parsed.backupWhatsappEnabled === 'boolean'
            ? { backupWhatsappEnabled: parsed.backupWhatsappEnabled }
            : {}),
          ...(typeof parsed.paymentWalletNumber === 'string'
            ? { paymentWalletNumber: parsed.paymentWalletNumber }
            : {}),
          ...(typeof parsed.telegramChannelUrl === 'string'
            ? { telegramChannelUrl: parsed.telegramChannelUrl }
            : {}),
          ...(typeof parsed.telegramContactUrl === 'string'
            ? { telegramContactUrl: parsed.telegramContactUrl }
            : {}),
          ...(typeof parsed.telegramGroupUrl === 'string'
            ? { telegramGroupUrl: parsed.telegramGroupUrl }
            : {}),
          ...(typeof parsed.ordersEnabled === 'boolean' ? { ordersEnabled: parsed.ordersEnabled } : {}),
          ...(typeof parsed.pollClosed === 'boolean' ? { pollClosed: parsed.pollClosed } : {}),
          ...(typeof parsed.competitionMode === 'boolean' ? { competitionMode: parsed.competitionMode } : {}),
          updatedAt: parsed.updatedAt,
          updatedBy: typeof parsed.updatedBy === 'string' ? parsed.updatedBy : 'admin',
        };
      }
    }
    if (res.foundStore) return null;
  } catch {
    // Fall back below
  }
  return memoryContactOverrideFallback;
}

export async function saveContactOverride(
  env: Env & { EMERGENCY_STORE?: EmergencyStoreAdapter },
  patch: Partial<Omit<ContactOverrideState, 'updatedAt' | 'updatedBy'>>,
  actor: string
): Promise<ContactOverrideState> {
  const prev = await loadContactOverride(env);
  const next: ContactOverrideState = {
    ...(prev || {}),
    ...patch,
    updatedAt: new Date().toISOString(),
    updatedBy: actor.slice(0, 160),
  };
  if (!env.DB && !env.EMERGENCY_STORE && !env.RATE_LIMIT_KV) {
    memoryContactOverrideFallback = next;
  }
  await writeStoreRaw(env, CONTACT_OVERRIDE_KV_KEY, JSON.stringify(next));
  return next;
}

export function applyEmergencyOverrides(
  siteCfg: PublicSiteConfig,
  emergencyState?: EmergencyControlState | null,
  contactOverride?: ContactOverrideState | null
): PublicSiteConfig {
  let merged = { ...siteCfg };
  if (emergencyState && emergencyState.version > 1) {
    merged = {
      ...merged,
      pollClosed: emergencyState.pollClosed,
    };
  }
  if (!contactOverride) return merged;

  const nextWa =
    contactOverride.adminWhatsappDisplay || contactOverride.whatsappNumber
      ? sanitizeWhatsappDigits(
          contactOverride.adminWhatsappDisplay || contactOverride.whatsappNumber,
          merged.whatsappNumber
        )
      : merged.whatsappNumber;

  const nextWallet =
    typeof contactOverride.paymentWalletNumber === 'string' &&
    contactOverride.paymentWalletNumber.replace(/\D/g, '').length >= 6
      ? contactOverride.paymentWalletNumber.replace(/\D/g, '').slice(0, 24)
      : merged.paymentWalletNumber || PAYMENT_WALLET_NUMBER;

  return {
    ...merged,
    whatsappNumber: nextWa,
    adminWhatsappDisplay: nextWa,
    backupWhatsappEnabled:
      typeof contactOverride.backupWhatsappEnabled === 'boolean'
        ? contactOverride.backupWhatsappEnabled
        : merged.backupWhatsappEnabled,
    backupWhatsappNumber:
      typeof contactOverride.backupWhatsappNumber === 'string'
        ? sanitizeOptionalBackupWhatsappDigits(contactOverride.backupWhatsappNumber)
        : merged.backupWhatsappNumber,
    paymentWalletNumber: nextWallet,
    telegramChannelUrl:
      typeof contactOverride.telegramChannelUrl === 'string'
        ? sanitizeTelegramUrl(contactOverride.telegramChannelUrl, merged.telegramChannelUrl)
        : merged.telegramChannelUrl,
    telegramContactUrl:
      typeof contactOverride.telegramContactUrl === 'string'
        ? sanitizeTelegramUrl(contactOverride.telegramContactUrl, merged.telegramContactUrl)
        : merged.telegramContactUrl,
    telegramGroupUrl:
      typeof contactOverride.telegramGroupUrl === 'string'
        ? sanitizeOptionalTelegramGroupUrl(contactOverride.telegramGroupUrl)
        : merged.telegramGroupUrl || '',
    ordersEnabled:
      typeof contactOverride.ordersEnabled === 'boolean'
        ? contactOverride.ordersEnabled
        : merged.ordersEnabled,
    pollClosed:
      typeof contactOverride.pollClosed === 'boolean'
        ? contactOverride.pollClosed
        : merged.pollClosed,
    competitionMode:
      typeof contactOverride.competitionMode === 'boolean'
        ? contactOverride.competitionMode
        : merged.competitionMode,
  };
}
