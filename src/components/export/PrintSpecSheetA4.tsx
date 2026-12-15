import { useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import type {
  AppLanguage,
  CustomEaseValues,
  DateFormatMode,
  FitPreset,
  GarmentCategory,
  MeasurementKey,
  MeasurementUnit,
} from '../../types';
import {
  computeEaseBreakdown,
  FIT_PRESETS,
  formatEaseSigned,
  formatWithUnit,
} from '../../utils/easeCalculator';
import { generatePatternBlock } from '../../utils/patternGeometry';
import type { PatternBlockGeometry } from '../../utils/patternGeometry';
import { formatDateWithEra } from '../../utils/date';

interface PrintSpecSheetA4Props {
  profileName: string;
  profileNote?: string;
  category: GarmentCategory;
  fitPreset: FitPreset;
  effectiveCm: Record<MeasurementKey, number>;
  fallbackKeys: MeasurementKey[];
  easeCm: CustomEaseValues;
  showSeamAllowance: boolean;
  unit: MeasurementUnit;
  dateFormat: DateFormatMode;
  language: AppLanguage;
  shareUrl?: string | null;
}

const PRINT_SCALE = 3.2;

function PrintPatternSvg({
  block,
  unit,
  language,
  showSeamAllowance,
}: {
  block: PatternBlockGeometry;
  unit: MeasurementUnit;
  language: AppLanguage;
  showSeamAllowance: boolean;
}) {
  const padL = 24;
  const padR = 46;
  const padT = 36;
  const padB = 34;
  const w = Math.ceil(padL + block.widthCm * PRINT_SCALE + padR);
  const h = Math.ceil(padT + block.heightCm * PRINT_SCALE + padB);
  const s = (v: number) => v * PRINT_SCALE;

  return (
    <div style={{ border: '1px solid #D4D4D8', padding: '8px', background: '#FFFFFF' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '10px',
          fontWeight: 700,
          marginBottom: '4px',
          color: '#111111',
        }}
      >
        <span>{language === 'en' ? block.titleEn : block.titleTh}</span>
        <span style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 400, color: '#555555' }}>
          {language === 'en' ? block.foldLabelEn : block.foldLabelTh}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        style={{ width: '100%', height: 'auto', maxHeight: '112mm', display: 'block' }}
      >
        <g transform={`translate(${padL}, ${padT})`}>
          <g transform={`scale(${PRINT_SCALE})`}>
            {showSeamAllowance && (
              <path
                d={block.seamAllowancePath}
                fill="none"
                stroke="#666666"
                strokeWidth={0.9 / PRINT_SCALE}
                strokeDasharray={`${3.5 / PRINT_SCALE} ${2.5 / PRINT_SCALE}`}
                strokeLinejoin="round"
              />
            )}

            <path
              d={block.outlinePath}
              fill="rgba(0,0,0,0.025)"
              stroke="#111111"
              strokeWidth={1.6 / PRINT_SCALE}
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {block.dartPaths.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="none"
                stroke="#333333"
                strokeWidth={0.9 / PRINT_SCALE}
                strokeDasharray={`${2.5 / PRINT_SCALE} ${2 / PRINT_SCALE}`}
              />
            ))}

            {block.referenceLines.map((rl, idx) => (
              <line
                key={idx}
                x1={rl.x1}
                y1={rl.y1}
                x2={rl.x2}
                y2={rl.y2}
                stroke="#888888"
                strokeWidth={0.75 / PRINT_SCALE}
                strokeDasharray={`${2.5 / PRINT_SCALE} ${2.5 / PRINT_SCALE}`}
              />
            ))}
          </g>

          {/* Grainline */}
          <line
            x1={s(block.grainline.x1)}
            y1={s(block.grainline.y1)}
            x2={s(block.grainline.x1)}
            y2={s(block.grainline.y2)}
            stroke="#111111"
            strokeWidth="0.9"
          />
          <polygon
            points={`${s(block.grainline.x1)},${s(block.grainline.y1) - 4} ${s(block.grainline.x1) - 2.5},${s(block.grainline.y1) + 2} ${s(block.grainline.x1) + 2.5},${s(block.grainline.y1) + 2}`}
            fill="#111111"
          />
          <polygon
            points={`${s(block.grainline.x1)},${s(block.grainline.y2) + 4} ${s(block.grainline.x1) - 2.5},${s(block.grainline.y2) - 2} ${s(block.grainline.x1) + 2.5},${s(block.grainline.y2) - 2}`}
            fill="#111111"
          />

          {/* Reference labels */}
          {block.referenceLines.map((rl, idx) => (
            <text
              key={`pl-${idx}`}
              x={s(rl.x1) + 3}
              y={s(rl.y1) - 3}
              fill="#555555"
              fontSize="7"
              fontFamily="JetBrains Mono, monospace"
            >
              {language === 'en' ? rl.labelEn : rl.labelTh}
            </text>
          ))}

          {/* Dimension Callouts */}
          {block.callouts.map((c, idx) => {
            const label = `${formatWithUnit(c.valueCm, unit)}`;
            if (c.orientation === 'h') {
              const y = s(c.y1 + c.offset * 0.72);
              const x1 = s(c.x1);
              const x2 = s(c.x2);
              return (
                <g key={`co-${idx}`}>
                  <line x1={x1} y1={y} x2={x2} y2={y} stroke="#111111" strokeWidth="0.8" />
                  <circle cx={x1} cy={y} r="1.6" fill="#111111" />
                  <circle cx={x2} cy={y} r="1.6" fill="#111111" />
                  <rect x={(x1 + x2) / 2 - 22} y={y - 5.5} width="44" height="10" fill="#FFFFFF" />
                  <text
                    x={(x1 + x2) / 2}
                    y={y + 2}
                    fill="#111111"
                    fontSize="7"
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                    textAnchor="middle"
                  >
                    {label}
                  </text>
                </g>
              );
            }
            const x = s(c.x1 + c.offset * 0.72);
            const y1 = s(c.y1);
            const y2 = s(c.y2);
            const midY = (y1 + y2) / 2;
            return (
              <g key={`co-${idx}`}>
                <line x1={x} y1={y1} x2={x} y2={y2} stroke="#111111" strokeWidth="0.8" />
                <circle cx={x} cy={y1} r="1.6" fill="#111111" />
                <circle cx={x} cy={y2} r="1.6" fill="#111111" />
                <text
                  x={x + 8}
                  y={midY}
                  fill="#111111"
                  fontSize="7"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                  transform={`rotate(90 ${x + 8} ${midY})`}
                >
                  {label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}

export function PrintSpecSheetA4({
  profileName,
  profileNote,
  category,
  fitPreset,
  effectiveCm,
  fallbackKeys,
  easeCm,
  showSeamAllowance,
  unit,
  dateFormat,
  language,
  shareUrl,
}: PrintSpecSheetA4Props) {
  const breakdownRows = useMemo(
    () => computeEaseBreakdown(effectiveCm, fallbackKeys, category, easeCm, language),
    [effectiveCm, fallbackKeys, category, easeCm, language]
  );

  const frontBlock = useMemo(
    () => generatePatternBlock(category, 'front', effectiveCm, easeCm),
    [category, effectiveCm, easeCm]
  );
  const backBlock = useMemo(
    () => generatePatternBlock(category, 'back', effectiveCm, easeCm),
    [category, effectiveCm, easeCm]
  );

  const catLabel =
    category === 'top'
      ? language === 'en'
        ? 'Top / Bodice'
        : 'เสื้อ (Top)'
      : category === 'trousers'
        ? language === 'en'
          ? 'Trousers / Pants'
          : 'กางเกง (Trousers)'
        : language === 'en'
          ? 'Skirt'
          : 'กระโปรง (Skirt)';

  const fitMeta = FIT_PRESETS.find((p) => p.id === fitPreset);
  const fitLabel =
    fitPreset === 'custom'
      ? language === 'en'
        ? 'Custom Ease'
        : 'กำหนดเอง (Custom)'
      : fitMeta
        ? language === 'en'
          ? fitMeta.labelEn
          : `${fitMeta.labelTh} (${fitMeta.labelEn})`
        : fitPreset;

  const exportDateStr = formatDateWithEra(new Date(), dateFormat, language);

  return (
    <section
      className="print-only-sheet"
      aria-hidden="true"
      style={{ fontFamily: 'Noto Sans Thai, system-ui, sans-serif', color: '#111111' }}
    >
      {/* Editorial White-Paper Header */}
      <header
        style={{
          borderBottom: '2.5px solid #111111',
          paddingBottom: '10px',
          marginBottom: '14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                background: '#111111',
                color: '#C6FF00',
                fontFamily: 'Big Shoulders Display, sans-serif',
                fontWeight: 800,
                fontSize: '18px',
                padding: '2px 8px',
                letterSpacing: '0.04em',
              }}
            >
              BODY LAB
            </span>
            <span style={{ fontSize: '11px', color: '#555555', fontFamily: 'JetBrains Mono, monospace' }}>
              TECHNICAL SPEC SHEET · A4
            </span>
          </div>
          <h1 style={{ fontSize: '18px', fontWeight: 700, margin: '6px 0 2px' }}>
            {profileName}
          </h1>
          <p style={{ fontSize: '11px', color: '#444444', margin: 0 }}>
            {catLabel} · {fitLabel} · {language === 'en' ? 'Unit' : 'หน่วย'}: {unit}
          </p>
        </div>

        <div style={{ textAlign: 'right', fontSize: '10.5px', color: '#444444' }}>
          <div style={{ fontWeight: 600, color: '#111111' }}>
            {language === 'en' ? 'Export Date' : 'วันที่ส่งออก'}
          </div>
          <div style={{ fontFamily: 'JetBrains Mono, monospace' }}>{exportDateStr}</div>
          {showSeamAllowance && (
            <div style={{ fontSize: '9.5px', marginTop: '2px' }}>
              {language === 'en' ? 'Includes 1.5 cm SA guide' : 'รวมเส้นเผื่อเย็บ 1.5 cm'}
            </div>
          )}
        </div>
      </header>

      {/* Section 1: Measurement & Ease Summary Table */}
      <div style={{ marginBottom: '14px' }}>
        <h2
          style={{
            fontSize: '12px',
            fontWeight: 700,
            borderLeft: '3px solid #111111',
            paddingLeft: '6px',
            marginBottom: '6px',
          }}
        >
          {language === 'en'
            ? '1. Measurement & Ease Summary'
            : '1. ตารางสรุปสัดส่วนและค่าเผื่อหลวม'}
        </h2>
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '10.5px',
          }}
        >
          <thead>
            <tr style={{ background: '#F4F4F5', borderTop: '1px solid #111111', borderBottom: '1px solid #111111' }}>
              <th style={{ textAlign: 'left', padding: '5px 8px' }}>
                {language === 'en' ? 'Landmark' : 'ตำแหน่งวัด'}
              </th>
              <th style={{ textAlign: 'right', padding: '5px 8px' }}>
                {language === 'en' ? 'Body' : 'สัดส่วนจริง'}
              </th>
              <th style={{ textAlign: 'right', padding: '5px 8px' }}>
                {language === 'en' ? 'Ease (+)' : 'ค่าเผื่อหลวม (+)'}
              </th>
              <th style={{ textAlign: 'right', padding: '5px 8px' }}>
                {language === 'en' ? 'Final Pattern' : 'แพทเทิร์นสำเร็จ'}
              </th>
            </tr>
          </thead>
          <tbody>
            {breakdownRows.map((row) => (
              <tr key={row.key} style={{ borderBottom: '1px solid #E4E4E7' }}>
                <td style={{ padding: '4.5px 8px' }}>
                  {row.label}
                  {row.isFallback ? ' *' : ''}
                </td>
                <td style={{ textAlign: 'right', padding: '4.5px 8px', fontFamily: 'JetBrains Mono, monospace' }}>
                  {formatWithUnit(row.bodyCm, unit)}
                </td>
                <td style={{ textAlign: 'right', padding: '4.5px 8px', fontFamily: 'JetBrains Mono, monospace' }}>
                  {formatEaseSigned(row.easeCm, unit)}
                </td>
                <td
                  style={{
                    textAlign: 'right',
                    padding: '4.5px 8px',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontWeight: 700,
                  }}
                >
                  {formatWithUnit(row.finalCm, unit)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Section 2: 2D Technical Pattern Preview (Front & Back) */}
      <div style={{ marginBottom: '14px' }}>
        <h2
          style={{
            fontSize: '12px',
            fontWeight: 700,
            borderLeft: '3px solid #111111',
            paddingLeft: '6px',
            marginBottom: '8px',
          }}
        >
          {language === 'en'
            ? '2. 2D Technical Pattern Reference (Front & Back)'
            : '2. โครงร่างแพทเทิร์น 2 มิติ (ชิ้นหน้าและชิ้นหลัง)'}
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <PrintPatternSvg
            block={frontBlock}
            unit={unit}
            language={language}
            showSeamAllowance={showSeamAllowance}
          />
          <PrintPatternSvg
            block={backBlock}
            unit={unit}
            language={language}
            showSeamAllowance={showSeamAllowance}
          />
        </div>
      </div>

      {/* Footer: Notes + Optional Active QR Link */}
      <footer
        style={{
          borderTop: '1px solid #111111',
          paddingTop: '10px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '16px',
          fontSize: '10px',
          color: '#444444',
        }}
      >
        <div style={{ flex: 1 }}>
          {profileNote && (
            <p style={{ margin: '0 0 4px', color: '#111111' }}>
              <strong>{language === 'en' ? 'Note: ' : 'หมายเหตุโปรไฟล์: '}</strong>
              {profileNote}
            </p>
          )}
          <p style={{ margin: 0, fontSize: '9px', color: '#666666' }}>
            {language === 'en'
              ? 'Not to 1:1 physical scale. Intended as an educational drafting reference generated by BODY LAB.'
              : 'ภาพร่างนี้ย่อสเกลสำหรับอ้างอิงทางการศึกษา ไม่ใช่แพทเทิร์นตัดขนาด 1:1 สำหรับงานผลิตอุตสาหกรรม'}
          </p>
          {fallbackKeys.length > 0 && (
            <p style={{ margin: '2px 0 0', fontSize: '9px', color: '#666666' }}>
              *{' '}
              {language === 'en'
                ? 'Values marked with * use standard Size M reference dimensions.'
                : 'รายการที่มีเครื่องหมาย * อ้างอิงสัดส่วนมาตรฐาน Size M'}
            </p>
          )}
        </div>

        {shareUrl && (
          <div style={{ textAlign: 'center', flexShrink: 0 }}>
            <div style={{ border: '1px solid #D4D4D8', padding: '4px', background: '#FFFFFF' }}>
              <QRCodeSVG value={shareUrl} size={64} bgColor="#FFFFFF" fgColor="#000000" level="M" />
            </div>
            <div style={{ fontSize: '8px', fontFamily: 'JetBrains Mono, monospace', marginTop: '2px' }}>
              {language === 'en' ? 'Scan to view online' : 'สแกนดูแบบออนไลน์'}
            </div>
          </div>
        )}
      </footer>
    </section>
  );
}
