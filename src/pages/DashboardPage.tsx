import { Link } from 'react-router-dom';
import { ArrowUpRight, LogIn, Plus, Ruler, Users } from 'lucide-react';
import { GARMENT_CATEGORIES } from '../constants/garments';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useProfiles } from '../context/ProfilesContext';
import { formatDateWithEra } from '../utils/date';
import type { ProfileCategory } from '../types';
import { Button } from '../components/ui/Button';
import { GarmentIcon } from '../components/ui/GarmentIcon';
import { PixelAccent } from '../components/ui/PixelAccent';

export function DashboardPage() {
  const { user, authReady, authBusy, signInWithGoogle } = useAuth();
  const { unit, dateFormat, language, t } = usePreferences();
  const { profiles, loading } = useProfiles();

  const recentProfiles = profiles.slice(0, 4);

  const getCategoryLabel = (category: ProfileCategory): string => {
    switch (category) {
      case 'women':
        return t.profiles.catWomen;
      case 'men':
        return t.profiles.catMen;
      case 'dress_form':
        return t.profiles.catDressForm;
      default:
        return t.profiles.catOther;
    }
  };

  return (
    <div className="space-y-12">
      {/* Editorial Hero Canvas — Neon Lime × Dark Editorial */}
      <section className="relative overflow-hidden border border-[#C6FF00] bg-[#1B1C1F] rounded-[2px]">
        {/* Stepped Pixel Motif strictly on Dashboard Hero */}
        <div className="absolute top-0 right-0 w-56 h-20 sm:w-80 sm:h-28 lg:w-[360px] lg:h-[120px] opacity-95">
          <PixelAccent />
        </div>

        <div className="relative z-10 p-6 sm:p-10 lg:p-12 pt-16 sm:pt-12 flex flex-col gap-8">
          <div className="space-y-4 max-w-2xl">
            <p className="text-xs font-mono text-[#C6FF00] tracking-wide">
              {t.dashboard.tagline}
            </p>
            <h1 className="font-editorial text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-[0.95] tracking-tight text-[#F5F5F5]">
              BODY LAB
            </h1>
            <p className="text-base sm:text-lg text-[#D1D1D6] leading-relaxed max-w-xl">
              {t.dashboard.welcomeDesc}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <Link to="/measure">
              <Button variant="primary" size="lg" className="w-full sm:w-auto">
                <Ruler className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                <span>{t.dashboard.startMeasure}</span>
              </Button>
            </Link>
            <Link to="/profiles?new=1">
              <Button variant="outline" size="lg" className="w-full sm:w-auto">
                <Plus className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>{t.dashboard.createProfile}</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Clean Neon Lime editorial ribbon band inspired by reference */}
        <div className="bg-[#C6FF00] text-[#202124] px-6 sm:px-10 lg:px-12 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs sm:text-sm font-semibold">
            <span>{t.dashboard.ribbonMode}</span>
            <span aria-hidden="true">·</span>
            <span>
              {t.dashboard.ribbonUnit}: {unit}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">
              {t.dashboard.ribbonDate}: {dateFormat === 'BE' ? t.dashboard.dateBE : t.dashboard.dateAD}
            </span>
          </div>
          <span className="font-mono text-xs tracking-wider font-medium">
            {t.dashboard.ribbonCategories}
          </span>
        </div>
      </section>

      {/* Summary Area — Real Profile Count + Clean Future Placeholders */}
      <section aria-labelledby="summary-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="summary-heading" className="text-lg font-bold text-[#F5F5F5]">
            {t.dashboard.summaryTitle}
          </h2>
          <span className="text-xs text-[#A0A0A5]">{t.dashboard.summaryNote}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 border border-[#454545] rounded-[2px] divide-y sm:divide-y-0 sm:divide-x divide-[#454545] bg-[#26272B]">
          <div className="p-6 space-y-1">
            <p className="text-xs text-[#A0A0A5]">{t.dashboard.statProfilesLabel}</p>
            <p className="font-editorial text-4xl font-extrabold text-[#C6FF00] tabular-nums">
              {user ? (loading ? '—' : profiles.length) : 0}
            </p>
            <p className="text-xs text-[#777777]">
              {user
                ? `${t.dashboard.statProfilesLabel}`
                : t.dashboard.statProfilesHint}
            </p>
          </div>
          <div className="p-6 space-y-1">
            <p className="text-xs text-[#A0A0A5]">{t.dashboard.statSessionsLabel}</p>
            <p className="font-editorial text-4xl font-extrabold text-[#F5F5F5] tabular-nums">
              {user
                ? loading
                  ? '—'
                  : profiles.filter((p) => p.hasMeasurements).length
                : 0}
            </p>
            <p className="text-xs text-[#777777]">{t.dashboard.statSessionsHint}</p>
          </div>
          <div className="p-6 space-y-1">
            <p className="text-xs text-[#A0A0A5]">{t.dashboard.statCategoriesLabel}</p>
            <p className="font-editorial text-4xl font-extrabold text-[#F5F5F5] tabular-nums">
              3
            </p>
            <p className="text-xs text-[#777777]">
              {t.garments.top.label} · {t.garments.trousers.label} · {t.garments.skirt.label}
            </p>
          </div>
        </div>
      </section>

      {/* Quick Navigation to Garment Categories */}
      <section aria-labelledby="categories-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="categories-heading" className="text-lg font-bold text-[#F5F5F5]">
            {t.dashboard.categoriesTitle}
          </h2>
          <Link
            to="/pattern-preview"
            className="text-xs text-[#A0A0A5] hover:text-[#C6FF00] transition-colors whitespace-nowrap"
          >
            {t.dashboard.viewPatternPreview}
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {GARMENT_CATEGORIES.map((cat) => {
            const gText = t.garments[cat.id];
            return (
              <Link
                key={cat.id}
                to={`/measure?category=${cat.id}`}
                className="group flex flex-col justify-between p-6 border border-[#454545] bg-[#26272B] hover:border-[#C6FF00] hover:bg-[#2C2D32] rounded-[2px] transition-colors duration-150"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="text-[#F5F5F5] group-hover:text-[#C6FF00] transition-colors duration-150">
                    <GarmentIcon category={cat.id} className="w-12 h-12" />
                  </div>
                  <ArrowUpRight
                    className="w-5 h-5 text-[#777777] group-hover:text-[#C6FF00] transition-colors duration-150 shrink-0"
                    strokeWidth={1.75}
                  />
                </div>

                <div className="mt-6 space-y-1.5">
                  <div className="flex items-baseline gap-2 text-xs text-[#A0A0A5]">
                    <span>{gText.secondaryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {cat.stepCount} {t.dashboard.stepScaffoldSuffix}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-[#F5F5F5]">{gText.label}</h3>
                  <p className="text-sm text-[#A0A0A5] leading-relaxed">{gText.shortDesc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent Measurement Profiles — Live Firestore Connection */}
      <section aria-labelledby="recent-profiles-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="recent-profiles-heading" className="text-lg font-bold text-[#F5F5F5]">
            {t.dashboard.recentTitle}
          </h2>
          <Link
            to="/profiles"
            className="text-xs text-[#A0A0A5] hover:text-[#C6FF00] transition-colors whitespace-nowrap"
          >
            {t.dashboard.viewAll}
          </Link>
        </div>

        {!authReady || (user && loading) ? (
          <div className="border border-[#454545] bg-[#26272B] rounded-[2px] px-6 py-10 text-center text-sm text-[#A0A0A5]">
            {t.profiles.loadingLabel}
          </div>
        ) : !user ? (
          <div className="border border-dashed border-[#454545] bg-[#1B1C1F] rounded-[2px] px-6 py-12 text-center space-y-4">
            <div className="mx-auto w-12 h-12 flex items-center justify-center border border-[#454545] rounded-[2px] text-[#C6FF00]">
              <Users className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-base font-semibold text-[#F5F5F5]">
                {t.profiles.unauthTitle}
              </h3>
              <p className="text-sm text-[#A0A0A5]">{t.profiles.unauthDesc}</p>
            </div>
            <Button
              variant="primary"
              size="sm"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
            >
              <LogIn className="w-4 h-4 shrink-0" strokeWidth={2.2} />
              <span>{t.profiles.unauthSignInBtn}</span>
            </Button>
          </div>
        ) : recentProfiles.length === 0 ? (
          <div className="border border-dashed border-[#454545] bg-[#1B1C1F] rounded-[2px] px-6 py-12 text-center space-y-4">
            <div className="mx-auto w-12 h-12 flex items-center justify-center border border-[#454545] rounded-[2px] text-[#A0A0A5]">
              <Users className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-base font-semibold text-[#F5F5F5]">
                {t.profiles.emptyTitle}
              </h3>
              <p className="text-sm text-[#A0A0A5]">{t.profiles.emptyDesc}</p>
            </div>
            <Link to="/profiles?new=1">
              <Button variant="primary" size="sm">
                <Plus className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                <span>{t.dashboard.createProfile}</span>
              </Button>
            </Link>
          </div>
        ) : (
          <div className="border border-[#454545] rounded-[2px] bg-[#26272B] divide-y divide-[#34353A]">
            {recentProfiles.map((profile) => (
              <div
                key={profile.id}
                className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#2C2D32]/60 transition-colors duration-150"
              >
                <div className="min-w-0 space-y-0.5">
                  <h3 className="text-base font-semibold text-[#F5F5F5] truncate">
                    {profile.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#A0A0A5]">
                    <span>{getCategoryLabel(profile.category)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatDateWithEra(profile.updatedAt, dateFormat, language)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={profile.hasMeasurements ? 'text-[#C6FF00]' : ''}>
                      {profile.hasMeasurements
                        ? t.profiles.statusMeasured
                        : t.profiles.statusUnmeasured}
                    </span>
                  </div>
                </div>

                <Link
                  to={`/measure?profileId=${profile.id}`}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 rounded-[2px] border border-[#454545] hover:border-[#C6FF00] hover:text-[#C6FF00] text-xs font-medium text-[#F5F5F5] whitespace-nowrap shrink-0 self-start sm:self-auto transition-colors"
                >
                  <Ruler className="w-3.5 h-3.5 shrink-0" strokeWidth={1.9} />
                  <span>{t.profiles.measureAction}</span>
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
