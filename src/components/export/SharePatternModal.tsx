import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  QrCode,
  Trash2,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import type {
  AppLanguage,
  CustomEaseValues,
  DateFormatMode,
  FitPreset,
  LastMeasuredCategory,
  SharedPatternSnapshot,
  ShareExpiryOption,
} from '../../types';
import {
  buildShareUrl,
  createShareSnapshot,
  listOwnerShares,
  revokeShare,
} from '../../services/shareService';
import { formatDateWithEra } from '../../utils/date';
import { downloadSvgElementAsPng, downloadSvgElementAsSvg } from '../../utils/pdfExport';
import { Button } from '../ui/Button';

interface SharePatternModalProps {
  open: boolean;
  onClose: () => void;
  ownerUid: string;
  profileId: string;
  profileName: string;
  category: LastMeasuredCategory;
  fitPreset: FitPreset;
  measurementsCm: Record<string, number>;
  customEaseCm: CustomEaseValues;
  showSeamAllowance: boolean;
  dateFormat: DateFormatMode;
  language: AppLanguage;
  onActiveShareChange?: (url: string | null) => void;
}

const EXPIRY_OPTIONS: Array<{ id: ShareExpiryOption; labelTh: string; labelEn: string }> = [
  { id: '24h', labelTh: '24 ชั่วโมง', labelEn: '24 Hours' },
  { id: '7d', labelTh: '7 วัน (แนะนำ)', labelEn: '7 Days (Default)' },
  { id: '30d', labelTh: '30 วัน', labelEn: '30 Days' },
  { id: 'never', labelTh: 'ไม่หมดอายุ', labelEn: 'No Expiration' },
];

export function SharePatternModal({
  open,
  onClose,
  ownerUid,
  profileId,
  profileName,
  category,
  fitPreset,
  measurementsCm,
  customEaseCm,
  showSeamAllowance,
  dateFormat,
  language,
  onActiveShareChange,
}: SharePatternModalProps) {
  const [expiryOption, setExpiryOption] = useState<ShareExpiryOption>('7d');
  const [shares, setShares] = useState<SharedPatternSnapshot[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [selectedShareId, setSelectedShareId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const qrSvgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    void listOwnerShares(ownerUid, profileId).then((items) => {
      if (!active) return;
      setShares(items);
      const validFirst = items.find(
        (s) => !s.revoked && (!s.expiresAt || s.expiresAt.getTime() > Date.now())
      );
      if (validFirst) {
        setSelectedShareId(validFirst.shareId);
        onActiveShareChange?.(buildShareUrl(validFirst.shareId));
      } else {
        setSelectedShareId(null);
        onActiveShareChange?.(null);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [open, ownerUid, profileId, onActiveShareChange]);

  if (!open) return null;

  const selectedShare = shares.find((s) => s.shareId === selectedShareId) ?? null;
  const selectedUrl = selectedShare ? buildShareUrl(selectedShare.shareId) : '';

  const handleCreate = async () => {
    setCreating(true);
    setErrorMsg(null);
    const created = await createShareSnapshot({
      ownerUid,
      profileId,
      profileName,
      category,
      fitPreset,
      measurementsCm,
      customEaseCm,
      showSeamAllowance,
      expiryOption,
    });
    setCreating(false);

    if (!created) {
      setErrorMsg(
        language === 'en'
          ? 'Could not create share link. Please try again.'
          : 'ไม่สามารถสร้างลิงก์แชร์ได้ กรุณาลองใหม่อีกครั้ง'
      );
      return;
    }

    setShares((prev) => [created, ...prev]);
    setSelectedShareId(created.shareId);
    onActiveShareChange?.(buildShareUrl(created.shareId));
  };

  const handleRevoke = async (shareId: string) => {
    setRevokingId(shareId);
    setErrorMsg(null);
    const ok = await revokeShare(shareId);
    setRevokingId(null);

    if (!ok) {
      setErrorMsg(
        language === 'en'
          ? 'Could not revoke share link. Please try again.'
          : 'ไม่สามารถยกเลิกการแชร์ได้ กรุณาลองใหม่อีกครั้ง'
      );
      return;
    }

    setShares((prev) => {
      const next = prev.filter((item) => item.shareId !== shareId);
      if (selectedShareId === shareId) {
        const nextValid = next.find(
          (s) => !s.revoked && (!s.expiresAt || s.expiresAt.getTime() > Date.now())
        );
        setSelectedShareId(nextValid ? nextValid.shareId : null);
        onActiveShareChange?.(nextValid ? buildShareUrl(nextValid.shareId) : null);
      }
      return next;
    });
  };

  const handleCopy = async (shareId: string) => {
    try {
      await navigator.clipboard.writeText(buildShareUrl(shareId));
      setCopiedId(shareId);
      setTimeout(() => setCopiedId((prev) => (prev === shareId ? null : prev)), 2000);
    } catch {
      setErrorMsg(
        language === 'en'
          ? 'Could not copy link automatically. Please select and copy manually.'
          : 'ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกลิงก์ด้วยตนเอง'
      );
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-[#26272B] border border-[#454545] rounded-t-[2px] sm:rounded-[2px] max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#454545] flex items-center justify-between gap-3 sticky top-0 bg-[#26272B] z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <QrCode className="w-5 h-5 text-[#C6FF00] shrink-0" strokeWidth={2} />
            <div className="min-w-0">
              <h2 id="share-modal-title" className="text-base font-bold text-[#F5F5F5] truncate">
                {language === 'en' ? 'Share Read-Only Pattern & QR' : 'แชร์แพทเทิร์นและ QR Code'}
              </h2>
              <p className="text-xs text-[#A0A0A5] truncate">{profileName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={language === 'en' ? 'Close' : 'ปิด'}
            className="w-9 h-9 flex items-center justify-center text-[#A0A0A5] hover:text-[#F5F5F5] hover:bg-[#34353A] rounded-[2px] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {errorMsg && (
            <div
              role="alert"
              className="px-3.5 py-2.5 border border-[#FF4D4D]/60 bg-[#FF4D4D]/10 rounded-[2px] text-xs text-[#FF4D4D]"
            >
              {errorMsg}
            </div>
          )}

          {/* Create New Share Section */}
          <div className="space-y-3 border border-[#454545] bg-[#1B1C1F] rounded-[2px] p-4">
            <p className="text-xs font-semibold text-[#F5F5F5]">
              {language === 'en' ? 'Link Expiration' : 'ระยะเวลาหมดอายุของลิงก์'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {EXPIRY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setExpiryOption(opt.id)}
                  className={[
                    'px-2.5 py-2 rounded-[2px] border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                    expiryOption === opt.id
                      ? 'border-[#C6FF00] bg-[#C6FF00]/10 text-[#C6FF00]'
                      : 'border-[#454545] bg-[#26272B] text-[#A0A0A5] hover:text-[#F5F5F5]',
                  ].join(' ')}
                >
                  {language === 'en' ? opt.labelEn : opt.labelTh}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[#777777] leading-relaxed">
              {language === 'en'
                ? 'Creates a sanitized read-only snapshot isolated from your private account. Creator email and UID are never shown.'
                : 'ระบบสร้างสำเนาแบบอ่านอย่างเดียวแยกจากข้อมูลส่วนตัว ไม่แสดงอีเมลหรือ UID ของผู้สร้าง'}
            </p>
            <Button
              variant="primary"
              size="sm"
              disabled={creating}
              onClick={() => void handleCreate()}
              className="w-full"
            >
              <Link2 className="w-4 h-4 shrink-0" />
              <span>
                {creating
                  ? language === 'en'
                    ? 'Creating Link...'
                    : 'กำลังสร้างลิงก์...'
                  : language === 'en'
                    ? 'Generate Share Link & QR'
                    : 'สร้างลิงก์และ QR Code'}
              </span>
            </Button>
          </div>

          {/* Active QR Code Preview */}
          {selectedShare && (
            <div className="border border-[#C6FF00]/60 bg-[#1B1C1F] rounded-[2px] p-5 flex flex-col items-center gap-4">
              {/* High-contrast solid white box + quiet zone for reliable phone scanning */}
              <div className="bg-[#FFFFFF] p-4 rounded-[2px]">
                <QRCodeSVG
                  ref={qrSvgRef}
                  value={selectedUrl}
                  size={196}
                  bgColor="#FFFFFF"
                  fgColor="#000000"
                  level="M"
                  marginSize={2}
                />
              </div>

              <div className="w-full space-y-2">
                <div className="flex items-center gap-2 border border-[#454545] bg-[#26272B] rounded-[2px] px-3 py-2">
                  <input
                    type="text"
                    readOnly
                    value={selectedUrl}
                    aria-label="Share URL"
                    className="flex-1 min-w-0 bg-transparent text-xs font-mono text-[#F5F5F5] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCopy(selectedShare.shareId)}
                    className="inline-flex items-center gap-1 text-xs text-[#C6FF00] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copiedId === selectedShare.shareId ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>{language === 'en' ? 'Copied' : 'คัดลอกแล้ว'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{language === 'en' ? 'Copy' : 'คัดลอก'}</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void downloadSvgElementAsPng(
                        qrSvgRef.current,
                        `bodylab-qr-${selectedShare.shareId.slice(0, 8)}.png`
                      )
                    }
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PNG</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      downloadSvgElementAsSvg(
                        qrSvgRef.current,
                        `bodylab-qr-${selectedShare.shareId.slice(0, 8)}.svg`
                      )
                    }
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>SVG</span>
                  </Button>
                  <a
                    href={selectedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-[2px] border border-[#454545] hover:border-[#C6FF00] hover:text-[#C6FF00] text-xs text-[#F5F5F5] whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{language === 'en' ? 'Open View' : 'เปิดหน้าแชร์'}</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Active Share Links List */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-[#F5F5F5]">
              {language === 'en' ? 'Active Share Links' : 'ลิงก์ที่กำลังเปิดแชร์'} ({shares.length})
            </h3>

            {loading ? (
              <p className="text-xs text-[#A0A0A5] py-3">
                {language === 'en' ? 'Loading share links...' : 'กำลังโหลดรายการลิงก์...'}
              </p>
            ) : shares.length === 0 ? (
              <p className="text-xs text-[#777777] py-3 border border-dashed border-[#454545] rounded-[2px] text-center">
                {language === 'en'
                  ? 'No active share links for this profile yet.'
                  : 'ยังไม่มีลิงก์แชร์สำหรับโปรไฟล์นี้'}
              </p>
            ) : (
              <div className="border border-[#454545] rounded-[2px] divide-y divide-[#34353A] bg-[#1B1C1F]">
                {shares.map((item) => {
                  const isExpired =
                    item.expiresAt !== null && item.expiresAt.getTime() <= Date.now();
                  const isSelected = item.shareId === selectedShareId;
                  return (
                    <div
                      key={item.shareId}
                      className={`p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                        isSelected ? 'bg-[#2C2D32]/60' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedShareId(item.shareId)}
                        className="text-left min-w-0 flex-1 space-y-0.5 cursor-pointer"
                      >
                        <p className="text-xs font-mono text-[#F5F5F5] truncate">
                          /share/{item.shareId.slice(0, 12)}…
                        </p>
                        <p className="text-[11px] text-[#A0A0A5]">
                          {language === 'en' ? 'Created ' : 'สร้างเมื่อ '}
                          {formatDateWithEra(item.createdAt, dateFormat, language)}
                          {' · '}
                          <span className={isExpired ? 'text-[#FF4D4D]' : 'text-[#C6FF00]'}>
                            {isExpired
                              ? language === 'en'
                                ? 'Expired'
                                : 'หมดอายุแล้ว'
                              : item.expiresAt
                                ? `${language === 'en' ? 'Expires ' : 'หมดอายุ '}${formatDateWithEra(
                                    item.expiresAt,
                                    dateFormat,
                                    language
                                  )}`
                                : language === 'en'
                                  ? 'No expiration'
                                  : 'ไม่หมดอายุ'}
                          </span>
                        </p>
                      </button>

                      <button
                        type="button"
                        disabled={revokingId === item.shareId}
                        onClick={() => void handleRevoke(item.shareId)}
                        className="inline-flex items-center justify-center gap-1 min-h-[34px] px-2.5 rounded-[2px] border border-[#FF4D4D]/60 text-[#FF4D4D] hover:bg-[#FF4D4D]/10 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>
                          {revokingId === item.shareId
                            ? language === 'en'
                              ? 'Revoking...'
                              : 'กำลังยกเลิก...'
                            : language === 'en'
                              ? 'Revoke'
                              : 'ยกเลิกการแชร์'}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
