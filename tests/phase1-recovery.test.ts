import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildDefaultSiteConfig } from '../functions/_lib/defaults.ts';
import {
  loadEmergencyConfig,
  saveEmergencyConfig,
  rollbackEmergencyConfig,
  applyEmergencyOverrides,
} from '../functions/_lib/emergencyConfig.ts';
import { NodeFileEmergencyStore } from '../server-store.ts';

test('Restored Default PublicSiteConfig includes pricing, WhatsApp, tool, and ad config fields', () => {
  const cfg = buildDefaultSiteConfig();
  assert.equal(cfg.id, 'public');
  assert.equal(cfg.pollClosed, false);
  assert.equal(cfg.notificationsEnabled, true);
  assert.equal(cfg.notificationsIntervalDays, 3);
  assert.equal(cfg.whatsappNumber, '994402062827');
  assert.equal(cfg.qureoOfferPrice, 99);
  assert.equal(cfg.bundleOfferPrice, 199);
  assert.equal(cfg.ordersEnabled, true);
  assert.ok(Array.isArray(cfg.ads) && cfg.ads.length > 0);
  assert.ok(Array.isArray(cfg.toolServices) && cfg.toolServices.length > 0);
  assert.ok(Array.isArray(cfg.toolVideos) && cfg.toolVideos.length > 0);
});

test('Emergency config update, rollback, and storage resilience', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'crovo-emergency-test-'));
  try {
    const store = new NodeFileEmergencyStore(path.join(tmpDir, 'emergency-state.json'));
    const env = { EMERGENCY_STORE: store };

    const { state: initial } = await loadEmergencyConfig(env);
    assert.equal(initial.siteMode, 'operational');

    const { state: updated } = await saveEmergencyConfig(
      env,
      {
        siteMode: 'degraded',
        pollClosed: true,
        emergencyBanner: {
          enabled: true,
          text: 'تنبيه: حصة قراءة Firestore ممتلئة مؤقتاً.',
          severity: 'warning',
        },
      },
      'admin@crovo.space',
      'test_update'
    );

    assert.equal(updated.siteMode, 'degraded');
    assert.equal(updated.pollClosed, true);
    assert.equal(updated.emergencyBanner.enabled, true);
    assert.equal(updated.version, initial.version + 1);

    const rolledBack = await rollbackEmergencyConfig(env, initial.version, 'admin@crovo.space');
    assert.ok(rolledBack);
    assert.equal(rolledBack.state.siteMode, initial.siteMode);
    assert.equal(rolledBack.state.emergencyBanner.enabled, initial.emergencyBanner.enabled);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Emergency overrides apply pollClosed while preserving restored public site config fields', () => {
  const baseCfg = buildDefaultSiteConfig();
  const emergencyState = {
    siteMode: 'degraded' as const,
    emergencyBanner: {
      enabled: true,
      text: 'وضع الطوارئ نشط',
      severity: 'danger' as const,
    },
    pollClosed: true,
    updatedAt: new Date().toISOString(),
    updatedBy: 'admin',
    version: 2,
  };

  const overridden = applyEmergencyOverrides(baseCfg, emergencyState);
  assert.equal(overridden.pollClosed, true);
  assert.equal(overridden.whatsappNumber, baseCfg.whatsappNumber);
  assert.equal(overridden.ordersEnabled, true);
  assert.ok(overridden.promoBanner.enabled);
});
