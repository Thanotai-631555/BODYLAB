import type {
  AppLanguage,
  GarmentCategory,
  LastMeasuredCategory,
  MeasurementDefinition,
  MeasurementUnit,
} from '../types';

export const CM_PER_INCH = 2.54;
export const ABSOLUTE_MAX_CM = 500;

export function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function roundToTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

export function cmToInch(cm: number): number {
  return roundToOneDecimal(cm / CM_PER_INCH);
}

export function inchToCm(inch: number): number {
  return roundToOneDecimal(inch * CM_PER_INCH);
}

export function convertFromCm(cm: number, unit: MeasurementUnit): number {
  return unit === 'inch' ? cmToInch(cm) : roundToOneDecimal(cm);
}

export function convertToCm(value: number, unit: MeasurementUnit): number {
  return unit === 'inch' ? inchToCm(value) : roundToOneDecimal(value);
}

export function formatInputFromCm(cm: number | undefined, unit: MeasurementUnit): string {
  if (typeof cm !== 'number' || !Number.isFinite(cm) || cm <= 0) return '';
  const converted = convertFromCm(cm, unit);
  return String(converted);
}

export function toLastMeasuredCategory(cat: GarmentCategory): LastMeasuredCategory {
  return cat === 'trousers' ? 'pants' : cat;
}

export function fromLastMeasuredCategory(cat: LastMeasuredCategory | undefined): GarmentCategory {
  if (cat === 'pants') return 'trousers';
  if (cat === 'skirt') return 'skirt';
  return 'top';
}

export interface MeasurementValidationResult {
  isEmpty: boolean;
  isValid: boolean;
  valueCm: number | null;
  convertedPreview: string | null;
  error: string | null;
  warning: string | null;
}

export function parseAndValidateMeasurement(
  rawInput: string,
  unit: MeasurementUnit,
  def: MeasurementDefinition,
  allMeasurementsCm: Record<string, number>,
  language: AppLanguage
): MeasurementValidationResult {
  const trimmed = rawInput.trim();
  if (trimmed === '') {
    return {
      isEmpty: true,
      isValid: true,
      valueCm: null,
      convertedPreview: null,
      error: null,
      warning: null,
    };
  }

  // Strictly match decimal numeric syntax (allow leading minus so user sees explicit negative error)
  const numericPattern = /^-?\d+(\.\d*)?$/;
  if (!numericPattern.test(trimmed)) {
    return {
      isEmpty: false,
      isValid: false,
      valueCm: null,
      convertedPreview: null,
      error:
        language === 'en'
          ? 'Please enter a valid number (digits and decimal point only).'
          : 'กรุณากรอกเป็นตัวเลขที่ถูกต้องเท่านั้น',
      warning: null,
    };
  }

  // Mid-keystroke trailing decimal (e.g. "86.") — keep quiet without red error flash
  if (trimmed.endsWith('.')) {
    return {
      isEmpty: false,
      isValid: true,
      valueCm: null,
      convertedPreview: null,
      error: null,
      warning: null,
    };
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || Number.isNaN(parsed)) {
    return {
      isEmpty: false,
      isValid: false,
      valueCm: null,
      convertedPreview: null,
      error:
        language === 'en'
          ? 'Invalid numeric value.'
          : 'ค่าตัวเลขไม่ถูกต้อง',
      warning: null,
    };
  }

  if (parsed < 0) {
    return {
      isEmpty: false,
      isValid: false,
      valueCm: null,
      convertedPreview: null,
      error:
        language === 'en'
          ? 'Measurement cannot be negative.'
          : 'ค่าที่วัดได้ต้องไม่ติดลบ',
      warning: null,
    };
  }

  if (parsed === 0) {
    return {
      isEmpty: false,
      isValid: false,
      valueCm: null,
      convertedPreview: null,
      error:
        language === 'en'
          ? 'Measurement must be greater than 0.'
          : 'ค่าที่วัดได้ต้องมากกว่า 0',
      warning: null,
    };
  }

  const valueCm = convertToCm(parsed, unit);
  if (valueCm > ABSOLUTE_MAX_CM) {
    return {
      isEmpty: false,
      isValid: false,
      valueCm: null,
      convertedPreview: null,
      error:
        language === 'en'
          ? `Value exceeds maximum allowed limit (${ABSOLUTE_MAX_CM} cm).`
          : `ค่าที่กรอกสูงเกินขีดจำกัดที่รองรับ (${ABSOLUTE_MAX_CM} cm)`,
      warning: null,
    };
  }

  const convertedPreview =
    unit === 'inch'
      ? `= ${valueCm.toFixed(1)} cm`
      : `= ${cmToInch(valueCm).toFixed(1)} inch`;

  // Soft anatomical range & proportion warnings (non-blocking for edge-case tailoring)
  const warnings: string[] = [];
  if (valueCm < def.minWarnCm || valueCm > def.maxWarnCm) {
    const minDisplay = convertFromCm(def.minWarnCm, unit);
    const maxDisplay = convertFromCm(def.maxWarnCm, unit);
    warnings.push(
      language === 'en'
        ? `Outside typical range (${minDisplay}–${maxDisplay} ${unit}). You can still save if intentional.`
        : `ค่านี้อยู่นอกช่วงสรีระทั่วไป (${minDisplay}–${maxDisplay} ${unit}) แต่ยังสามารถบันทึกได้หากตั้งใจ`
    );
  }

  const waistCm = def.id === 'waist' ? valueCm : allMeasurementsCm.waist;
  const fullHipCm = def.id === 'fullHip' ? valueCm : allMeasurementsCm.fullHip;
  const upperHipCm = def.id === 'upperHip' ? valueCm : allMeasurementsCm.upperHip;
  const bustCm = def.id === 'bust' ? valueCm : allMeasurementsCm.bust;

  if (
    (def.id === 'fullHip' || def.id === 'waist') &&
    typeof waistCm === 'number' &&
    typeof fullHipCm === 'number' &&
    fullHipCm < waistCm
  ) {
    warnings.push(
      language === 'en'
        ? 'Full Hip is smaller than Waist — please double-check both landmarks.'
        : 'รอบสะโพกล่างน้อยกว่ารอบเอว กรุณาตรวจสอบค่าทั้งสองตำแหน่งอีกครั้ง'
    );
  } else if (
    (def.id === 'upperHip' || def.id === 'waist') &&
    typeof waistCm === 'number' &&
    typeof upperHipCm === 'number' &&
    upperHipCm < waistCm
  ) {
    warnings.push(
      language === 'en'
        ? 'Upper Hip is smaller than Waist — please double-check.'
        : 'รอบสะโพกเล็กน้อยกว่ารอบเอว กรุณาตรวจสอบอีกครั้ง'
    );
  }

  if (
    (def.id === 'bust' || def.id === 'waist') &&
    typeof waistCm === 'number' &&
    typeof bustCm === 'number' &&
    bustCm < waistCm * 0.85
  ) {
    warnings.push(
      language === 'en'
        ? 'Bust is notably smaller than Waist — verify if this is intended.'
        : 'รอบอกน้อยกว่ารอบเอวค่อนข้างมาก กรุณาตรวจสอบว่าเป็นค่าที่ตั้งใจ'
    );
  }

  return {
    isEmpty: false,
    isValid: true,
    valueCm,
    convertedPreview,
    error: null,
    warning: warnings.length > 0 ? warnings[0] : null,
  };
}
