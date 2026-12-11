import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import {
  sciEvalString,
  extractFormulaVariables,
  computeNumericalDerivative,
  computeDefiniteIntegral,
  computeStatsSummary,
  matrixAdd,
  matrixMul,
  matrixTranspose,
  matrixDet,
  matrixInverse,
  vectorDot,
  vectorCross,
  vectorAngle,
  complexAdd,
  complexMul,
  complexDiv,
  clampImageZoom,
  clampImagePan,
  computeCropFrameBox,
} from '../src/utils/studentToolsLogic';
import {
  validateNewsPayload,
  isNewsItemCurrentlyValid,
  validateBookPayload,
} from '../functions/_lib/domain';
import { isNewsTickerHidden, setNewsTickerHidden } from '../src/utils/newsTickerPrefStore';
import { getStreakState, recordDailyActivity } from '../src/utils/streak';

if (typeof global.window === 'undefined') {
  const store = new Map<string, string>();
  (global as any).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) || null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    },
    dispatchEvent: () => {},
  };
}

test('1. Scientific Calculator AST, Calculus, Complex, Matrix, Vector, Stats & Zero Eval/Branding', () => {
  assert.equal(sciEvalString('2 + 3 * 4', { angleMode: 'D' }), 14);
  assert.equal(sciEvalString('10 / (2 + 3)', { angleMode: 'D' }), 2);
  assert.equal(sciEvalString('2x + 3y', { angleMode: 'D', vars: { X: 4, Y: 5 } }), 23);
  assert.equal(sciEvalString('loga(2, 8)', { angleMode: 'D' }), 3);
  assert.equal(sciEvalString('nthroot(3, 27)', { angleMode: 'D' }), 3);

  assert.deepEqual(extractFormulaVariables('2*X + Y - sin(30)'), ['X', 'Y']);

  assert.ok(Math.abs(sciEvalString('sin(30)', { angleMode: 'D' }) - 0.5) < 1e-12);
  assert.ok(Math.abs(sciEvalString('sin(pi / 6)', { angleMode: 'R' }) - 0.5) < 1e-12);

  const deriv = computeNumericalDerivative('x^3', 2, { angleMode: 'D' });
  assert.ok(Math.abs(deriv - 12) < 1e-3);

  const integral = computeDefiniteIntegral('x^2', 0, 3, { angleMode: 'D' });
  assert.ok(Math.abs(integral - 9) < 1e-3);

  const cAdd = complexAdd({ re: 1, im: 2 }, { re: 3, im: -1 });
  assert.deepEqual(cAdd, { re: 4, im: 1 });
  const cMul = complexMul({ re: 2, im: 3 }, { re: 4, im: -1 });
  assert.deepEqual(cMul, { re: 11, im: 10 });
  const cDiv = complexDiv({ re: 4, im: 2 }, { re: 1, im: 1 });
  assert.deepEqual(cDiv, { re: 3, im: -1 });

  const mDet = matrixDet([
    [1, 2],
    [3, 4],
  ]);
  assert.equal(mDet, -2);
  const mInv = matrixInverse([
    [4, 7],
    [2, 6],
  ]);
  assert.ok(Math.abs(mInv[0][0] - 0.6) < 1e-9);
  assert.deepEqual(
    matrixTranspose([
      [1, 2],
      [3, 4],
    ]),
    [
      [1, 3],
      [2, 4],
    ]
  );
  assert.deepEqual(
    matrixMul(
      [
        [1, 2],
        [3, 4],
      ],
      [
        [2, 0],
        [1, 2],
      ]
    ),
    [
      [4, 4],
      [10, 8],
    ]
  );
  assert.deepEqual(
    matrixAdd(
      [
        [1, 2],
        [3, 4],
      ],
      [
        [4, 3],
        [2, 1],
      ]
    ),
    [
      [5, 5],
      [5, 5],
    ]
  );

  assert.equal(vectorDot([1, 2, 3], [4, 5, 6]), 32);
  assert.deepEqual(vectorCross([1, 0, 0], [0, 1, 0]), [0, 0, 1]);
  assert.ok(Math.abs(vectorAngle([1, 0, 0], [0, 1, 0], 'D') - 90) < 1e-9);

  const stats = computeStatsSummary([10, 20, 30, 40, 50]);
  assert.ok(stats);
  assert.equal(stats.count, 5);
  assert.equal(stats.mean, 30);
  assert.equal(stats.median, 30);

  const calcSrc = fs.readFileSync('src/components/tools/CalculatorTool.tsx', 'utf8');
  const logicSrc = fs.readFileSync('src/utils/studentToolsLogic.ts', 'utf8');
  assert.ok(!/\beval\(|new\s+Function\(/i.test(calcSrc));
  assert.ok(!/\beval\(|new\s+Function\(/i.test(logicSrc));
  assert.ok(!/casio|fx-991/i.test(calcSrc));
});

test('2. Touch Image Editor Geometry Helpers & Clean Styling Compliance', () => {
  assert.equal(clampImageZoom(6.5), 5);
  assert.equal(clampImageZoom(0.1), 0.5);

  const pan = clampImagePan(1500, -2000);
  assert.equal(pan.x, 1200);
  assert.equal(pan.y, -1200);

  const squareCrop = computeCropFrameBox(800, 600, '1:1');
  assert.equal(squareCrop.width, squareCrop.height);

  const wideCrop = computeCropFrameBox(800, 600, '16:9');
  assert.ok(wideCrop.width > wideCrop.height);

  const toolsHubSrc = fs.readFileSync('src/components/tools/StudentToolsPage.tsx', 'utf8');
  const idrisSrc = fs.readFileSync('src/components/IdrisTutorModal.tsx', 'utf8');
  assert.ok(!toolsHubSrc.includes('pb-24'));
  assert.ok(!idrisSrc.includes('dark:'));
  assert.ok(!toolsHubSrc.includes('dark:'));
});

test('3. News Draft/Ticker/Order Validation, Optional Book Description, & Per-User Ticker/Streak Isolation', () => {
  const draftNews = validateNewsPayload({
    title: 'مسودة خبر تعليمي',
    content: 'محتوى تجريبي للمراجعة قبل النشر.',
    isDraft: true,
    isActive: true,
    showInTicker: true,
    sortOrder: 5,
  });
  assert.equal(draftNews.isDraft, true);
  assert.equal(draftNews.isActive, false);
  assert.equal(isNewsItemCurrentlyValid(draftNews), false);

  const publishedNews = validateNewsPayload({
    title: 'تحديث المكتبة',
    content: 'تمت إضافة شروحات محدثة للأمثلة العملية.',
    isDraft: false,
    isActive: true,
    showInTicker: true,
    sortOrder: 1,
    publishedAt: new Date(Date.now() - 1000).toISOString(),
  });
  assert.equal(isNewsItemCurrentlyValid(publishedNews), true);

  const bookWithoutDesc = validateBookPayload({
    title: 'ملخص فيزياء البكالوريا',
    description: '',
    subject: 'general',
    grade: 'bac2',
    pdfUrl: 'https://example.com/physics.pdf',
    fileSizeBytes: 120000,
    isPublished: true,
  });
  assert.equal(bookWithoutDesc.description, '');

  setNewsTickerHidden(true, 'user_A');
  assert.equal(isNewsTickerHidden('user_A'), true);
  assert.equal(isNewsTickerHidden('user_B'), false);
  setNewsTickerHidden(false, 'user_A');
  assert.equal(isNewsTickerHidden('user_A'), false);

  const streakData = recordDailyActivity('streak_user_test_123');
  assert.ok(streakData.currentStreak >= 1);
  assert.equal(getStreakState('streak_user_other').currentStreak, 0);
});
