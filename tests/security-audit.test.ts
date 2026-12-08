import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { createCrovoApp } from '../server.ts';
import { handleApiRequest } from '../functions/_lib/router.ts';
import type { Env, KVNamespace } from '../functions/_lib/types.ts';
import { buildStudySheetHtml } from '../src/utils/sharedCurriculumView.ts';
import { getPublishedCurriculumStats } from '../src/utils/curriculumStats.ts';

function createMemoryKv(): KVNamespace {
  const map = new Map<string, string>();
  return {
    async get(key: string, opts?: { type?: 'text' | 'json' }) {
      const val = map.get(key) ?? null;
      if (val === null) return null;
      return opts?.type === 'json' ? JSON.parse(val) : val;
    },
    async put(key: string, value: string) {
      map.set(key, value);
    },
    async delete(key: string) {
      map.delete(key);
    },
  } as KVNamespace;
}

test('Security 1: /api/tutor/chat rejects >24KB payloads with 413 cleanly without WhatsApp or secret leaks', async () => {
  const env: Env = {
    RATE_LIMIT_KV: createMemoryKv(),
    SESSION_SECRET: 'security-audit-secret-1',
  };

  const hugePrompt = 'سؤال '.repeat(6000); // > 24 KB
  const res = await handleApiRequest(
    new Request('https://crovo.test/api/tutor/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.90.0.1' },
      body: JSON.stringify({ message: hugePrompt, stream: true }),
    }),
    env
  );

  assert.equal(res.status, 413);
  const body = (await res.json()) as { ok?: boolean; error?: string };
  assert.equal(body.ok, false);
  assert.ok((body.error || '').includes('كبير'));
  const raw = JSON.stringify(body);
  assert.ok(!/whatsapp|wa\.me|واتساب|GEMINI_API_KEY/i.test(raw));
});

test('Security 2: Guest cookie-rotation and per-visitor rate limits block rapid abuse while library stays 200 OK', async () => {
  const env: Env = {
    RATE_LIMIT_KV: createMemoryKv(),
    SESSION_SECRET: 'security-audit-secret-2',
  };

  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    // Same IP rotating/omitting visitor cookie is strictly capped at 6/min (tutor_exec_anon_1m)
    for (let i = 0; i < 6; i++) {
      const r = await handleApiRequest(
        new Request('https://crovo.test/api/tutor/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.90.0.2' },
          body: JSON.stringify({ message: `سؤال اختبار ${i}`, stream: false }),
        }),
        env
      );
      assert.equal(r.status, 503);
    }

    const blockedAnon = await handleApiRequest(
      new Request('https://crovo.test/api/tutor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.90.0.2' },
        body: JSON.stringify({ message: 'سؤال سابع بدون كوكي', stream: false }),
      }),
      env
    );
    assert.equal(blockedAnon.status, 429);
    assert.ok(blockedAnon.headers.get('Retry-After'));

    // With verified signed visitor token on another IP, limit is 8/min (tutor_exec_vis_1m)
    const first = await handleApiRequest(
      new Request('https://crovo.test/api/tutor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.90.0.3' },
        body: JSON.stringify({ message: 'أول سؤال مع توكن زائر', stream: false }),
      }),
      env
    );
    assert.equal(first.status, 503);
    const visitorToken = first.headers.get('X-Crovo-Visitor-Token');
    assert.ok(visitorToken && visitorToken.includes('.'));

    for (let i = 1; i <= 8; i++) {
      const okVis = await handleApiRequest(
        new Request('https://crovo.test/api/tutor/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'CF-Connecting-IP': '10.90.0.3',
            'X-Crovo-Visitor': visitorToken!,
          },
          body: JSON.stringify({ message: `سؤال زائر رقم ${i}`, stream: false }),
        }),
        env
      );
      assert.equal(okVis.status, 503);
    }

    const blockedVis = await handleApiRequest(
      new Request('https://crovo.test/api/tutor/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '10.90.0.3',
          'X-Crovo-Visitor': visitorToken!,
        },
        body: JSON.stringify({ message: 'سؤال تاسع يتجاوز الحد', stream: false }),
      }),
      env
    );
    assert.equal(blockedVis.status, 429);

    // Library & public endpoints remain 200 OK even for the 429-blocked IP/visitor
    const libRes = await handleApiRequest(
      new Request('https://crovo.test/api/library?grade=bac1&section=js', {
        method: 'GET',
        headers: { 'CF-Connecting-IP': '10.90.0.3', 'X-Crovo-Visitor': visitorToken! },
      }),
      env
    );
    assert.equal(libRes.status, 200);
    const libData = (await libRes.json()) as { chapters?: unknown[] };
    assert.equal(libData.chapters?.length, 42);
  } finally {
    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  }
});

test('Security 3: Express server strips spoofed CF-Connecting-IP headers and blocks /assets/aistudio/*.md|pdf', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  const { app } = await createCrovoApp({
    skipVite: true,
    envOverrides: {
      RATE_LIMIT_KV: createMemoryKv(),
      SESSION_SECRET: 'security-audit-secret-3',
      GEMINI_API_KEY: '',
    },
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Forging rotating CF-Connecting-IP headers on every request must NOT bypass Node IP rate limits
    for (let i = 0; i < 6; i++) {
      const res = await fetch(`${baseUrl}/api/tutor/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': `198.51.100.${i + 1}`,
        },
        body: JSON.stringify({ message: `spoof attempt ${i}` }),
      });
      assert.equal(res.status, 503);
    }
    const blockedSpoof = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'CF-Connecting-IP': '198.51.100.250',
      },
      body: JSON.stringify({ message: 'spoof attempt 7' }),
    });
    assert.equal(blockedSpoof.status, 429);

    // 2. Oversized payload on Express route returns 413 before Gemini
    const bigRes = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'أ'.repeat(26000) }),
    });
    assert.equal(bigRes.status, 413);

    // 3. Internal reference files are never exposed over HTTP
    const mdRes = await fetch(`${baseUrl}/assets/aistudio/t_41561cc2.md`);
    assert.equal(mdRes.status, 404);
    const pdfRes = await fetch(`${baseUrl}/assets/aistudio/________________550cdd07.pdf`);
    assert.equal(pdfRes.status, 404);

    // 4. Library still works cleanly
    const libRes = await fetch(`${baseUrl}/api/library?grade=bac2&section=js`);
    assert.equal(libRes.status, 200);
    const libJson = (await libRes.json()) as { chapters?: unknown[] };
    assert.equal(libJson.chapters?.length, 54);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  }
});

test('Security 4: No server secrets in client src/, env examples document GEMINI_API_KEY, and HTML export escapes XSS', () => {
  const walk = (dir: string): string[] => {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walk(full));
      else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) out.push(full);
    }
    return out;
  };

  for (const f of walk(path.resolve('src'))) {
    const raw = fs.readFileSync(f, 'utf8');
    assert.ok(!/GEMINI_API_KEY|VITE_GEMINI|SESSION_SECRET|CREDENTIAL_ENCRYPTION_KEY|VAPID_PRIVATE_KEY|ADMIN_PASSWORD/i.test(raw), `Forbidden server secret ref in ${f}`);
  }

  const envEx = fs.readFileSync(path.resolve('.env.example'), 'utf8');
  const devVarsEx = fs.readFileSync(path.resolve('.dev.vars.example'), 'utf8');
  assert.ok(/^GEMINI_API_KEY=/m.test(envEx));
  assert.ok(/^GEMINI_API_KEY=/m.test(devVarsEx));
  assert.ok(!/VITE_GEMINI/.test(envEx));

  const xssHtml = buildStudySheetHtml({
    gradeLabel: 'أولى بكالوريا',
    subjectLabel: 'Java',
    chapterNum: 1,
    chapterTitle: '<script>alert("xss")</script>',
    lessons: [],
    reviewTitle: "Test 'quote' & <tag>",
    reviewItems: [
      {
        order: 1,
        label: 'Q1 <img src=x onerror=alert(1)>',
        prompt: 'Prompt',
        answer: 'console.log("<ok>");',
        isCode: true,
      },
    ],
  });
  assert.ok(!xssHtml.includes('<script>alert'));
  assert.ok(xssHtml.includes('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'));
  assert.ok(xssHtml.includes('&#39;quote&#39;'));

  const stats = getPublishedCurriculumStats();
  assert.equal(stats.totalChapters, 87);
  assert.equal(stats.totalQuestions, 603);
});
