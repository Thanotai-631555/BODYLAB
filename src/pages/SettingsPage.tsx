import { LogIn, LogOut, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import type { AppLanguage, DateFormatMode, MeasurementUnit } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Button } from '../components/ui/Button';
import { UserAvatar } from '../components/ui/UserAvatar';

function formatTodayPreview(mode: DateFormatMode): string {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = mode === 'BE' ? now.getFullYear() + 543 : now.getFullYear();
  return `${day}/${month}/${year}`;
}

export function SettingsPage() {
  const { user, authReady, authBusy, authError, clearAuthError, signInWithGoogle, signOutUser } =
    useAuth();
  const {
    unit,
    setUnit,
    language,
    setLanguage,
    dateFormat,
    setDateFormat,
    syncingPrefs,
    prefsError,
    clearPrefsError,
    t,
  } = usePreferences();

  return (
    <div className="space-y-8">
      <PageHeader
        meta={t.settings.meta}
        title={t.settings.title}
        subtitle={t.settings.subtitle}
      />

      {prefsError && (
        <div
          role="alert"
          className="px-4 py-3 border border-[#FF4D4D]/60 bg-[#FF4D4D]/10 rounded-[2px] flex items-start justify-between gap-3 text-sm text-[#FF4D4D]"
        >
          <p className="font-medium min-w-0">{t.settings.prefsErrorTitle}</p>
          <button
            type="button"
            onClick={clearPrefsError}
            aria-label={t.settings.dismissLabel}
            className="text-xs underline shrink-0 cursor-pointer"
          >
            {t.settings.dismissLabel}
          </button>
        </div>
      )}

      <div className="divide-y divide-[#454545] border-y border-[#454545]">
        {/* Unit Preference */}
        <section className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-lg">
            <h2 className="text-base font-semibold text-[#F5F5F5]">{t.settings.unitTitle}</h2>
            <p className="text-sm text-[#A0A0A5]">{t.settings.unitDesc}</p>
          </div>
          <SegmentedControl<MeasurementUnit>
            ariaLabel={t.settings.unitAria}
            size="sm"
            value={unit}
            onChange={setUnit}
            options={[
              { value: 'cm', label: t.settings.unitCm },
              { value: 'inch', label: t.settings.unitInch },
            ]}
          />
        </section>

        {/* Language Preference — Bilingual Thai / Eng */}
        <section className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-lg">
            <h2 className="text-base font-semibold text-[#F5F5F5]">{t.settings.langTitle}</h2>
            <p className="text-sm text-[#A0A0A5]">{t.settings.langDesc}</p>
          </div>
          <SegmentedControl<AppLanguage>
            ariaLabel={t.settings.langAria}
            size="sm"
            value={language}
            onChange={setLanguage}
            options={[
              { value: 'th', label: t.settings.langTh },
              { value: 'en', label: t.settings.langEn },
            ]}
          />
        </section>

        {/* Date Format Preference Scaffold */}
        <section className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-lg">
            <h2 className="text-base font-semibold text-[#F5F5F5]">{t.settings.dateTitle}</h2>
            <p className="text-sm text-[#A0A0A5]">
              {t.settings.dateDesc} · {t.settings.datePreviewLabel}:{' '}
              <span className="font-mono text-[#F5F5F5] tabular-nums">
                {formatTodayPreview(dateFormat)}
              </span>
            </p>
          </div>
          <SegmentedControl<DateFormatMode>
            ariaLabel={t.settings.dateAria}
            size="sm"
            value={dateFormat}
            onChange={setDateFormat}
            options={[
              { value: 'BE', label: t.settings.dateBE },
              { value: 'AD', label: t.settings.dateAD },
            ]}
          />
        </section>

        {/* Account Section — Real Google Sign-In + Firestore Sync */}
        <section className="py-6 space-y-4">
          <div className="space-y-1 max-w-lg">
            <h2 className="text-base font-semibold text-[#F5F5F5]">{t.settings.accountTitle}</h2>
            <p className="text-sm text-[#A0A0A5]">{t.settings.accountDesc}</p>
          </div>

          <div className="p-5 bg-[#26272B] border border-[#454545] rounded-[2px] flex flex-col sm:flex-row sm:items-center justify-between gap-4 max-w-2xl">
            <div className="flex items-start gap-4 min-w-0">
              {user ? (
                <UserAvatar src={user.photoURL} name={user.displayName} size="md" />
              ) : (
                <div className="w-10 h-10 flex items-center justify-center border border-[#454545] rounded-[2px] text-[#A0A0A5] shrink-0">
                  <Shield className="w-5 h-5" strokeWidth={1.75} />
                </div>
              )}

              {!authReady ? (
                <p className="text-sm text-[#A0A0A5] self-center">{t.settings.authLoading}</p>
              ) : user ? (
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-medium text-[#F5F5F5] truncate">
                    {t.settings.signedInAs}: {user.displayName || user.email}
                  </p>
                  {user.email && (
                    <p className="text-xs font-mono text-[#A0A0A5] truncate">{user.email}</p>
                  )}
                  <p className="text-xs text-[#C6FF00] leading-relaxed">
                    {!user.emailVerified
                      ? t.settings.unverifiedEmailNote
                      : syncingPrefs
                        ? t.settings.syncingNote
                        : t.settings.syncSavedNote}
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-[#F5F5F5]">
                    {t.settings.notSignedInTitle}
                  </p>
                  <p className="text-xs text-[#A0A0A5] leading-relaxed">
                    {t.settings.notSignedInDesc}
                  </p>
                </div>
              )}
            </div>

            {authReady && (
              <div className="shrink-0">
                {user ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={authBusy}
                    onClick={() => void signOutUser()}
                  >
                    <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.9} />
                    <span>{t.settings.signOutBtn}</span>
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={authBusy}
                    onClick={() => void signInWithGoogle()}
                  >
                    <LogIn className="w-4 h-4 shrink-0" strokeWidth={2} />
                    <span>{t.settings.signInBtn}</span>
                  </Button>
                )}
              </div>
            )}
          </div>

          {authError && (
            <div
              role="alert"
              className="max-w-2xl px-4 py-3 border border-[#FF4D4D]/60 bg-[#FF4D4D]/10 rounded-[2px] flex items-start justify-between gap-3 text-xs text-[#FF4D4D]"
            >
              <span className="break-words">{t.settings.authErrorTitle}</span>
              <button
                type="button"
                onClick={clearAuthError}
                aria-label={t.settings.dismissLabel}
                className="underline shrink-0 cursor-pointer"
              >
                {t.settings.dismissLabel}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
