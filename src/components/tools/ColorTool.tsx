import React, { useMemo, useState } from 'react';
import {
  computeContrastRatio,
  hexToRgb,
  hslToRgb,
  rgbToHex,
  rgbToHsl,
} from '../../utils/studentToolsLogic';
import { ToolAlert, useCopyState } from './ToolShell';

export const ColorTool: React.FC = () => {
  const [hexInput, setHexInput] = useState('#4f46e5');
  const [bgHexInput, setBgHexInput] = useState('#ffffff');
  const { copiedKey, triggerCopy } = useCopyState();

  const colorInfo = useMemo(() => {
    const rgb = hexToRgb(hexInput);
    if (!rgb) return null;
    const hex = rgbToHex(rgb);
    const [h, s, l] = rgbToHsl(rgb);
    const bg = hexToRgb(bgHexInput) || [255, 255, 255];
    const bgHex = rgbToHex(bg);
    const ratio = computeContrastRatio(rgb, bg);
    const shades = Array.from({ length: 9 }, (_, i) => rgbToHex(hslToRgb(h, s, (i + 1) * 10)));

    const values: Array<[string, string]> = [
      ['HEX', hex.toUpperCase()],
      ['RGB', `rgb(${rgb.join(', ')})`],
      ['HSL', `hsl(${Math.round(h)}, ${Math.round(s)}%, ${Math.round(l)}%)`],
      ['CSS Variable', `--color: ${hex};`],
      [
        'Swift UIColor',
        `UIColor(red: ${(rgb[0] / 255).toFixed(3)}, green: ${(rgb[1] / 255).toFixed(3)}, blue: ${(
          rgb[2] / 255
        ).toFixed(3)}, alpha: 1)`,
      ],
    ];

    return {
      hex,
      bgHex,
      ratio,
      shades,
      values,
    };
  }, [hexInput, bgHexInput]);

  return (
    <div className="clay-card p-3.5 sm:p-6 space-y-4">
      <div
        className="w-full h-20 sm:h-24 rounded-2xl clay-inset border border-white/80 transition-colors"
        style={{ backgroundColor: colorInfo ? colorInfo.hex : '#4f46e5' }}
      />

      <div className="flex items-center gap-2.5" dir="ltr">
        <input
          type="color"
          aria-label="اختيار اللون"
          value={colorInfo ? colorInfo.hex : '#4f46e5'}
          onChange={(e) => setHexInput(e.target.value)}
          className="w-12 sm:w-14 h-12 rounded-2xl cursor-pointer border-0 bg-transparent p-0 shrink-0"
        />
        <input
          type="text"
          value={hexInput}
          onChange={(e) => setHexInput(e.target.value)}
          spellCheck={false}
          placeholder="#4f46e5"
          className="flex-1 min-w-0 min-h-[48px] px-3.5 sm:px-4 rounded-2xl clay-inset font-mono text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400"
        />
      </div>

      {!colorInfo && (
        <ToolAlert tone="error">أدخل كود HEX صحيحًا مثل #4f46e5 أو #fff</ToolAlert>
      )}

      {colorInfo && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          <div className="space-y-3 min-w-0">
            <span className="text-xs font-bold font-ios text-slate-600 block">
              القيم (اضغط للنسخ)
            </span>
            <div className="space-y-2">
              {colorInfo.values.map(([key, val]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => void triggerCopy(val, key)}
                  className="w-full clay-inset px-3.5 py-2.5 rounded-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-3 text-left cursor-pointer hover:ring-1 hover:ring-indigo-300 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2 w-full sm:w-auto">
                    <span className="text-[11px] font-mono font-bold text-slate-500 shrink-0">
                      {key}
                    </span>
                    <span className="text-[11px] font-ios font-bold text-indigo-600 shrink-0 sm:hidden">
                      {copiedKey === key ? 'تم النسخ' : 'نسخ'}
                    </span>
                  </div>
                  <span dir="ltr" className="font-mono text-xs text-slate-900 break-all sm:truncate min-w-0">
                    {val}
                  </span>
                  <span className="hidden sm:inline text-[11px] font-ios font-bold text-indigo-600 shrink-0">
                    {copiedKey === key ? 'تم النسخ' : 'نسخ'}
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-1.5 pt-1">
              <span className="text-xs font-bold font-ios text-slate-600 block">
                درجات اللون (اضغط لاختيار الدرجة)
              </span>
              <div className="flex rounded-2xl overflow-hidden h-12 clay-inset" dir="ltr">
                {colorInfo.shades.map((shade) => (
                  <button
                    key={shade}
                    type="button"
                    title={shade}
                    onClick={() => setHexInput(shade)}
                    className="flex-1 min-w-0 h-full cursor-pointer transition-transform hover:scale-y-105"
                    style={{ backgroundColor: shade }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-200/70 min-w-0">
            <span className="text-xs font-bold font-ios text-slate-600 block">
              فحص التباين (WCAG)
            </span>
            <div className="flex flex-wrap items-center gap-2" dir="ltr">
              <span className="text-xs font-bold font-ios text-slate-500 shrink-0">الخلفية</span>
              <input
                type="color"
                aria-label="اختيار لون الخلفية"
                value={colorInfo.bgHex}
                onChange={(e) => setBgHexInput(e.target.value)}
                className="w-11 h-11 rounded-xl cursor-pointer border-0 bg-transparent p-0 shrink-0"
              />
              <input
                type="text"
                value={bgHexInput}
                onChange={(e) => setBgHexInput(e.target.value)}
                className="flex-1 min-w-[120px] min-h-[44px] px-3.5 rounded-2xl clay-inset font-mono text-sm font-bold text-slate-900 outline-none"
              />
            </div>

            <div
              className="rounded-2xl p-4 text-center font-black text-base sm:text-lg clay-inset transition-colors"
              style={{
                backgroundColor: colorInfo.bgHex,
                color: colorInfo.hex,
              }}
            >
              Aa نص تجريبي لاختبار الوضوح
            </div>

            <div className="grid grid-cols-2 gap-2 text-center text-xs font-ios">
              <div className="clay-inset p-2.5 rounded-xl">
                <div className="font-mono font-black text-slate-900">
                  {colorInfo.ratio.toFixed(2)}:1
                </div>
                <div className="text-[11px] text-slate-500">نسبة التباين</div>
              </div>
              <div className="clay-inset p-2.5 rounded-xl">
                <div
                  className={`font-black ${
                    colorInfo.ratio >= 4.5 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {colorInfo.ratio >= 4.5 ? 'ناجح (4.5)' : 'راسب (4.5)'}
                </div>
                <div className="text-[11px] text-slate-500">نص عادي AA</div>
              </div>
              <div className="clay-inset p-2.5 rounded-xl">
                <div
                  className={`font-black ${
                    colorInfo.ratio >= 3 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {colorInfo.ratio >= 3 ? 'ناجح (3.0)' : 'راسب (3.0)'}
                </div>
                <div className="text-[11px] text-slate-500">نص كبير AA</div>
              </div>
              <div className="clay-inset p-2.5 rounded-xl">
                <div
                  className={`font-black ${
                    colorInfo.ratio >= 7 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {colorInfo.ratio >= 7 ? 'ناجح (7.0)' : 'راسب (7.0)'}
                </div>
                <div className="text-[11px] text-slate-500">نص عادي AAA</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
