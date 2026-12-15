import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import type { AppLanguage, DateFormatMode, MeasurementUnit } from '../types';
import { TRANSLATIONS } from '../constants/i18n';
import type { Translations } from '../constants/i18n';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { SafeFirestoreError } from '../lib/firebase';
import { useAuth } from './AuthContext';

interface PrefsState {
  unit: MeasurementUnit;
  language: AppLanguage;
  dateFormat: DateFormatMode;
}

type PrefKey = keyof PrefsState;
type PrefField = 'unitPreference' | 'languagePreference' | 'dateFormatPreference';

interface PreferencesContextValue {
  unit: MeasurementUnit;
  setUnit: (unit: MeasurementUnit) => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  dateFormat: DateFormatMode;
  setDateFormat: (fmt: DateFormatMode) => void;
  syncingPrefs: boolean;
  prefsError: SafeFirestoreError | null;
  clearPrefsError: () => void;
  t: Translations;
}

const DEFAULT_PREFS: PrefsState = {
  unit: 'cm',
  language: 'th',
  dateFormat: 'BE',
};

const MAX_DISPLAY_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 254;
const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function isValidUnit(v: unknown): v is MeasurementUnit {
  return v === 'cm' || v === 'inch';
}
function isValidLang(v: unknown): v is AppLanguage {
  return v === 'th' || v === 'en';
}
function isValidDateFmt(v: unknown): v is DateFormatMode {
  return v === 'BE' || v === 'AD';
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { user, authReady } = useAuth();
  const [unit, setUnitState] = useState<MeasurementUnit>(DEFAULT_PREFS.unit);
  const [language, setLanguageState] = useState<AppLanguage>(DEFAULT_PREFS.language);
  const [dateFormat, setDateFormatState] = useState<DateFormatMode>(DEFAULT_PREFS.dateFormat);
  const [syncingPrefs, setSyncingPrefs] = useState(false);
  const [prefsError, setPrefsError] = useState<SafeFirestoreError | null>(null);

  const hydratedUidRef = useRef<string | null>(null);
  const prevUidRef = useRef<string | null>(null);
  const sessionEpochRef = useRef(0);
  const pendingOpsRef = useRef(0);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());

  const currentPrefsRef = useRef<PrefsState>({ ...DEFAULT_PREFS });
  const lastCommittedRef = useRef<PrefsState>({ ...DEFAULT_PREFS });
  const latestSeqRef = useRef<Record<PrefKey, number>>({
    unit: 0,
    language: 0,
    dateFormat: 0,
  });

  useEffect(() => {
    currentPrefsRef.current = { unit, language, dateFormat };
  }, [unit, language, dateFormat]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const beginOp = () => {
    pendingOpsRef.current += 1;
    setSyncingPrefs(true);
  };

  const endOp = (epoch: number) => {
    if (epoch !== sessionEpochRef.current) return;
    pendingOpsRef.current = Math.max(0, pendingOpsRef.current - 1);
    if (pendingOpsRef.current === 0) {
      setSyncingPrefs(false);
    }
  };

  const resetForAuthChange = () => {
    sessionEpochRef.current += 1;
    hydratedUidRef.current = null;
    pendingOpsRef.current = 0;
    writeQueueRef.current = Promise.resolve();
    latestSeqRef.current = { unit: 0, language: 0, dateFormat: 0 };
    currentPrefsRef.current = { ...DEFAULT_PREFS };
    lastCommittedRef.current = { ...DEFAULT_PREFS };
    setUnitState(DEFAULT_PREFS.unit);
    setLanguageState(DEFAULT_PREFS.language);
    setDateFormatState(DEFAULT_PREFS.dateFormat);
    setSyncingPrefs(false);
    setPrefsError(null);
  };

  useEffect(() => {
    if (!authReady) return;
    const uid = user?.uid ?? null;
    const prevUid = prevUidRef.current;

    // Reset user-specific in-memory state on sign-out or account switch
    if (prevUid !== null && prevUid !== uid) {
      resetForAuthChange();
    }
    prevUidRef.current = uid;

    if (!uid || !user?.emailVerified || !user.email) {
      hydratedUidRef.current = null;
      return;
    }

    if (!VALID_ID_REGEX.test(uid) || uid.length > 128) return;
    if (hydratedUidRef.current === uid) return;

    let cancelled = false;
    const epoch = sessionEpochRef.current;
    const userPath = 'users/{uid}';
    const userRef = doc(db, 'users', uid);

    async function syncUserDocument() {
      let currentOp: OperationType = OperationType.GET;
      beginOp();
      setPrefsError(null);

      try {
        const snap = await getDoc(userRef);
        if (cancelled || epoch !== sessionEpochRef.current) return;

        const cleanDisplayName = (user!.displayName ?? '').slice(0, MAX_DISPLAY_NAME_LENGTH);
        const cleanEmail = user!.email!.slice(0, MAX_EMAIL_LENGTH);

        if (!snap.exists()) {
          currentOp = OperationType.CREATE;
          const prefs = { ...currentPrefsRef.current };
          await setDoc(userRef, {
            uid,
            displayName: cleanDisplayName,
            email: cleanEmail,
            unitPreference: prefs.unit,
            languagePreference: prefs.language,
            dateFormatPreference: prefs.dateFormat,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          if (cancelled || epoch !== sessionEpochRef.current) return;
          lastCommittedRef.current = prefs;
          hydratedUidRef.current = uid;
        } else {
          const data = snap.data();
          const nextCommitted: PrefsState = { ...lastCommittedRef.current };

          if (isValidUnit(data.unitPreference)) {
            nextCommitted.unit = data.unitPreference;
            setUnitState(data.unitPreference);
          }
          if (isValidLang(data.languagePreference)) {
            nextCommitted.language = data.languagePreference;
            setLanguageState(data.languagePreference);
          }
          if (isValidDateFmt(data.dateFormatPreference)) {
            nextCommitted.dateFormat = data.dateFormatPreference;
            setDateFormatState(data.dateFormatPreference);
          }

          currentPrefsRef.current = { ...nextCommitted };
          lastCommittedRef.current = { ...nextCommitted };
          hydratedUidRef.current = uid;

          // Keep profile display info synchronized only when changed (Action 2 in firestore.rules)
          if (data.displayName !== cleanDisplayName || data.email !== cleanEmail) {
            currentOp = OperationType.UPDATE;
            await updateDoc(userRef, {
              displayName: cleanDisplayName,
              email: cleanEmail,
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch (error) {
        if (!cancelled && epoch === sessionEpochRef.current) {
          setPrefsError(handleFirestoreError(error, currentOp, userPath));
        }
      } finally {
        endOp(epoch);
      }
    }

    void syncUserDocument();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const applyPrefState = (key: PrefKey, value: PrefsState[PrefKey]) => {
    if (key === 'unit') setUnitState(value as MeasurementUnit);
    else if (key === 'language') setLanguageState(value as AppLanguage);
    else setDateFormatState(value as DateFormatMode);
  };

  const persistPreference = <K extends PrefKey>(
    key: K,
    field: PrefField,
    nextValue: PrefsState[K],
    seq: number
  ) => {
    const uid = user?.uid;
    if (!authReady || !uid || !user?.emailVerified || hydratedUidRef.current !== uid) {
      lastCommittedRef.current[key] = nextValue;
      return;
    }

    const epoch = sessionEpochRef.current;
    const userPath = 'users/{uid}';
    const userRef = doc(db, 'users', uid);

    beginOp();

    // Serialize preference writes so rapid updates arrive in deterministic order
    writeQueueRef.current = writeQueueRef.current.then(async () => {
      if (epoch !== sessionEpochRef.current || hydratedUidRef.current !== uid) {
        endOp(epoch);
        return;
      }

      try {
        await updateDoc(userRef, {
          [field]: nextValue,
          updatedAt: serverTimestamp(),
        });
        if (epoch === sessionEpochRef.current) {
          lastCommittedRef.current[key] = nextValue;
        }
      } catch (error) {
        if (epoch === sessionEpochRef.current) {
          const safeError = handleFirestoreError(error, OperationType.UPDATE, userPath);
          setPrefsError(safeError);
          if (latestSeqRef.current[key] === seq) {
            const rollbackValue = lastCommittedRef.current[key];
            currentPrefsRef.current[key] = rollbackValue;
            applyPrefState(key, rollbackValue);
          }
        }
      } finally {
        endOp(epoch);
      }
    });
  };

  const setUnit = (next: MeasurementUnit) => {
    if (next === unit) return;
    const seq = ++latestSeqRef.current.unit;
    setPrefsError(null);
    currentPrefsRef.current.unit = next;
    setUnitState(next);
    persistPreference('unit', 'unitPreference', next, seq);
  };

  const setLanguage = (next: AppLanguage) => {
    if (next === language) return;
    const seq = ++latestSeqRef.current.language;
    setPrefsError(null);
    currentPrefsRef.current.language = next;
    setLanguageState(next);
    persistPreference('language', 'languagePreference', next, seq);
  };

  const setDateFormat = (next: DateFormatMode) => {
    if (next === dateFormat) return;
    const seq = ++latestSeqRef.current.dateFormat;
    setPrefsError(null);
    currentPrefsRef.current.dateFormat = next;
    setDateFormatState(next);
    persistPreference('dateFormat', 'dateFormatPreference', next, seq);
  };

  return (
    <PreferencesContext.Provider
      value={{
        unit,
        setUnit,
        language,
        setLanguage,
        dateFormat,
        setDateFormat,
        syncingPrefs,
        prefsError,
        clearPrefsError: () => setPrefsError(null),
        t: TRANSLATIONS[language],
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return ctx;
}
