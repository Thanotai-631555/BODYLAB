import type { CustomEaseValues, GarmentCategory, MeasurementKey } from '../types';
import { SEAM_ALLOWANCE_CM } from './patternGeometry';

export const SELVAGE_CM_EACH_SIDE = 2;
export const WASTAGE_SHRINKAGE_BUFFER = 0.1; // +10%
export const DIRECTIONAL_NAP_BUFFER = 0.15; // +15%
export const METERS_TO_YARDS = 1.09361;

export const FABRIC_WIDTH_PRESETS = {
  '45': 115,
  '60': 150,
} as const;

export interface FabricLayoutPiece {
  id: string;
  labelTh: string;
  labelEn: string;
  xCm: number;
  yCm: number;
  wCm: number;
  hCm: number;
  kind: 'front' | 'back' | 'sleeve';
}

export interface FabricYardageResult {
  fabricWidthCm: number;
  usableWidthCm: number;
  directional: boolean;
  layoutRows: number;
  baseLengthCm: number;
  wastageBufferCm: number;
  directionalBufferCm: number;
  rawTotalCm: number;
  metersExact: number;
  metersCut: number; // rounded up to nearest 0.1 m
  metersStoreCut: number; // rounded up to nearest 0.25 m
  yardsCut: number;
  layoutPieces: FabricLayoutPiece[];
  layoutTotalLengthCm: number;
  noteTh: string;
  noteEn: string;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function ceilToStep(value: number, step: number): number {
  return Math.ceil((value - 1e-9) / step) * step;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export interface CalculateFabricOptions {
  category: GarmentCategory;
  effectiveCm: Record<MeasurementKey, number>;
  easeCm: CustomEaseValues;
  fabricWidthCm: number;
  directional: boolean;
  includeSleeves?: boolean;
}

export function calculateFabricYardage({
  category,
  effectiveCm,
  easeCm,
  fabricWidthCm,
  directional,
  includeSleeves = true,
}: CalculateFabricOptions): FabricYardageResult {
  const safeWidthCm = clamp(Number.isFinite(fabricWidthCm) ? fabricWidthCm : 115, 60, 240);
  const usableWidthCm = Math.max(40, safeWidthCm - SELVAGE_CM_EACH_SIDE * 2);
  const saPair = SEAM_ALLOWANCE_CM * 2;
  const gapCm = 2;

  const pieces: FabricLayoutPiece[] = [];
  let baseLengthCm = 0;
  let layoutRows = 1;
  let noteTh = '';
  let noteEn = '';

  if (category === 'top') {
    const bodyLen =
      Math.max(effectiveCm.frontWaistLength, effectiveCm.backWaistLength) +
      clamp(effectiveCm.hipDepth * 0.72, 12, 18) +
      saPair +
      2.5; // hem turn-up

    const frontW =
      Math.max((effectiveCm.bust + easeCm.bust) / 2, (effectiveCm.fullHip + easeCm.hip) / 2) +
      saPair;
    const backW = frontW;
    const sideBySideW = frontW + backW + gapCm;

    if (usableWidthCm >= sideBySideW) {
      layoutRows = 1;
      baseLengthCm = bodyLen;
      pieces.push(
        {
          id: 'front',
          labelTh: 'ชิ้นหน้า (F)',
          labelEn: 'Front (F)',
          xCm: SELVAGE_CM_EACH_SIDE,
          yCm: 0,
          wCm: frontW,
          hCm: bodyLen,
          kind: 'front',
        },
        {
          id: 'back',
          labelTh: 'ชิ้นหลัง (B)',
          labelEn: 'Back (B)',
          xCm: SELVAGE_CM_EACH_SIDE + frontW + gapCm,
          yCm: 0,
          wCm: backW,
          hCm: bodyLen,
          kind: 'back',
        }
      );
      noteTh = 'วางชิ้นหน้าและชิ้นหลังคู่กันได้ใน 1 ความยาวตัวเสื้อ';
      noteEn = 'Front and back panels fit side-by-side in 1 bodice length.';
    } else {
      layoutRows = 2;
      baseLengthCm = bodyLen * 2 + gapCm;
      pieces.push(
        {
          id: 'front',
          labelTh: 'ชิ้นหน้า (F)',
          labelEn: 'Front (F)',
          xCm: SELVAGE_CM_EACH_SIDE,
          yCm: 0,
          wCm: Math.min(frontW, usableWidthCm),
          hCm: bodyLen,
          kind: 'front',
        },
        {
          id: 'back',
          labelTh: 'ชิ้นหลัง (B)',
          labelEn: 'Back (B)',
          xCm: SELVAGE_CM_EACH_SIDE,
          yCm: bodyLen + gapCm,
          wCm: Math.min(backW, usableWidthCm),
          hCm: bodyLen,
          kind: 'back',
        }
      );
      noteTh = 'หน้าผ้าแคบกว่า 2 ชิ้นคู่กัน ต้องวางซ้อนเป็น 2 ช่วงความยาว';
      noteEn = 'Width requires stacking front and back panels into 2 lengths.';
    }

    if (includeSleeves && effectiveCm.sleeveLength > 0) {
      const sleeveLen = clamp(effectiveCm.sleeveLength, 14, 75) + saPair + 2.5;
      const sleeveW = Math.max(24, effectiveCm.armhole * 0.85 + 3);
      const pairSleeveW = sleeveW * 2 + gapCm;
      const startY = baseLengthCm + gapCm;

      if (usableWidthCm >= pairSleeveW) {
        pieces.push(
          {
            id: 'sleeve-l',
            labelTh: 'แขนซ้าย',
            labelEn: 'Sleeve L',
            xCm: SELVAGE_CM_EACH_SIDE,
            yCm: startY,
            wCm: sleeveW,
            hCm: sleeveLen,
            kind: 'sleeve',
          },
          {
            id: 'sleeve-r',
            labelTh: 'แขนขวา',
            labelEn: 'Sleeve R',
            xCm: SELVAGE_CM_EACH_SIDE + sleeveW + gapCm,
            yCm: startY,
            wCm: sleeveW,
            hCm: sleeveLen,
            kind: 'sleeve',
          }
        );
        baseLengthCm = startY + sleeveLen;
        noteTh += ' + แขนเสื้อวางคู่';
        noteEn += ' + Sleeves paired.';
      } else {
        pieces.push(
          {
            id: 'sleeve-l',
            labelTh: 'แขนซ้าย',
            labelEn: 'Sleeve L',
            xCm: SELVAGE_CM_EACH_SIDE,
            yCm: startY,
            wCm: Math.min(sleeveW, usableWidthCm),
            hCm: sleeveLen,
            kind: 'sleeve',
          },
          {
            id: 'sleeve-r',
            labelTh: 'แขนขวา',
            labelEn: 'Sleeve R',
            xCm: SELVAGE_CM_EACH_SIDE,
            yCm: startY + sleeveLen + gapCm,
            wCm: Math.min(sleeveW, usableWidthCm),
            hCm: sleeveLen,
            kind: 'sleeve',
          }
        );
        baseLengthCm = startY + sleeveLen * 2 + gapCm;
        noteTh += ' + แขนเสื้อวางเรียง';
        noteEn += ' + Sleeves stacked.';
      }
    }
  } else if (category === 'trousers') {
    const outseamLen = clamp(effectiveCm.outseam, 55, 130) + saPair + 4; // hem + waistband
    const hipWithEase = effectiveCm.fullHip + easeCm.hip;
    const singleSideWidth = hipWithEase + 14; // includes front/back crotch extensions & SA

    if (usableWidthCm >= singleSideWidth) {
      layoutRows = 1;
      baseLengthCm = outseamLen;
      const halfBlockW = (hipWithEase + 12) / 2;
      pieces.push(
        {
          id: 'front',
          labelTh: 'ชิ้นหน้า (×2)',
          labelEn: 'Front (×2)',
          xCm: SELVAGE_CM_EACH_SIDE,
          yCm: 0,
          wCm: halfBlockW,
          hCm: outseamLen,
          kind: 'front',
        },
        {
          id: 'back',
          labelTh: 'ชิ้นหลัง (×2)',
          labelEn: 'Back (×2)',
          xCm: SELVAGE_CM_EACH_SIDE + halfBlockW + gapCm,
          yCm: 0,
          wCm: halfBlockW,
          hCm: outseamLen,
          kind: 'back',
        }
      );
      noteTh = 'วางคู่ขาหน้า–หลังพร้อมกันได้ ใช้ 1 เท่าของความยาวกางเกง (×1)';
      noteEn = 'Front and back leg panels fit side-by-side (1 × outseam).';
    } else {
      layoutRows = 2;
      baseLengthCm = outseamLen * 2 + gapCm;
      const legPairW = Math.min(usableWidthCm, Math.max(46, hipWithEase * 0.72));
      pieces.push(
        {
          id: 'front',
          labelTh: 'ชิ้นหน้า (×2)',
          labelEn: 'Front (×2)',
          xCm: SELVAGE_CM_EACH_SIDE,
          yCm: 0,
          wCm: legPairW,
          hCm: outseamLen,
          kind: 'front',
        },
        {
          id: 'back',
          labelTh: 'ชิ้นหลัง (×2)',
          labelEn: 'Back (×2)',
          xCm: SELVAGE_CM_EACH_SIDE,
          yCm: outseamLen + gapCm,
          wCm: legPairW,
          hCm: outseamLen,
          kind: 'back',
        }
      );
      noteTh = 'รอบสะโพกรวมเผื่อหลวมเกินหน้าผ้า ต้องวาง 2 เท่าของความยาวกางเกง (×2)';
      noteEn = 'Hip + ease exceeds usable width; requires 2 × outseam.';
    }
  } else {
    // Skirt
    const skirtLen = clamp(effectiveCm.skirtLength, 32, 115) + saPair + 4; // hem + waist facing
    const flare = easeCm.hip >= 11 ? 10 : 0;
    const panelW = (effectiveCm.fullHip + easeCm.hip + flare) / 2 + saPair;
    const sideBySideW = panelW * 2 + gapCm;

    if (usableWidthCm >= sideBySideW) {
      layoutRows = 1;
      baseLengthCm = skirtLen;
      pieces.push(
        {
          id: 'front',
          labelTh: 'ชิ้นหน้า (F)',
          labelEn: 'Front (F)',
          xCm: SELVAGE_CM_EACH_SIDE,
          yCm: 0,
          wCm: panelW,
          hCm: skirtLen,
          kind: 'front',
        },
        {
          id: 'back',
          labelTh: 'ชิ้นหลัง (B)',
          labelEn: 'Back (B)',
          xCm: SELVAGE_CM_EACH_SIDE + panelW + gapCm,
          yCm: 0,
          wCm: panelW,
          hCm: skirtLen,
          kind: 'back',
        }
      );
      noteTh = 'วางชิ้นหน้าและชิ้นหลังคู่กันได้ใน 1 เท่าของความยาวกระโปรง (×1)';
      noteEn = 'Front and back skirt panels fit side-by-side (1 × skirt length).';
    } else {
      layoutRows = 2;
      baseLengthCm = skirtLen * 2 + gapCm;
      pieces.push(
        {
          id: 'front',
          labelTh: 'ชิ้นหน้า (F)',
          labelEn: 'Front (F)',
          xCm: SELVAGE_CM_EACH_SIDE,
          yCm: 0,
          wCm: Math.min(panelW, usableWidthCm),
          hCm: skirtLen,
          kind: 'front',
        },
        {
          id: 'back',
          labelTh: 'ชิ้นหลัง (B)',
          labelEn: 'Back (B)',
          xCm: SELVAGE_CM_EACH_SIDE,
          yCm: skirtLen + gapCm,
          wCm: Math.min(panelW, usableWidthCm),
          hCm: skirtLen,
          kind: 'back',
        }
      );
      noteTh = 'ความกว้างชายกระโปรงเกินหน้าผ้า ต้องวาง 2 เท่าของความยาว (×2)';
      noteEn = 'Hem width exceeds usable cloth; requires 2 × skirt length.';
    }
  }

  const wastageBufferCm = baseLengthCm * WASTAGE_SHRINKAGE_BUFFER;
  const directionalBufferCm = directional ? baseLengthCm * DIRECTIONAL_NAP_BUFFER : 0;
  const rawTotalCm = baseLengthCm + wastageBufferCm + directionalBufferCm;

  const metersExact = rawTotalCm / 100;
  const metersCut = round1(ceilToStep(metersExact, 0.1));
  const metersStoreCut = round2(ceilToStep(metersExact, 0.25));
  const yardsCut = round2(metersCut * METERS_TO_YARDS);

  return {
    fabricWidthCm: round1(safeWidthCm),
    usableWidthCm: round1(usableWidthCm),
    directional,
    layoutRows,
    baseLengthCm: round1(baseLengthCm),
    wastageBufferCm: round1(wastageBufferCm),
    directionalBufferCm: round1(directionalBufferCm),
    rawTotalCm: round1(rawTotalCm),
    metersExact: round2(metersExact),
    metersCut,
    metersStoreCut,
    yardsCut,
    layoutPieces: pieces,
    layoutTotalLengthCm: round1(Math.max(baseLengthCm, 10)),
    noteTh,
    noteEn,
  };
}
