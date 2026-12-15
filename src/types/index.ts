export type GarmentCategory = 'top' | 'trousers' | 'skirt';

export type MeasurementUnit = 'cm' | 'inch';

export type AppLanguage = 'th' | 'en';

export type DateFormatMode = 'BE' | 'AD';

export type PatternSide = 'front' | 'back';

export type GuideZone =
  | 'neck'
  | 'shoulder'
  | 'chest'
  | 'waist'
  | 'upperHip'
  | 'hip'
  | 'length'
  | 'crotch'
  | 'leg'
  | 'hem';

export interface GarmentCategoryMeta {
  id: GarmentCategory;
  labelTh: string;
  labelEn: string;
  shortDescTh: string;
  stepCount: number;
}

export interface MeasurementStepScaffold {
  id: string;
  labelTh: string;
  labelEn: string;
  groupTh: string;
  instructionTh: string;
  guideZone: GuideZone;
  optional?: boolean;
}

export interface AnnotationSlot {
  id: string;
  labelTh: string;
  labelEn: string;
}

export type ProfileCategory = 'women' | 'men' | 'dress_form' | 'other';

export type LastMeasuredCategory = 'top' | 'pants' | 'skirt';

export type BodyView = 'front' | 'back';

export type MeasurementKey =
  | 'neck'
  | 'bust'
  | 'waist'
  | 'frontShoulder'
  | 'backShoulder'
  | 'shoulderSlope'
  | 'frontWaistLength'
  | 'backWaistLength'
  | 'armhole'
  | 'sleeveLength'
  | 'upperHip'
  | 'fullHip'
  | 'hipDepth'
  | 'crotchDepth'
  | 'thigh'
  | 'knee'
  | 'ankle'
  | 'outseam'
  | 'skirtLength';

export interface MeasurementDefinition {
  id: MeasurementKey;
  labelTh: string;
  labelEn: string;
  groupTh: string;
  groupEn: string;
  instructionTh: string;
  instructionEn: string;
  tipTh: string;
  tipEn: string;
  defaultView: BodyView;
  minWarnCm: number;
  maxWarnCm: number;
  optional?: boolean;
}

export type FitPreset = 'fitted' | 'regular' | 'oversized' | 'custom';

export type PatternViewMode = 'front' | 'back' | 'both';

export interface CustomEaseValues {
  bust: number;
  waist: number;
  hip: number;
}

export interface PatternSettings {
  category: LastMeasuredCategory;
  fitPreset: FitPreset;
  customEase: CustomEaseValues;
  showSeamAllowance: boolean;
  updatedAt?: Date | null;
}

export interface MeasurementProfile {
  id: string;
  ownerUid: string;
  name: string;
  category: ProfileCategory;
  note: string;
  hasMeasurements: boolean;
  measurements: Partial<Record<MeasurementKey, number>> & Record<string, number>;
  lastMeasuredCategory?: LastMeasuredCategory;
  patternSettings?: PatternSettings;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface ProfileFormInput {
  name: string;
  category: ProfileCategory;
  note: string;
}

export type ShareExpiryOption = '24h' | '7d' | '30d' | 'never';

export interface SharedPatternSnapshot {
  shareId: string;
  ownerUid?: string;
  profileId?: string;
  profileName: string;
  category: LastMeasuredCategory;
  fitPreset: FitPreset;
  measurements: Record<string, number>;
  customEase: CustomEaseValues;
  showSeamAllowance: boolean;
  expiresAt: Date | null;
  revoked: boolean;
  createdAt: Date | null;
}

export type FabricWidthPreset = '45' | '60' | 'custom';

export interface YardageSummary {
  fabricWidthCm: number;
  directional: boolean;
  meters: number;
  yards: number;
}

export type SubmissionStatus = 'pending' | 'approved' | 'revision_requested';

export interface CollaborationSubmission {
  submissionId: string;
  studentUid: string;
  studentLabel: string;
  courseTitle: string;
  profileId: string;
  profileName: string;
  category: LastMeasuredCategory;
  fitPreset: FitPreset;
  measurements: Record<string, number>;
  customEase: CustomEaseValues;
  showSeamAllowance: boolean;
  yardageSummary: YardageSummary;
  studentNote: string;
  status: SubmissionStatus;
  instructorUid: string | null;
  instructorName: string | null;
  instructorFeedback: string;
  reviewedAt: Date | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}
