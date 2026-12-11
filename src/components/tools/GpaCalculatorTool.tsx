import React, { useMemo, useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  GPA_GRADES_4,
  GpaCourseRow,
  calculateGpa,
} from '../../utils/studentToolsLogic';

function makeRow(): GpaCourseRow {
  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: '',
    hours: 3,
    gradeIndex: 0,
  };
}

export const GpaCalculatorTool: React.FC = () => {
  const [scale, setScale] = useState<4 | 5>(4);
  const [rows, setRows] = useState<GpaCourseRow[]>(() => [makeRow(), makeRow(), makeRow()]);

  const result = useMemo(() => calculateGpa(rows, scale), [rows, scale]);

  const updateRow = (id: string, patch: Partial<GpaCourseRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeRow = (id: string) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  return (
    <div className="clay-card p-3 sm:p-6 space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.65fr] gap-4 items-start">
        <div className="space-y-4 min-w-0">
          <div>
            <div className="text-xs sm:text-sm font-black font-ios text-slate-700 mb-2">
              مقياس الدرجات
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setScale(4)}
                className={`min-h-[52px] rounded-2xl p-2.5 flex flex-col items-center justify-center font-ios cursor-pointer ${
                  scale === 4 ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
                }`}
              >
                <span className="text-sm font-black">من 4.0</span>
                <span className="text-[11px] text-slate-500">A = 4.0</span>
              </button>
              <button
                type="button"
                onClick={() => setScale(5)}
                className={`min-h-[52px] rounded-2xl p-2.5 flex flex-col items-center justify-center font-ios cursor-pointer ${
                  scale === 5 ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
                }`}
              >
                <span className="text-sm font-black">من 5.0</span>
                <span className="text-[11px] text-slate-500">A = 5.0</span>
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs sm:text-sm font-black font-ios text-slate-700">موادك الدراسية</div>
            {rows.map((row, index) => (
              <div
                key={row.id}
                className="clay-inset p-2.5 sm:px-3.5 rounded-2xl grid grid-cols-[1fr_auto] sm:flex sm:items-center gap-2"
              >
                <input
                  type="text"
                  value={row.name}
                  onChange={(e) => updateRow(row.id, { name: e.target.value })}
                  placeholder={`المادة ${index + 1}`}
                  aria-label={`اسم المادة ${index + 1}`}
                  className="min-w-0 sm:flex-1 bg-transparent text-xs sm:text-sm font-bold font-ios text-slate-800 outline-none px-1.5 py-2"
                />

                <button
                  type="button"
                  onClick={() => removeRow(row.id)}
                  disabled={rows.length <= 1}
                  aria-label={`حذف المادة ${index + 1}`}
                  className="w-10 h-10 sm:order-last rounded-xl clay-btn text-rose-600 flex items-center justify-center disabled:opacity-30 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <div className="col-span-2 sm:col-span-1 flex items-center gap-2">
                  <select
                    value={row.hours}
                    onChange={(e) => updateRow(row.id, { hours: Number(e.target.value) })}
                    aria-label={`ساعات المادة ${index + 1}`}
                    className="flex-1 sm:flex-none min-h-[42px] bg-white/85 rounded-xl px-2.5 py-2 text-xs sm:text-sm font-bold font-ios text-slate-800 outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6].map((h) => (
                      <option key={h} value={h}>
                        {h} ساعات
                      </option>
                    ))}
                  </select>
                  <select
                    value={row.gradeIndex}
                    onChange={(e) => updateRow(row.id, { gradeIndex: Number(e.target.value) })}
                    aria-label={`تقدير المادة ${index + 1}`}
                    className="flex-1 sm:flex-none min-h-[42px] bg-white/95 rounded-xl px-3 py-2 text-xs sm:text-sm font-black font-mono text-indigo-700 outline-none"
                  >
                    {GPA_GRADES_4.map((g, gi) => (
                      <option key={g.label} value={gi}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setRows((prev) => [...prev, makeRow()])}
              className="flex-1 min-w-[140px] min-h-[46px] clay-purple-soft rounded-2xl px-4 text-xs sm:text-sm font-black font-ios inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة مادة</span>
            </button>
            <button
              type="button"
              onClick={() => setRows([makeRow()])}
              className="min-h-[46px] clay-btn rounded-2xl px-5 text-xs sm:text-sm font-bold font-ios text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة تعيين</span>
            </button>
          </div>
        </div>

        <div className="clay-inset rounded-3xl p-5 sm:p-6 text-center space-y-2 lg:sticky lg:top-24">
          <div
            data-testid="gpa-result-value"
            className="text-4xl sm:text-5xl font-black font-mono text-indigo-700 tabular-nums"
          >
            {result.gpa}
          </div>
          <p className="text-xs sm:text-sm font-bold font-ios text-slate-700">
            المعدل التراكمي (من {scale}.0)
          </p>
          <p className="text-xs font-ios text-slate-500">
            إجمالي الساعات المعتمدة: <b className="font-mono text-slate-800">{result.totalHours}</b>
          </p>
        </div>
      </div>
    </div>
  );
};
