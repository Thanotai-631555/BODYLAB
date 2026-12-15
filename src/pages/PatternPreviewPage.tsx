import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileDown,
  LogIn,
  QrCode,
  Ruler,
  Save,
  Send,
  UserRound,
} from 'lucide-react';
import { GARMENT_CATEGORIES } from '../constants/garments';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useProfiles } from '../context/ProfilesContext';
import {
  computeEaseBreakdown,
  DEFAULT_CUSTOM_EASE_CM,
  FIT_PRESETS,
  formatEaseSigned,
  formatWithUnit,
  getEaseForPreset,
  MEASUREMENT_KEY_LABELS,
  resolveEffectiveMeasurements,
} from '../utils/easeCalculator';
import {
  fromLastMeasuredCategory,
  toLastMeasuredCategory,
} from '../utils/measurementUtils';
import type {
  CustomEaseValues,
  FitPreset,
  GarmentCategory,
  MeasurementUnit,
  PatternViewMode,
} from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Button } from '../components/ui/Button';
import { PatternCanvas2D } from '../components/pattern/PatternCanvas2D';
import { FabricYardageCard } from '../components/pattern/FabricYardageCard';
import { PrintSpecSheetA4 } from '../components/export/PrintSpecSheetA4';
import { SharePatternModal } from '../components/export/SharePatternModal';
import { triggerA4Print } from '../utils/pdfExport';

const GUEST_ID = '__guest__';

function isValidCategory(value: string | null): value is GarmentCategory {
  return value === 'top' || value === 'trousers' || value === 'skirt';
}

export function PatternPreviewPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, authReady, authBusy, signInWithGoogle } = useAuth();
  const { unit, setUnit, dateFormat, language, t } = usePreferences();
  const {
    profiles,
    loading: profilesLoading,
    mutating,
    error: profilesError,
    clearError,
    savePatternSettings,
  } = useProfiles();

  const paramCat = searchParams.get('category');
  const paramProfileId = searchParams.get('profileId');

  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    paramProfileId || GUEST_ID
  );
  const [category, setCategory] = useState<GarmentCategory>(
    isValidCategory(paramCat) ? paramCat : 'top'
  );
  const [viewMode, setViewMode] = useState<PatternViewMode>('front');
  const [fitPreset, setFitPreset] = useState<FitPreset>('regular');
  const [customEase, setCustomEase] = useState<CustomEaseValues>({ ...DEFAULT_CUSTOM_EASE_CM });

  const [showDimensions, setShowDimensions] = useState(true);
  const [showGrainline, setShowGrainline] = useState(true);
  const [showSeamAllowance, setShowSeamAllowance] = useState(true);
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharePromptNote, setSharePromptNote] = useState(false);
  const [activeShareUrl, setActiveShareUrl] = useState<string | null>(null);
  const [mobileTableOpen, setMobileTableOpen] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<'success' | 'error' | null>(null);

  const hydratedSettingsRef = useRef<string>('');

  // Sync URL category
  useEffect(() => {
    if (isValidCategory(paramCat) && paramCat !== category) {
      setCategory(paramCat);
    }
  }, [paramCat, category]);

  // Sync profile selection from URL or sign-out cleanup
  useEffect(() => {
    if (!authReady) return;
    if (!user?.emailVerified) {
      if (selectedProfileId !== GUEST_ID) {
        setSelectedProfileId(GUEST_ID);
        hydratedSettingsRef.current = '';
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

  // Hydrate saved patternSettings when selecting a profile
  useEffect(() => {
    if (!activeProfile) return;
    const key = `${activeProfile.id}:${activeProfile.patternSettings?.updatedAt?.getTime() ?? 0}`;
    if (hydratedSettingsRef.current === key) return;

    hydratedSettingsRef.current = key;
    const ps = activeProfile.patternSettings;
    if (ps) {
      setFitPreset(ps.fitPreset);
      setCustomEase({ ...ps.customEase });
      setShowSeamAllowance(ps.showSeamAllowance);
      if (!paramCat) {
        setCategory(fromLastMeasuredCategory(ps.category));
      }
    }
  }, [activeProfile, paramCat]);

  const updateUrlParams = (nextCat: GarmentCategory, nextProfileId: string) => {
    const params: Record<string, string> = { category: nextCat };
    if (nextProfileId !== GUEST_ID) {
      params.profileId = nextProfileId;
    }
    setSearchParams(params, { replace: true });
  };

  const handleCategoryChange = (nextCat: GarmentCategory) => {
    setCategory(nextCat);
    setSaveFeedback(null);
    updateUrlParams(nextCat, selectedProfileId);
  };

  const handleProfileChange = (nextId: string) => {
    setSelectedProfileId(nextId);
    setSaveFeedback(null);
    clearError();
    hydratedSettingsRef.current = '';
    updateUrlParams(category, nextId);
  };

  const handlePresetClick = (preset: FitPreset) => {
    setFitPreset(preset);
    setSaveFeedback(null);
    if (preset !== 'custom') {
      const target = FIT_PRESETS.find((p) => p.id === preset);
      if (target) {
        setCustomEase({ ...target.easeCm });
      }
    }
  };

  const handleCustomEaseChange = (field: keyof CustomEaseValues, val: number) => {
    const clamped = Math.min(40, Math.max(0, Math.round(val * 2) / 2));
    setFitPreset('custom');
    setCustomEase((prev) => ({ ...prev, [field]: clamped }));
    setSaveFeedback(null);
  };

  const { effectiveCm, missingKeys, fallbackKeys, usingFallback } = useMemo(
    () => resolveEffectiveMeasurements(activeProfile?.measurements ?? null, category),
    [activeProfile, category]
  );

  const activeEaseCm = useMemo(
    () => getEaseForPreset(fitPreset, customEase),
    [fitPreset, customEase]
  );

  const breakdownRows = useMemo(
    () => computeEaseBreakdown(effectiveCm, fallbackKeys, category, activeEaseCm, language),
    [effectiveCm, fallbackKeys, category, activeEaseCm, language]
  );

  const handleSaveSettings = async () => {
    if (!activeProfile) return;
    setSaveFeedback(null);
    const ok = await savePatternSettings(activeProfile.id, {
      category: toLastMeasuredCategory(category),
      fitPreset,
      customEase: activeEaseCm,
      showSeamAllowance,
    });
    setSaveFeedback(ok ? 'success' : 'error');
  };

  const completeMeasureUrl = activeProfile
    ? `/measure?profileId=${activeProfile.id}&category=${category}`
    : `/measure?category=${category}`;

  const missingLabels = missingKeys.map((k) =>
    language === 'en' ? MEASUREMENT_KEY_LABELS[k].en : MEASUREMENT_KEY_LABELS[k].th
  );

  const easeControls: Array<{ key: keyof CustomEaseValues; labelTh: string; labelEn: string }> =
    category === 'top'
      ? [
          { key: 'bust', labelTh: 'เผื่อหลวมรอบอก', labelEn: 'Bust Ease' },
          { key: 'waist', labelTh: 'เผื่อหลวมรอบเอว', labelEn: 'Waist Ease' },
          { key: 'hip', labelTh: 'เผื่อหลวมรอบสะโพก', labelEn: 'Hip Ease' },
        ]
      : [
          { key: 'waist', labelTh: 'เผื่อหลวมรอบเอว', labelEn: 'Waist Ease' },
          { key: 'hip', labelTh: 'เผื่อหลวมรอบสะโพก', labelEn: 'Hip Ease' },
        ];

  const displayProfileName =
    activeProfile?.name ??
    (language === 'en' ? 'Size M Reference' : 'สัดส่วนมาตรฐาน Size M');

  return (
    <>
      <div className="no-print space-y-6">
        <PageHeader
          meta={t.pattern.meta}
          title={t.pattern.title}
          subtitle={t.pattern.subtitle}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={
                  activeProfile
                    ? `/collaboration?profileId=${activeProfile.id}&category=${category}`
                    : `/collaboration?category=${category}`
                }
              >
                <Button variant="outline" size="sm">
                  <Send className="w-3.5 h-3.5 shrink-0" strokeWidth={1.9} />
                  <span>{language === 'en' ? 'Submit' : 'ส่งตรวจ'}</span>
                </Button>
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (!user?.emailVerified || !activeProfile) {
                    setSharePromptNote(true);
                    return;
                  }
                  setSharePromptNote(false);
                  setShowShareModal(true);
                }}
              >
                <QrCode className="w-4 h-4 shrink-0" strokeWidth={1.9} />
                <span>{language === 'en' ? 'Share / QR' : 'แชร์ / QR'}</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => triggerA4Print(`BODY-LAB-${displayProfileName}`)}
              >
                <FileDown className="w-4 h-4 shrink-0" strokeWidth={2.1} />
                <span>{language === 'en' ? 'Export PDF / A4' : 'พิมพ์ / PDF (A4)'}</span>
              </Button>
            </div>
          }
        />

        {sharePromptNote && (
          <div
            role="status"
            className="px-4 py-3 bg-[#26272B] border border-[#C6FF00]/50 rounded-[2px] flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm"
          >
            <p className="text-[#F5F5F5]">
              {!user
                ? language === 'en'
                  ? 'Please sign in with Google and select a saved profile to create a share link & QR Code.'
                  : 'กรุณาเข้าสู่ระบบด้วย Google และเลือกโปรไฟล์ที่บันทึกไว้เพื่อสร้างลิงก์แชร์และ QR Code'
                : language === 'en'
                  ? 'Please select a saved profile above before generating a share link.'
                  : 'กรุณาเลือกโปรไฟล์ที่บันทึกไว้ด้านบนก่อนสร้างลิงก์แชร์และ QR Code'}
            </p>
            <button
              type="button"
              onClick={() => setSharePromptNote(false)}
              className="text-xs text-[#C6FF00] hover:underline cursor-pointer whitespace-nowrap"
            >
              {t.pattern.acknowledgeBtn}
            </button>
          </div>
        )}

      {/* Profile Selector / Guest Fallback Bar */}
      <section className="border border-[#454545] bg-[#1B1C1F] rounded-[2px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-9 h-9 flex items-center justify-center border border-[#454545] rounded-[2px] text-[#C6FF00] shrink-0">
            <UserRound className="w-4 h-4" strokeWidth={1.9} />
          </div>

          {user?.emailVerified ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
              <label
                htmlFor="pattern-profile-select"
                className="text-xs text-[#A0A0A5] whitespace-nowrap shrink-0"
              >
                {language === 'en' ? 'Profile' : 'โปรไฟล์'}
              </label>
              <select
                id="pattern-profile-select"
                value={selectedProfileId}
                onChange={(e) => handleProfileChange(e.target.value)}
                disabled={profilesLoading}
                className="min-h-[40px] px-3 bg-[#26272B] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-sm text-[#F5F5F5] outline-none w-full sm:max-w-xs"
              >
                <option value={GUEST_ID}>
                  {language === 'en'
                    ? 'Demo Reference (Size M)'
                    : 'สัดส่วนมาตรฐานจำลอง (Size M)'}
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
                  ? 'Guest Preview · Size M Reference'
                  : 'โหมดทดลองดูแบบ · อ้างอิงสัดส่วนมาตรฐาน Size M'}
              </p>
              <p className="text-xs text-[#A0A0A5]">
                {language === 'en'
                  ? 'Sign in with Google to preview and save patterns for your saved profiles.'
                  : 'เข้าสู่ระบบด้วย Google เพื่อดึงสัดส่วนจริงและบันทึกการตั้งค่าแพทเทิร์น'}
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
          ) : activeProfile ? (
            <Button
              variant="primary"
              size="sm"
              disabled={mutating}
              onClick={() => void handleSaveSettings()}
            >
              <Save className="w-3.5 h-3.5 shrink-0" strokeWidth={2.1} />
              <span>
                {mutating
                  ? language === 'en'
                    ? 'Saving...'
                    : 'กำลังบันทึก...'
                  : language === 'en'
                    ? 'Save Settings'
                    : 'บันทึกการตั้งค่า'}
              </span>
            </Button>
          ) : null}
        </div>
      </section>

      {/* Non-blocking Missing Measurements Notice */}
      {activeProfile && usingFallback && (
        <div
          role="status"
          className="px-4 py-3 border border-[#F59E0B]/60 bg-[#F59E0B]/10 rounded-[2px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm"
        >
          <div className="flex items-start gap-2 text-[#F59E0B]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2} />
            <div className="space-y-0.5">
              <p className="font-semibold">
                {language === 'en'
                  ? 'Some measurements are missing — using Size M fallback for preview'
                  : 'สัดส่วนยังไม่ครบบางจุด ระบบใช้ค่าอ้างอิง Size M แทนชั่วคราว'}
              </p>
              <p className="text-[#D1D1D6] text-xs">
                {language === 'en' ? 'Missing: ' : 'จุดที่ยังไม่ได้วัด: '}
                {missingLabels.join(', ')}
              </p>
            </div>
          </div>

          <Link to={completeMeasureUrl} className="shrink-0">
            <Button variant="outline" size="sm">
              <Ruler className="w-3.5 h-3.5 shrink-0" />
              <span>
                {language === 'en' ? 'Complete Measurements' : 'ไปวัดตัวเพิ่มเติม'}
              </span>
            </Button>
          </Link>
        </div>
      )}

      {/* Save Feedback */}
      {saveFeedback === 'success' && (
        <div
          role="status"
          className="px-4 py-2.5 border border-[#C6FF00]/70 bg-[#C6FF00]/10 rounded-[2px] flex items-center gap-2 text-xs sm:text-sm text-[#C6FF00] font-medium"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            {language === 'en'
              ? 'Pattern settings saved to profile.'
              : 'บันทึกการตั้งค่าแพทเทิร์นลงโปรไฟล์แล้ว'}
          </span>
        </div>
      )}

      {(saveFeedback === 'error' || profilesError) && (
        <div
          role="alert"
          className="px-4 py-2.5 border border-[#FF4D4D]/60 bg-[#FF4D4D]/10 rounded-[2px] flex items-center justify-between gap-2 text-xs sm:text-sm text-[#FF4D4D]"
        >
          <span>{t.profiles.errorSave}</span>
          <button
            type="button"
            onClick={() => {
              setSaveFeedback(null);
              clearError();
            }}
            className="underline cursor-pointer text-xs"
          >
            {t.profiles.dismissLabel}
          </button>
        </div>
      )}

      {/* Category & Unit Bar */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <SegmentedControl<GarmentCategory>
          ariaLabel={t.pattern.categoryAria}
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
            onChange={(u) => setUnit(u)}
            options={[
              { value: 'cm', label: 'cm' },
              { value: 'inch', label: 'inch' },
            ]}
          />
        </div>
      </section>

      {/* Main Split Workspace: Controls & Breakdown (Left) | 2D Drafting Canvas (Right) */}
      <section className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-5 items-start">
        {/* Left Panel: Fit Presets, Custom Ease & Breakdown Table */}
        <div className="space-y-4">
          {/* Fit Presets */}
          <div className="border border-[#454545] bg-[#26272B] rounded-[2px] p-4 sm:p-5 space-y-4">
            <div className="space-y-0.5">
              <h2 className="text-sm font-bold text-[#F5F5F5]">
                {language === 'en' ? 'Fit Silhouette & Ease' : 'รูปทรงและค่าเผื่อหลวม'}
              </h2>
              <p className="text-xs text-[#A0A0A5]">
                {language === 'en'
                  ? 'Select a preset or fine-tune custom ease in real time.'
                  : 'เลือกรูปทรงสำเร็จรูปหรือปรับค่าเผื่อหลวมเองได้ทันที'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {FIT_PRESETS.map((preset) => {
                const active = fitPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePresetClick(preset.id)}
                    className={[
                      'text-left p-2.5 rounded-[2px] border transition-colors cursor-pointer space-y-0.5',
                      active
                        ? 'border-[#C6FF00] bg-[#C6FF00]/10 text-[#F5F5F5]'
                        : 'border-[#454545] bg-[#1B1C1F] text-[#A0A0A5] hover:border-[#777777] hover:text-[#F5F5F5]',
                    ].join(' ')}
                  >
                    <p
                      className={`text-xs font-bold ${
                        active ? 'text-[#C6FF00]' : 'text-[#F5F5F5]'
                      }`}
                    >
                      {language === 'en' ? preset.labelEn : preset.labelTh}
                    </p>
                    <p className="text-[11px] text-[#A0A0A5] leading-snug">
                      {language === 'en' ? preset.descEn : preset.descTh}
                    </p>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => handlePresetClick('custom')}
                className={[
                  'text-left p-2.5 rounded-[2px] border transition-colors cursor-pointer space-y-0.5',
                  fitPreset === 'custom'
                    ? 'border-[#C6FF00] bg-[#C6FF00]/10 text-[#F5F5F5]'
                    : 'border-[#454545] bg-[#1B1C1F] text-[#A0A0A5] hover:border-[#777777] hover:text-[#F5F5F5]',
                ].join(' ')}
              >
                <p
                  className={`text-xs font-bold ${
                    fitPreset === 'custom' ? 'text-[#C6FF00]' : 'text-[#F5F5F5]'
                  }`}
                >
                  {language === 'en' ? 'Custom' : 'กำหนดเอง'}
                </p>
                <p className="text-[11px] text-[#A0A0A5] leading-snug">
                  {language === 'en'
                    ? 'Manual ease sliders'
                    : 'ปรับค่าเผื่อหลวมด้วยตัวเอง'}
                </p>
              </button>
            </div>

            {/* Ease Sliders / Steppers */}
            <div className="pt-3 border-t border-[#34353A] space-y-3">
              {easeControls.map((ctrl) => {
                const valueCm = activeEaseCm[ctrl.key];
                return (
                  <div key={ctrl.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor={`ease-${ctrl.key}`} className="text-[#F5F5F5] font-medium">
                        {language === 'en' ? ctrl.labelEn : ctrl.labelTh}
                      </label>
                      <span className="font-mono text-[#C6FF00] tabular-nums font-semibold">
                        {formatEaseSigned(valueCm, unit)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCustomEaseChange(ctrl.key, valueCm - 1)}
                        className="w-7 h-7 flex items-center justify-center border border-[#454545] rounded-[2px] text-xs font-mono text-[#F5F5F5] hover:border-[#C6FF00] cursor-pointer shrink-0"
                        aria-label={`Decrease ${ctrl.labelEn}`}
                      >
                        −
                      </button>
                      <input
                        id={`ease-${ctrl.key}`}
                        type="range"
                        min={0}
                        max={30}
                        step={0.5}
                        value={valueCm}
                        onChange={(e) =>
                          handleCustomEaseChange(ctrl.key, Number(e.target.value))
                        }
                        className="flex-1 accent-[#C6FF00] cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => handleCustomEaseChange(ctrl.key, valueCm + 1)}
                        className="w-7 h-7 flex items-center justify-center border border-[#454545] rounded-[2px] text-xs font-mono text-[#F5F5F5] hover:border-[#C6FF00] cursor-pointer shrink-0"
                        aria-label={`Increase ${ctrl.labelEn}`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Summary Breakdown Table (Collapsible on Mobile, Always Open on Desktop) */}
          <div className="border border-[#454545] bg-[#26272B] rounded-[2px] overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileTableOpen((o) => !o)}
              className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left bg-[#1B1C1F] border-b border-[#34353A] lg:cursor-default cursor-pointer"
            >
              <span className="text-sm font-bold text-[#F5F5F5]">
                {language === 'en' ? 'Dimension Breakdown' : 'ตารางเปรียบเทียบขนาด'}
              </span>
              <span className="lg:hidden text-[#A0A0A5]">
                {mobileTableOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </span>
            </button>

            <div className={mobileTableOpen ? 'block' : 'hidden lg:block'}>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#34353A] text-[#A0A0A5] text-left">
                      <th className="py-2.5 pl-4 pr-2 font-medium">
                        {language === 'en' ? 'Point' : 'ตำแหน่ง'}
                      </th>
                      <th className="py-2.5 px-2 font-medium text-right">
                        {language === 'en' ? 'Body' : 'ตัวจริง'}
                      </th>
                      <th className="py-2.5 px-2 font-medium text-right">
                        {language === 'en' ? 'Ease' : 'เผื่อ'}
                      </th>
                      <th className="py-2.5 pl-2 pr-4 font-medium text-right text-[#C6FF00]">
                        {language === 'en' ? 'Pattern' : 'สำเร็จ'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#34353A]">
                    {breakdownRows.map((row) => (
                      <tr key={row.key}>
                        <td className="py-2.5 pl-4 pr-2 text-[#F5F5F5] whitespace-nowrap">
                          {row.label}
                          {row.isFallback && (
                            <span
                              className="ml-1 text-[10px] text-[#F59E0B] font-mono"
                              title={language === 'en' ? 'Fallback Size M' : 'ค่าอ้างอิง Size M'}
                            >
                              *
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono text-[#A0A0A5] tabular-nums whitespace-nowrap">
                          {formatWithUnit(row.bodyCm, unit)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono text-[#D1D1D6] tabular-nums whitespace-nowrap">
                          {formatEaseSigned(row.easeCm, unit)}
                        </td>
                        <td className="py-2.5 pl-2 pr-4 text-right font-mono text-[#C6FF00] font-semibold tabular-nums whitespace-nowrap">
                          {formatWithUnit(row.finalCm, unit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {usingFallback && (
                <p className="px-4 py-2 text-[11px] text-[#777777] border-t border-[#34353A]">
                  *{' '}
                  {language === 'en'
                    ? 'Standard Size M reference value'
                    : 'อ้างอิงค่ามาตรฐาน Size M'}
                </p>
              )}
            </div>
          </div>

          <p className="text-[11px] text-[#777777] leading-relaxed">{t.pattern.disclaimer}</p>
        </div>

        {/* Right Panel: Interactive 2D Pattern Controls & Canvas */}
        <div className="space-y-3 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <SegmentedControl<PatternViewMode>
              ariaLabel={t.pattern.sideAria}
              size="sm"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'front', label: language === 'en' ? 'Front' : 'ชิ้นหน้า' },
                { value: 'back', label: language === 'en' ? 'Back' : 'ชิ้นหลัง' },
                { value: 'both', label: language === 'en' ? 'Split' : 'เปรียบเทียบคู่' },
              ]}
            />

            {/* Technical Overlay Toggles */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowDimensions((v) => !v)}
                className={[
                  'px-2.5 py-1.5 rounded-[2px] border transition-colors cursor-pointer whitespace-nowrap',
                  showDimensions
                    ? 'border-[#C6FF00] text-[#C6FF00] bg-[#C6FF00]/10 font-medium'
                    : 'border-[#454545] text-[#A0A0A5] hover:text-[#F5F5F5]',
                ].join(' ')}
              >
                {language === 'en' ? 'Dimensions' : 'เส้นบอกขนาด'}
              </button>
              <button
                type="button"
                onClick={() => setShowGrainline((v) => !v)}
                className={[
                  'px-2.5 py-1.5 rounded-[2px] border transition-colors cursor-pointer whitespace-nowrap',
                  showGrainline
                    ? 'border-[#C6FF00] text-[#C6FF00] bg-[#C6FF00]/10 font-medium'
                    : 'border-[#454545] text-[#A0A0A5] hover:text-[#F5F5F5]',
                ].join(' ')}
              >
                {language === 'en' ? 'Grainline' : 'เส้นเกรนผ้า'}
              </button>
              <button
                type="button"
                onClick={() => setShowSeamAllowance((v) => !v)}
                className={[
                  'px-2.5 py-1.5 rounded-[2px] border transition-colors cursor-pointer whitespace-nowrap',
                  showSeamAllowance
                    ? 'border-[#C6FF00] text-[#C6FF00] bg-[#C6FF00]/10 font-medium'
                    : 'border-[#454545] text-[#A0A0A5] hover:text-[#F5F5F5]',
                ].join(' ')}
              >
                {language === 'en' ? '1.5 cm SA' : 'เผื่อเย็บ 1.5 cm'}
              </button>
            </div>
          </div>

          <PatternCanvas2D
            category={category}
            viewMode={viewMode}
            effectiveCm={effectiveCm}
            easeCm={activeEaseCm}
            unit={unit}
            language={language}
            showDimensions={showDimensions}
            showGrainline={showGrainline}
            showSeamAllowance={showSeamAllowance}
          />
        </div>
      </section>

      {/* Fabric Yardage Estimator (Module 7) */}
      <FabricYardageCard
        category={category}
        effectiveCm={effectiveCm}
        easeCm={activeEaseCm}
        unit={unit}
        language={language}
      />
      </div>

      {/* Share QR Modal */}
      {user?.emailVerified && activeProfile && (
        <SharePatternModal
          open={showShareModal}
          onClose={() => setShowShareModal(false)}
          ownerUid={user.uid}
          profileId={activeProfile.id}
          profileName={activeProfile.name}
          category={toLastMeasuredCategory(category)}
          fitPreset={fitPreset}
          measurementsCm={activeProfile.measurements}
          customEaseCm={activeEaseCm}
          showSeamAllowance={showSeamAllowance}
          dateFormat={dateFormat}
          language={language}
          onActiveShareChange={setActiveShareUrl}
        />
      )}

      {/* White-Paper A4 Print Spec Sheet (visible strictly in @media print) */}
      <PrintSpecSheetA4
        profileName={displayProfileName}
        profileNote={activeProfile?.note}
        category={category}
        fitPreset={fitPreset}
        effectiveCm={effectiveCm}
        fallbackKeys={fallbackKeys}
        easeCm={activeEaseCm}
        showSeamAllowance={showSeamAllowance}
        unit={unit}
        dateFormat={dateFormat}
        language={language}
        shareUrl={activeShareUrl}
      />
    </>
  );
}
