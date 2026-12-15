import { useMemo, useState } from 'react';
import { Scissors } from 'lucide-react';
import type {
  AppLanguage,
  CustomEaseValues,
  FabricWidthPreset,
  GarmentCategory,
  MeasurementKey,
  MeasurementUnit,
} from '../../types';
import {
  calculateFabricYardage,
  FABRIC_WIDTH_PRESETS,
  SELVAGE_CM_EACH_SIDE,
} from '../../utils/fabricCalculator';
import { cmToInch, inchToCm } from '../../utils/measurementUtils';

interface FabricYardageCardProps {
  category: GarmentCategory;
  effectiveCm: Record<MeasurementKey, number>;
  easeCm: CustomEaseValues;
  unit: MeasurementUnit;
  language: AppLanguage;
}

export function FabricYardageCard({
  category,
  effectiveCm,
  easeCm,
  unit,
  language,
}: FabricYardageCardProps) {
  const [widthPreset, setWidthPreset] = useState<FabricWidthPreset>('45');
  const [customWidthInput, setCustomWidthInput] = useState<string>('140');
  const [directional, setDirectional] = useState<boolean>(false);
  const [includeSleeves, setIncludeSleeves] = useState<boolean>(true);

  const fabricWidthCm = useMemo(() => {
    if (widthPreset === '45') return FABRIC_WIDTH_PRESETS['45'];
    if (widthPreset === '60') return FABRIC_WIDTH_PRESETS['60'];
    const parsed = Number(customWidthInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return FABRIC_WIDTH_PRESETS['60'];
    return unit === 'inch' ? inchToCm(parsed) : parsed;
  }, [widthPreset, customWidthInput, unit]);

  const result = useMemo(
    () =>
      calculateFabricYardage({
        category,
        effectiveCm,
        easeCm,
        fabricWidthCm,
        directional,
        includeSleeves: category === 'top' ? includeSleeves : false,
      }),
    [category, effectiveCm, easeCm, fabricWidthCm, directional, includeSleeves]
  );

  const handlePresetChange = (next: FabricWidthPreset) => {
    if (next === 'custom' && widthPreset !== 'custom') {
      const baseCm = FABRIC_WIDTH_PRESETS[widthPreset];
      setCustomWidthInput(
        unit === 'inch' ? String(Math.round(cmToInch(baseCm))) : String(baseCm)
      );
    }
    setWidthPreset(next);
  };

  // SVG fabric roll layout (scaled proportionally to fabricWidthCm × rawTotalCm)
  const svgWidth = 280;
  const rollLengthCm = Math.max(result.layoutTotalLengthCm, result.rawTotalCm * 0.85, 60);
  const pxPerCm = Math.min((svgWidth - 40) / result.fabricWidthCm, 140 / rollLengthCm);
  const drawW = result.fabricWidthCm * pxPerCm;
  const drawH = Math.max(82, rollLengthCm * pxPerCm);
  const startX = (svgWidth - drawW) / 2;
  const startY = 20;
  const selvagePx = Math.max(3, SELVAGE_CM_EACH_SIDE * pxPerCm);

  return (
    <section className="border border-[#454545] bg-[#26272B] rounded-[2px] p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#34353A]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 flex items-center justify-center border border-[#454545] bg-[#1B1C1F] rounded-[2px] text-[#C6FF00] shrink-0">
            <Scissors className="w-4 h-4" strokeWidth={1.9} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#F5F5F5]">
              {language === 'en' ? 'Fabric Yardage Estimator' : 'คำนวณปริมาณผ้า'}
            </h2>
            <p className="text-[11px] text-[#A0A0A5]">
              {language === 'en'
                ? 'Live estimate with 1.5 cm SA + 10% wastage buffer'
                : 'คำนวณสดพร้อมเผื่อเย็บ 1.5 cm และเผื่อหด/เสีย 10%'}
            </p>
          </div>
        </div>

        <span className="font-mono text-[11px] text-[#A0A0A5] tabular-nums">
          {language === 'en' ? 'Width' : 'หน้าผ้า'}: {result.fabricWidthCm.toFixed(0)} cm (
          {Math.round(cmToInch(result.fabricWidthCm))}&quot;)
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-start">
        {/* Left Controls & Output */}
        <div className="space-y-4">
          {/* Width & Nap Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#A0A0A5]">
                {language === 'en' ? 'Fabric Width' : 'ความกว้างหน้าผ้า'}
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: '45', label: '45"' },
                    { id: '60', label: '60"' },
                    { id: 'custom', label: language === 'en' ? 'Custom' : 'กำหนดเอง' },
                  ] as const
                ).map((opt) => {
                  const active = widthPreset === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handlePresetChange(opt.id)}
                      className={[
                        'min-h-[38px] px-2 rounded-[2px] border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                        active
                          ? 'bg-[#C6FF00] text-[#202124] border-[#C6FF00]'
                          : 'bg-[#1B1C1F] text-[#F5F5F5] border-[#454545] hover:border-[#777777]',
                      ].join(' ')}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {widthPreset === 'custom' && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="number"
                    min={unit === 'inch' ? 24 : 60}
                    max={unit === 'inch' ? 94 : 240}
                    step={1}
                    value={customWidthInput}
                    onChange={(e) => setCustomWidthInput(e.target.value)}
                    aria-label={
                      language === 'en'
                        ? `Custom fabric width (${unit})`
                        : `ความกว้างหน้าผ้ากำหนดเอง (${unit})`
                    }
                    className="w-full min-h-[38px] px-3 bg-[#1B1C1F] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-sm font-mono text-[#F5F5F5] outline-none tabular-nums"
                  />
                  <span className="text-xs font-mono text-[#A0A0A5] shrink-0">{unit}</span>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#A0A0A5]">
                {language === 'en' ? 'Pattern / Nap Direction' : 'ทิศทางลายผ้า / ขนผ้า'}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setDirectional(false)}
                  className={[
                    'min-h-[38px] px-2 rounded-[2px] border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                    !directional
                      ? 'bg-[#C6FF00]/15 text-[#C6FF00] border-[#C6FF00] font-semibold'
                      : 'bg-[#1B1C1F] text-[#A0A0A5] border-[#454545] hover:text-[#F5F5F5]',
                  ].join(' ')}
                >
                  {language === 'en' ? 'Plain / Solid' : 'ผ้าพื้น / ไม่มีลาย'}
                </button>
                <button
                  type="button"
                  onClick={() => setDirectional(true)}
                  className={[
                    'min-h-[38px] px-2 rounded-[2px] border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                    directional
                      ? 'bg-[#C6FF00]/15 text-[#C6FF00] border-[#C6FF00] font-semibold'
                      : 'bg-[#1B1C1F] text-[#A0A0A5] border-[#454545] hover:text-[#F5F5F5]',
                  ].join(' ')}
                >
                  {language === 'en' ? 'Nap / Plaid +15%' : 'ลายทาง/ขน +15%'}
                </button>
              </div>

              {category === 'top' && (
                <label className="flex items-center gap-2 pt-1 text-xs text-[#D1D1D6] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeSleeves}
                    onChange={(e) => setIncludeSleeves(e.target.checked)}
                    className="accent-[#C6FF00] w-3.5 h-3.5 cursor-pointer"
                  />
                  <span>{language === 'en' ? 'Include sleeves' : 'รวมชิ้นแขนเสื้อ'}</span>
                </label>
              )}
            </div>
          </div>

          {/* Primary Dual Metrics: Meters & Yards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="border border-[#C6FF00]/60 bg-[#1B1C1F] rounded-[2px] p-3">
              <p className="text-[11px] text-[#A0A0A5]">
                {language === 'en' ? 'Recommended (m)' : 'ปริมาณแนะนำ (เมตร)'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#C6FF00] tabular-nums leading-none">
                {result.metersCut.toFixed(1)}{' '}
                <span className="text-xs font-medium text-[#D1D1D6]">
                  {language === 'en' ? 'm' : 'ม.'}
                </span>
              </p>
            </div>

            <div className="border border-[#454545] bg-[#1B1C1F] rounded-[2px] p-3">
              <p className="text-[11px] text-[#A0A0A5]">
                {language === 'en' ? 'Equivalent (yd)' : 'เทียบหน่วยหลา (yd)'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#F5F5F5] tabular-nums leading-none">
                {result.yardsCut.toFixed(2)}{' '}
                <span className="text-xs font-medium text-[#A0A0A5]">yd</span>
              </p>
            </div>

            <div className="col-span-2 sm:col-span-1 border border-[#454545] bg-[#1B1C1F] rounded-[2px] p-3">
              <p className="text-[11px] text-[#A0A0A5]">
                {language === 'en' ? 'Store Cut (0.25m)' : 'ปัดซื้อร้านผ้า (0.25 ม.)'}
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-[#F5F5F5] tabular-nums leading-tight">
                {result.metersStoreCut.toFixed(2)}{' '}
                <span className="text-xs font-medium text-[#A0A0A5]">
                  {language === 'en' ? 'm' : 'ม.'}
                </span>
              </p>
            </div>
          </div>

          {/* Calculation Breakdown Strip */}
          <div className="text-xs text-[#A0A0A5] space-y-1 pt-1">
            <p className="text-[#D1D1D6] font-medium">
              {language === 'en' ? result.noteEn : result.noteTh}
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums">
              <span>
                {language === 'en' ? 'Base layout' : 'ฐานวางแบบ'}: {(result.baseLengthCm / 100).toFixed(2)} m
              </span>
              <span>+10% {language === 'en' ? 'shrinkage' : 'เผื่อหด/เสีย'}: {(result.wastageBufferCm / 100).toFixed(2)} m</span>
              {directional && (
                <span className="text-[#F59E0B]">
                  +15% {language === 'en' ? 'nap/plaid' : 'ลายทาง/ขน'}: {(result.directionalBufferCm / 100).toFixed(2)} m
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Mini SVG Fabric Roll Layout Diagram */}
        <div className="border border-[#454545] bg-[#18191C] rounded-[2px] p-3 flex flex-col items-center">
          <div className="w-full flex items-center justify-between text-[10px] font-mono text-[#777777] mb-1">
            <span>{language === 'en' ? 'LAYOUT SCHEMATIC' : 'ผังการวางแบบบนผ้า'}</span>
            <span className="tabular-nums">
              {result.layoutRows === 1 ? '×1 LEN' : '×2 LEN'}
            </span>
          </div>

          <svg
            viewBox={`0 0 ${svgWidth} ${Math.ceil(drawH + 34)}`}
            className="w-full h-auto max-h-[190px] select-none"
            role="img"
            aria-label={
              language === 'en' ? 'Fabric roll layout diagram' : 'แผนผังการวางแพทเทิร์นบนหน้าผ้า'
            }
          >
            {/* Roll base */}
            <rect
              x={startX}
              y={startY}
              width={drawW}
              height={drawH}
              fill="#232429"
              stroke="#5E5F65"
              strokeWidth="1"
            />

            {/* Selvage strips (left & right) */}
            <rect
              x={startX}
              y={startY}
              width={selvagePx}
              height={drawH}
              fill="rgba(198,255,0,0.12)"
            />
            <rect
              x={startX + drawW - selvagePx}
              y={startY}
              width={selvagePx}
              height={drawH}
              fill="rgba(198,255,0,0.12)"
            />

            {/* Layout Pieces */}
            {result.layoutPieces.map((piece) => {
              const px = startX + piece.xCm * pxPerCm;
              const py = startY + piece.yCm * pxPerCm;
              const pw = Math.max(8, piece.wCm * pxPerCm);
              const ph = Math.max(10, piece.hCm * pxPerCm);
              const isSleeve = piece.kind === 'sleeve';
              return (
                <g key={piece.id}>
                  <rect
                    x={px}
                    y={py + 1}
                    width={pw}
                    height={Math.max(8, ph - 2)}
                    rx="1"
                    fill={isSleeve ? 'rgba(245,245,245,0.08)' : 'rgba(198,255,0,0.14)'}
                    stroke={isSleeve ? '#D1D1D6' : '#C6FF00'}
                    strokeWidth="1"
                  />
                  <text
                    x={px + pw / 2}
                    y={py + ph / 2 + 2.5}
                    textAnchor="middle"
                    fill={isSleeve ? '#F5F5F5' : '#C6FF00'}
                    fontSize="8.2"
                    fontWeight="600"
                    fontFamily="Noto Sans Thai, JetBrains Mono, sans-serif"
                  >
                    {language === 'en' ? piece.labelEn : piece.labelTh}
                  </text>
                </g>
              );
            })}

            {/* Top width dimension */}
            <line
              x1={startX}
              y1={11}
              x2={startX + drawW}
              y2={11}
              stroke="#A0A0A5"
              strokeWidth="0.9"
            />
            <text
              x={startX + drawW / 2}
              y={8}
              textAnchor="middle"
              fill="#F5F5F5"
              fontSize="8"
              fontFamily="JetBrains Mono, monospace"
            >
              {result.fabricWidthCm.toFixed(0)} cm ({Math.round(cmToInch(result.fabricWidthCm))}&quot;)
            </text>

            {/* Bottom length label */}
            <text
              x={startX + drawW / 2}
              y={startY + drawH + 12}
              textAnchor="middle"
              fill="#C6FF00"
              fontSize="8.2"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
            >
              ≈ {result.metersCut.toFixed(1)} m / {result.yardsCut.toFixed(2)} yd
            </text>
          </svg>

          <p className="text-[10px] text-[#777777] text-center mt-1 leading-snug">
            {language === 'en'
              ? 'Shaded edges = 2 cm selvage allowance'
              : 'แถบสีเขียวอ่อนด้านข้าง = ริมผ้า 2 cm'}
          </p>
        </div>
      </div>
    </section>
  );
}
