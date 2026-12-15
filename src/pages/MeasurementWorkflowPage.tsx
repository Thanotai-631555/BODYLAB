import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  LogIn,
  Save,
  UserRound,
} from 'lucide-react';
import { GARMENT_CATEGORIES } from '../constants/garments';
import { MEASUREMENT_DEFINITIONS } from '../data/measurementDefinitions';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useProfiles } from '../context/ProfilesContext';
import {
  formatInputFromCm,
  parseAndValidateMeasurement,
  toLastMeasuredCategory,
} from '../utils/measurementUtils';
import type { GarmentCategory, MeasurementKey, MeasurementUnit } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Button } from '../components/ui/Button';
import { InteractiveBodyGuide } from '../components/measurement/InteractiveBodyGuide';

function isValidCategory(value: string | null): value is GarmentCategory {
  return value === 'top' || value === 'trousers' || value === 'skirt';
}

const GUEST_ID = '__guest__';

export function MeasurementWorkflowPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, authReady, authBusy, signInWithGoogle } = useAuth();
  const { unit, setUnit, language, t } = usePreferences();
  const { profiles, loading: profilesLoading, mutating, error: profilesError, clearError, saveProfileMeasurements } =
    useProfiles();

  const paramCat = searchParams.get('category');
  const paramProfileId = searchParams.get('profileId');

  const [category, setCategory] = useState<GarmentCategory>(
    isValidCategory(paramCat) ? paramCat : 'top'
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    paramProfileId || GUEST_ID
  );

  // Canonical measurements stored in cm + raw text inputs per key for responsive typing
  const [measurementsCm, setMeasurementsCm] = useState<Record<string, number>>({});
  const [rawInputs, setRawInputs] = useState<Record<string, string>>({});
  const [saveFeedback, setSaveFeedback] = useState<'success' | 'error' | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const hydratedProfileKeyRef = useRef<string>('');
  const prevUnitRef = useRef<MeasurementUnit>(unit);

  // Keep category synced with URL ?category=...
  useEffect(() => {
    if (isValidCategory(paramCat) && paramCat !== category) {
      setCategory(paramCat);
      setStepIndex(0);
    }
  }, [paramCat, category]);

  // Keep selectedProfileId synced when URL ?profileId=... changes or user signs out
  useEffect(() => {
    if (!authReady) return;
    if (!user?.emailVerified) {
      if (selectedProfileId !== GUEST_ID) {
        setSelectedProfileId(GUEST_ID);
        hydratedProfileKeyRef.current = '';
        setMeasurementsCm({});
        setRawInputs({});
        setHasUnsavedChanges(false);
        setSaveFeedback(null);
      }
      return;
    }

    if (paramProfileId && profiles.some((p) => p.id === paramProfileId)) {
      if (selectedProfileId !== paramProfileId) {
        setSelectedProfileId(paramProfileId);
      }
    } else if (
      selectedProfileId !== GUEST_ID &&
      !profilesLoading &&
      !profiles.some((p) => p.id === selectedProfileId)
    ) {
      setSelectedProfileId(GUEST_ID);
    }
  }, [authReady, user, paramProfileId, profiles, profilesLoading, selectedProfileId]);

  const activeProfile = useMemo(
    () =>
      selectedProfileId !== GUEST_ID
        ? profiles.find((p) => p.id === selectedProfileId) ?? null
        : null,
    [profiles, selectedProfileId]
  );

  // Load existing profile measurements when switching profiles
  useEffect(() => {
    const hydrateKey = activeProfile
      ? `${activeProfile.id}:${activeProfile.updatedAt?.getTime() ?? 0}`
      : GUEST_ID;

    if (hydratedProfileKeyRef.current === hydrateKey) return;

    // Only hydrate automatically when switching profiles (or first load), not overwriting mid-edit guest work
    const prevWasDifferentProfile =
      hydratedProfileKeyRef.current !== '' &&
      hydratedProfileKeyRef.current.split(':')[0] !== hydrateKey.split(':')[0];

    if (activeProfile && (hydratedProfileKeyRef.current === '' || prevWasDifferentProfile || !hasUnsavedChanges)) {
      const nextCm: Record<string, number> = { ...activeProfile.measurements };
      const nextRaw: Record<string, string> = {};
      for (const [k, v] of Object.entries(nextCm)) {
        nextRaw[k] = formatInputFromCm(v, unit);
      }
      setMeasurementsCm(nextCm);
      setRawInputs(nextRaw);
      setHasUnsavedChanges(false);
      setSaveFeedback(null);
      setLocalError(null);
      hydratedProfileKeyRef.current = hydrateKey;
    } else if (!activeProfile && prevWasDifferentProfile) {
      setMeasurementsCm({});
      setRawInputs({});
      setHasUnsavedChanges(false);
      setSaveFeedback(null);
      setLocalError(null);
      hydratedProfileKeyRef.current = GUEST_ID;
    }
  }, [activeProfile, unit, hasUnsavedChanges]);

  // Real-time unit conversion of displayed input strings when toggling cm <-> inch
  useEffect(() => {
    if (prevUnitRef.current === unit) return;
    prevUnitRef.current = unit;

    setRawInputs((prevRaw) => {
      const next: Record<string, string> = {};
      for (const [k, cmVal] of Object.entries(measurementsCm)) {
        if (typeof cmVal === 'number' && Number.isFinite(cmVal) && cmVal > 0) {
          next[k] = formatInputFromCm(cmVal, unit);
        }
      }
      // Preserve any currently invalid raw input string untouched so the user can fix it
      for (const [k, raw] of Object.entries(prevRaw)) {
        if (raw.trim() !== '' && !(k in measurementsCm)) {
          next[k] = raw;
        }
      }
      return next;
    });
  }, [unit, measurementsCm]);

  const steps = MEASUREMENT_DEFINITIONS[category];
  const currentStep = steps[stepIndex] ?? steps[0];
  const currentRaw = rawInputs[currentStep.id] ?? '';

  // Validation across all steps of the active category
  const validationByKey = useMemo(() => {
    const map: Record<string, ReturnType<typeof parseAndValidateMeasurement>> = {};
    for (const step of steps) {
      map[step.id] = parseAndValidateMeasurement(
        rawInputs[step.id] ?? '',
        unit,
        step,
        measurementsCm,
        language
      );
    }
    return map;
  }, [steps, rawInputs, unit, measurementsCm, language]);

  const currentValidation = validationByKey[currentStep.id];

  const completedInCategoryCount = useMemo(
    () =>
      steps.filter((step) => {
        const v = validationByKey[step.id];
        return v && !v.isEmpty && v.isValid && v.valueCm !== null;
      }).length,
    [steps, validationByKey]
  );

  const hasAnyHardError = useMemo(
    () => Object.values(validationByKey).some((v) => !v.isValid),
    [validationByKey]
  );

  const totalValidCount = Object.keys(measurementsCm).length;
  const progressPercent = Math.round(((stepIndex + 1) / steps.length) * 100);

  const updateUrlParams = (nextCat: GarmentCategory, nextProfileId: string) => {
    const params: Record<string, string> = { category: nextCat };
    if (nextProfileId !== GUEST_ID) {
      params.profileId = nextProfileId;
    }
    setSearchParams(params, { replace: true });
  };

  const handleCategoryChange = (nextCategory: GarmentCategory) => {
    setCategory(nextCategory);
    setStepIndex(0);
    setSaveFeedback(null);
    updateUrlParams(nextCategory, selectedProfileId);
  };

  const handleProfileChange = (nextId: string) => {
    setSelectedProfileId(nextId);
    setSaveFeedback(null);
    setLocalError(null);
    clearError();
    hydratedProfileKeyRef.current = nextId === GUEST_ID ? GUEST_ID : '';
    if (nextId === GUEST_ID) {
      setMeasurementsCm({});
      setRawInputs({});
      setHasUnsavedChanges(false);
    } else {
      const target = profiles.find((p) => p.id === nextId);
      if (target) {
        const nextCm: Record<string, number> = { ...target.measurements };
        const nextRaw: Record<string, string> = {};
        for (const [k, v] of Object.entries(nextCm)) {
          nextRaw[k] = formatInputFromCm(v, unit);
        }
        setMeasurementsCm(nextCm);
        setRawInputs(nextRaw);
        setHasUnsavedChanges(false);
        hydratedProfileKeyRef.current = `${target.id}:${target.updatedAt?.getTime() ?? 0}`;
      }
    }
    updateUrlParams(category, nextId);
  };

  const handleUnitChange = (nextUnit: MeasurementUnit) => {
    setUnit(nextUnit);
  };

  const handleRawInputChange = (key: MeasurementKey, value: string) => {
    setRawInputs((prev) => ({ ...prev, [key]: value }));
    setSaveFeedback(null);
    setLocalError(null);
    setHasUnsavedChanges(true);

    const def = steps.find((s) => s.id === key);
    if (!def) return;

    const result = parseAndValidateMeasurement(value, unit, def, measurementsCm, language);
    setMeasurementsCm((prev) => {
      if (result.isEmpty || !result.isValid || result.valueCm === null) {
        if (!(key in prev)) return prev;
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return { ...prev, [key]: result.valueCm };
    });
  };

  const handleSave = async () => {
    if (!activeProfile) return;
    if (hasAnyHardError) {
      setLocalError(
        language === 'en'
          ? 'Please fix invalid numeric values highlighted in red before saving.'
          : 'กรุณาแก้ไขค่าตัวเลขที่ไม่ถูกต้อง (สีแดง) ก่อนบันทึก'
      );
      return;
    }
    if (totalValidCount === 0) {
      setLocalError(
        language === 'en'
          ? 'Enter at least one measurement value before saving.'
          : 'กรุณากรอกสัดส่วนอย่างน้อย 1 จุดก่อนบันทึก'
      );
      return;
    }

    setLocalError(null);
    setSaveFeedback(null);
    const ok = await saveProfileMeasurements(
      activeProfile.id,
      measurementsCm,
      toLastMeasuredCategory(category)
    );

    if (ok) {
      setHasUnsavedChanges(false);
      setSaveFeedback('success');
      hydratedProfileKeyRef.current = '';
    } else {
      setSaveFeedback('error');
    }
  };

  const activeLabel = language === 'en' ? currentStep.labelEn : currentStep.labelTh;
  const activeSecondaryLabel = language === 'en' ? currentStep.labelTh : currentStep.labelEn;
  const activeGroup = language === 'en' ? currentStep.groupEn : currentStep.groupTh;
  const activeInstruction =
    language === 'en' ? currentStep.instructionEn : currentStep.instructionTh;
  const activeTip = language === 'en' ? currentStep.tipEn : currentStep.tipTh;

  const isGuestMode = !user?.emailVerified || !activeProfile;
  const patternPreviewUrl = activeProfile
    ? `/pattern-preview?profileId=${activeProfile.id}&category=${category}`
    : `/pattern-preview?category=${category}`;

  return (
    <div className="space-y-6 sm:space-y-7">
      <PageHeader
        meta={t.measure.meta}
        title={t.measure.title}
        subtitle={t.measure.subtitle}
      />

      {/* Profile Selector / Guest Mode Bar */}
      <section className="border border-[#454545] bg-[#1B1C1F] rounded-[2px] p-4 sm:px-5 sm:py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-9 h-9 flex items-center justify-center border border-[#454545] rounded-[2px] text-[#C6FF00] shrink-0">
            <UserRound className="w-4 h-4" strokeWidth={1.9} />
          </div>

          {user?.emailVerified ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
              <label
                htmlFor="measure-profile-select"
                className="text-xs text-[#A0A0A5] whitespace-nowrap shrink-0"
              >
                {language === 'en' ? 'Active Profile' : 'โปรไฟล์ที่เลือก'}
              </label>
              <select
                id="measure-profile-select"
                value={selectedProfileId}
                onChange={(e) => handleProfileChange(e.target.value)}
                disabled={profilesLoading}
                className="min-h-[40px] px-3 bg-[#26272B] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-sm text-[#F5F5F5] outline-none min-w-0 w-full sm:max-w-xs"
              >
                <option value={GUEST_ID}>
                  {language === 'en'
                    ? 'Guest / Quick Measure (Not saved)'
                    : 'โหมดทดลองวัดตัว (ไม่บันทึก)'}
                </option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.hasMeasurements
                      ? language === 'en'
                        ? ' · Measured'
                        : ' · บันทึกแล้ว'
                      : ''}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-semibold text-[#F5F5F5]">
                {language === 'en'
                  ? 'Guest / Quick Measure Mode'
                  : 'โหมดทดลองวัดตัว (Guest / Quick Measure)'}
              </p>
              <p className="text-xs text-[#A0A0A5]">
                {language === 'en'
                  ? 'Test conversions and guides freely. Sign in to save measurements to your profile.'
                  : 'ทดลองวัดและแปลงหน่วยได้ทันที เข้าสู่ระบบด้วย Google เพื่อบันทึกลงโปรไฟล์'}
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!user ? (
            <Button
              variant="outline"
              size="sm"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              <span>{t.nav.signInGoogle}</span>
            </Button>
          ) : isGuestMode && profiles.length === 0 ? (
            <Link to="/profiles?new=1">
              <Button variant="outline" size="sm">
                <span>{language === 'en' ? 'Create Profile' : 'สร้างโปรไฟล์เพื่อบันทึก'}</span>
              </Button>
            </Link>
          ) : activeProfile ? (
            <Button
              variant="primary"
              size="sm"
              disabled={mutating || totalValidCount === 0 || hasAnyHardError}
              onClick={() => void handleSave()}
            >
              <Save className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
              <span>
                {mutating
                  ? language === 'en'
                    ? 'Saving...'
                    : 'กำลังบันทึก...'
                  : language === 'en'
                    ? 'Save Measurements'
                    : 'บันทึกสัดส่วน'}
              </span>
            </Button>
          ) : null}
        </div>
      </section>

      {/* Save Feedback / Safe Error Banner */}
      {saveFeedback === 'success' && (
        <div
          role="status"
          className="px-4 py-3 border border-[#C6FF00]/70 bg-[#C6FF00]/10 rounded-[2px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
        >
          <div className="flex items-center gap-2 text-[#C6FF00] font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={2.1} />
            <span>
              {language === 'en'
                ? 'Measurements saved successfully.'
                : 'บันทึกสัดส่วนเรียบร้อยแล้ว'}
            </span>
          </div>
          <Link
            to={patternPreviewUrl}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5F5F5] hover:text-[#C6FF00] underline whitespace-nowrap"
          >
            <span>
              {language === 'en' ? 'Open Pattern Preview' : 'ไปที่หน้า Pattern Preview'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {(localError || saveFeedback === 'error' || profilesError) && (
        <div
          role="alert"
          className="px-4 py-3 border border-[#FF4D4D]/60 bg-[#FF4D4D]/10 rounded-[2px] flex items-start justify-between gap-3 text-sm text-[#FF4D4D]"
        >
          <p className="font-medium min-w-0">
            {localError ?? t.profiles.errorSave}
          </p>
          <button
            type="button"
            onClick={() => {
              setLocalError(null);
              setSaveFeedback(null);
              clearError();
            }}
            className="text-xs underline shrink-0 cursor-pointer"
          >
            {t.profiles.dismissLabel}
          </button>
        </div>
      )}

      {/* Category & Unit Toolbar */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <SegmentedControl<GarmentCategory>
          ariaLabel={t.measure.categoryAria}
          value={category}
          onChange={handleCategoryChange}
          options={GARMENT_CATEGORIES.map((c) => ({
            value: c.id,
            label: t.garments[c.id].label,
          }))}
        />

        <div className="flex items-center gap-3 self-start md:self-auto">
          <span className="text-xs text-[#A0A0A5] whitespace-nowrap">{t.measure.unitLabel}</span>
          <SegmentedControl<MeasurementUnit>
            ariaLabel={t.measure.unitAria}
            size="sm"
            value={unit}
            onChange={handleUnitChange}
            options={[
              { value: 'cm', label: 'cm' },
              { value: 'inch', label: 'inch' },
            ]}
          />
        </div>
      </section>

      {/* Progress & Compact Direct-Jump Step Bar */}
      <section aria-label={t.measure.progressAria} className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-4 text-xs sm:text-sm">
          <span className="font-medium text-[#F5F5F5]">
            {t.measure.stepPrefix}{' '}
            <span className="font-mono text-[#C6FF00] tabular-nums">{stepIndex + 1}</span>
            {' / '}
            <span className="font-mono tabular-nums">{steps.length}</span>
            <span className="text-[#A0A0A5] ml-2">· {activeGroup}</span>
          </span>
          <span className="font-mono text-xs text-[#A0A0A5] tabular-nums whitespace-nowrap">
            {completedInCategoryCount}/{steps.length}{' '}
            {language === 'en' ? 'entered' : 'จุด'} · {progressPercent}%
          </span>
        </div>

        <div
          className="h-1.5 w-full bg-[#34353A] rounded-[2px] overflow-hidden"
          role="progressbar"
          aria-valuenow={stepIndex + 1}
          aria-valuemin={1}
          aria-valuemax={steps.length}
        >
          <div
            className="h-full bg-[#C6FF00] transition-transform duration-200 origin-left"
            style={{ transform: `scaleX(${(stepIndex + 1) / steps.length})` }}
          />
        </div>

        {/* Scrollable horizontal strip on mobile, clean wrapped grid on desktop */}
        <div className="flex overflow-x-auto pb-1 gap-1.5 sm:flex-wrap sm:overflow-visible -mx-1 px-1">
          {steps.map((step, idx) => {
            const isCurrent = idx === stepIndex;
            const v = validationByKey[step.id];
            const isFilled = v && !v.isEmpty && v.isValid && v.valueCm !== null;
            const hasErr = v && !v.isValid;
            const stepLabel = language === 'en' ? step.labelEn : step.labelTh;

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setStepIndex(idx)}
                className={[
                  'inline-flex items-center gap-1.5 min-h-[38px] px-2.5 py-1.5 rounded-[2px] border text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0',
                  isCurrent
                    ? 'border-[#C6FF00] bg-[#26272B] text-[#F5F5F5] font-semibold'
                    : hasErr
                      ? 'border-[#FF4D4D]/70 bg-[#FF4D4D]/10 text-[#FF4D4D]'
                      : isFilled
                        ? 'border-[#454545] bg-[#1B1C1F] text-[#F5F5F5] hover:border-[#C6FF00]/60'
                        : 'border-[#34353A] bg-[#1B1C1F] text-[#A0A0A5] hover:border-[#777777] hover:text-[#F5F5F5]',
                ].join(' ')}
              >
                <span className="font-mono tabular-nums text-[11px] text-[#777777]">
                  {idx + 1}
                </span>
                <span>{stepLabel}</span>
                {isFilled && (
                  <Check className="w-3 h-3 text-[#C6FF00] shrink-0" strokeWidth={2.5} />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Calm Measurement Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-5 items-stretch">
        {/* Instruction + Large Tabular Numeric Input + Prev/Next */}
        <div className="flex flex-col justify-between bg-[#26272B] border border-[#454545] rounded-[2px] p-5 sm:p-7 space-y-6">
          <div className="space-y-5">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#A0A0A5]">
                <span className="font-mono">{activeSecondaryLabel}</span>
                {currentStep.optional && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{t.measure.optional}</span>
                  </>
                )}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F5F5F5]">{activeLabel}</h2>
            </div>

            {/* Step Instructions */}
            <div className="py-3.5 border-y border-[#34353A] space-y-1">
              <p className="text-xs font-medium text-[#A0A0A5]">{t.measure.instructionHeading}</p>
              <p className="text-sm sm:text-base text-[#F5F5F5] leading-relaxed">
                {activeInstruction}
              </p>
            </div>

            {/* Large Tabular Numeric Input */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-3">
                <label
                  htmlFor="measurement-value-input"
                  className="text-sm font-medium text-[#F5F5F5]"
                >
                  {t.measure.inputLabel(unit)}
                </label>

                {currentValidation.convertedPreview && (
                  <span className="font-mono text-xs sm:text-sm text-[#A0A0A5] tabular-nums whitespace-nowrap">
                    {currentValidation.convertedPreview}
                  </span>
                )}
              </div>

              <div
                className={[
                  'flex items-stretch border rounded-[2px] bg-[#1B1C1F] transition-colors duration-150',
                  currentValidation.error
                    ? 'border-[#FF4D4D]'
                    : currentValidation.warning
                      ? 'border-[#F59E0B]'
                      : 'border-[#454545] focus-within:border-[#C6FF00]',
                ].join(' ')}
              >
                <input
                  id="measurement-value-input"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={currentRaw}
                  onChange={(e) => handleRawInputChange(currentStep.id, e.target.value)}
                  placeholder="0.0"
                  aria-invalid={Boolean(currentValidation.error)}
                  aria-describedby="measurement-validation-msg"
                  className="flex-1 min-w-0 min-h-[64px] px-4 sm:px-5 bg-transparent font-mono text-3xl sm:text-4xl font-semibold text-[#F5F5F5] placeholder:text-[#52535A] tabular-nums outline-none"
                />
                <div className="flex items-center px-4 sm:px-5 border-l border-[#34353A] text-base font-mono text-[#C6FF00] whitespace-nowrap shrink-0">
                  {unit}
                </div>
              </div>

              <div id="measurement-validation-msg" className="min-h-[20px]">
                {currentValidation.error ? (
                  <p className="text-xs sm:text-sm text-[#FF4D4D] font-medium flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                    <span>{currentValidation.error}</span>
                  </p>
                ) : currentValidation.warning ? (
                  <p className="text-xs sm:text-sm text-[#F59E0B] flex items-start gap-1.5 leading-snug">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" strokeWidth={2.1} />
                    <span>{currentValidation.warning}</span>
                  </p>
                ) : (
                  <p className="text-xs text-[#777777]">
                    {language === 'en'
                      ? 'Stored canonically in cm for consistent pattern drafting.'
                      : 'ระบบแปลงและจัดเก็บเป็นหน่วยเซนติเมตร (cm) มาตรฐานอัตโนมัติ'}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Previous / Next / Save Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-5 border-t border-[#34353A]">
            <Button
              variant="outline"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>{t.measure.prevBtn}</span>
            </Button>

            {stepIndex < steps.length - 1 ? (
              <Button
                variant="primary"
                onClick={() => setStepIndex((prev) => Math.min(steps.length - 1, prev + 1))}
              >
                <span>{t.measure.nextBtn}</span>
                <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={2} />
              </Button>
            ) : activeProfile ? (
              <Button
                variant="primary"
                disabled={mutating || totalValidCount === 0 || hasAnyHardError}
                onClick={() => void handleSave()}
              >
                <Save className="w-4 h-4 shrink-0" strokeWidth={2.1} />
                <span>
                  {mutating
                    ? language === 'en'
                      ? 'Saving...'
                      : 'กำลังบันทึก...'
                    : language === 'en'
                      ? 'Save Measurements'
                      : 'บันทึกสัดส่วน'}
                </span>
              </Button>
            ) : (
              <Link to={patternPreviewUrl}>
                <Button variant="secondary">
                  <span>{language === 'en' ? 'Pattern Preview' : 'ดู Pattern Preview'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={2} />
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Interactive SVG Body Guide */}
        <InteractiveBodyGuide
          activeKey={currentStep.id}
          defaultView={currentStep.defaultView}
          landmarkLabel={activeLabel}
          tipText={activeTip}
          language={language}
        />
      </section>
    </div>
  );
}
