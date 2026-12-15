import type {
  CustomEaseValues,
  GarmentCategory,
  MeasurementKey,
  PatternSide,
} from '../types';

export const SEAM_ALLOWANCE_CM = 1.5;

export interface Point2D {
  x: number;
  y: number;
}

export interface PatternReferenceLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  labelTh: string;
  labelEn: string;
}

export interface PatternDimensionCallout {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  valueCm: number;
  orientation: 'h' | 'v';
  labelTh: string;
  labelEn: string;
  offset: number;
}

export interface PatternBlockGeometry {
  side: PatternSide;
  titleTh: string;
  titleEn: string;
  foldLabelTh: string;
  foldLabelEn: string;
  outlinePath: string;
  seamAllowancePath: string;
  dartPaths: string[];
  referenceLines: PatternReferenceLine[];
  grainline: { x1: number; y1: number; x2: number; y2: number };
  callouts: PatternDimensionCallout[];
  widthCm: number;
  heightCm: number;
}

function f(n: number): string {
  return (Math.round(n * 100) / 100).toString();
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function buildTopBlock(
  side: PatternSide,
  cm: Record<MeasurementKey, number>,
  ease: CustomEaseValues
): PatternBlockGeometry {
  const isFront = side === 'front';
  const qBust = (cm.bust + ease.bust) / 4;
  const qWaist = (cm.waist + ease.waist) / 4;
  const qHip = (cm.fullHip + ease.hip) / 4;

  const neckW = clamp(cm.neck / 6 + 0.5, 6, 9.5);
  const neckD = isFront ? clamp(neckW + 1.4, 7, 11.5) : clamp(2.4, 1.8, 3.6);

  const halfShoulder = isFront
    ? cm.frontShoulder / 2 + 1.5 + (ease.bust >= 14 ? 2.5 : 0)
    : cm.backShoulder / 2 + 1.2 + (ease.bust >= 14 ? 2.5 : 0);
  const shoulderX = clamp(Math.max(neckW + 5, halfShoulder), neckW + 6, qBust - 1.2);
  const shoulderDropY = isFront ? 3.8 : 2.6;

  const waistY = isFront ? cm.frontWaistLength : cm.backWaistLength;
  const bustY = clamp(waistY * 0.52, 18, 25);
  const hipDrop = clamp(cm.hipDepth * 0.72, 12, 18);
  const hemY = waistY + hipDrop;

  // Waist shaping + dart allocation
  const sideDiff = Math.max(0, qBust - qWaist);
  const dartWidth = ease.waist >= 9 ? 0 : clamp(sideDiff * (isFront ? 0.42 : 0.48), 0, 3.2);
  const waistX = Math.max(qWaist + dartWidth, qBust * 0.76);
  const hemX = Math.max(qHip, qBust * 0.94);

  // Subtle seam allowance offset (1.5 cm outward on open edges, 0 on CF/CB fold line)
  const sa = SEAM_ALLOWANCE_CM;

  const outlinePath = [
    `M 0 ${f(neckD)}`,
    // Neckline curve
    `Q ${f(neckW * 0.65)} ${f(neckD)} ${f(neckW)} 0`,
    // Shoulder slope
    `L ${f(shoulderX)} ${f(shoulderDropY)}`,
    // Armhole curve
    isFront
      ? `C ${f(shoulderX - 2.6)} ${f(bustY * 0.55)} ${f(shoulderX - 0.8)} ${f(bustY - 1.2)} ${f(qBust)} ${f(bustY)}`
      : `C ${f(shoulderX - 1.1)} ${f(bustY * 0.56)} ${f(shoulderX + 0.5)} ${f(bustY - 1.0)} ${f(qBust)} ${f(bustY)}`,
    // Side seam to waist
    `Q ${f((qBust + waistX) / 2 - 0.4)} ${f((bustY + waistY) / 2)} ${f(waistX)} ${f(waistY)}`,
    // Side seam flare to hip/hem
    `Q ${f(Math.max(waistX, hemX) * 0.99)} ${f(waistY + hipDrop * 0.5)} ${f(hemX)} ${f(hemY)}`,
    // Hem line back to CF/CB fold
    `L 0 ${f(hemY)}`,
    'Z',
  ].join(' ');

  const seamAllowancePath = [
    `M 0 ${f(neckD - sa * 0.85)}`,
    `Q ${f(neckW * 0.62)} ${f(neckD - sa * 0.85)} ${f(neckW - sa * 0.5)} ${f(-sa)}`,
    `L ${f(shoulderX + sa * 0.8)} ${f(shoulderDropY - sa)}`,
    isFront
      ? `C ${f(shoulderX - 2.6 + sa)} ${f(bustY * 0.55)} ${f(shoulderX - 0.8 + sa)} ${f(bustY - 1.2 - sa * 0.4)} ${f(qBust + sa)} ${f(bustY - sa * 0.4)}`
      : `C ${f(shoulderX - 1.1 + sa)} ${f(bustY * 0.56)} ${f(shoulderX + 0.5 + sa)} ${f(bustY - 1.0 - sa * 0.4)} ${f(qBust + sa)} ${f(bustY - sa * 0.4)}`,
    `Q ${f((qBust + waistX) / 2 - 0.4 + sa)} ${f((bustY + waistY) / 2)} ${f(waistX + sa)} ${f(waistY)}`,
    `Q ${f(Math.max(waistX, hemX) * 0.99 + sa)} ${f(waistY + hipDrop * 0.5)} ${f(hemX + sa)} ${f(hemY + sa * 1.3)}`,
    `L 0 ${f(hemY + sa * 1.3)}`,
    'Z',
  ].join(' ');

  // Optional waist dart
  const dartPaths: string[] = [];
  if (dartWidth >= 0.8) {
    const dartX = qBust * 0.4;
    const dartTopY = bustY + (isFront ? 3.5 : 1.5);
    const dartBottomY = waistY + hipDrop * 0.72;
    dartPaths.push(
      `M ${f(dartX - dartWidth / 2)} ${f(waistY)} L ${f(dartX)} ${f(dartTopY)} L ${f(dartX + dartWidth / 2)} ${f(waistY)} L ${f(dartX)} ${f(dartBottomY)} Z`
    );
  }

  const maxW = Math.max(qBust, hemX);

  return {
    side,
    titleTh: isFront ? 'ชิ้นหน้าเสื้อ (Front Bodice)' : 'ชิ้นหลังเสื้อ (Back Bodice)',
    titleEn: isFront ? 'Front Bodice Block' : 'Back Bodice Block',
    foldLabelTh: isFront ? 'สันทบหน้า (CF)' : 'กลางหลัง (CB)',
    foldLabelEn: isFront ? 'CENTER FRONT · FOLD' : 'CENTER BACK',
    outlinePath,
    seamAllowancePath,
    dartPaths,
    referenceLines: [
      { x1: 0, y1: bustY, x2: qBust, y2: bustY, labelTh: 'เส้นอก', labelEn: 'BUST' },
      { x1: 0, y1: waistY, x2: waistX, y2: waistY, labelTh: 'เส้นเอว', labelEn: 'WAIST' },
    ],
    grainline: {
      x1: Math.min(4.2, qBust * 0.18),
      y1: bustY - 4,
      x2: Math.min(4.2, qBust * 0.18),
      y2: hemY - 5,
    },
    callouts: [
      {
        x1: 0,
        y1: bustY,
        x2: qBust,
        y2: bustY,
        valueCm: qBust,
        orientation: 'h',
        labelTh: '1/4 รอบอก',
        labelEn: '1/4 Bust',
        offset: -bustY - 5,
      },
      {
        x1: maxW,
        y1: 0,
        x2: maxW,
        y2: hemY,
        valueCm: hemY,
        orientation: 'v',
        labelTh: 'ความยาว',
        labelEn: 'Length',
        offset: 5.5,
      },
      {
        x1: 0,
        y1: hemY,
        x2: hemX,
        y2: hemY,
        valueCm: hemX,
        orientation: 'h',
        labelTh: '1/4 สะโพก',
        labelEn: '1/4 Hip',
        offset: 5.5,
      },
    ],
    widthCm: maxW + sa,
    heightCm: hemY + sa,
  };
}

function buildTrouserBlock(
  side: PatternSide,
  cm: Record<MeasurementKey, number>,
  ease: CustomEaseValues
): PatternBlockGeometry {
  const isFront = side === 'front';
  const qHip = (cm.fullHip + ease.hip) / 4;
  const qWaist = (cm.waist + ease.waist) / 4;
  const thighEase = Math.max(4, ease.hip * 0.85);
  const kneeEase = Math.max(3, ease.hip * 0.7);
  const ankleEase = Math.max(2, ease.hip * 0.6);

  const halfThigh = (cm.thigh + thighEase) / 2;
  const halfKnee = (cm.knee + kneeEase) / 2;
  const halfAnkle = (cm.ankle + ankleEase) / 2;

  const rise = cm.crotchDepth + (ease.hip >= 10 ? 2.5 : 1.0);
  const outseam = cm.outseam;
  const hipY = rise * 0.7;
  const kneeY = rise + (outseam - rise) * 0.44;
  const hemY = outseam;

  const crotchExt = isFront ? clamp(qHip * 0.19, 4.2, 6.8) : clamp(qHip * 0.34, 7.5, 13.0);
  const centerX = isFront ? qHip * 0.56 : qHip * 0.62;

  const waistLeftX = isFront ? centerX - qWaist * 0.48 : centerX - qWaist * 0.52;
  const waistRightX = isFront ? centerX + qWaist * 0.52 : centerX + qWaist * 0.48;
  const waistLeftY = isFront ? 0.5 : -2.6; // Back rises higher at center back!
  const waistRightY = 0;

  const hipLeftX = centerX - qHip * 0.52;
  const hipRightX = centerX + qHip * (isFront ? 0.48 : 0.54);
  const crotchTipX = hipLeftX - crotchExt;

  const thighSpan = Math.max(halfThigh * (isFront ? 0.46 : 0.54), qHip * 0.52 + crotchExt * 0.6);
  const kneeHalf = halfKnee * (isFront ? 0.46 : 0.54);
  const ankleHalf = halfAnkle * (isFront ? 0.46 : 0.54);

  const leftKneeX = centerX - kneeHalf;
  const rightKneeX = centerX + kneeHalf;
  const leftAnkleX = centerX - ankleHalf;
  const rightAnkleX = centerX + ankleHalf;

  // Shift entire block so min X >= 0
  const minX = Math.min(crotchTipX, leftKneeX, leftAnkleX, waistLeftX);
  const shiftX = -minX + 0.5;
  const px = (x: number) => x + shiftX;

  const topOffsetY = isFront ? 0 : 2.6;
  const py = (y: number) => y + topOffsetY;

  const outlinePath = [
    `M ${f(px(waistLeftX))} ${f(py(waistLeftY))}`,
    // Waistline
    `L ${f(px(waistRightX))} ${f(py(waistRightY))}`,
    // Outseam hip curve
    `Q ${f(px(hipRightX) + 0.8)} ${f(py(hipY))} ${f(px(hipRightX))} ${f(py(rise))}`,
    // Outseam to knee & ankle
    `Q ${f(px((hipRightX + rightKneeX) / 2 + 0.4))} ${f(py((rise + kneeY) / 2))} ${f(px(rightKneeX))} ${f(py(kneeY))}`,
    `L ${f(px(rightAnkleX))} ${f(py(hemY))}`,
    // Hem
    `L ${f(px(leftAnkleX))} ${f(py(hemY))}`,
    // Inseam up to crotch
    `L ${f(px(leftKneeX))} ${f(py(kneeY))}`,
    `Q ${f(px(crotchTipX + thighSpan * 0.25))} ${f(py(rise + 8))} ${f(px(crotchTipX))} ${f(py(rise))}`,
    // Crotch curve (J-curve / Back seat curve)
    `Q ${f(px(hipLeftX) - 0.5)} ${f(py(rise - 1))} ${f(px(hipLeftX))} ${f(py(hipY))}`,
    `L ${f(px(waistLeftX))} ${f(py(waistLeftY))}`,
    'Z',
  ].join(' ');

  const sa = SEAM_ALLOWANCE_CM;
  const seamAllowancePath = [
    `M ${f(px(waistLeftX) - sa * 0.7)} ${f(py(waistLeftY) - sa * 0.8)}`,
    `L ${f(px(waistRightX) + sa * 0.7)} ${f(py(waistRightY) - sa * 0.8)}`,
    `Q ${f(px(hipRightX) + 0.8 + sa)} ${f(py(hipY))} ${f(px(hipRightX) + sa)} ${f(py(rise))}`,
    `Q ${f(px((hipRightX + rightKneeX) / 2 + 0.4 + sa))} ${f(py((rise + kneeY) / 2))} ${f(px(rightKneeX) + sa)} ${f(py(kneeY))}`,
    `L ${f(px(rightAnkleX) + sa)} ${f(py(hemY) + sa * 1.4)}`,
    `L ${f(px(leftAnkleX) - sa)} ${f(py(hemY) + sa * 1.4)}`,
    `L ${f(px(leftKneeX) - sa)} ${f(py(kneeY))}`,
    `Q ${f(px(crotchTipX + thighSpan * 0.25) - sa)} ${f(py(rise + 8))} ${f(px(crotchTipX) - sa)} ${f(py(rise) - sa * 0.5)}`,
    `Q ${f(px(hipLeftX) - 0.5 - sa)} ${f(py(rise - 1))} ${f(px(hipLeftX) - sa)} ${f(py(hipY))}`,
    `L ${f(px(waistLeftX) - sa * 0.7)} ${f(py(waistLeftY) - sa * 0.8)}`,
    'Z',
  ].join(' ');

  const totalW = px(Math.max(hipRightX, rightAnkleX, waistRightX));

  return {
    side,
    titleTh: isFront ? 'ชิ้นหน้ากางเกง (Front Trouser)' : 'ชิ้นหลังกางเกง (Back Trouser)',
    titleEn: isFront ? 'Front Trouser Block' : 'Back Trouser Block',
    foldLabelTh: isFront ? 'แนวพับกลางขา' : 'แนวพับกลางหลัง',
    foldLabelEn: 'CENTER CREASE · GRAIN',
    outlinePath,
    seamAllowancePath,
    dartPaths: isFront
      ? []
      : [
          `M ${f(px(centerX) - 1.1)} ${f(py(waistLeftY * 0.45))} L ${f(px(centerX))} ${f(py(hipY * 0.55))} L ${f(px(centerX) + 1.1)} ${f(py(waistLeftY * 0.45))}`,
        ],
    referenceLines: [
      {
        x1: px(hipLeftX),
        y1: py(hipY),
        x2: px(hipRightX),
        y2: py(hipY),
        labelTh: 'เส้นสะโพก',
        labelEn: 'HIP',
      },
      {
        x1: px(crotchTipX),
        y1: py(rise),
        x2: px(hipRightX),
        y2: py(rise),
        labelTh: 'เส้นเป้า',
        labelEn: 'CROTCH',
      },
      {
        x1: px(leftKneeX),
        y1: py(kneeY),
        x2: px(rightKneeX),
        y2: py(kneeY),
        labelTh: 'เส้นเข่า',
        labelEn: 'KNEE',
      },
    ],
    grainline: {
      x1: px(centerX),
      y1: py(hipY * 0.5),
      x2: px(centerX),
      y2: py(hemY - 7),
    },
    callouts: [
      {
        x1: px(crotchTipX),
        y1: py(rise),
        x2: px(hipRightX),
        y2: py(rise),
        valueCm: totalW,
        orientation: 'h',
        labelTh: 'กว้างสุด',
        labelEn: 'Seat Width',
        offset: -py(rise) - 6,
      },
      {
        x1: totalW,
        y1: py(0),
        x2: totalW,
        y2: py(hemY),
        valueCm: outseam,
        orientation: 'v',
        labelTh: 'ยาวข้าง',
        labelEn: 'Outseam',
        offset: 6.5,
      },
      {
        x1: px(leftAnkleX),
        y1: py(hemY),
        x2: px(rightAnkleX),
        y2: py(hemY),
        valueCm: rightAnkleX - leftAnkleX,
        orientation: 'h',
        labelTh: 'ปลายขา',
        labelEn: 'Hem',
        offset: 6.5,
      },
    ],
    widthCm: totalW + sa,
    heightCm: py(hemY) + sa,
  };
}

function buildSkirtBlock(
  side: PatternSide,
  cm: Record<MeasurementKey, number>,
  ease: CustomEaseValues
): PatternBlockGeometry {
  const isFront = side === 'front';
  const qHip = (cm.fullHip + ease.hip) / 4;
  const qWaist = (cm.waist + ease.waist) / 4;
  const hipDepth = clamp(cm.hipDepth, 15, 26);
  const length = clamp(cm.skirtLength, 32, 110);

  const waistDip = isFront ? 1.0 : 1.4;
  const dartIntake =
    ease.waist >= 9
      ? 0
      : clamp(Math.max(0, qHip - qWaist) * (isFront ? 0.36 : 0.56), 0, isFront ? 3.0 : 4.2);

  const waistX = Math.min(qHip, qWaist + dartIntake);
  const hemX = ease.hip >= 11 ? qHip + 2.5 : qHip;

  const outlinePath = [
    `M 0 ${f(waistDip)}`,
    // Smooth curved waistline
    `Q ${f(waistX * 0.55)} ${f(waistDip * 0.7)} ${f(waistX)} 0`,
    // Curved hip side seam
    `Q ${f(qHip + 0.4)} ${f(hipDepth * 0.55)} ${f(qHip)} ${f(hipDepth)}`,
    // Side seam down to hem
    `L ${f(hemX)} ${f(length)}`,
    // Hem line
    `L 0 ${f(length)}`,
    'Z',
  ].join(' ');

  const sa = SEAM_ALLOWANCE_CM;
  const seamAllowancePath = [
    `M ${f(isFront ? 0 : -sa)} ${f(waistDip - sa * 0.85)}`,
    `Q ${f(waistX * 0.55)} ${f(waistDip * 0.7 - sa * 0.85)} ${f(waistX + sa)} ${f(-sa * 0.85)}`,
    `Q ${f(qHip + 0.4 + sa)} ${f(hipDepth * 0.55)} ${f(qHip + sa)} ${f(hipDepth)}`,
    `L ${f(hemX + sa)} ${f(length + sa * 1.6)}`,
    `L ${f(isFront ? 0 : -sa)} ${f(length + sa * 1.6)}`,
    'Z',
  ].join(' ');

  const dartPaths: string[] = [];
  if (dartIntake >= 0.8) {
    const dartX = waistX * 0.46;
    const dartLen = hipDepth * (isFront ? 0.52 : 0.68);
    dartPaths.push(
      `M ${f(dartX - dartIntake / 2)} ${f(waistDip * 0.55)} L ${f(dartX)} ${f(dartLen)} L ${f(dartX + dartIntake / 2)} ${f(waistDip * 0.35)}`
    );
  }

  return {
    side,
    titleTh: isFront ? 'ชิ้นหน้ากระโปรง (Front Skirt)' : 'ชิ้นหลังกระโปรง (Back Skirt)',
    titleEn: isFront ? 'Front Skirt Block' : 'Back Skirt Block',
    foldLabelTh: isFront ? 'สันทบหน้า (CF)' : 'ซิปกลางหลัง (CB)',
    foldLabelEn: isFront ? 'CENTER FRONT · FOLD' : 'CENTER BACK · ZIPPER',
    outlinePath,
    seamAllowancePath,
    dartPaths,
    referenceLines: [
      {
        x1: 0,
        y1: hipDepth,
        x2: qHip,
        y2: hipDepth,
        labelTh: 'เส้นสะโพก',
        labelEn: 'HIP LINE',
      },
    ],
    grainline: {
      x1: Math.min(4.2, qHip * 0.2),
      y1: hipDepth * 0.65,
      x2: Math.min(4.2, qHip * 0.2),
      y2: length - 5,
    },
    callouts: [
      {
        x1: 0,
        y1: 0,
        x2: waistX,
        y2: 0,
        valueCm: qWaist,
        orientation: 'h',
        labelTh: '1/4 รอบเอว',
        labelEn: '1/4 Waist',
        offset: -5.5,
      },
      {
        x1: Math.max(qHip, hemX),
        y1: 0,
        x2: Math.max(qHip, hemX),
        y2: length,
        valueCm: length,
        orientation: 'v',
        labelTh: 'ความยาว',
        labelEn: 'Length',
        offset: 5.5,
      },
      {
        x1: 0,
        y1: length,
        x2: hemX,
        y2: length,
        valueCm: hemX,
        orientation: 'h',
        labelTh: '1/4 สะโพก',
        labelEn: '1/4 Hip',
        offset: 5.5,
      },
    ],
    widthCm: Math.max(qHip, hemX) + sa,
    heightCm: length + sa,
  };
}

export function generatePatternBlock(
  category: GarmentCategory,
  side: PatternSide,
  effectiveCm: Record<MeasurementKey, number>,
  easeCm: CustomEaseValues
): PatternBlockGeometry {
  if (category === 'trousers') {
    return buildTrouserBlock(side, effectiveCm, easeCm);
  }
  if (category === 'skirt') {
    return buildSkirtBlock(side, effectiveCm, easeCm);
  }
  return buildTopBlock(side, effectiveCm, easeCm);
}
