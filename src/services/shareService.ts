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
  where,
} from 'firebase/firestore';
import type {
  CustomEaseValues,
  FitPreset,
  LastMeasuredCategory,
  SharedPatternSnapshot,
  ShareExpiryOption,
} from '../types';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const VALID_CATS = new Set<LastMeasuredCategory>(['top', 'pants', 'skirt']);
const VALID_FITS = new Set<FitPreset>(['fitted', 'regular', 'oversized', 'custom']);
const MAX_MEASUREMENTS_KEYS = 40;
const OWNER_SHARES_LIMIT = 50;

function generateShareId(): string {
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

function computeExpiryTimestamp(option: ShareExpiryOption): Timestamp | null {
  const now = Date.now();
  switch (option) {
    case '24h':
      return Timestamp.fromMillis(now + 24 * 60 * 60 * 1000);
    case '7d':
      return Timestamp.fromMillis(now + 7 * 24 * 60 * 60 * 1000);
    case '30d':
      return Timestamp.fromMillis(now + 30 * 24 * 60 * 60 * 1000);
    case 'never':
      return null;
  }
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

function parseSharedDoc(id: string, data: Record<string, unknown>, includeOwner = false): SharedPatternSnapshot | null {
  const category = data.category as LastMeasuredCategory;
  const fitPreset = data.fitPreset as FitPreset;
  const profileName = typeof data.profileName === 'string' ? data.profileName.trim() : '';
  const ce = data.customEase as Record<string, unknown> | undefined;

  if (
    !profileName ||
    !VALID_CATS.has(category) ||
    !VALID_FITS.has(fitPreset) ||
    !ce ||
    typeof ce.bust !== 'number' ||
    typeof ce.waist !== 'number' ||
    typeof ce.hip !== 'number'
  ) {
    return null;
  }

  const measurements = sanitizeMeasurementsMap(
    typeof data.measurements === 'object' && data.measurements !== null
      ? (data.measurements as Record<string, number>)
      : {}
  );

  return {
    shareId: typeof data.shareId === 'string' ? data.shareId : id,
    ...(includeOwner && typeof data.ownerUid === 'string' ? { ownerUid: data.ownerUid } : {}),
    ...(includeOwner && typeof data.profileId === 'string' ? { profileId: data.profileId } : {}),
    profileName,
    category,
    fitPreset,
    measurements,
    customEase: {
      bust: clampEase(ce.bust),
      waist: clampEase(ce.waist),
      hip: clampEase(ce.hip),
    },
    showSeamAllowance: Boolean(data.showSeamAllowance),
    expiresAt: toDateOrNull(data.expiresAt),
    revoked: Boolean(data.revoked),
    createdAt: toDateOrNull(data.createdAt),
  };
}

export function buildShareUrl(shareId: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/share/${encodeURIComponent(shareId)}`;
}

export interface CreateShareInput {
  ownerUid: string;
  profileId: string;
  profileName: string;
  category: LastMeasuredCategory;
  fitPreset: FitPreset;
  measurementsCm: Record<string, number>;
  customEaseCm: CustomEaseValues;
  showSeamAllowance: boolean;
  expiryOption: ShareExpiryOption;
}

export async function createShareSnapshot(
  input: CreateShareInput
): Promise<SharedPatternSnapshot | null> {
  if (!VALID_ID_REGEX.test(input.ownerUid) || !VALID_ID_REGEX.test(input.profileId)) {
    return null;
  }

  const shareId = generateShareId();
  const docPath = `shared_patterns/${shareId}`;
  const expiresAtTs = computeExpiryTimestamp(input.expiryOption);
  const cleanName = input.profileName.trim().slice(0, 100) || 'Untitled Profile';
  const cleanMeasurements = sanitizeMeasurementsMap(input.measurementsCm);
  const cleanEase: CustomEaseValues = {
    bust: clampEase(input.customEaseCm.bust),
    waist: clampEase(input.customEaseCm.waist),
    hip: clampEase(input.customEaseCm.hip),
  };

  try {
    await setDoc(doc(db, 'shared_patterns', shareId), {
      shareId,
      ownerUid: input.ownerUid,
      profileId: input.profileId,
      profileName: cleanName,
      category: input.category,
      fitPreset: input.fitPreset,
      measurements: cleanMeasurements,
      customEase: cleanEase,
      showSeamAllowance: Boolean(input.showSeamAllowance),
      expiresAt: expiresAtTs,
      revoked: false,
      createdAt: serverTimestamp(),
    });

    return {
      shareId,
      ownerUid: input.ownerUid,
      profileId: input.profileId,
      profileName: cleanName,
      category: input.category,
      fitPreset: input.fitPreset,
      measurements: cleanMeasurements,
      customEase: cleanEase,
      showSeamAllowance: Boolean(input.showSeamAllowance),
      expiresAt: expiresAtTs ? expiresAtTs.toDate() : null,
      revoked: false,
      createdAt: new Date(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, docPath);
    return null;
  }
}

export async function listOwnerShares(
  ownerUid: string,
  profileId?: string
): Promise<SharedPatternSnapshot[]> {
  if (!VALID_ID_REGEX.test(ownerUid)) return [];
  const listPath = 'shared_patterns';
  try {
    const q = query(
      collection(db, 'shared_patterns'),
      where('ownerUid', '==', ownerUid),
      limit(OWNER_SHARES_LIMIT)
    );
    const snap = await getDocs(q);
    const items: SharedPatternSnapshot[] = [];
    snap.forEach((docSnap) => {
      const parsed = parseSharedDoc(docSnap.id, docSnap.data(), true);
      if (parsed && (!profileId || parsed.profileId === profileId)) {
        items.push(parsed);
      }
    });
    return items.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, listPath);
    return [];
  }
}

export async function revokeShare(shareId: string): Promise<boolean> {
  if (!VALID_ID_REGEX.test(shareId)) return false;
  const docPath = `shared_patterns/${shareId}`;
  try {
    await deleteDoc(doc(db, 'shared_patterns', shareId));
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, docPath);
    return false;
  }
}

export type PublicShareFetchResult =
  | { status: 'valid'; data: SharedPatternSnapshot }
  | { status: 'unavailable' }
  | { status: 'error' };

export async function getPublicSharedPattern(shareId: string): Promise<PublicShareFetchResult> {
  if (!shareId || shareId.length < 16 || !VALID_ID_REGEX.test(shareId)) {
    return { status: 'unavailable' };
  }

  const docPath = `shared_patterns/${shareId}`;
  try {
    const snap = await getDoc(doc(db, 'shared_patterns', shareId));
    if (!snap.exists()) {
      return { status: 'unavailable' };
    }
    const parsed = parseSharedDoc(snap.id, snap.data(), false);
    if (!parsed || parsed.revoked) {
      return { status: 'unavailable' };
    }
    if (parsed.expiresAt && parsed.expiresAt.getTime() <= Date.now()) {
      return { status: 'unavailable' };
    }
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
