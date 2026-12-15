import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  collection,
  deleteDoc,
  doc,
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
  CustomEaseValues,
  FitPreset,
  LastMeasuredCategory,
  MeasurementProfile,
  PatternSettings,
  ProfileCategory,
  ProfileFormInput,
} from '../types';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { SafeFirestoreError } from '../lib/firebase';
import { useAuth } from './AuthContext';

export const PROFILE_NAME_MAX_LENGTH = 100;
export const PROFILE_NOTE_MAX_LENGTH = 500;
const PROFILES_QUERY_LIMIT = 100;
const MAX_MEASUREMENTS_KEYS = 40;
const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const VALID_CATEGORIES = new Set<ProfileCategory>(['women', 'men', 'dress_form', 'other']);
const VALID_LAST_MEASURED_CATEGORIES = new Set<LastMeasuredCategory>(['top', 'pants', 'skirt']);
const VALID_FIT_PRESETS = new Set<FitPreset>(['fitted', 'regular', 'oversized', 'custom']);

interface ProfilesContextValue {
  profiles: MeasurementProfile[];
  loading: boolean;
  mutating: boolean;
  error: SafeFirestoreError | null;
  clearError: () => void;
  refreshProfiles: () => Promise<void>;
  createProfile: (input: ProfileFormInput) => Promise<MeasurementProfile | null>;
  updateProfile: (profileId: string, input: ProfileFormInput) => Promise<boolean>;
  saveProfileMeasurements: (
    profileId: string,
    updatedMeasurementsCm: Record<string, number>,
    lastMeasuredCategory: LastMeasuredCategory
  ) => Promise<boolean>;
  savePatternSettings: (
    profileId: string,
    settings: Omit<PatternSettings, 'updatedAt'>
  ) => Promise<boolean>;
  deleteProfile: (profileId: string) => Promise<boolean>;
}

const ProfilesContext = createContext<ProfilesContextValue | null>(null);

function toDateOrNull(val: unknown): Date | null {
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return null;
}

function sortByUpdatedDesc(list: MeasurementProfile[]): MeasurementProfile[] {
  return [...list].sort((a, b) => {
    const tA = a.updatedAt?.getTime() ?? 0;
    const tB = b.updatedAt?.getTime() ?? 0;
    return tB - tA;
  });
}

function parseProfileDoc(id: string, data: Record<string, unknown>, ownerUid: string): MeasurementProfile | null {
  const name = typeof data.name === 'string' ? data.name : '';
  const rawCategory = data.category as ProfileCategory;
  const category: ProfileCategory = VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'other';
  const note = typeof data.note === 'string' ? data.note : '';
  const hasMeasurements = typeof data.hasMeasurements === 'boolean' ? data.hasMeasurements : false;
  const measurements: Record<string, number> = {};
  if (
    typeof data.measurements === 'object' &&
    data.measurements !== null &&
    !Array.isArray(data.measurements)
  ) {
    for (const [k, v] of Object.entries(data.measurements as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        measurements[k] = v;
      }
    }
  }

  const rawLastCat = data.lastMeasuredCategory as LastMeasuredCategory | undefined;
  const lastMeasuredCategory =
    rawLastCat && VALID_LAST_MEASURED_CATEGORIES.has(rawLastCat) ? rawLastCat : undefined;

  let patternSettings: PatternSettings | undefined;
  if (typeof data.patternSettings === 'object' && data.patternSettings !== null) {
    const ps = data.patternSettings as Record<string, unknown>;
    const psCat = ps.category as LastMeasuredCategory;
    const psFit = ps.fitPreset as FitPreset;
    const psEase = ps.customEase as Record<string, unknown> | undefined;
    if (
      VALID_LAST_MEASURED_CATEGORIES.has(psCat) &&
      VALID_FIT_PRESETS.has(psFit) &&
      psEase &&
      typeof psEase.bust === 'number' &&
      typeof psEase.waist === 'number' &&
      typeof psEase.hip === 'number' &&
      typeof ps.showSeamAllowance === 'boolean'
    ) {
      patternSettings = {
        category: psCat,
        fitPreset: psFit,
        customEase: {
          bust: psEase.bust,
          waist: psEase.waist,
          hip: psEase.hip,
        },
        showSeamAllowance: ps.showSeamAllowance,
        updatedAt: toDateOrNull(ps.updatedAt),
      };
    }
  }

  if (!name) return null;

  return {
    id: typeof data.id === 'string' && VALID_ID_REGEX.test(data.id) ? data.id : id,
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : ownerUid,
    name,
    category,
    note,
    hasMeasurements,
    measurements,
    ...(lastMeasuredCategory ? { lastMeasuredCategory } : {}),
    ...(patternSettings ? { patternSettings } : {}),
    createdAt: toDateOrNull(data.createdAt),
    updatedAt: toDateOrNull(data.updatedAt),
  };
}

function sanitizeInput(input: ProfileFormInput): ProfileFormInput | null {
  const name = input.name.trim().slice(0, PROFILE_NAME_MAX_LENGTH);
  if (name.length < 1) return null;
  const category: ProfileCategory = VALID_CATEGORIES.has(input.category) ? input.category : 'other';
  const note = input.note.trim().slice(0, PROFILE_NOTE_MAX_LENGTH);
  return { name, category, note };
}

export function ProfilesProvider({ children }: { children: ReactNode }) {
  const { user, authReady } = useAuth();
  const [profiles, setProfiles] = useState<MeasurementProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState<SafeFirestoreError | null>(null);

  const prevUidRef = useRef<string | null>(null);
  const sessionEpochRef = useRef(0);

  const clearState = () => {
    sessionEpochRef.current += 1;
    setProfiles([]);
    setLoading(false);
    setMutating(false);
    setError(null);
  };

  const fetchProfilesForUid = useCallback(async (uid: string, epoch: number) => {
    if (!VALID_ID_REGEX.test(uid) || uid.length > 128) return;
    setLoading(true);
    setError(null);
    const listPath = `users/${uid}/profiles`;
    try {
      const q = query(
        collection(db, 'users', uid, 'profiles'),
        where('ownerUid', '==', uid),
        limit(PROFILES_QUERY_LIMIT)
      );
      const snapshot = await getDocs(q);
      if (epoch !== sessionEpochRef.current) return;

      const parsed: MeasurementProfile[] = [];
      snapshot.forEach((docSnap) => {
        const item = parseProfileDoc(docSnap.id, docSnap.data(), uid);
        if (item) parsed.push(item);
      });
      setProfiles(sortByUpdatedDesc(parsed));
    } catch (err) {
      if (epoch === sessionEpochRef.current) {
        setError(handleFirestoreError(err, OperationType.GET, listPath));
      }
    } finally {
      if (epoch === sessionEpochRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    const uid = user?.uid ?? null;
    const prevUid = prevUidRef.current;

    if (prevUid !== uid) {
      clearState();
      prevUidRef.current = uid;
    }

    if (!uid || !user?.emailVerified) {
      setProfiles([]);
      setLoading(false);
      return;
    }

    void fetchProfilesForUid(uid, sessionEpochRef.current);
  }, [authReady, user, fetchProfilesForUid]);

  const refreshProfiles = useCallback(async () => {
    const uid = user?.uid;
    if (!authReady || !uid || !user?.emailVerified) return;
    await fetchProfilesForUid(uid, sessionEpochRef.current);
  }, [authReady, user, fetchProfilesForUid]);

  const createProfile = useCallback(
    async (input: ProfileFormInput): Promise<MeasurementProfile | null> => {
      const uid = user?.uid;
      if (!authReady || !uid || !user?.emailVerified) return null;
      if (!VALID_ID_REGEX.test(uid) || uid.length > 128) return null;

      const clean = sanitizeInput(input);
      if (!clean) return null;

      const epoch = sessionEpochRef.current;
      const profileRef = doc(collection(db, 'users', uid, 'profiles'));
      const docPath = `users/${uid}/profiles/${profileRef.id}`;

      setMutating(true);
      setError(null);
      try {
        await setDoc(profileRef, {
          id: profileRef.id,
          ownerUid: uid,
          name: clean.name,
          category: clean.category,
          note: clean.note,
          hasMeasurements: false,
          measurements: {},
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const now = new Date();
        const created: MeasurementProfile = {
          id: profileRef.id,
          ownerUid: uid,
          name: clean.name,
          category: clean.category,
          note: clean.note,
          hasMeasurements: false,
          measurements: {},
          createdAt: now,
          updatedAt: now,
        };

        if (epoch === sessionEpochRef.current) {
          setProfiles((prev) => sortByUpdatedDesc([created, ...prev]));
        }
        return created;
      } catch (err) {
        if (epoch === sessionEpochRef.current) {
          setError(handleFirestoreError(err, OperationType.CREATE, docPath));
        }
        return null;
      } finally {
        if (epoch === sessionEpochRef.current) {
          setMutating(false);
        }
      }
    },
    [authReady, user]
  );

  const updateProfile = useCallback(
    async (profileId: string, input: ProfileFormInput): Promise<boolean> => {
      const uid = user?.uid;
      if (!authReady || !uid || !user?.emailVerified) return false;
      if (!VALID_ID_REGEX.test(uid) || !VALID_ID_REGEX.test(profileId)) return false;

      const clean = sanitizeInput(input);
      if (!clean) return false;

      const epoch = sessionEpochRef.current;
      const profileRef = doc(db, 'users', uid, 'profiles', profileId);
      const docPath = `users/${uid}/profiles/${profileId}`;

      setMutating(true);
      setError(null);
      try {
        await updateDoc(profileRef, {
          name: clean.name,
          category: clean.category,
          note: clean.note,
          updatedAt: serverTimestamp(),
        });

        const now = new Date();
        if (epoch === sessionEpochRef.current) {
          setProfiles((prev) =>
            sortByUpdatedDesc(
              prev.map((item) =>
                item.id === profileId
                  ? { ...item, name: clean.name, category: clean.category, note: clean.note, updatedAt: now }
                  : item
              )
            )
          );
        }
        return true;
      } catch (err) {
        if (epoch === sessionEpochRef.current) {
          setError(handleFirestoreError(err, OperationType.UPDATE, docPath));
        }
        return false;
      } finally {
        if (epoch === sessionEpochRef.current) {
          setMutating(false);
        }
      }
    },
    [authReady, user]
  );

  const saveProfileMeasurements = useCallback(
    async (
      profileId: string,
      updatedMeasurementsCm: Record<string, number>,
      lastMeasuredCategory: LastMeasuredCategory
    ): Promise<boolean> => {
      const uid = user?.uid;
      if (!authReady || !uid || !user?.emailVerified) return false;
      if (!VALID_ID_REGEX.test(uid) || !VALID_ID_REGEX.test(profileId)) return false;
      if (!VALID_LAST_MEASURED_CATEGORIES.has(lastMeasuredCategory)) return false;

      const existingProfile = profiles.find((item) => item.id === profileId);
      const merged: Record<string, number> = {
        ...(existingProfile?.measurements ?? {}),
      };

      for (const [key, val] of Object.entries(updatedMeasurementsCm)) {
        if (
          VALID_ID_REGEX.test(key) &&
          typeof val === 'number' &&
          Number.isFinite(val) &&
          val > 0 &&
          val <= 500
        ) {
          merged[key] = Math.round(val * 10) / 10;
        }
      }

      const entries = Object.entries(merged);
      if (entries.length === 0 || entries.length > MAX_MEASUREMENTS_KEYS) {
        return false;
      }

      const epoch = sessionEpochRef.current;
      const profileRef = doc(db, 'users', uid, 'profiles', profileId);
      const docPath = `users/${uid}/profiles/${profileId}`;

      setMutating(true);
      setError(null);
      try {
        await updateDoc(profileRef, {
          measurements: merged,
          hasMeasurements: true,
          lastMeasuredCategory,
          updatedAt: serverTimestamp(),
        });

        const now = new Date();
        if (epoch === sessionEpochRef.current) {
          setProfiles((prev) =>
            sortByUpdatedDesc(
              prev.map((item) =>
                item.id === profileId
                  ? {
                      ...item,
                      measurements: merged,
                      hasMeasurements: true,
                      lastMeasuredCategory,
                      updatedAt: now,
                    }
                  : item
              )
            )
          );
        }
        return true;
      } catch (err) {
        if (epoch === sessionEpochRef.current) {
          setError(handleFirestoreError(err, OperationType.UPDATE, docPath));
        }
        return false;
      } finally {
        if (epoch === sessionEpochRef.current) {
          setMutating(false);
        }
      }
    },
    [authReady, user, profiles]
  );

  const savePatternSettings = useCallback(
    async (
      profileId: string,
      settings: Omit<PatternSettings, 'updatedAt'>
    ): Promise<boolean> => {
      const uid = user?.uid;
      if (!authReady || !uid || !user?.emailVerified) return false;
      if (!VALID_ID_REGEX.test(uid) || !VALID_ID_REGEX.test(profileId)) return false;
      if (!VALID_LAST_MEASURED_CATEGORIES.has(settings.category)) return false;
      if (!VALID_FIT_PRESETS.has(settings.fitPreset)) return false;

      const clampEase = (val: number): number => {
        if (!Number.isFinite(val)) return 0;
        return Math.min(60, Math.max(0, Math.round(val * 10) / 10));
      };

      const cleanEase: CustomEaseValues = {
        bust: clampEase(settings.customEase.bust),
        waist: clampEase(settings.customEase.waist),
        hip: clampEase(settings.customEase.hip),
      };

      const epoch = sessionEpochRef.current;
      const profileRef = doc(db, 'users', uid, 'profiles', profileId);
      const docPath = `users/${uid}/profiles/${profileId}`;

      setMutating(true);
      setError(null);
      try {
        await updateDoc(profileRef, {
          patternSettings: {
            category: settings.category,
            fitPreset: settings.fitPreset,
            customEase: cleanEase,
            showSeamAllowance: Boolean(settings.showSeamAllowance),
            updatedAt: serverTimestamp(),
          },
          updatedAt: serverTimestamp(),
        });

        const now = new Date();
        if (epoch === sessionEpochRef.current) {
          setProfiles((prev) =>
            sortByUpdatedDesc(
              prev.map((item) =>
                item.id === profileId
                  ? {
                      ...item,
                      patternSettings: {
                        category: settings.category,
                        fitPreset: settings.fitPreset,
                        customEase: cleanEase,
                        showSeamAllowance: Boolean(settings.showSeamAllowance),
                        updatedAt: now,
                      },
                      updatedAt: now,
                    }
                  : item
              )
            )
          );
        }
        return true;
      } catch (err) {
        if (epoch === sessionEpochRef.current) {
          setError(handleFirestoreError(err, OperationType.UPDATE, docPath));
        }
        return false;
      } finally {
        if (epoch === sessionEpochRef.current) {
          setMutating(false);
        }
      }
    },
    [authReady, user]
  );

  const deleteProfile = useCallback(
    async (profileId: string): Promise<boolean> => {
      const uid = user?.uid;
      if (!authReady || !uid || !user?.emailVerified) return false;
      if (!VALID_ID_REGEX.test(uid) || !VALID_ID_REGEX.test(profileId)) return false;

      const epoch = sessionEpochRef.current;
      const profileRef = doc(db, 'users', uid, 'profiles', profileId);
      const docPath = `users/${uid}/profiles/${profileId}`;

      setMutating(true);
      setError(null);
      try {
        await deleteDoc(profileRef);
        if (epoch === sessionEpochRef.current) {
          setProfiles((prev) => prev.filter((item) => item.id !== profileId));
        }
        return true;
      } catch (err) {
        if (epoch === sessionEpochRef.current) {
          setError(handleFirestoreError(err, OperationType.DELETE, docPath));
        }
        return false;
      } finally {
        if (epoch === sessionEpochRef.current) {
          setMutating(false);
        }
      }
    },
    [authReady, user]
  );

  return (
    <ProfilesContext.Provider
      value={{
        profiles,
        loading,
        mutating,
        error,
        clearError: () => setError(null),
        refreshProfiles,
        createProfile,
        updateProfile,
        saveProfileMeasurements,
        savePatternSettings,
        deleteProfile,
      }}
    >
      {children}
    </ProfilesContext.Provider>
  );
}

export function useProfiles(): ProfilesContextValue {
  const ctx = useContext(ProfilesContext);
  if (!ctx) {
    throw new Error('useProfiles must be used within ProfilesProvider');
  }
  return ctx;
}
