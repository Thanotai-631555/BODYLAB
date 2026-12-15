import { useMemo, useState } from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import type {
  AppLanguage,
  CustomEaseValues,
  GarmentCategory,
  MeasurementKey,
  MeasurementUnit,
  PatternViewMode,
} from '../../types';
import { generatePatternBlock } from '../../utils/patternGeometry';
import type { PatternBlockGeometry } from '../../utils/patternGeometry';
import { formatWithUnit } from '../../utils/easeCalculator';

interface PatternCanvas2DProps {
  category: GarmentCategory;
  viewMode: PatternViewMode;
  effectiveCm: Record<MeasurementKey, number>;
  easeCm: CustomEaseValues;
  unit: MeasurementUnit;
  language: AppLanguage;
  showDimensions: boolean;
  showGrainline: boolean;
  showSeamAllowance: boolean;
}

const SCALE = 4; // 1 cm = 4 SVG units for crisp stroke weights and readable labels
const PAD_LEFT = 46;
const PAD_RIGHT = 62;
const PAD_TOP = 54;
const PAD_BOTTOM = 58;
const BLOCK_GAP = 64;

function PatternBlockSvgGroup({
  block,
  offsetX,
  unit,
  language,
  showDimensions,
  showGrainline,
  showSeamAllowance,
}: {
  block: PatternBlockGeometry;
  offsetX: number;
  unit: MeasurementUnit;
  language: AppLanguage;
  showDimensions: boolean;
  showGrainline: boolean;
  showSeamAllowance: boolean;
}) {
  const s = (v: number) => v * SCALE;
  const gX1 = s(block.grainline.x1);
  const gY1 = s(block.grainline.y1);
  const gY2 = s(block.grainline.y2);

  return (
    <g transform={`translate(${offsetX}, ${PAD_TOP})`}>
      {/* Piece Title above block */}
      <text
        x={0}
        y={-26}
        fill="#F5F5F5"
        fontSize="12"
        fontWeight="700"
        fontFamily="Noto Sans Thai, system-ui, sans-serif"
      >
        {language === 'en' ? block.titleEn : block.titleTh}
      </text>
      <text
        x={0}
        y={-12}
        fill="#777777"
        fontSize="9.5"
        fontFamily="JetBrains Mono, monospace"
      >
        {language === 'en' ? block.foldLabelEn : block.foldLabelTh}
      </text>

      {/* Scaled block paths (1 cm = 4 SVG units via transform) */}
      <g transform={`scale(${SCALE})`}>
        {/* Optional 1.5 cm Seam Allowance dashed outer guide */}
        {showSeamAllowance && (
          <path
            d={block.seamAllowancePath}
            fill="rgba(198,255,0,0.035)"
            stroke="#C6FF00"
            strokeOpacity="0.6"
            strokeWidth={1.15 / SCALE}
            strokeDasharray={`${4.5 / SCALE} ${3.5 / SCALE}`}
            strokeLinejoin="round"
          />
        )}

        {/* Primary crisp pattern block outline */}
        <path
          d={block.outlinePath}
          fill="rgba(245,245,245,0.045)"
          stroke="#F5F5F5"
          strokeWidth={2 / SCALE}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Darts */}
        {block.dartPaths.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill="rgba(198,255,0,0.08)"
            stroke="#C6FF00"
            strokeOpacity="0.85"
            strokeWidth={1.2 / SCALE}
            strokeDasharray={`${3 / SCALE} ${2 / SCALE}`}
          />
        ))}

        {/* Internal horizontal anatomical reference lines */}
        {block.referenceLines.map((rl, idx) => (
          <line
            key={idx}
            x1={rl.x1}
            y1={rl.y1}
            x2={rl.x2}
            y2={rl.y2}
            stroke="#5E5F65"
            strokeWidth={1 / SCALE}
            strokeDasharray={`${3 / SCALE} ${3 / SCALE}`}
          />
        ))}
      </g>

      {/* Crisp non-distorted reference labels */}
      {block.referenceLines.map((rl, idx) => (
        <text
          key={`lbl-${idx}`}
          x={s(rl.x1) + 4}
          y={s(rl.y1) - 4}
          fill="#8E9098"
          fontSize="8.5"
          fontFamily="JetBrains Mono, monospace"
        >
          {language === 'en' ? rl.labelEn : rl.labelTh}
        </text>
      ))}

      {/* Grainline arrow */}
      {showGrainline && (
        <g>
          <line
            x1={gX1}
            y1={gY1}
            x2={gX1}
            y2={gY2}
            stroke="#C6FF00"
            strokeWidth="1.4"
          />
          <polygon points={`${gX1},${gY1 - 6} ${gX1 - 3.5},${gY1 + 2} ${gX1 + 3.5},${gY1 + 2}`} fill="#C6FF00" />
          <polygon points={`${gX1},${gY2 + 6} ${gX1 - 3.5},${gY2 - 2} ${gX1 + 3.5},${gY2 - 2}`} fill="#C6FF00" />
          <text
            x={gX1 + 6}
            y={(gY1 + gY2) / 2}
            fill="#C6FF00"
            fontSize="8"
            fontFamily="JetBrains Mono, monospace"
            transform={`rotate(-90 ${gX1 + 6} ${(gY1 + gY2) / 2})`}
            textAnchor="middle"
            opacity="0.85"
          >
            GRAINLINE
          </text>
        </g>
      )}

      {/* Technical Dimension Callouts */}
      {showDimensions &&
        block.callouts.map((c, idx) => {
          const text = `${language === 'en' ? c.labelEn : c.labelTh} ${formatWithUnit(c.valueCm, unit)}`;
          if (c.orientation === 'h') {
            const y = s(c.y1 + c.offset);
            const x1 = s(c.x1);
            const x2 = s(c.x2);
            const midX = (x1 + x2) / 2;
            return (
              <g key={`co-${idx}`}>
                <line x1={x1} y1={s(c.y1)} x2={x1} y2={y} stroke="#C6FF00" strokeOpacity="0.35" strokeWidth="1" />
                <line x1={x2} y1={s(c.y2)} x2={x2} y2={y} stroke="#C6FF00" strokeOpacity="0.35" strokeWidth="1" />
                <line x1={x1} y1={y} x2={x2} y2={y} stroke="#C6FF00" strokeWidth="1.2" />
                <circle cx={x1} cy={y} r="2.2" fill="#C6FF00" />
                <circle cx={x2} cy={y} r="2.2" fill="#C6FF00" />
                <rect
                  x={midX - 42}
                  y={y - 8}
                  width="84"
                  height="15"
                  rx="2"
                  fill="#18191C"
                />
                <text
                  x={midX}
                  y={y + 3}
                  fill="#C6FF00"
                  fontSize="8.8"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                >
                  {text}
                </text>
              </g>
            );
          }

          const x = s(c.x1 + c.offset);
          const y1 = s(c.y1);
          const y2 = s(c.y2);
          const midY = (y1 + y2) / 2;
          return (
            <g key={`co-${idx}`}>
              <line x1={s(c.x1)} y1={y1} x2={x} y2={y1} stroke="#C6FF00" strokeOpacity="0.35" strokeWidth="1" />
              <line x1={s(c.x2)} y1={y2} x2={x} y2={y2} stroke="#C6FF00" strokeOpacity="0.35" strokeWidth="1" />
              <line x1={x} y1={y1} x2={x} y2={y2} stroke="#C6FF00" strokeWidth="1.2" />
              <circle cx={x} cy={y1} r="2.2" fill="#C6FF00" />
              <circle cx={x} cy={y2} r="2.2" fill="#C6FF00" />
              <text
                x={x + 11}
                y={midY}
                fill="#C6FF00"
                fontSize="8.8"
                fontWeight="600"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                transform={`rotate(90 ${x + 11} ${midY})`}
              >
                {text}
              </text>
            </g>
          );
        })}
    </g>
  );
}

export function PatternCanvas2D({
  category,
  viewMode,
  effectiveCm,
  easeCm,
  unit,
  language,
  showDimensions,
  showGrainline,
  showSeamAllowance,
}: PatternCanvas2DProps) {
  const [zoom, setZoom] = useState(1);

  const frontBlock = useMemo(
    () => generatePatternBlock(category, 'front', effectiveCm, easeCm),
    [category, effectiveCm, easeCm]
  );

  const backBlock = useMemo(
    () => generatePatternBlock(category, 'back', effectiveCm, easeCm),
    [category, effectiveCm, easeCm]
  );

  const blocks = useMemo(() => {
    if (viewMode === 'both') return [frontBlock, backBlock];
    return [viewMode === 'front' ? frontBlock : backBlock];
  }, [viewMode, frontBlock, backBlock]);

  const frontW = frontBlock.widthCm * SCALE;
  const backW = backBlock.widthCm * SCALE;
  const contentW =
    viewMode === 'both'
      ? frontW + BLOCK_GAP + backW
      : viewMode === 'front'
        ? frontW
        : backW;

  const maxH = Math.max(...blocks.map((b) => b.heightCm * SCALE));
  const vbWidth = Math.max(260, Math.ceil(PAD_LEFT + contentW + PAD_RIGHT));
  const vbHeight = Math.max(300, Math.ceil(PAD_TOP + maxH + PAD_BOTTOM));

  return (
    <div className="flex flex-col border border-[#454545] rounded-[2px] bg-[#18191C] overflow-hidden">
      {/* Canvas Zoom & Legend Toolbar */}
      <div className="px-4 py-2.5 border-b border-[#34353A] bg-[#1B1C1F] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3 text-[#A0A0A5] font-mono">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#F5F5F5] inline-block" />
            <span>{language === 'en' ? 'Block' : 'เส้นจริง'}</span>
          </span>
          {showSeamAllowance && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0 border-t border-dashed border-[#C6FF00]" />
              <span>1.5 cm SA</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Math.round((z - 0.25) * 100) / 100))}
            aria-label={language === 'en' ? 'Zoom out' : 'ย่อ'}
            className="w-8 h-8 flex items-center justify-center border border-[#454545] rounded-[2px] text-[#A0A0A5] hover:text-[#F5F5F5] hover:border-[#777777] cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="min-w-[46px] text-center font-mono text-[11px] text-[#F5F5F5] tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2, Math.round((z + 0.25) * 100) / 100))}
            aria-label={language === 'en' ? 'Zoom in' : 'ขยาย'}
            className="w-8 h-8 flex items-center justify-center border border-[#454545] rounded-[2px] text-[#A0A0A5] hover:text-[#F5F5F5] hover:border-[#777777] cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label={language === 'en' ? 'Fit to screen' : 'พอดีหน้าจอ'}
            className="h-8 px-2 flex items-center gap-1 border border-[#454545] rounded-[2px] text-[11px] text-[#A0A0A5] hover:text-[#C6FF00] hover:border-[#C6FF00] cursor-pointer ml-1"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Fit</span>
          </button>
        </div>
      </div>

      {/* Scrollable Architectural Drafting Surface */}
      <div className="overflow-auto max-h-[680px] p-2 sm:p-4 flex justify-center items-start bg-[#18191C]">
        <svg
          viewBox={`0 0 ${vbWidth} ${vbHeight}`}
          style={{ width: `${Math.round(zoom * 100)}%` }}
          className="h-auto max-w-none min-w-0 shrink-0 select-none"
          role="img"
          aria-label={`2D ${category} pattern preview (${viewMode})`}
        >
          <defs>
            <pattern id="bl-minor-grid" width="16" height="16" patternUnits="userSpaceOnUse">
              <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#26282D" strokeWidth="0.7" />
            </pattern>
            <pattern id="bl-major-grid" width="64" height="64" patternUnits="userSpaceOnUse">
              <rect width="64" height="64" fill="url(#bl-minor-grid)" />
              <path d="M 64 0 L 0 0 0 64" fill="none" stroke="#303238" strokeWidth="1" />
            </pattern>
          </defs>

          <rect x="0" y="0" width={vbWidth} height={vbHeight} fill="url(#bl-major-grid)" />

          {blocks.map((block, idx) => (
            <PatternBlockSvgGroup
              key={block.side}
              block={block}
              offsetX={idx === 0 ? PAD_LEFT : PAD_LEFT + frontW + BLOCK_GAP}
              unit={unit}
              language={language}
              showDimensions={showDimensions}
              showGrainline={showGrainline}
              showSeamAllowance={showSeamAllowance}
            />
          ))}
        </svg>
      </div>

      {/* Canvas Footer */}
      <div className="px-4 py-2.5 border-t border-[#34353A] bg-[#1B1C1F] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#777777]">
        <span>
          {language === 'en'
            ? `Draft scale 1 cm : ${SCALE} px · Unit: ${unit}`
            : `สัดส่วนอ้างอิงจริง (1 cm : ${SCALE} px) · หน่วย: ${unit}`}
        </span>
        <span>A4 Print-Ready · Module 6</span>
      </div>
    </div>
  );
}
