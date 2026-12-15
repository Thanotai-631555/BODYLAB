import type {
  AppLanguage,
  CustomEaseValues,
  FitPreset,
  GarmentCategory,
  MeasurementKey,
  MeasurementUnit,
} from '../types';
import { cmToInch, roundToOneDecimal } from './measurementUtils';

/**
 * Standard Size M fallback mannequin dimensions (canonical cm).
 * Used gracefully when a profile has incomplete measurements or in Guest Mode.
 */
export const FALLBACK_SIZE_M_CM: Record<MeasurementKey, number> = {
  neck: 36.0,
  bust: 88.0,
  waist: 70.0,
  frontShoulder: 35.0,
  backShoulder: 36.5,
  shoulderSlope: 12.5,
  frontWaistLength: 41.5,
  backWaistLength: 40.0,
  armhole: 42.0,
  sleeveLength: 56.0,
  upperHip: 86.0,
  fullHip: 94.0,
  hipDepth: 20.0,
  crotchDepth: 26.5,
  thigh: 55.0,
  knee: 38.0,
  ankle: 32.0,
  outseam: 99.0,
  skirtLength: 58.0,
};

export interface FitPresetMeta {
  id: Exclude<FitPreset, 'custom'>;
  labelTh: string;
  labelEn: string;
  descTh: string;
  descEn: string;
  easeCm: CustomEaseValues;
}

export const FIT_PRESETS: FitPresetMeta[] = [
  {
    id: 'fitted',
    labelTh: 'พอดีตัว',
    labelEn: 'Fitted',
    descTh: 'เข้ารูป กระชับตามสัดส่วน',
    descEn: 'Tailored minimal wearing ease',
    easeCm: { bust: 4.0, waist: 2.0, hip: 3.0 },
  },
  {
    id: 'regular',
    labelTh: 'หลวมสบาย',
    labelEn: 'Regular',
    descTh: 'สวมใส่ได้ทุกวัน เคลื่อนไหวคล่องตัว',
    descEn: 'Classic everyday silhouette',
    easeCm: { bust: 8.0, waist: 4.0, hip: 6.0 },
  },
  {
    id: 'oversized',
    labelTh: 'โอเวอร์ไซส์',
    labelEn: 'Oversized',
    descTh: 'ทรงหลวมร่วมสมัย โปร่งสบาย',
    descEn: 'Relaxed loose contemporary fit',
    easeCm: { bust: 16.0, waist: 10.0, hip: 12.0 },
  },
];

export const DEFAULT_CUSTOM_EASE_CM: CustomEaseValues = {
  bust: 8.0,
  waist: 4.0,
  hip: 6.0,
};

export const REQUIRED_KEYS_BY_CATEGORY: Record<GarmentCategory, MeasurementKey[]> = {
  top: ['neck', 'bust', 'waist', 'frontShoulder', 'backShoulder', 'shoulderSlope', 'frontWaistLength', 'backWaistLength'],
  trousers: ['waist', 'fullHip', 'crotchDepth', 'thigh', 'knee', 'ankle', 'outseam'],
  skirt: ['waist', 'fullHip', 'hipDepth', 'skirtLength'],
};

export const MEASUREMENT_KEY_LABELS: Record<MeasurementKey, { th: string; en: string }> = {
  neck: { th: 'รอบคอ', en: 'Neck' },
  bust: { th: 'รอบอก', en: 'Bust' },
  waist: { th: 'รอบเอว', en: 'Waist' },
  frontShoulder: { th: 'บ่าหน้า', en: 'Front Shoulder' },
  backShoulder: { th: 'บ่าหลัง', en: 'Back Shoulder' },
  shoulderSlope: { th: 'ไหล่ลาด', en: 'Shoulder Slope' },
  frontWaistLength: { th: 'ยาวหน้า', en: 'Front Waist Length' },
  backWaistLength: { th: 'ยาวหลัง', en: 'Back Waist Length' },
  armhole: { th: 'รอบวงแขน', en: 'Armhole' },
  sleeveLength: { th: 'ความยาวแขน', en: 'Sleeve Length' },
  upperHip: { th: 'รอบสะโพกเล็ก', en: 'Upper Hip' },
  fullHip: { th: 'รอบสะโพกล่าง', en: 'Full Hip' },
  hipDepth: { th: 'ความยาวสะโพก', en: 'Hip Depth' },
  crotchDepth: { th: 'ความยาวเป้า', en: 'Crotch Depth' },
  thigh: { th: 'รอบต้นขา', en: 'Thigh' },
  knee: { th: 'รอบเข่า', en: 'Knee' },
  ankle: { th: 'รอบปลายขา', en: 'Ankle' },
  outseam: { th: 'ความยาวกางเกง', en: 'Outseam' },
  skirtLength: { th: 'ความยาวกระโปรง', en: 'Skirt Length' },
};

export function getEaseForPreset(
  preset: FitPreset,
  customEase: CustomEaseValues
): CustomEaseValues {
  if (preset === 'custom') {
    return customEase;
  }
  const found = FIT_PRESETS.find((p) => p.id === preset);
  return found ? { ...found.easeCm } : { ...DEFAULT_CUSTOM_EASE_CM };
}

export function resolveEffectiveMeasurements(
  profileMeasurements: Record<string, number> | null | undefined,
  category: GarmentCategory
): {
  effectiveCm: Record<MeasurementKey, number>;
  missingKeys: MeasurementKey[];
  fallbackKeys: MeasurementKey[];
  usingFallback: boolean;
} {
  const source = profileMeasurements ?? {};
  const effectiveCm = { ...FALLBACK_SIZE_M_CM };
  const fallbackKeys: MeasurementKey[] = [];

  for (const key of Object.keys(FALLBACK_SIZE_M_CM) as MeasurementKey[]) {
    const val = source[key];
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      effectiveCm[key] = val;
    } else {
      fallbackKeys.push(key);
    }
  }

  const required = REQUIRED_KEYS_BY_CATEGORY[category];
  const missingKeys = required.filter((k) => {
    const val = source[k];
    return typeof val !== 'number' || !Number.isFinite(val) || val <= 0;
  });

  return {
    effectiveCm,
    missingKeys,
    fallbackKeys,
    usingFallback: missingKeys.length > 0,
  };
}

export interface EaseBreakdownRow {
  key: MeasurementKey;
  label: string;
  bodyCm: number;
  easeCm: number;
  finalCm: number;
  isFallback: boolean;
}

export function computeEaseBreakdown(
  effectiveCm: Record<MeasurementKey, number>,
  fallbackKeys: MeasurementKey[],
  category: GarmentCategory,
  easeCm: CustomEaseValues,
  language: AppLanguage
): EaseBreakdownRow[] {
  const missingSet = new Set(fallbackKeys);
  const labelFor = (k: MeasurementKey) =>
    language === 'en' ? MEASUREMENT_KEY_LABELS[k].en : MEASUREMENT_KEY_LABELS[k].th;

  if (category === 'top') {
    return [
      {
        key: 'bust',
        label: labelFor('bust'),
        bodyCm: effectiveCm.bust,
        easeCm: easeCm.bust,
        finalCm: roundToOneDecimal(effectiveCm.bust + easeCm.bust),
        isFallback: missingSet.has('bust'),
      },
      {
        key: 'waist',
        label: labelFor('waist'),
        bodyCm: effectiveCm.waist,
        easeCm: easeCm.waist,
        finalCm: roundToOneDecimal(effectiveCm.waist + easeCm.waist),
        isFallback: missingSet.has('waist'),
      },
      {
        key: 'fullHip',
        label: labelFor('fullHip'),
        bodyCm: effectiveCm.fullHip,
        easeCm: easeCm.hip,
        finalCm: roundToOneDecimal(effectiveCm.fullHip + easeCm.hip),
        isFallback: missingSet.has('fullHip'),
      },
      {
        key: 'frontShoulder',
        label: labelFor('frontShoulder'),
        bodyCm: effectiveCm.frontShoulder,
        easeCm: roundToOneDecimal(easeCm.bust >= 14 ? 2.0 : 0.5),
        finalCm: roundToOneDecimal(effectiveCm.frontShoulder + (easeCm.bust >= 14 ? 2.0 : 0.5)),
        isFallback: missingSet.has('frontShoulder'),
      },
      {
        key: 'frontWaistLength',
        label: labelFor('frontWaistLength'),
        bodyCm: effectiveCm.frontWaistLength,
        easeCm: 0,
        finalCm: effectiveCm.frontWaistLength,
        isFallback: missingSet.has('frontWaistLength'),
      },
    ];
  }

  if (category === 'trousers') {
    const thighEase = roundToOneDecimal(Math.max(4, easeCm.hip * 0.85));
    const kneeEase = roundToOneDecimal(Math.max(3, easeCm.hip * 0.7));
    const ankleEase = roundToOneDecimal(Math.max(2, easeCm.hip * 0.6));
    return [
      {
        key: 'waist',
        label: labelFor('waist'),
        bodyCm: effectiveCm.waist,
        easeCm: easeCm.waist,
        finalCm: roundToOneDecimal(effectiveCm.waist + easeCm.waist),
        isFallback: missingSet.has('waist'),
      },
      {
        key: 'fullHip',
        label: labelFor('fullHip'),
        bodyCm: effectiveCm.fullHip,
        easeCm: easeCm.hip,
        finalCm: roundToOneDecimal(effectiveCm.fullHip + easeCm.hip),
        isFallback: missingSet.has('fullHip'),
      },
      {
        key: 'crotchDepth',
        label: labelFor('crotchDepth'),
        bodyCm: effectiveCm.crotchDepth,
        easeCm: roundToOneDecimal(easeCm.hip >= 10 ? 2.5 : 1.0),
        finalCm: roundToOneDecimal(effectiveCm.crotchDepth + (easeCm.hip >= 10 ? 2.5 : 1.0)),
        isFallback: missingSet.has('crotchDepth'),
      },
      {
        key: 'thigh',
        label: labelFor('thigh'),
        bodyCm: effectiveCm.thigh,
        easeCm: thighEase,
        finalCm: roundToOneDecimal(effectiveCm.thigh + thighEase),
        isFallback: missingSet.has('thigh'),
      },
      {
        key: 'knee',
        label: labelFor('knee'),
        bodyCm: effectiveCm.knee,
        easeCm: kneeEase,
        finalCm: roundToOneDecimal(effectiveCm.knee + kneeEase),
        isFallback: missingSet.has('knee'),
      },
      {
        key: 'ankle',
        label: labelFor('ankle'),
        bodyCm: effectiveCm.ankle,
        easeCm: ankleEase,
        finalCm: roundToOneDecimal(effectiveCm.ankle + ankleEase),
        isFallback: missingSet.has('ankle'),
      },
      {
        key: 'outseam',
        label: labelFor('outseam'),
        bodyCm: effectiveCm.outseam,
        easeCm: 0,
        finalCm: effectiveCm.outseam,
        isFallback: missingSet.has('outseam'),
      },
    ];
  }

  // Skirt
  return [
    {
      key: 'waist',
      label: labelFor('waist'),
      bodyCm: effectiveCm.waist,
      easeCm: easeCm.waist,
      finalCm: roundToOneDecimal(effectiveCm.waist + easeCm.waist),
      isFallback: missingSet.has('waist'),
    },
    {
      key: 'fullHip',
      label: labelFor('fullHip'),
      bodyCm: effectiveCm.fullHip,
      easeCm: easeCm.hip,
      finalCm: roundToOneDecimal(effectiveCm.fullHip + easeCm.hip),
      isFallback: missingSet.has('fullHip'),
    },
    {
      key: 'hipDepth',
      label: labelFor('hipDepth'),
      bodyCm: effectiveCm.hipDepth,
      easeCm: 0,
      finalCm: effectiveCm.hipDepth,
      isFallback: missingSet.has('hipDepth'),
    },
    {
      key: 'skirtLength',
      label: labelFor('skirtLength'),
      bodyCm: effectiveCm.skirtLength,
      easeCm: 0,
      finalCm: effectiveCm.skirtLength,
      isFallback: missingSet.has('skirtLength'),
    },
  ];
}

export function formatValueForUnit(cm: number, unit: MeasurementUnit): string {
  const num = unit === 'inch' ? cmToInch(cm) : roundToOneDecimal(cm);
  return num.toFixed(1);
}

export function formatWithUnit(cm: number, unit: MeasurementUnit): string {
  return `${formatValueForUnit(cm, unit)} ${unit}`;
}

export function formatEaseSigned(cm: number, unit: MeasurementUnit): string {
  if (cm === 0) return `0.0 ${unit}`;
  return `+${formatValueForUnit(cm, unit)} ${unit}`;
}
