import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  CollaborationSubmission,
  CustomEaseValues,
  FitPreset,
  LastMeasuredCategory,
  SubmissionStatus,
  YardageSummary,
} from '../types';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const VALID_CATS = new Set<LastMeasuredCategory>(['top', 'pants', 'skirt']);
const VALID_FITS = new Set<FitPreset>(['fitted', 'regular', 'oversized', 'custom']);
const VALID_STATUSES = new Set<SubmissionStatus>(['pending', 'approved', 'revision_requested']);
const MAX_MEASUREMENTS_KEYS = 40;
const LIST_LIMIT = 50;

function generateSubmissionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function toDateOrNull(val: unknown): Date | null {
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return null;
}

function sanitizeMeasurementsMap(raw: Record<string, number>): Record<string, number> {
  const clean: Record<string, number> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (count >= MAX_MEASUREMENTS_KEYS) break;
    if (VALID_ID_REGEX.test(k) && typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 500) {
      clean[k] = Math.round(v * 10) / 10;
      count += 1;
    }
  }
  return clean;
}

function clampEase(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.min(60, Math.max(0, Math.round(val * 10) / 10));
}

function sanitizeYardage(raw: YardageSummary): YardageSummary {
  const fabricWidthCm = Math.min(300, Math.max(50, Math.round(Number(raw.fabricWidthCm) || 115)));
  const meters = Math.min(50, Math.max(0.1, Math.round((Number(raw.meters) || 0.1) * 100) / 100));
  const yards = Math.min(60, Math.max(0.1, Math.round((Number(raw.yards) || 0.1) * 100) / 100));
  return {
    fabricWidthCm,
    directional: Boolean(raw.directional),
    meters,
    yards,
  };
}

function parseSubmissionDoc(
  id: string,
  data: Record<string, unknown>
): CollaborationSubmission | null {
  const category = data.category as LastMeasuredCategory;
  const fitPreset = data.fitPreset as FitPreset;
  const status = data.status as SubmissionStatus;
  const ce = data.customEase as Record<string, unknown> | undefined;
  const ys = data.yardageSummary as Record<string, unknown> | undefined;

  if (
    typeof data.studentUid !== 'string' ||
    typeof data.studentLabel !== 'string' ||
    typeof data.courseTitle !== 'string' ||
    typeof data.profileId !== 'string' ||
    typeof data.profileName !== 'string' ||
    !VALID_CATS.has(category) ||
    !VALID_FITS.has(fitPreset) ||
    !VALID_STATUSES.has(status) ||
    !ce ||
    typeof ce.bust !== 'number' ||
    typeof ce.waist !== 'number' ||
    typeof ce.hip !== 'number' ||
    !ys ||
    typeof ys.fabricWidthCm !== 'number' ||
    typeof ys.meters !== 'number' ||
    typeof ys.yards !== 'number'
  ) {
    return null;
  }

  return {
    submissionId: typeof data.submissionId === 'string' ? data.submissionId : id,
    studentUid: data.studentUid,
    studentLabel: data.studentLabel,
    courseTitle: data.courseTitle,
    profileId: data.profileId,
    profileName: data.profileName,
    category,
    fitPreset,
    measurements: sanitizeMeasurementsMap(
      typeof data.measurements === 'object' && data.measurements !== null
        ? (data.measurements as Record<string, number>)
        : {}
    ),
    customEase: {
      bust: clampEase(ce.bust),
      waist: clampEase(ce.waist),
      hip: clampEase(ce.hip),
    },
    showSeamAllowance: Boolean(data.showSeamAllowance),
    yardageSummary: sanitizeYardage({
      fabricWidthCm: ys.fabricWidthCm,
      directional: Boolean(ys.directional),
      meters: ys.meters,
      yards: ys.yards,
    }),
    studentNote: typeof data.studentNote === 'string' ? data.studentNote : '',
    status,
    instructorUid: typeof data.instructorUid === 'string' ? data.instructorUid : null,
    instructorName: typeof data.instructorName === 'string' ? data.instructorName : null,
    instructorFeedback: typeof data.instructorFeedback === 'string' ? data.instructorFeedback : '',
    reviewedAt: toDateOrNull(data.reviewedAt),
    createdAt: toDateOrNull(data.createdAt),
    updatedAt: toDateOrNull(data.updatedAt),
  };
}

export function buildReviewUrl(submissionId: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/review/${encodeURIComponent(submissionId)}`;
}

export function extractSubmissionIdFromInput(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Match full URL like https://.../review/{submissionId}
  const match = trimmed.match(/\/review\/([a-zA-Z0-9_-]{16,128})(?:[/?#]|$)/);
  if (match?.[1]) {
    return match[1];
  }

  // Or plain submission ID
  if (trimmed.length >= 16 && trimmed.length <= 128 && VALID_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export interface CreateSubmissionInput {
  studentUid: string;
  studentLabel: string;
  courseTitle: string;
  profileId: string;
  profileName: string;
  category: LastMeasuredCategory;
  fitPreset: FitPreset;
  measurementsCm: Record<string, number>;
  customEaseCm: CustomEaseValues;
  showSeamAllowance: boolean;
  yardageSummary: YardageSummary;
  studentNote: string;
}

export async function createSubmission(
  input: CreateSubmissionInput
): Promise<CollaborationSubmission | null> {
  if (!VALID_ID_REGEX.test(input.studentUid) || !VALID_ID_REGEX.test(input.profileId)) {
    return null;
  }

  const studentLabel = input.studentLabel.trim().slice(0, 100);
  const courseTitle = input.courseTitle.trim().slice(0, 120);
  if (!studentLabel || !courseTitle) {
    return null;
  }

  const submissionId = generateSubmissionId();
  const docPath = `submissions/${submissionId}`;
  const cleanMeasurements = sanitizeMeasurementsMap(input.measurementsCm);
  const cleanEase: CustomEaseValues = {
    bust: clampEase(input.customEaseCm.bust),
    waist: clampEase(input.customEaseCm.waist),
    hip: clampEase(input.customEaseCm.hip),
  };
  const cleanYardage = sanitizeYardage(input.yardageSummary);
  const cleanProfileName = input.profileName.trim().slice(0, 100) || 'Untitled Profile';
  const cleanNote = input.studentNote.trim().slice(0, 500);

  try {
    await setDoc(doc(db, 'submissions', submissionId), {
      submissionId,
      studentUid: input.studentUid,
      studentLabel,
      courseTitle,
      profileId: input.profileId,
      profileName: cleanProfileName,
      category: input.category,
      fitPreset: input.fitPreset,
      measurements: cleanMeasurements,
      customEase: cleanEase,
      showSeamAllowance: Boolean(input.showSeamAllowance),
      yardageSummary: cleanYardage,
      studentNote: cleanNote,
      status: 'pending' as SubmissionStatus,
      instructorUid: null,
      instructorName: null,
      instructorFeedback: '',
      reviewedAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const now = new Date();
    return {
      submissionId,
      studentUid: input.studentUid,
      studentLabel,
      courseTitle,
      profileId: input.profileId,
      profileName: cleanProfileName,
      category: input.category,
      fitPreset: input.fitPreset,
      measurements: cleanMeasurements,
      customEase: cleanEase,
      showSeamAllowance: Boolean(input.showSeamAllowance),
      yardageSummary: cleanYardage,
      studentNote: cleanNote,
      status: 'pending',
      instructorUid: null,
      instructorName: null,
      instructorFeedback: '',
      reviewedAt: null,
      createdAt: now,
      updatedAt: now,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, docPath);
    return null;
  }
}

export async function listStudentSubmissions(
  studentUid: string
): Promise<CollaborationSubmission[]> {
  if (!VALID_ID_REGEX.test(studentUid)) return [];
  try {
    const q = query(
      collection(db, 'submissions'),
      where('studentUid', '==', studentUid),
      limit(LIST_LIMIT)
    );
    const snap = await getDocs(q);
    const items: CollaborationSubmission[] = [];
    snap.forEach((docSnap) => {
      const parsed = parseSubmissionDoc(docSnap.id, docSnap.data());
      if (parsed) items.push(parsed);
    });
    return items.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'submissions');
    return [];
  }
}

export async function listInstructorSubmissions(
  instructorUid: string
): Promise<CollaborationSubmission[]> {
  if (!VALID_ID_REGEX.test(instructorUid)) return [];
  try {
    const q = query(
      collection(db, 'submissions'),
      where('instructorUid', '==', instructorUid),
      limit(LIST_LIMIT)
    );
    const snap = await getDocs(q);
    const items: CollaborationSubmission[] = [];
    snap.forEach((docSnap) => {
      const parsed = parseSubmissionDoc(docSnap.id, docSnap.data());
      if (parsed) items.push(parsed);
    });
    return items.sort(
      (a, b) =>
        (b.reviewedAt?.getTime() ?? b.createdAt?.getTime() ?? 0) -
        (a.reviewedAt?.getTime() ?? a.createdAt?.getTime() ?? 0)
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'submissions');
    return [];
  }
}

export type SubmissionFetchResult =
  | { status: 'valid'; data: CollaborationSubmission }
  | { status: 'unavailable' }
  | { status: 'error' };

export async function getSubmissionById(
  submissionId: string
): Promise<SubmissionFetchResult> {
  if (!submissionId || submissionId.length < 16 || !VALID_ID_REGEX.test(submissionId)) {
    return { status: 'unavailable' };
  }
  const docPath = `submissions/${submissionId}`;
  try {
    const snap = await getDoc(doc(db, 'submissions', submissionId));
    if (!snap.exists()) return { status: 'unavailable' };
    const parsed = parseSubmissionDoc(snap.id, snap.data());
    if (!parsed) return { status: 'unavailable' };
    return { status: 'valid', data: parsed };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'permission-denied' || code === 'not-found') {
      return { status: 'unavailable' };
    }
    handleFirestoreError(err, OperationType.GET, docPath);
    return { status: 'error' };
  }
}

export async function updateStudentSubmissionNote(
  submissionId: string,
  studentNote: string
): Promise<boolean> {
  if (!submissionId || submissionId.length < 16 || !VALID_ID_REGEX.test(submissionId)) {
    return false;
  }
  const docPath = `submissions/${submissionId}`;
  try {
    await updateDoc(doc(db, 'submissions', submissionId), {
      studentNote: studentNote.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, docPath);
    return false;
  }
}

export interface SubmitReviewInput {
  submissionId: string;
  studentUid: string;
  instructorUid: string;
  instructorName: string;
  status: 'approved' | 'revision_requested';
  instructorFeedback: string;
}

export async function submitInstructorReview(input: SubmitReviewInput): Promise<boolean> {
  if (
    !input.submissionId ||
    input.submissionId.length < 16 ||
    !VALID_ID_REGEX.test(input.submissionId) ||
    !VALID_ID_REGEX.test(input.instructorUid)
  ) {
    return false;
  }
  // Enforce non-self-approval client-side too (mirrors Firestore security rule)
  if (input.instructorUid === input.studentUid) {
    return false;
  }
  const cleanName = input.instructorName.trim().slice(0, 100);
  if (!cleanName) return false;

  const docPath = `submissions/${input.submissionId}`;
  try {
    await updateDoc(doc(db, 'submissions', input.submissionId), {
      status: input.status,
      instructorUid: input.instructorUid,
      instructorName: cleanName,
      instructorFeedback: input.instructorFeedback.trim().slice(0, 1000),
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, docPath);
    return false;
  }
}

export async function deleteSubmission(submissionId: string): Promise<boolean> {
  if (!submissionId || submissionId.length < 16 || !VALID_ID_REGEX.test(submissionId)) {
    return false;
  }
  const docPath = `submissions/${submissionId}`;
  try {
    await deleteDoc(doc(db, 'submissions', submissionId));
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, docPath);
    return false;
  }
}
