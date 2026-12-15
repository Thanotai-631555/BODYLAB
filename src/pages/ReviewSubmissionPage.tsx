import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  LogIn,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import {
  buildReviewUrl,
  getSubmissionById,
  submitInstructorReview,
  updateStudentSubmissionNote,
} from '../services/collaborationService';
import {
  computeEaseBreakdown,
  FIT_PRESETS,
  formatEaseSigned,
  formatWithUnit,
  getEaseForPreset,
  resolveEffectiveMeasurements,
} from '../utils/easeCalculator';
import { fromLastMeasuredCategory } from '../utils/measurementUtils';
import { formatDateWithEra } from '../utils/date';
import type { CollaborationSubmission, PatternViewMode } from '../types';
import { PatternCanvas2D } from '../components/pattern/PatternCanvas2D';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Button } from '../components/ui/Button';

export function ReviewSubmissionPage() {
  const { submissionId = '' } = useParams();
  const { user, authReady, authBusy, signInWithGoogle } = useAuth();
  const { unit, dateFormat, language, t } = usePreferences();

  const [loading, setLoading] = useState<boolean>(true);
  const [fetchState, setFetchState] = useState<'valid' | 'unavailable' | 'error'>('unavailable');
  const [submission, setSubmission] = useState<CollaborationSubmission | null>(null);
  const [viewMode, setViewMode] = useState<PatternViewMode>('both');

  // Student note editor
  const [noteDraft, setNoteDraft] = useState<string>('');
  const [savingNote, setSavingNote] = useState<boolean>(false);
  const [noteSaved, setNoteSaved] = useState<'ok' | 'err' | null>(null);

  // Instructor review form
  const [instructorName, setInstructorName] = useState<string>('');
  const [decision, setDecision] = useState<'approved' | 'revision_requested'>('approved');
  const [feedback, setFeedback] = useState<string>('');
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [reviewMsg, setReviewMsg] = useState<'ok' | 'err' | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const loadSubmission = useCallback(async () => {
    if (!user?.emailVerified) return;
    setLoading(true);
    const res = await getSubmissionById(submissionId);
    if (res.status === 'valid') {
      setSubmission(res.data);
      setFetchState('valid');
      setNoteDraft(res.data.studentNote);
      setFeedback(res.data.instructorFeedback);
      if (res.data.status === 'approved' || res.data.status === 'revision_requested') {
        setDecision(res.data.status);
      }
      if (res.data.instructorName) {
        setInstructorName(res.data.instructorName);
      } else if (user.displayName) {
        setInstructorName(user.displayName);
      }
    } else {
      setSubmission(null);
      setFetchState(res.status);
    }
    setLoading(false);
  }, [submissionId, user]);

  useEffect(() => {
    if (!authReady) return;
    if (!user?.emailVerified) {
      setLoading(false);
      return;
    }
    void loadSubmission();
  }, [authReady, user, loadSubmission]);

  const category = useMemo(
    () => (submission ? fromLastMeasuredCategory(submission.category) : 'top'),
    [submission]
  );

  const { effectiveCm, fallbackKeys } = useMemo(
    () => resolveEffectiveMeasurements(submission?.measurements ?? null, category),
    [submission, category]
  );

  const easeCm = useMemo(
    () =>
      submission
        ? getEaseForPreset(submission.fitPreset, submission.customEase)
        : { bust: 8, waist: 4, hip: 6 },
    [submission]
  );

  const breakdownRows = useMemo(
    () => computeEaseBreakdown(effectiveCm, fallbackKeys, category, easeCm, language),
    [effectiveCm, fallbackKeys, category, easeCm, language]
  );

  const isOwnerStudent = Boolean(user && submission && user.uid === submission.studentUid);
  const isLockedByAnotherInstructor = Boolean(
    user &&
      submission &&
      submission.instructorUid &&
      submission.instructorUid !== user.uid &&
      !isOwnerStudent
  );

  const handleCopy = async () => {
    if (!submission) return;
    try {
      await navigator.clipboard.writeText(buildReviewUrl(submission.submissionId));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted browsers
    }
  };

  const handleSaveStudentNote = async () => {
    if (!submission || !isOwnerStudent || submission.status === 'approved') return;
    setSavingNote(true);
    setNoteSaved(null);
    const ok = await updateStudentSubmissionNote(submission.submissionId, noteDraft);
    setSavingNote(false);
    setNoteSaved(ok ? 'ok' : 'err');
    if (ok) {
      setSubmission((prev) =>
        prev ? { ...prev, studentNote: noteDraft.trim(), updatedAt: new Date() } : prev
      );
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.emailVerified || !submission || isOwnerStudent || isLockedByAnotherInstructor) {
      return;
    }
    const cleanName = instructorName.trim();
    if (!cleanName) {
      setReviewMsg('err');
      return;
    }
    setSubmittingReview(true);
    setReviewMsg(null);
    const ok = await submitInstructorReview({
      submissionId: submission.submissionId,
      studentUid: submission.studentUid,
      instructorUid: user.uid,
      instructorName: cleanName,
      status: decision,
      instructorFeedback: feedback,
    });
    setSubmittingReview(false);
    setReviewMsg(ok ? 'ok' : 'err');
    if (ok) {
      setSubmission((prev) =>
        prev
          ? {
              ...prev,
              status: decision,
              instructorUid: user.uid,
              instructorName: cleanName,
              instructorFeedback: feedback.trim(),
              reviewedAt: new Date(),
              updatedAt: new Date(),
            }
          : prev
      );
    }
  };

  const fitLabel = useMemo(() => {
    if (!submission) return '';
    if (submission.fitPreset === 'custom') return language === 'en' ? 'Custom' : 'กำหนดเอง';
    const fp = FIT_PRESETS.find((x) => x.id === submission.fitPreset);
    return fp ? (language === 'en' ? fp.labelEn : fp.labelTh) : submission.fitPreset;
  }, [submission, language]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/collaboration"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A0A0A5] hover:text-[#C6FF00] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{language === 'en' ? 'Back to Review Hub' : 'กลับไปหน้าส่งงาน / ตรวจงาน'}</span>
        </Link>
      </div>

      {!authReady || loading ? (
        <div className="border border-[#454545] bg-[#1B1C1F] rounded-[2px] p-10 text-center text-sm text-[#A0A0A5]">
          {t.profiles.loadingLabel}
        </div>
      ) : !user ? (
        <section className="border border-[#454545] bg-[#26272B] rounded-[2px] p-8 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 mx-auto flex items-center justify-center border border-[#454545] bg-[#1B1C1F] rounded-[2px] text-[#C6FF00]">
            <ShieldCheck className="w-6 h-6" strokeWidth={1.8} />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h1 className="text-xl font-bold text-[#F5F5F5]">
              {language === 'en'
                ? 'Sign in required to review submission'
                : 'กรุณาเข้าสู่ระบบเพื่อเปิดตรวจงาน'}
            </h1>
            <p className="text-sm text-[#A0A0A5] leading-relaxed">
              {language === 'en'
                ? 'Verified Google Sign-In protects student assignments and prevents unauthorized or self-approved reviews.'
                : 'การตรวจงานต้องเข้าสู่ระบบด้วยบัญชี Google ที่ยืนยันแล้ว เพื่อความปลอดภัยและป้องกันการอนุมัติงานตัวเอง'}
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
      ) : fetchState !== 'valid' || !submission ? (
        <section className="border border-[#454545] bg-[#26272B] rounded-[2px] p-8 text-center space-y-3">
          <AlertCircle className="w-8 h-8 mx-auto text-[#F59E0B]" />
          <h1 className="text-lg font-bold text-[#F5F5F5]">
            {fetchState === 'error'
              ? language === 'en'
                ? 'Could not load submission'
                : 'ไม่สามารถโหลดข้อมูลงานส่งตรวจได้'
              : language === 'en'
                ? 'Submission not found'
                : 'ไม่พบรายการส่งงานนี้'}
          </h1>
          <p className="text-xs text-[#A0A0A5]">
            {language === 'en'
              ? 'Please double-check the submission link or code with the student.'
              : 'กรุณาตรวจสอบลิงก์หรือรหัสส่งงานอีกครั้ง (งานอาจถูกถอนโดยนักศึกษาแล้ว)'}
          </p>
        </section>
      ) : (
        <div className="space-y-6">
          {/* Header Banner */}
          <header className="border border-[#454545] bg-[#1B1C1F] rounded-[2px] p-5 flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] text-[#A0A0A5] uppercase tracking-wider">
                  BODY LAB · REVIEW
                </span>
                {submission.status === 'approved' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-[#C6FF00] text-[#202124] text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{language === 'en' ? 'Approved' : 'อนุมัติแล้ว'}</span>
                  </span>
                ) : submission.status === 'revision_requested' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-[#FF4D4D]/15 border border-[#FF4D4D]/60 text-[#FF4D4D] text-xs font-semibold">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{language === 'en' ? 'Needs Revision' : 'แก้ไขเพิ่มเติม'}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-[#F59E0B]/15 border border-[#F59E0B]/50 text-[#F59E0B] text-xs font-semibold">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{language === 'en' ? 'Pending Review' : 'รอตรวจ'}</span>
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-bold text-[#F5F5F5] leading-tight">
                {submission.courseTitle}
              </h1>

              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#D1D1D6]">
                <span>
                  {language === 'en' ? 'Student' : 'นักศึกษา'}:{' '}
                  <strong className="text-[#F5F5F5]">{submission.studentLabel}</strong>
                </span>
                <span>
                  {language === 'en' ? 'Profile' : 'โปรไฟล์'}: {submission.profileName}
                </span>
                <span>
                  {t.garments[category].label} · {fitLabel}
                </span>
                {submission.createdAt && (
                  <span className="font-mono text-[#A0A0A5] tabular-nums">
                    {formatDateWithEra(submission.createdAt, dateFormat, language)}
                  </span>
                )}
              </div>
            </div>

            <div className="shrink-0 flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => void handleCopy()}>
                {copied ? <Check className="w-3.5 h-3.5 text-[#C6FF00]" /> : <ClipboardCopy className="w-3.5 h-3.5" />}
                <span>
                  {copied
                    ? language === 'en'
                      ? 'Copied Link'
                      : 'คัดลอกแล้ว'
                    : language === 'en'
                      ? 'Copy Review Link'
                      : 'คัดลอกลิงก์ตรวจ'}
                </span>
              </Button>
            </div>
          </header>

          {/* Main Grid: Pattern & Table | Review Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5 items-start">
            {/* Left: Measurements + Yardage + 2D Pattern Canvas */}
            <div className="space-y-4 min-w-0">
              {/* Fabric Yardage Summary Card */}
              <div className="border border-[#454545] bg-[#26272B] rounded-[2px] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#A0A0A5]">
                    {language === 'en' ? 'Estimated Fabric Requirement' : 'ปริมาณผ้าที่ประเมิน'}
                  </p>
                  <p className="text-xs text-[#D1D1D6] mt-0.5">
                    {language === 'en' ? 'Width' : 'หน้าผ้า'}{' '}
                    <span className="font-mono tabular-nums">
                      {submission.yardageSummary.fabricWidthCm} cm
                    </span>{' '}
                    ·{' '}
                    {submission.yardageSummary.directional
                      ? language === 'en'
                        ? 'Directional / Nap (+15%)'
                        : 'ลายทาง / มีขน (+15%)'
                      : language === 'en'
                        ? 'Plain / Solid'
                        : 'ผ้าพื้น'}
                  </p>
                </div>
                <p className="font-mono text-xl font-bold text-[#C6FF00] tabular-nums">
                  {submission.yardageSummary.meters.toFixed(1)} m /{' '}
                  {submission.yardageSummary.yards.toFixed(2)} yd
                </p>
              </div>

              {/* Pattern Canvas */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#F5F5F5]">
                    {language === 'en' ? '2D Pattern Blocks' : 'แบบร่างแพทเทิร์น 2 มิติ'}
                  </h2>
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
                </div>
                <PatternCanvas2D
                  category={category}
                  viewMode={viewMode}
                  effectiveCm={effectiveCm}
                  easeCm={easeCm}
                  unit={unit}
                  language={language}
                  showDimensions
                  showGrainline
                  showSeamAllowance={submission.showSeamAllowance}
                />
              </div>

              {/* Ease Breakdown Table */}
              <div className="border border-[#454545] bg-[#26272B] rounded-[2px] overflow-hidden">
                <div className="px-4 py-2.5 bg-[#1B1C1F] border-b border-[#34353A]">
                  <h2 className="text-sm font-bold text-[#F5F5F5]">
                    {language === 'en' ? 'Submitted Dimension Table' : 'ตารางสัดส่วนและค่าเผื่อหลวม'}
                  </h2>
                </div>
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
                              <span className="ml-1 text-[10px] text-[#F59E0B] font-mono">*</span>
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
              </div>
            </div>

            {/* Right: Student Note & Instructor Review Controls */}
            <aside className="space-y-4">
              {/* Student Note Box */}
              <div className="border border-[#454545] bg-[#26272B] rounded-[2px] p-4 space-y-2.5">
                <h2 className="text-sm font-bold text-[#F5F5F5]">
                  {language === 'en' ? 'Student Note' : 'หมายเหตุจากนักศึกษา'}
                </h2>
                {isOwnerStudent && submission.status !== 'approved' ? (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      maxLength={500}
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      className="w-full p-2.5 bg-[#1B1C1F] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-xs text-[#F5F5F5] outline-none resize-none"
                    />
                    <div className="flex items-center justify-between gap-2">
                      {noteSaved === 'ok' ? (
                        <span className="text-[11px] text-[#C6FF00]">
                          {language === 'en' ? 'Note updated.' : 'อัปเดตหมายเหตุแล้ว'}
                        </span>
                      ) : noteSaved === 'err' ? (
                        <span className="text-[11px] text-[#FF4D4D]">
                          {language === 'en' ? 'Failed to save.' : 'บันทึกไม่สำเร็จ'}
                        </span>
                      ) : (
                        <span />
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={savingNote}
                        onClick={() => void handleSaveStudentNote()}
                      >
                        {savingNote
                          ? language === 'en'
                            ? 'Saving...'
                            : 'กำลังบันทึก...'
                          : language === 'en'
                            ? 'Save Note'
                            : 'บันทึกหมายเหตุ'}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#D1D1D6] leading-relaxed">
                    {submission.studentNote ||
                      (language === 'en' ? 'No note provided.' : 'ไม่มีหมายเหตุเพิ่มเติม')}
                  </p>
                )}
              </div>

              {/* Instructor Review Decision Box */}
              <div className="border border-[#454545] bg-[#26272B] rounded-[2px] p-4 space-y-3">
                <h2 className="text-sm font-bold text-[#F5F5F5]">
                  {language === 'en' ? 'Instructor Review' : 'ผลการตรวจจากอาจารย์'}
                </h2>

                {isOwnerStudent ? (
                  <div className="space-y-3">
                    {submission.instructorFeedback ? (
                      <div className="border border-[#34353A] bg-[#1B1C1F] rounded-[2px] p-3 space-y-1">
                        <p className="text-[11px] text-[#A0A0A5]">
                          {submission.instructorName}
                          {submission.reviewedAt
                            ? ` · ${formatDateWithEra(submission.reviewedAt, dateFormat, language)}`
                            : ''}
                        </p>
                        <p className="text-xs text-[#F5F5F5] leading-relaxed">
                          {submission.instructorFeedback}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-[#A0A0A5] leading-relaxed">
                        {language === 'en'
                          ? 'Waiting for instructor review. Self-approval is disabled for integrity.'
                          : 'รออาจารย์ผู้ตรวจประเมิน (ระบบไม่อนุญาตให้นักศึกษาอนุมัติงานตัวเอง)'}
                      </p>
                    )}

                    <div className="pt-2 flex flex-col items-center gap-2 border-t border-[#34353A]">
                      <div className="p-2 bg-white rounded-[2px]">
                        <QRCodeSVG
                          value={buildReviewUrl(submission.submissionId)}
                          size={128}
                          bgColor="#FFFFFF"
                          fgColor="#111111"
                          level="M"
                          includeMargin
                        />
                      </div>
                      <p className="font-mono text-[10px] text-[#777777] break-all text-center">
                        {submission.submissionId}
                      </p>
                    </div>
                  </div>
                ) : isLockedByAnotherInstructor ? (
                  <div className="border border-[#34353A] bg-[#1B1C1F] rounded-[2px] p-3 space-y-1.5 text-xs">
                    <p className="text-[#A0A0A5]">
                      {language === 'en'
                        ? `Already reviewed by ${submission.instructorName || 'another instructor'}.`
                        : `งานนี้ได้รับการตรวจแล้วโดย ${submission.instructorName || 'อาจารย์ท่านอื่น'}`}
                    </p>
                    {submission.instructorFeedback && (
                      <p className="text-[#F5F5F5] leading-relaxed">
                        {submission.instructorFeedback}
                      </p>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleSubmitReview} className="space-y-3">
                    <div className="space-y-1">
                      <label htmlFor="rev-name" className="text-xs font-medium text-[#D1D1D6]">
                        {language === 'en' ? 'Instructor Name *' : 'ชื่ออาจารย์ผู้ตรวจ *'}
                      </label>
                      <input
                        id="rev-name"
                        type="text"
                        required
                        maxLength={100}
                        value={instructorName}
                        onChange={(e) => setInstructorName(e.target.value)}
                        placeholder={language === 'en' ? 'e.g., Asst. Prof. Somchai' : 'เช่น ผศ. สมชาย'}
                        className="w-full min-h-[38px] px-3 bg-[#1B1C1F] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-xs text-[#F5F5F5] outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDecision('approved')}
                        className={[
                          'min-h-[38px] px-2 rounded-[2px] border text-xs font-semibold cursor-pointer transition-colors',
                          decision === 'approved'
                            ? 'bg-[#C6FF00] text-[#202124] border-[#C6FF00]'
                            : 'bg-[#1B1C1F] text-[#A0A0A5] border-[#454545] hover:text-[#F5F5F5]',
                        ].join(' ')}
                      >
                        {language === 'en' ? 'Approve' : 'อนุมัติ'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDecision('revision_requested')}
                        className={[
                          'min-h-[38px] px-2 rounded-[2px] border text-xs font-semibold cursor-pointer transition-colors',
                          decision === 'revision_requested'
                            ? 'bg-[#FF4D4D] text-[#FFFFFF] border-[#FF4D4D]'
                            : 'bg-[#1B1C1F] text-[#A0A0A5] border-[#454545] hover:text-[#F5F5F5]',
                        ].join(' ')}
                      >
                        {language === 'en' ? 'Needs Revision' : 'ให้แก้ไข'}
                      </button>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="rev-feedback" className="text-xs font-medium text-[#D1D1D6]">
                        {language === 'en' ? 'Feedback / Suggestions' : 'ข้อเสนอแนะ / จุดที่ต้องปรับแก้'}
                      </label>
                      <textarea
                        id="rev-feedback"
                        rows={4}
                        maxLength={1000}
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                        placeholder={
                          language === 'en'
                            ? 'Comment on ease allowance, proportions, or fabric estimate...'
                            : 'ให้คำแนะนำเรื่องค่าเผื่อหลวม สัดส่วน หรือการคำนวณปริมาณผ้า...'
                        }
                        className="w-full p-2.5 bg-[#1B1C1F] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-xs text-[#F5F5F5] outline-none resize-none"
                      />
                    </div>

                    {reviewMsg === 'ok' && (
                      <p className="text-xs text-[#C6FF00] font-medium">
                        {language === 'en' ? 'Review saved.' : 'บันทึกผลการตรวจเรียบร้อยแล้ว'}
                      </p>
                    )}
                    {reviewMsg === 'err' && (
                      <p className="text-xs text-[#FF4D4D]">
                        {language === 'en'
                          ? 'Could not submit review. Please check your input.'
                          : 'ไม่สามารถบันทึกผลการตรวจได้ กรุณาตรวจสอบข้อมูล'}
                      </p>
                    )}

                    <Button
                      type="submit"
                      variant="primary"
                      className="w-full"
                      disabled={submittingReview}
                    >
                      {submittingReview
                        ? language === 'en'
                          ? 'Saving Review...'
                          : 'กำลังบันทึก...'
                        : language === 'en'
                          ? 'Save Review Decision'
                          : 'บันทึกผลการตรวจ'}
                    </Button>
                  </form>
                )}
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
