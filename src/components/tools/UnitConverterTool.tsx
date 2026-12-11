import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Clock,
  Database,
  Flame,
  Gauge,
  Grid2X2,
  Package,
  Ruler,
  Scale,
} from 'lucide-react';
import {
  UNIT_CATEGORIES,
  UnitCategoryId,
  convertUnitValue,
  formatUnitNumber,
} from '../../utils/studentToolsLogic';

const CAT_ICONS: Record<UnitCategoryId, React.ReactNode> = {
  length: <Ruler className="w-4 h-4" />,
  weight: <Scale className="w-4 h-4" />,
  temp: <Flame className="w-4 h-4" />,
  speed: <Gauge className="w-4 h-4" />,
  area: <Grid2X2 className="w-4 h-4" />,
  volume: <Package className="w-4 h-4" />,
  time: <Clock className="w-4 h-4" />,
  data: <Database className="w-4 h-4" />,
};

export const UnitConverterTool: React.FC = () => {
  const [category, setCategory] = useState<UnitCategoryId>('length');
  const [valueStr, setValueStr] = useState('1');
  const [fromUnit, setFromUnit] = useState('m');
  const [toUnit, setToUnit] = useState('km');

  const unitKeys = useMemo(() => Object.keys(UNIT_CATEGORIES[category].units), [category]);

  const handleSelectCategory = (nextCat: UnitCategoryId) => {
    setCategory(nextCat);
    const keys = Object.keys(UNIT_CATEGORIES[nextCat].units);
    setFromUnit(keys[0] || '');
    setToUnit(keys[Math.min(1, keys.length - 1)] || keys[0] || '');
  };

  const parsedNum = parseFloat(valueStr);
  const hasValidNum = !Number.isNaN(parsedNum);
  const outputValue = hasValidNum
    ? formatUnitNumber(convertUnitValue(parsedNum, category, fromUnit, toUnit))
    : '';

  const quickList = useMemo(() => {
    if (!hasValidNum) return [];
    const units = UNIT_CATEGORIES[category].units;
    return Object.keys(units)
      .filter((k) => k !== fromUnit)
      .map((k) => ({
        key: k,
        name: units[k].name,
        val: formatUnitNumber(convertUnitValue(parsedNum, category, fromUnit, k)),
      }));
  }, [hasValidNum, parsedNum, category, fromUnit]);

  const handleSwap = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  };

  return (
    <div className="clay-card p-3 sm:p-6 space-y-5">
      {/* Category Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(Object.keys(UNIT_CATEGORIES) as UnitCategoryId[]).map((catId) => {
          const active = category === catId;
          return (
            <button
              key={catId}
              type="button"
              onClick={() => handleSelectCategory(catId)}
              className={`min-h-[44px] px-2.5 sm:px-3 py-2 rounded-2xl text-xs sm:text-sm font-bold font-ios flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                active
                  ? 'clay-pill-active text-indigo-700'
                  : 'clay-btn text-slate-700 hover:text-indigo-600'
              }`}
            >
              {CAT_ICONS[catId]}
              <span>{UNIT_CATEGORIES[catId].name}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-5 items-start">
      {/* Converter I/O */}
      <div className="space-y-3 min-w-0">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr] gap-2.5">
          <input
            type="number"
            inputMode="decimal"
            value={valueStr}
            onChange={(e) => setValueStr(e.target.value)}
            placeholder="أدخل القيمة"
            dir="ltr"
            aria-label="القيمة المراد تحويلها"
            className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl clay-inset text-base sm:text-lg font-bold font-mono text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <select
            value={fromUnit}
            onChange={(e) => setFromUnit(e.target.value)}
            aria-label="من وحدة"
            className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl clay-inset text-sm sm:text-base font-bold font-ios text-slate-800 outline-none focus:ring-2 focus:ring-indigo-400"
          >
            {unitKeys.map((k) => (
              <option key={k} value={k}>
                {UNIT_CATEGORIES[category].units[k].name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleSwap}
            title="تبديل الوحدات"
            aria-label="تبديل الوحدات"
            className="w-11 h-11 rounded-full clay-purple-soft flex items-center justify-center cursor-pointer"
          >
            <ArrowUpDown className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr] gap-2.5">
          <input
            type="text"
            readOnly
            value={outputValue}
            placeholder="النتيجة"
            dir="ltr"
            aria-label="نتيجة التحويل"
            className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl bg-indigo-50/90 border border-indigo-200/80 text-base sm:text-lg font-black font-mono text-indigo-700 outline-none"
          />
          <select
            value={toUnit}
            onChange={(e) => setToUnit(e.target.value)}
            aria-label="إلى وحدة"
            className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl clay-inset text-sm sm:text-base font-bold font-ios text-slate-800 outline-none focus:ring-2 focus:ring-indigo-400"
          >
            {unitKeys.map((k) => (
              <option key={k} value={k}>
                {UNIT_CATEGORIES[category].units[k].name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick Conversions Grid */}
      {quickList.length > 0 && (
        <div className="pt-2 lg:pt-0 border-t lg:border-t-0 lg:border-r lg:pr-5 border-slate-200/70 min-w-0">
          <p className="text-xs font-bold font-ios text-slate-500 mb-2.5">
            التحويل السريع لجميع وحدات {UNIT_CATEGORIES[category].name}:
          </p>
          <div className="grid grid-cols-2 gap-2">
            {quickList.map((item) => (
              <div
                key={item.key}
                className="clay-inset px-3 py-2.5 rounded-2xl text-right flex flex-col gap-0.5 min-w-0"
              >
                <span className="text-[11px] font-bold text-slate-500 font-ios truncate">{item.name}</span>
                <span className="text-sm font-black font-mono text-slate-900 tabular-nums truncate" dir="ltr">
                  {item.val}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
