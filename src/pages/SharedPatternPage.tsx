import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileDown, ShieldOff } from 'lucide-react';
import { getPublicSharedPattern } from '../services/shareService';
import type { PublicShareFetchResult } from '../services/shareService';
import { usePreferences } from '../context/PreferencesContext';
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
import { triggerA4Print } from '../utils/pdfExport';
import type { MeasurementUnit, PatternViewMode } from '../types';
import { Button } from '../components/ui/Button';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { PatternCanvas2D } from '../components/pattern/PatternCanvas2D';
import { PrintSpecSheetA4 } from '../components/export/PrintSpecSheetA4';

export function SharedPatternPage() {
  const { shareId = '' } = useParams<{ shareId: string }>();
  const { language, dateFormat } = usePreferences();

  const [state, setState] = useState<'loading' | PublicShareFetchResult>('loading');
  const [unit, setUnit] = useState<MeasurementUnit>('cm');
  const [viewMode, setViewMode] = useState<PatternViewMode>('both');

  useEffect(() => {
    let active = true;
    setState('loading');
    void getPublicSharedPattern(shareId).then((res) => {
      if (active) setState(res);
    });
    return () => {
      active = false;
    };
  }, [shareId]);

  const shared = state !== 'loading' && state.status === 'valid' ? state.data : null;
  const garmentCat = fromLastMeasuredCategory(shared?.category);

  const { effectiveCm, fallbackKeys } = useMemo(
    () => resolveEffectiveMeasurements(shared?.measurements ?? null, garmentCat),
    [shared, garmentCat]
  );

  const easeCm = useMemo(
    () =>
      shared
        ? getEaseForPreset(shared.fitPreset, shared.customEase)
        : { bust: 8, waist: 4, hip: 6 },
    [shared]
  );

  const breakdownRows = useMemo(
    () => computeEaseBreakdown(effectiveCm, fallbackKeys, garmentCat, easeCm, language),
    [effectiveCm, fallbackKeys, garmentCat, easeCm, language]
  );

  const catLabel =
    garmentCat === 'top'
      ? language === 'en'
        ? 'Top'
        : 'เสื้อ'
      : garmentCat === 'trousers'
        ? language === 'en'
          ? 'Trousers'
          : 'กางเกง'
        : language === 'en'
          ? 'Skirt'
          : 'กระโปรง';

  const fitMeta = shared ? FIT_PRESETS.find((p) => p.id === shared.fitPreset) : null;
  const fitLabel = shared
    ? shared.fitPreset === 'custom'
      ? language === 'en'
        ? 'Custom'
        : 'กำหนดเอง'
      : fitMeta
        ? language === 'en'
          ? fitMeta.labelEn
          : fitMeta.labelTh
        : shared.fitPreset
    : '';

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  return (
    <div className="min-h-screen bg-[#202124] text-[#F5F5F5]">
      {/* Standalone Public Header */}
      <header className="no-print border-b border-[#454545] bg-[#1B1C1F]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <span className="font-editorial text-2xl font-extrabold tracking-tight text-[#C6FF00]">
              BODY LAB
            </span>
            <span className="hidden sm:inline text-xs font-mono text-[#777777]">
              · Shared Pattern
            </span>
          </Link>

          <span className="text-[11px] font-mono text-[#A0A0A5] whitespace-nowrap">
            {language === 'en' ? 'Read-Only View' : 'โหมดอ่านอย่างเดียว'}
          </span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {state === 'loading' ? (
          <div className="no-print border border-[#454545] bg-[#26272B] rounded-[2px] px-6 py-20 text-center text-sm text-[#A0A0A5]">
            {language === 'en' ? 'Loading shared pattern...' : 'กำลังโหลดข้อมูลแพทเทิร์น...'}
          </div>
        ) : state.status !== 'valid' || !shared ? (
          <section className="no-print max-w-lg mx-auto border border-[#454545] bg-[#1B1C1F] rounded-[2px] p-8 text-center space-y-5 my-10">
            <div className="mx-auto w-12 h-12 flex items-center justify-center border border-[#FF4D4D]/50 rounded-[2px] text-[#FF4D4D]">
              <ShieldOff className="w-6 h-6" strokeWidth={1.8} />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-[#F5F5F5]">
                {language === 'en'
                  ? 'This share link has expired or been revoked'
                  : 'ลิงก์นี้หมดอายุหรือถูกยกเลิกการแชร์แล้ว'}
              </h1>
              <p className="text-sm text-[#A0A0A5] leading-relaxed">
                {language === 'en'
                  ? 'The link may have passed its expiration date or been removed by the owner.'
                  : 'ลิงก์อาจหมดอายุแล้ว หรือเจ้าของข้อมูลได้ยกเลิกการแชร์เรียบร้อยแล้ว'}
              </p>
            </div>
            <Link to="/" className="inline-block">
              <Button variant="primary" size="sm">
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>{language === 'en' ? 'Back to BODY LAB' : 'กลับหน้าหลัก BODY LAB'}</span>
              </Button>
            </Link>
          </section>
        ) : (
          <>
            <div className="no-print space-y-6">
              {/* Public Snapshot Meta Bar */}
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#454545] pb-5">
                <div className="space-y-1.5 min-w-0">
                  <p className="text-xs font-mono text-[#C6FF00]">
                    {catLabel} · {fitLabel}
                    {shared.expiresAt
                      ? ` · ${language === 'en' ? 'Expires ' : 'หมดอายุ '}${formatDateWithEra(
                          shared.expiresAt,
                          dateFormat,
                          language
                        )}`
                      : ''}
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#F5F5F5] truncate">
                    {shared.profileName}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <SegmentedControl<MeasurementUnit>
                    ariaLabel="Unit"
                    size="sm"
                    value={unit}
                    onChange={setUnit}
                    options={[
                      { value: 'cm', label: 'cm' },
                      { value: 'inch', label: 'inch' },
                    ]}
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => triggerA4Print(`BODY-LAB-${shared.profileName}`)}
                  >
                    <FileDown className="w-4 h-4 shrink-0" />
                    <span>{language === 'en' ? 'Print / PDF (A4)' : 'พิมพ์ / PDF (A4)'}</span>
                  </Button>
                </div>
              </div>

              {/* Read-Only Split Workspace */}
              <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5 items-start">
                {/* Breakdown Table */}
                <div className="border border-[#454545] bg-[#26272B] rounded-[2px] overflow-hidden">
                  <div className="px-4 py-3 bg-[#1B1C1F] border-b border-[#34353A]">
                    <h2 className="text-sm font-bold text-[#F5F5F5]">
                      {language === 'en'
                        ? 'Measurement & Ease Summary'
                        : 'ตารางสัดส่วนและค่าเผื่อหลวม'}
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
                            {language === 'en' ? 'Final' : 'สำเร็จ'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#34353A]">
                        {breakdownRows.map((row) => (
                          <tr key={row.key}>
                            <td className="py-2.5 pl-4 pr-2 text-[#F5F5F5] whitespace-nowrap">
                              {row.label}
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

                {/* Interactive Read-Only 2D Pattern Canvas */}
                <div className="space-y-3 min-w-0">
                  <SegmentedControl<PatternViewMode>
                    ariaLabel="View mode"
                    size="sm"
                    value={viewMode}
                    onChange={setViewMode}
                    options={[
                      { value: 'front', label: language === 'en' ? 'Front' : 'ชิ้นหน้า' },
                      { value: 'back', label: language === 'en' ? 'Back' : 'ชิ้นหลัง' },
                      { value: 'both', label: language === 'en' ? 'Split' : 'เปรียบเทียบคู่' },
                    ]}
                  />

                  <PatternCanvas2D
                    category={garmentCat}
                    viewMode={viewMode}
                    effectiveCm={effectiveCm}
                    easeCm={easeCm}
                    unit={unit}
                    language={language}
                    showDimensions={true}
                    showGrainline={true}
                    showSeamAllowance={shared.showSeamAllowance}
                  />
                </div>
              </div>
            </div>

            {/* White-Paper A4 Print Sheet */}
            <PrintSpecSheetA4
              profileName={shared.profileName}
              category={garmentCat}
              fitPreset={shared.fitPreset}
              effectiveCm={effectiveCm}
              fallbackKeys={fallbackKeys}
              easeCm={easeCm}
              showSeamAllowance={shared.showSeamAllowance}
              unit={unit}
              dateFormat={dateFormat}
              language={language}
              shareUrl={shareUrl}
            />
          </>
        )}
      </main>
    </div>
  );
}
