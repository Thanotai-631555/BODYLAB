import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  ExternalLink,
  LogIn,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useProfiles } from '../context/ProfilesContext';
import {
  buildReviewUrl,
  createSubmission,
  deleteSubmission,
  extractSubmissionIdFromInput,
  listInstructorSubmissions,
  listStudentSubmissions,
} from '../services/collaborationService';
import {
  DEFAULT_CUSTOM_EASE_CM,
  FIT_PRESETS,
  getEaseForPreset,
  resolveEffectiveMeasurements,
} from '../utils/easeCalculator';
import { calculateFabricYardage, FABRIC_WIDTH_PRESETS } from '../utils/fabricCalculator';
import { fromLastMeasuredCategory, toLastMeasuredCategory } from '../utils/measurementUtils';
import { formatDateWithEra } from '../utils/date';
import type {
  CollaborationSubmission,
  FitPreset,
  GarmentCategory,
  SubmissionStatus,
} from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';

function isValidCat(val: string | null): val is GarmentCategory {
  return val === 'top' || val === 'trousers' || val === 'skirt';
}

function StatusBadge({
  status,
  language,
}: {
  status: SubmissionStatus;
  language: 'th' | 'en';
}) {
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-[#C6FF00] text-[#202124] text-[11px] font-bold whitespace-nowrap">
        <CheckCircle2 className="w-3 h-3 shrink-0" strokeWidth={2.2} />
        <span>{language === 'en' ? 'Approved' : 'อนุมัติแล้ว'}</span>
      </span>
    );
  }
  if (status === 'revision_requested') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-[#FF4D4D]/15 border border-[#FF4D4D]/60 text-[#FF4D4D] text-[11px] font-semibold whitespace-nowrap">
        <AlertCircle className="w-3 h-3 shrink-0" strokeWidth={2} />
        <span>{language === 'en' ? 'Needs Revision' : 'แก้ไขเพิ่มเติม'}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-[#F59E0B]/15 border border-[#F59E0B]/50 text-[#F59E0B] text-[11px] font-semibold whitespace-nowrap">
      <Clock className="w-3 h-3 shrink-0" strokeWidth={2} />
      <span>{language === 'en' ? 'Pending Review' : 'รอตรวจ'}</span>
    </span>
  );
}

export function CollaborationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, authReady, authBusy, signInWithGoogle } = useAuth();
  const { dateFormat, language, t } = usePreferences();
  const { profiles, loading: profilesLoading } = useProfiles();

  const paramProfileId = searchParams.get('profileId');
  const paramCat = searchParams.get('category');

  const [selectedProfileId, setSelectedProfileId] = useState<string>(paramProfileId ?? '');
  const [category, setCategory] = useState<GarmentCategory>(
    isValidCat(paramCat) ? paramCat : 'top'
  );
  const [fitPreset, setFitPreset] = useState<FitPreset>('regular');
  const [fabricWidthPreset, setFabricWidthPreset] = useState<'45' | '60'>('45');
  const [directional, setDirectional] = useState<boolean>(false);

  const [studentLabel, setStudentLabel] = useState<string>('');
  const [courseTitle, setCourseTitle] = useState<string>('');
  const [studentNote, setStudentNote] = useState<string>('');

  const [lookupInput, setLookupInput] = useState<string>('');
  const [lookupError, setLookupError] = useState<boolean>(false);

  const [studentItems, setStudentItems] = useState<CollaborationSubmission[]>([]);
  const [reviewedItems, setReviewedItems] = useState<CollaborationSubmission[]>([]);
  const [loadingLists, setLoadingLists] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [newlyCreated, setNewlyCreated] = useState<CollaborationSubmission | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Default student label from display name (never email)
  useEffect(() => {
    if (user?.displayName && !studentLabel) {
      setStudentLabel(user.displayName);
    }
  }, [user?.displayName, studentLabel]);

  // Select default profile when loaded
  useEffect(() => {
    if (selectedProfileId && profiles.some((p) => p.id === selectedProfileId)) return;
    if (paramProfileId && profiles.some((p) => p.id === paramProfileId)) {
      setSelectedProfileId(paramProfileId);
      return;
    }
    if (profiles.length > 0) {
      const measured = profiles.find((p) => p.hasMeasurements) ?? profiles[0];
      setSelectedProfileId(measured.id);
    }
  }, [profiles, paramProfileId, selectedProfileId]);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === selectedProfileId) ?? null,
    [profiles, selectedProfileId]
  );

  // Sync preset from selected profile when available
  useEffect(() => {
    if (!activeProfile?.patternSettings) return;
    setFitPreset(activeProfile.patternSettings.fitPreset);
    if (!paramCat) {
      setCategory(fromLastMeasuredCategory(activeProfile.patternSettings.category));
    }
  }, [activeProfile?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeEaseCm = useMemo(
    () =>
      getEaseForPreset(
        fitPreset,
        activeProfile?.patternSettings?.customEase ?? DEFAULT_CUSTOM_EASE_CM
      ),
    [fitPreset, activeProfile]
  );

  const { effectiveCm } = useMemo(
    () => resolveEffectiveMeasurements(activeProfile?.measurements ?? null, category),
    [activeProfile, category]
  );

  const yardage = useMemo(
    () =>
      calculateFabricYardage({
        category,
        effectiveCm,
        easeCm: activeEaseCm,
        fabricWidthCm: FABRIC_WIDTH_PRESETS[fabricWidthPreset],
        directional,
        includeSleeves: category === 'top',
      }),
    [category, effectiveCm, activeEaseCm, fabricWidthPreset, directional]
  );

  const refreshLists = useCallback(async () => {
    if (!user?.emailVerified) {
      setStudentItems([]);
      setReviewedItems([]);
      return;
    }
    setLoadingLists(true);
    try {
      const [mine, reviewed] = await Promise.all([
        listStudentSubmissions(user.uid),
        listInstructorSubmissions(user.uid),
      ]);
      setStudentItems(mine);
      setReviewedItems(reviewed);
    } finally {
      setLoadingLists(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authReady) return;
    void refreshLists();
  }, [authReady, refreshLists]);

  const handleCopyLink = async (submissionId: string) => {
    try {
      await navigator.clipboard.writeText(buildReviewUrl(submissionId));
      setCopiedId(submissionId);
      setTimeout(() => setCopiedId((curr) => (curr === submissionId ? null : curr)), 2200);
    } catch {
      // Fallback ignored silently inside restricted clipboard contexts
    }
  };

  const handleCreateSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!user?.emailVerified || !activeProfile) return;

    const label = studentLabel.trim();
    const course = courseTitle.trim();
    if (!label || !course) {
      setSubmitError(
        language === 'en'
          ? 'Please enter both your name/student ID and course/assignment title.'
          : 'กรุณากรอกชื่อ/รหัสนักศึกษา และชื่อรายวิชาหรือชิ้นงาน'
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await createSubmission({
        studentUid: user.uid,
        studentLabel: label,
        courseTitle: course,
        profileId: activeProfile.id,
        profileName: activeProfile.name,
        category: toLastMeasuredCategory(category),
        fitPreset,
        measurementsCm: activeProfile.measurements,
        customEaseCm: activeEaseCm,
        showSeamAllowance: activeProfile.patternSettings?.showSeamAllowance ?? true,
        yardageSummary: {
          fabricWidthCm: yardage.fabricWidthCm,
          directional: yardage.directional,
          meters: yardage.metersCut,
          yards: yardage.yardsCut,
        },
        studentNote,
      });

      if (!created) {
        setSubmitError(
          language === 'en'
            ? 'Could not create submission. Please verify your connection and try again.'
            : 'ไม่สามารถสร้างรายการส่งงานได้ กรุณาตรวจสอบการเชื่อมต่อและลองใหม่อีกครั้ง'
        );
        return;
      }

      setNewlyCreated(created);
      setStudentNote('');
      setStudentItems((prev) => [created, ...prev]);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSubmission = async (item: CollaborationSubmission) => {
    if (item.status === 'approved') return;
    setDeletingId(item.submissionId);
    try {
      const ok = await deleteSubmission(item.submissionId);
      if (ok) {
        setStudentItems((prev) => prev.filter((x) => x.submissionId !== item.submissionId));
        if (newlyCreated?.submissionId === item.submissionId) {
          setNewlyCreated(null);
        }
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleInstructorLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractSubmissionIdFromInput(lookupInput);
    if (!id) {
      setLookupError(true);
      return;
    }
    setLookupError(false);
    navigate(`/review/${encodeURIComponent(id)}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta={language === 'en' ? 'Collaboration & Review · Module 7' : 'ส่งงาน & ตรวจงาน · Module 7'}
        title={language === 'en' ? 'Student–Teacher Review' : 'ส่งงาน / ตรวจงานแพทเทิร์น'}
        subtitle={
          language === 'en'
            ? 'Submit measurement snapshots and yardage estimates to an instructor via link or QR Code, or open a submission code to review.'
            : 'ส่งข้อมูลสัดส่วนและปริมาณผ้าให้อาจารย์ตรวจผ่านลิงก์หรือ QR Code หรือใส่รหัสส่งงานเพื่อเข้าหน้าตรวจ'
        }
      />

      {!authReady ? (
        <div className="border border-[#454545] bg-[#1B1C1F] rounded-[2px] p-8 text-center text-sm text-[#A0A0A5]">
          {t.settings.authLoading}
        </div>
      ) : !user ? (
        <section className="border border-[#454545] bg-[#26272B] rounded-[2px] p-8 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 mx-auto flex items-center justify-center border border-[#454545] bg-[#1B1C1F] rounded-[2px] text-[#C6FF00]">
            <Send className="w-5 h-5" strokeWidth={1.9} />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="text-lg font-bold text-[#F5F5F5]">
              {language === 'en'
                ? 'Sign in with Google to submit or review work'
                : 'เข้าสู่ระบบด้วย Google เพื่อส่งงานหรือตรวจงาน'}
            </h2>
            <p className="text-sm text-[#A0A0A5] leading-relaxed">
              {language === 'en'
                ? 'Submissions are stored securely outside your private profiles tree. Both students and instructors sign in with Google to prevent self-approval.'
                : 'งานที่ส่งจะถูกเก็บแยกจากฐานข้อมูลส่วนตัวเพื่อความปลอดภัย ทั้งนักศึกษาและอาจารย์ต้องเข้าสู่ระบบด้วย Google เพื่อยืนยันผู้ตรวจและป้องกันการอนุมัติตัวเอง'}
            </p>
          </div>
          <Button
            variant="primary"
            disabled={authBusy}
            onClick={() => void signInWithGoogle()}
          >
            <LogIn className="w-4 h-4 shrink-0" strokeWidth={2.1} />
            <span>{t.nav.signInGoogle}</span>
          </Button>
        </section>
      ) : !user.emailVerified ? (
        <div className="border border-[#F59E0B]/60 bg-[#F59E0B]/10 rounded-[2px] p-4 text-sm text-[#F59E0B]">
          {t.settings.unverifiedEmailNote}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Instructor Quick Lookup Bar */}
          <section className="border border-[#454545] bg-[#1B1C1F] rounded-[2px] p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-[#C6FF00] shrink-0" strokeWidth={2} />
              <h2 className="text-sm font-bold text-[#F5F5F5]">
                {language === 'en'
                  ? 'Instructor Review Lookup'
                  : 'สำหรับอาจารย์ผู้ตรวจ — เปิดงานจากรหัสหรือลิงก์'}
              </h2>
            </div>

            <form onSubmit={handleInstructorLookup} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => {
                  setLookupInput(e.target.value);
                  if (lookupError) setLookupError(false);
                }}
                placeholder={
                  language === 'en'
                    ? 'Paste submission code or /review/... link'
                    : 'วางรหัสส่งงาน หรือ URL ลิงก์ /review/...'
                }
                aria-label={language === 'en' ? 'Submission code or link' : 'รหัสส่งงานหรือลิงก์'}
                className="flex-1 min-h-[42px] px-3 bg-[#26272B] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-sm font-mono text-[#F5F5F5] outline-none"
              />
              <Button type="submit" variant="primary" size="md">
                <ExternalLink className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>{language === 'en' ? 'Open Review' : 'เปิดหน้าตรวจ'}</span>
              </Button>
            </form>
            {lookupError && (
              <p className="text-xs text-[#FF4D4D]">
                {language === 'en'
                  ? 'Invalid submission code or link. Please paste the full link or UUID code.'
                  : 'รูปแบบรหัสส่งงานหรือลิงก์ไม่ถูกต้อง กรุณาวางรหัสส่งงานให้ครบถ้วน'}
              </p>
            )}
          </section>

          {/* Main Grid: Student Submit Form | Newly Generated QR */}
          <section className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-5 items-start">
            <form
              onSubmit={handleCreateSubmission}
              className="border border-[#454545] bg-[#26272B] rounded-[2px] p-4 sm:p-6 space-y-4"
            >
              <div className="space-y-0.5 pb-3 border-b border-[#34353A]">
                <h2 className="text-base font-bold text-[#F5F5F5]">
                  {language === 'en' ? 'Submit Pattern for Review' : 'ส่งงานแพทเทิร์นให้อาจารย์ตรวจ'}
                </h2>
                <p className="text-xs text-[#A0A0A5]">
                  {language === 'en'
                    ? 'Creates an isolated snapshot. No email addresses are shared.'
                    : 'ระบบจะสร้างสำเนาข้อมูลสำหรับตรวจโดยไม่เปิดเผยอีเมลหรือโปรไฟล์ส่วนตัวอื่นของคุณ'}
                </p>
              </div>

              {profiles.length === 0 && !profilesLoading ? (
                <div className="border border-[#454545] bg-[#1B1C1F] rounded-[2px] p-5 text-center space-y-3">
                  <p className="text-sm text-[#D1D1D6]">
                    {language === 'en'
                      ? 'Create a measurement profile first before submitting work.'
                      : 'กรุณาสร้างโปรไฟล์สัดส่วนอย่างน้อย 1 รายการก่อนส่งงาน'}
                  </p>
                  <Link to="/profiles">
                    <Button variant="primary" size="sm">
                      {t.profiles.createFirstBtn}
                    </Button>
                  </Link>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label htmlFor="sub-student-label" className="text-xs font-medium text-[#D1D1D6]">
                        {language === 'en' ? 'Student Name / ID *' : 'ชื่อ / รหัสนักศึกษา *'}
                      </label>
                      <input
                        id="sub-student-label"
                        type="text"
                        maxLength={100}
                        required
                        value={studentLabel}
                        onChange={(e) => setStudentLabel(e.target.value)}
                        placeholder={language === 'en' ? 'e.g., 66010234 — Niran' : 'เช่น 66010234 — นิรันดร์'}
                        className="w-full min-h-[42px] px-3 bg-[#1B1C1F] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-sm text-[#F5F5F5] outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="sub-course" className="text-xs font-medium text-[#D1D1D6]">
                        {language === 'en' ? 'Course / Assignment *' : 'รายวิชา / ชื่อชิ้นงาน *'}
                      </label>
                      <input
                        id="sub-course"
                        type="text"
                        maxLength={120}
                        required
                        value={courseTitle}
                        onChange={(e) => setCourseTitle(e.target.value)}
                        placeholder={language === 'en' ? 'e.g., FD302 — Bodice Block' : 'เช่น FD302 — แพทเทิร์นเสื้อมาตรฐาน'}
                        className="w-full min-h-[42px] px-3 bg-[#1B1C1F] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-sm text-[#F5F5F5] outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5 sm:col-span-1">
                      <label htmlFor="sub-profile" className="text-xs font-medium text-[#D1D1D6]">
                        {language === 'en' ? 'Profile' : 'โปรไฟล์สัดส่วน'}
                      </label>
                      <select
                        id="sub-profile"
                        value={selectedProfileId}
                        onChange={(e) => setSelectedProfileId(e.target.value)}
                        disabled={profilesLoading}
                        className="w-full min-h-[42px] px-3 bg-[#1B1C1F] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-sm text-[#F5F5F5] outline-none"
                      >
                        {profiles.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="sub-category" className="text-xs font-medium text-[#D1D1D6]">
                        {language === 'en' ? 'Category' : 'หมวดหมู่เสื้อผ้า'}
                      </label>
                      <select
                        id="sub-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value as GarmentCategory)}
                        className="w-full min-h-[42px] px-3 bg-[#1B1C1F] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-sm text-[#F5F5F5] outline-none"
                      >
                        <option value="top">{t.garments.top.label}</option>
                        <option value="trousers">{t.garments.trousers.label}</option>
                        <option value="skirt">{t.garments.skirt.label}</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="sub-fit" className="text-xs font-medium text-[#D1D1D6]">
                        {language === 'en' ? 'Fit Preset' : 'ทรงเสื้อผ้า'}
                      </label>
                      <select
                        id="sub-fit"
                        value={fitPreset}
                        onChange={(e) => setFitPreset(e.target.value as FitPreset)}
                        className="w-full min-h-[42px] px-3 bg-[#1B1C1F] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-sm text-[#F5F5F5] outline-none"
                      >
                        {FIT_PRESETS.map((fp) => (
                          <option key={fp.id} value={fp.id}>
                            {language === 'en' ? fp.labelEn : fp.labelTh}
                          </option>
                        ))}
                        <option value="custom">{language === 'en' ? 'Custom' : 'กำหนดเอง'}</option>
                      </select>
                    </div>
                  </div>

                  {/* Quick Yardage Summary Picker */}
                  <div className="border border-[#454545] bg-[#1B1C1F] rounded-[2px] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-[#A0A0A5]">
                        {language === 'en' ? 'Fabric:' : 'หน้าผ้า:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setFabricWidthPreset('45')}
                        className={`px-2 py-1 rounded-[2px] border cursor-pointer font-mono ${
                          fabricWidthPreset === '45'
                            ? 'bg-[#C6FF00] text-[#202124] border-[#C6FF00] font-bold'
                            : 'border-[#454545] text-[#D1D1D6]'
                        }`}
                      >
                        45&quot;
                      </button>
                      <button
                        type="button"
                        onClick={() => setFabricWidthPreset('60')}
                        className={`px-2 py-1 rounded-[2px] border cursor-pointer font-mono ${
                          fabricWidthPreset === '60'
                            ? 'bg-[#C6FF00] text-[#202124] border-[#C6FF00] font-bold'
                            : 'border-[#454545] text-[#D1D1D6]'
                        }`}
                      >
                        60&quot;
                      </button>
                      <label className="inline-flex items-center gap-1.5 text-[#D1D1D6] cursor-pointer ml-1">
                        <input
                          type="checkbox"
                          checked={directional}
                          onChange={(e) => setDirectional(e.target.checked)}
                          className="accent-[#C6FF00] w-3.5 h-3.5"
                        />
                        <span>{language === 'en' ? 'Nap/Plaid +15%' : 'ลายทาง/ขน +15%'}</span>
                      </label>
                    </div>

                    <p className="font-mono text-sm font-bold text-[#C6FF00] tabular-nums whitespace-nowrap">
                      {yardage.metersCut.toFixed(1)} m / {yardage.yardsCut.toFixed(2)} yd
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="sub-note" className="text-xs font-medium text-[#D1D1D6]">
                      {language === 'en' ? 'Student Note (optional)' : 'หมายเหตุถึงอาจารย์ (ไม่บังคับ)'}
                    </label>
                    <textarea
                      id="sub-note"
                      rows={3}
                      maxLength={500}
                      value={studentNote}
                      onChange={(e) => setStudentNote(e.target.value)}
                      placeholder={
                        language === 'en'
                          ? 'Describe design intent, fabric choice, or questions for your instructor...'
                          : 'ระบุแนวคิดแบบเสื้อ ชนิดผ้า หรือคำถามที่อยากให้อาจารย์ช่วยตรวจ...'
                      }
                      className="w-full p-3 bg-[#1B1C1F] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-sm text-[#F5F5F5] outline-none resize-none"
                    />
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      className="px-3 py-2 border border-[#FF4D4D]/60 bg-[#FF4D4D]/10 rounded-[2px] text-xs text-[#FF4D4D]"
                    >
                      {submitError}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <Button type="submit" variant="primary" disabled={submitting || !activeProfile}>
                      <Send className="w-4 h-4 shrink-0" strokeWidth={2.1} />
                      <span>
                        {submitting
                          ? language === 'en'
                            ? 'Submitting...'
                            : 'กำลังส่งงาน...'
                          : language === 'en'
                            ? 'Create Submission Link & QR'
                            : 'สร้างลิงก์ส่งงาน & QR Code'}
                      </span>
                    </Button>
                  </div>
                </>
              )}
            </form>

            {/* Right Column: Latest Created QR Share Card */}
            <aside className="border border-[#454545] bg-[#1B1C1F] rounded-[2px] p-4 sm:p-5 space-y-4">
              <h2 className="text-sm font-bold text-[#F5F5F5]">
                {language === 'en' ? 'Submission QR Code' : 'QR Code สำหรับอาจารย์สแกนตรวจ'}
              </h2>

              {newlyCreated ? (
                <div className="space-y-3 text-center">
                  <div className="inline-flex p-3 bg-white rounded-[2px]">
                    <QRCodeSVG
                      value={buildReviewUrl(newlyCreated.submissionId)}
                      size={168}
                      bgColor="#FFFFFF"
                      fgColor="#111111"
                      level="M"
                      includeMargin
                    />
                  </div>

                  <div className="text-left border border-[#34353A] bg-[#26272B] rounded-[2px] p-3 space-y-1">
                    <p className="text-xs font-bold text-[#F5F5F5] truncate">
                      {newlyCreated.courseTitle}
                    </p>
                    <p className="text-[11px] text-[#A0A0A5] truncate">
                      {newlyCreated.studentLabel} · {newlyCreated.profileName}
                    </p>
                    <p className="font-mono text-[10px] text-[#C6FF00] break-all pt-1">
                      {newlyCreated.submissionId}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleCopyLink(newlyCreated.submissionId)}
                    >
                      {copiedId === newlyCreated.submissionId ? (
                        <Check className="w-3.5 h-3.5 text-[#C6FF00]" />
                      ) : (
                        <ClipboardCopy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedId === newlyCreated.submissionId
                          ? language === 'en'
                            ? 'Copied'
                            : 'คัดลอกแล้ว'
                          : language === 'en'
                            ? 'Copy Link'
                            : 'คัดลอกลิงก์'}
                      </span>
                    </Button>
                    <Link to={`/review/${newlyCreated.submissionId}`}>
                      <Button variant="primary" size="sm" className="w-full">
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{language === 'en' ? 'Open' : 'เปิดดู'}</span>
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="py-10 px-4 text-center border border-dashed border-[#454545] rounded-[2px] space-y-2">
                  <p className="text-xs text-[#A0A0A5] leading-relaxed">
                    {language === 'en'
                      ? 'Submit a pattern on the left to generate a review link and scannable QR Code for your instructor.'
                      : 'กรอกแบบฟอร์มด้านซ้ายเพื่อสร้างลิงก์ส่งงานและ QR Code ให้อาจารย์สแกนตรวจงานได้ทันที'}
                  </p>
                </div>
              )}
            </aside>
          </section>

          {/* Student Submitted Assignments List */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#F5F5F5]">
                {language === 'en' ? 'My Submitted Work' : 'รายการงานที่ฉันส่ง'} ({studentItems.length})
              </h2>
            </div>

            {loadingLists ? (
              <div className="border border-[#454545] bg-[#1B1C1F] rounded-[2px] p-6 text-center text-xs text-[#A0A0A5]">
                {t.profiles.loadingLabel}
              </div>
            ) : studentItems.length === 0 ? (
              <div className="border border-dashed border-[#454545] bg-[#1B1C1F] rounded-[2px] p-8 text-center text-sm text-[#A0A0A5]">
                {language === 'en'
                  ? 'No assignments submitted yet.'
                  : 'ยังไม่มีรายการส่งงาน'}
              </div>
            ) : (
              <div className="space-y-2.5">
                {studentItems.map((item) => (
                  <article
                    key={item.submissionId}
                    className="border border-[#454545] bg-[#26272B] rounded-[2px] p-4 space-y-2.5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-[#F5F5F5] truncate">
                            {item.courseTitle}
                          </h3>
                          <StatusBadge status={item.status} language={language} />
                        </div>
                        <p className="text-xs text-[#A0A0A5]">
                          {item.studentLabel} · {item.profileName} ·{' '}
                          {t.garments[fromLastMeasuredCategory(item.category)].label} ·{' '}
                          <span className="font-mono text-[#D1D1D6] tabular-nums">
                            {item.yardageSummary.meters.toFixed(1)} m /{' '}
                            {item.yardageSummary.yards.toFixed(2)} yd
                          </span>
                        </p>
                        {item.createdAt && (
                          <p className="text-[11px] font-mono text-[#777777] tabular-nums">
                            {language === 'en' ? 'Submitted:' : 'ส่งเมื่อ:'}{' '}
                            {formatDateWithEra(item.createdAt, dateFormat, language)}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleCopyLink(item.submissionId)}
                          className="min-h-[34px] px-2.5 inline-flex items-center gap-1.5 border border-[#454545] bg-[#1B1C1F] rounded-[2px] text-xs text-[#D1D1D6] hover:border-[#C6FF00] hover:text-[#C6FF00] cursor-pointer"
                        >
                          {copiedId === item.submissionId ? (
                            <Check className="w-3.5 h-3.5 text-[#C6FF00]" />
                          ) : (
                            <ClipboardCopy className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {copiedId === item.submissionId
                              ? language === 'en'
                                ? 'Copied'
                                : 'คัดลอกแล้ว'
                              : language === 'en'
                                ? 'Copy'
                                : 'คัดลอก'}
                          </span>
                        </button>
                        <Link to={`/review/${item.submissionId}`}>
                          <Button variant="outline" size="sm">
                            {language === 'en' ? 'View' : 'เปิดดู'}
                          </Button>
                        </Link>
                        {item.status !== 'approved' && (
                          <button
                            type="button"
                            disabled={deletingId === item.submissionId}
                            onClick={() => void handleDeleteSubmission(item)}
                            aria-label={language === 'en' ? 'Withdraw submission' : 'ถอนการส่งงาน'}
                            className="w-[34px] h-[34px] inline-flex items-center justify-center border border-[#454545] rounded-[2px] text-[#A0A0A5] hover:border-[#FF4D4D] hover:text-[#FF4D4D] disabled:opacity-45 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {item.instructorFeedback && (
                      <div className="border-t border-[#34353A] pt-2.5 text-xs space-y-0.5">
                        <p className="text-[#A0A0A5] font-medium">
                          {language === 'en'
                            ? `Feedback from ${item.instructorName || 'Instructor'}:`
                            : `ความเห็นจาก ${item.instructorName || 'อาจารย์ผู้ตรวจ'}:`}
                        </p>
                        <p className="text-[#F5F5F5] leading-relaxed">{item.instructorFeedback}</p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Instructor Reviewed History (only shown if non-empty) */}
          {reviewedItems.length > 0 && (
            <section className="space-y-3 pt-2">
              <h2 className="text-base font-bold text-[#F5F5F5]">
                {language === 'en' ? 'Work I Reviewed' : 'รายการที่ฉันตรวจแล้ว'} ({reviewedItems.length})
              </h2>
              <div className="space-y-2">
                {reviewedItems.map((item) => (
                  <Link
                    key={item.submissionId}
                    to={`/review/${item.submissionId}`}
                    className="block border border-[#454545] bg-[#1B1C1F] hover:border-[#C6FF00] rounded-[2px] p-4 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#F5F5F5] truncate">
                          {item.courseTitle}
                        </p>
                        <p className="text-xs text-[#A0A0A5]">
                          {item.studentLabel} · {item.profileName}
                        </p>
                      </div>
                      <StatusBadge status={item.status} language={language} />
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
