import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LogIn, Pencil, Plus, Ruler, Search, Trash2, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import {
  PROFILE_NAME_MAX_LENGTH,
  PROFILE_NOTE_MAX_LENGTH,
  useProfiles,
} from '../context/ProfilesContext';
import { OperationType } from '../lib/firebase';
import { formatDateWithEra } from '../utils/date';
import type { MeasurementProfile, ProfileCategory } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';

const CATEGORY_OPTIONS: ProfileCategory[] = ['women', 'men', 'dress_form', 'other'];

export function ProfilesPage() {
  const { user, authReady, authBusy, signInWithGoogle } = useAuth();
  const { dateFormat, language, t } = usePreferences();
  const {
    profiles,
    loading,
    mutating,
    error,
    clearError,
    createProfile,
    updateProfile,
    deleteProfile,
  } = useProfiles();

  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');

  // Create / Edit modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<MeasurementProfile | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<ProfileCategory>('women');
  const [formNote, setFormNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Delete confirmation modal state
  const [deletingProfile, setDeletingProfile] = useState<MeasurementProfile | null>(null);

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

  const openCreateModal = () => {
    clearError();
    setEditingProfile(null);
    setFormName('');
    setFormCategory('women');
    setFormNote('');
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditModal = (profile: MeasurementProfile) => {
    clearError();
    setEditingProfile(profile);
    setFormName(profile.name);
    setFormCategory(profile.category);
    setFormNote(profile.note);
    setFormError(null);
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    setIsFormOpen(false);
    setEditingProfile(null);
    setFormError(null);
    if (searchParams.has('new')) {
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  };

  useEffect(() => {
    if (searchParams.get('new') === '1' && user?.emailVerified) {
      openCreateModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, user?.emailVerified]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter(
      (p) => p.name.toLowerCase().includes(q) || p.note.toLowerCase().includes(q)
    );
  }, [profiles, searchQuery]);

  const handleSubmitForm = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = formName.trim();
    if (!trimmedName) {
      setFormError(t.profiles.fieldNameRequired);
      return;
    }
    setFormError(null);

    if (editingProfile) {
      const ok = await updateProfile(editingProfile.id, {
        name: trimmedName,
        category: formCategory,
        note: formNote,
      });
      if (ok) closeFormModal();
    } else {
      const created = await createProfile({
        name: trimmedName,
        category: formCategory,
        note: formNote,
      });
      if (created) closeFormModal();
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingProfile) return;
    const ok = await deleteProfile(deletingProfile.id);
    if (ok) setDeletingProfile(null);
  };

  const safeErrorMessage = error
    ? error.operationType === OperationType.DELETE
      ? t.profiles.errorDelete
      : error.operationType === OperationType.GET || error.operationType === OperationType.LIST
        ? t.profiles.errorLoad
        : t.profiles.errorSave
    : null;

  return (
    <div className="space-y-8">
      <PageHeader
        meta={t.profiles.meta}
        title={t.profiles.title}
        subtitle={t.profiles.subtitle}
        action={
          user?.emailVerified ? (
            <Button variant="primary" onClick={openCreateModal}>
              <Plus className="w-4 h-4 shrink-0" strokeWidth={2.2} />
              <span>{t.profiles.addBtn}</span>
            </Button>
          ) : undefined
        }
      />

      {!authReady ? (
        <div className="border border-[#454545] bg-[#26272B] rounded-[2px] px-6 py-14 text-center text-sm text-[#A0A0A5]">
          {t.profiles.loadingLabel}
        </div>
      ) : !user ? (
        <section className="border border-[#C6FF00]/60 bg-[#1B1C1F] rounded-[2px] px-6 py-14 text-center space-y-5">
          <div className="mx-auto w-12 h-12 flex items-center justify-center border border-[#454545] rounded-[2px] text-[#C6FF00]">
            <Users className="w-5 h-5" strokeWidth={1.8} />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-[#F5F5F5]">{t.profiles.unauthTitle}</h2>
            <p className="text-sm text-[#A0A0A5] leading-relaxed">{t.profiles.unauthDesc}</p>
          </div>
          <Button
            variant="primary"
            disabled={authBusy}
            onClick={() => void signInWithGoogle()}
          >
            <LogIn className="w-4 h-4 shrink-0" strokeWidth={2.2} />
            <span>{t.profiles.unauthSignInBtn}</span>
          </Button>
        </section>
      ) : (
        <>
          {safeErrorMessage && (
            <div
              role="alert"
              className="px-4 py-3 border border-[#FF4D4D]/60 bg-[#FF4D4D]/10 rounded-[2px] flex items-start justify-between gap-3 text-sm text-[#FF4D4D]"
            >
              <p className="font-medium min-w-0">{safeErrorMessage}</p>
              <button
                type="button"
                onClick={clearError}
                className="text-xs underline shrink-0 cursor-pointer"
              >
                {t.profiles.dismissLabel}
              </button>
            </div>
          )}

          {/* Client-side Search */}
          <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-[#A0A0A5] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.9}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.profiles.searchPlaceholder}
                aria-label={t.profiles.searchAria}
                className="w-full min-h-[44px] pl-10 pr-4 bg-[#1B1C1F] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-sm text-[#F5F5F5] placeholder:text-[#777777] outline-none transition-colors duration-150"
              />
            </div>

            <p className="text-xs text-[#A0A0A5] tabular-nums whitespace-nowrap">
              {filteredProfiles.length} / {profiles.length}
            </p>
          </section>

          {/* Profiles List */}
          <section className="border border-[#454545] rounded-[2px] bg-[#26272B] overflow-hidden">
            <div className="hidden md:grid md:grid-cols-[1.5fr_1fr_0.9fr_auto] gap-4 px-6 py-3 border-b border-[#454545] bg-[#1B1C1F] text-xs font-medium text-[#A0A0A5]">
              <span>{t.profiles.colName}</span>
              <span>{t.profiles.colLastDate}</span>
              <span>{t.profiles.colStatus}</span>
              <span className="text-right">{t.profiles.colAction}</span>
            </div>

            {loading ? (
              <div className="divide-y divide-[#34353A]" aria-label={t.profiles.loadingLabel}>
                {[0, 1, 2].map((row) => (
                  <div key={row} className="px-6 py-5 flex items-center justify-between gap-4">
                    <div className="space-y-2 flex-1 max-w-xs">
                      <div className="h-4 bg-[#34353A] rounded-[2px] w-2/3" />
                      <div className="h-3 bg-[#34353A]/70 rounded-[2px] w-1/2" />
                    </div>
                    <div className="h-4 bg-[#34353A]/70 rounded-[2px] w-24 hidden md:block" />
                  </div>
                ))}
              </div>
            ) : filteredProfiles.length === 0 ? (
              <div className="px-6 py-16 text-center space-y-4">
                <div className="mx-auto w-12 h-12 flex items-center justify-center border border-[#454545] rounded-[2px] text-[#A0A0A5]">
                  <Users className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h2 className="text-base font-semibold text-[#F5F5F5]">
                    {searchQuery.trim()
                      ? t.profiles.emptySearchTitle(searchQuery.trim())
                      : t.profiles.emptyTitle}
                  </h2>
                  <p className="text-sm text-[#A0A0A5]">
                    {searchQuery.trim() ? t.profiles.emptySearchDesc : t.profiles.emptyDesc}
                  </p>
                </div>
                <div className="pt-2">
                  {searchQuery.trim() ? (
                    <Button variant="secondary" size="sm" onClick={() => setSearchQuery('')}>
                      {t.profiles.clearSearch}
                    </Button>
                  ) : (
                    <Button variant="primary" size="sm" onClick={openCreateModal}>
                      <Plus className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                      <span>{t.profiles.createFirstBtn}</span>
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[#34353A]">
                {filteredProfiles.map((profile) => (
                  <article
                    key={profile.id}
                    className="px-5 sm:px-6 py-4 grid grid-cols-1 md:grid-cols-[1.5fr_1fr_0.9fr_auto] gap-3 md:gap-4 md:items-center hover:bg-[#2C2D32]/60 transition-colors duration-150"
                  >
                    <div className="min-w-0 space-y-1">
                      <h3 className="text-base font-semibold text-[#F5F5F5] truncate">
                        {profile.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#A0A0A5]">
                        <span>{getCategoryLabel(profile.category)}</span>
                        {profile.note && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[260px] text-[#777777]">
                              {profile.note}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-[#A0A0A5] tabular-nums">
                      {formatDateWithEra(profile.updatedAt, dateFormat, language)}
                    </p>

                    <p
                      className={`text-xs font-medium ${
                        profile.hasMeasurements ? 'text-[#C6FF00]' : 'text-[#A0A0A5]'
                      }`}
                    >
                      {profile.hasMeasurements
                        ? t.profiles.statusMeasured
                        : t.profiles.statusUnmeasured}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 md:justify-end">
                      <Link
                        to={`/measure?profileId=${profile.id}`}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-[2px] bg-[#C6FF00] text-[#202124] hover:bg-[#D4FF33] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                      >
                        <Ruler className="w-3.5 h-3.5 shrink-0" strokeWidth={2.1} />
                        <span>{t.profiles.measureAction}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEditModal(profile)}
                        aria-label={`${t.profiles.editAction} ${profile.name}`}
                        className="inline-flex items-center gap-1 min-h-[38px] px-3 rounded-[2px] border border-[#454545] text-xs text-[#F5F5F5] hover:border-[#F5F5F5] hover:bg-[#34353A] cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
                        <span>{t.profiles.editAction}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingProfile(profile)}
                        aria-label={`${t.profiles.deleteAction} ${profile.name}`}
                        className="inline-flex items-center justify-center w-[38px] h-[38px] rounded-[2px] border border-[#FF4D4D]/50 text-[#FF4D4D] hover:bg-[#FF4D4D]/10 cursor-pointer shrink-0 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Create / Edit Profile Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-modal-title"
          onClick={closeFormModal}
        >
          <div
            className="w-full sm:max-w-lg bg-[#26272B] border border-[#454545] rounded-t-[2px] sm:rounded-[2px] max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-[#454545] flex items-center justify-between gap-4">
              <h2 id="profile-modal-title" className="text-lg font-bold text-[#F5F5F5]">
                {editingProfile ? t.profiles.editModalTitle : t.profiles.createModalTitle}
              </h2>
              <button
                type="button"
                onClick={closeFormModal}
                aria-label={t.profiles.closeAria}
                className="w-10 h-10 flex items-center justify-center text-[#A0A0A5] hover:text-[#F5F5F5] hover:bg-[#34353A] rounded-[2px] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form className="p-6 space-y-5" onSubmit={(e) => void handleSubmitForm(e)}>
              <div className="space-y-1.5">
                <label htmlFor="pf-name" className="block text-sm font-medium text-[#F5F5F5]">
                  {t.profiles.fieldName} *
                </label>
                <input
                  id="pf-name"
                  type="text"
                  required
                  maxLength={PROFILE_NAME_MAX_LENGTH}
                  value={formName}
                  onChange={(e) => {
                    setFormName(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder={t.profiles.fieldNamePlaceholder}
                  className="w-full min-h-[44px] px-3.5 bg-[#1B1C1F] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-sm text-[#F5F5F5] placeholder:text-[#777777] outline-none"
                />
                {formError && <p className="text-xs text-[#FF4D4D]">{formError}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="pf-category" className="block text-sm font-medium text-[#F5F5F5]">
                  {t.profiles.fieldCategory}
                </label>
                <select
                  id="pf-category"
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as ProfileCategory)}
                  className="w-full min-h-[44px] px-3.5 bg-[#1B1C1F] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-sm text-[#F5F5F5] outline-none"
                >
                  {CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>
                      {getCategoryLabel(cat)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="pf-note" className="block text-sm font-medium text-[#F5F5F5]">
                  {t.profiles.fieldNote}
                </label>
                <textarea
                  id="pf-note"
                  rows={3}
                  maxLength={PROFILE_NOTE_MAX_LENGTH}
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                  placeholder={t.profiles.fieldNotePlaceholder}
                  className="w-full px-3.5 py-2.5 bg-[#1B1C1F] border border-[#454545] focus:border-[#C6FF00] rounded-[2px] text-sm text-[#F5F5F5] placeholder:text-[#777777] outline-none resize-none"
                />
                <p className="text-right text-[11px] font-mono text-[#777777] tabular-nums">
                  {formNote.length}/{PROFILE_NOTE_MAX_LENGTH}
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#34353A]">
                <Button variant="outline" onClick={closeFormModal} disabled={mutating}>
                  {t.profiles.cancelBtn}
                </Button>
                <Button variant="primary" type="submit" disabled={mutating}>
                  {mutating ? t.profiles.savingBtn : t.profiles.saveBtn}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingProfile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          onClick={() => !mutating && setDeletingProfile(null)}
        >
          <div
            className="w-full max-w-md bg-[#26272B] border border-[#FF4D4D]/60 rounded-[2px] p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-2">
              <h2 id="delete-modal-title" className="text-lg font-bold text-[#F5F5F5]">
                {t.profiles.deleteTitle}
              </h2>
              <p className="text-sm text-[#A0A0A5] leading-relaxed">
                {t.profiles.deleteDesc(deletingProfile.name)}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3">
              <Button
                variant="outline"
                size="sm"
                disabled={mutating}
                onClick={() => setDeletingProfile(null)}
              >
                {t.profiles.cancelBtn}
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={mutating}
                onClick={() => void handleConfirmDelete()}
                className="bg-[#FF4D4D] text-[#202124] hover:bg-[#FF6666] border-[#FF4D4D] font-semibold"
              >
                {mutating ? t.profiles.deletingBtn : t.profiles.deleteConfirmBtn}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
