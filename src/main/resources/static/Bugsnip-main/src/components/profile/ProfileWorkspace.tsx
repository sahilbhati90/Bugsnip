import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  Loader2,
  Mail,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { ApiError } from '../../lib/api';
import { setAuthenticatedUser } from '../../lib/auth';
import { setupBfcacheProtection, setupMultiTabLogoutListener } from '../../lib/authSync';
import {
  BIO_MAX,
  BRANCH_MAX,
  COLLEGE_MAX,
  DISPLAY_NAME_MAX,
  buildPatchPayload,
  formatMemberSince,
  getAvatarInitials,
  getMyProfile,
  getSafeAvatarUrl,
  profileToFormValues,
  sanitizePlainText,
  updateMyProfile,
  validateProfileForm,
  type AuthProviderType,
  type ProfileFieldErrors,
  type ProfileFieldName,
  type ProfileFormValues,
  type UserProfile,
} from '../../lib/profile';

const YEAR_OPTIONS = [
  { value: '', label: 'Not specified' },
  { value: '1', label: '1st Year' },
  { value: '2', label: '2nd Year' },
  { value: '3', label: '3rd Year' },
  { value: '4', label: '4th Year' },
];

function ProviderBadge({ provider }: { provider: AuthProviderType }) {
  if (provider === 'GOOGLE') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-pill)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-muted)]">
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            fill="#EA4335"
          />
        </svg>
        <span>Google</span>
      </span>
    );
  }

  if (provider === 'GITHUB') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-pill)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-muted)]">
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="currentColor" aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"
          />
        </svg>
        <span>GitHub</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-pill)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-muted)]">
      <Mail size={13} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
      <span>Email</span>
    </span>
  );
}

function ProfileSkeleton() {
  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 items-start animate-pulse"
      aria-busy="true"
      aria-label="Loading profile"
    >
      <div className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 space-y-5">
        <div className="flex flex-col items-start gap-4">
          <div className="w-20 h-20 rounded-full bg-[var(--color-surface-raised)] border border-[var(--color-border)]" />
          <div className="space-y-2 w-full">
            <div className="h-5 w-40 rounded-[6px] bg-[var(--color-surface-raised)]" />
            <div className="h-4 w-52 rounded-[6px] bg-[var(--color-surface-raised)]" />
          </div>
          <div className="h-6 w-24 rounded-[9999px] bg-[var(--color-surface-raised)]" />
        </div>
        <div className="pt-4 border-t border-[var(--color-border)]">
          <div className="h-3.5 w-36 rounded-[6px] bg-[var(--color-surface-raised)]" />
        </div>
      </div>

      <div className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="h-5 w-32 rounded-[6px] bg-[var(--color-surface-raised)]" />
          <div className="h-4 w-64 rounded-[6px] bg-[var(--color-surface-raised)]" />
        </div>
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="space-y-2">
            <div className="h-3.5 w-24 rounded-[6px] bg-[var(--color-surface-raised)]" />
            <div className="h-10 w-full rounded-[6px] bg-[var(--color-surface-raised)]" />
          </div>
        ))}
        <div className="pt-4 border-t border-[var(--color-border)] flex justify-end gap-3">
          <div className="h-9 w-20 rounded-[6px] bg-[var(--color-surface-raised)]" />
          <div className="h-9 w-28 rounded-[6px] bg-[var(--color-surface-raised)]" />
        </div>
      </div>
    </div>
  );
}

export default function ProfileWorkspace() {
  const baseId = useId();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [initialForm, setInitialForm] = useState<ProfileFormValues>({
    displayName: '',
    bio: '',
    college: '',
    branch: '',
    yearOfStudy: '',
  });
  const [form, setForm] = useState<ProfileFormValues>({
    displayName: '',
    bio: '',
    college: '',
    branch: '',
    yearOfStudy: '',
  });
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await getMyProfile();
      setProfile(data);
      const nextForm = profileToFormValues(data);
      setInitialForm(nextForm);
      setForm(nextForm);
      setFieldErrors({});
      setAvatarLoadFailed(false);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        window.location.replace(`/login?next=${encodeURIComponent('/profile')}`);
        return;
      }
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to load your profile. Please try again.';
      setLoadError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    setupMultiTabLogoutListener();
    setupBfcacheProtection(true);
    void loadProfile();
  }, [loadProfile]);

  const hasChanges = useMemo(() => {
    return (
      form.displayName.trim() !== initialForm.displayName.trim() ||
      form.bio.trim() !== initialForm.bio.trim() ||
      form.college.trim() !== initialForm.college.trim() ||
      form.branch.trim() !== initialForm.branch.trim() ||
      form.yearOfStudy !== initialForm.yearOfStudy
    );
  }, [form, initialForm]);

  const hasDraftEdits = useMemo(() => {
    return (
      form.displayName !== initialForm.displayName ||
      form.bio !== initialForm.bio ||
      form.college !== initialForm.college ||
      form.branch !== initialForm.branch ||
      form.yearOfStudy !== initialForm.yearOfStudy
    );
  }, [form, initialForm]);

  useEffect(() => {
    if (!hasChanges || isSaving) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasChanges, isSaving]);

  useEffect(() => {
    if (!saveSuccess) return;
    const timer = window.setTimeout(() => {
      setSaveSuccess(null);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [saveSuccess]);

  const handleFieldChange = (field: ProfileFieldName, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSaveError(null);
    if (saveSuccess) setSaveSuccess(null);
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleFieldBlur = (field: ProfileFieldName) => {
    const errors = validateProfileForm(form);
    if (errors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: errors[field] }));
    }
  };

  const handleReset = () => {
    setForm(initialForm);
    setFieldErrors({});
    setSaveError(null);
    setSaveSuccess(null);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasChanges || isSaving) return;

    setSaveError(null);
    setSaveSuccess(null);

    const validationErrors = validateProfileForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      const firstErrorField = (
        ['displayName', 'bio', 'college', 'branch', 'yearOfStudy'] as ProfileFieldName[]
      ).find((key) => Boolean(validationErrors[key]));
      if (firstErrorField) {
        document.getElementById(`${baseId}-${firstErrorField}`)?.focus();
      }
      return;
    }

    const payload = buildPatchPayload(initialForm, form);
    if (Object.keys(payload).length === 0) {
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateMyProfile(payload);
      setProfile(updated);
      const syncedForm = profileToFormValues(updated);
      setInitialForm(syncedForm);
      setForm(syncedForm);
      setFieldErrors({});
      setAvatarLoadFailed(false);
      setSaveSuccess('Profile updated successfully.');

      // Sync updated display name and avatar immediately with the navbar & auth store
      setAuthenticatedUser({
        id: updated.id,
        name: updated.displayName,
        displayName: updated.displayName,
        email: updated.email,
        avatarUrl: updated.avatarUrl ?? undefined,
        provider: updated.authProvider,
      });
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401 || error.status === 403) {
          window.location.replace(`/login?next=${encodeURIComponent('/profile')}`);
          return;
        }
        const backendErrors = error.data?.errors;
        if (backendErrors && typeof backendErrors === 'object') {
          setFieldErrors(backendErrors as ProfileFieldErrors);
          setSaveError('Please review the highlighted fields and try again.');
        } else {
          setSaveError(error.message || 'Unable to save profile changes.');
        }
      } else {
        setSaveError('Unable to connect to the server. Please try again.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const safeAvatarUrl = !avatarLoadFailed ? getSafeAvatarUrl(profile?.avatarUrl) : null;
  const initials = getAvatarInitials(profile?.displayName || profile?.email);
  const bioLength = sanitizePlainText(form.bio, true).length;
  const bioExceeded = bioLength > BIO_MAX;

  const inputBaseClass =
    'w-full h-10 px-3 rounded-[6px] bg-[var(--color-surface-raised)] border text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-subtle-aa)] transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]';

  return (
    <section className="w-full py-10 sm:py-16 bg-[var(--color-canvas)] border-b border-[var(--color-border)] min-h-[75vh]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
        {/* Left-aligned page header */}
        <header className="space-y-2 border-b border-[var(--color-border)] pb-6">
          <p className="font-mono text-[12px] leading-4 uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
            Account
          </p>
          <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-[1.2] text-[var(--color-text)]">
            Profile
          </h1>
          <p className="text-[14px] sm:text-[15px] leading-[22px] text-[var(--color-text-muted)] max-w-[600px]">
            Manage your public display name and academic details across Bugsnip.
          </p>
        </header>

        {isLoading ? (
          <ProfileSkeleton />
        ) : loadError || !profile ? (
          <div
            role="alert"
            className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-[6px] bg-[var(--color-error-bg)] text-[var(--color-error)] shrink-0">
                <AlertCircle size={18} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[var(--color-text)]">
                  Unable to load profile
                </h2>
                <p className="text-sm text-[var(--color-text-muted)]">
                  {loadError || 'Something went wrong while fetching your account details.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void loadProfile()}
              className="h-9 px-4 rounded-[6px] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-sm font-medium text-[var(--color-text)] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 items-start">
            {/* Section 1: Identity Card */}
            <aside
              aria-label="Account identity"
              className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 space-y-5"
            >
              <div className="flex flex-col items-start gap-4">
                <div className="w-20 h-20 rounded-full overflow-hidden border border-[var(--color-border)] bg-[var(--color-accent)] text-[var(--color-on-accent)] flex items-center justify-center text-xl font-semibold tracking-wide select-none shrink-0">
                  {safeAvatarUrl ? (
                    <img
                      src={safeAvatarUrl}
                      alt={`${profile.displayName} profile photo`}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarLoadFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span aria-hidden="true">{initials}</span>
                  )}
                </div>

                <div className="space-y-1 min-w-0 w-full">
                  <h2 className="text-lg font-semibold text-[var(--color-text)] break-words">
                    {profile.displayName}
                  </h2>
                  <p className="text-sm text-[var(--color-text-muted)] flex items-center gap-1.5 break-all">
                    <Mail
                      size={14}
                      strokeWidth={1.5}
                      className="text-[var(--color-text-subtle-aa)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{profile.email}</span>
                  </p>
                </div>

                <ProviderBadge provider={profile.authProvider} />
              </div>

              <div className="pt-4 border-t border-[var(--color-border)] flex items-center gap-2 text-[var(--color-text-subtle-aa)]">
                <Calendar size={14} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
                <span className="font-mono text-[12px] leading-4 uppercase tracking-[0.06em]">
                  {formatMemberSince(profile.createdAt)}
                </span>
              </div>
            </aside>

            {/* Section 2: Editable Profile Details Form */}
            <div className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 sm:p-8">
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                <div className="space-y-1 border-b border-[var(--color-border)] pb-4">
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[var(--color-text)]">
                    Profile details
                  </h2>
                  <p className="text-sm text-[var(--color-text-muted)]">
                    Email address and login provider are managed through your sign-in method and cannot be edited here.
                  </p>
                </div>

                {/* Accessible live status messages */}
                <div aria-live="polite" aria-atomic="true">
                  {saveSuccess && (
                    <div
                      role="status"
                      className="mb-4 px-3.5 py-2.5 rounded-[8px] bg-[var(--color-success-bg)] border border-[var(--color-success-border)] text-sm text-[var(--color-success)] flex items-center gap-2"
                    >
                      <Check size={16} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                      <span>{saveSuccess}</span>
                    </div>
                  )}

                  {saveError && (
                    <div
                      role="alert"
                      className="mb-4 px-3.5 py-2.5 rounded-[8px] bg-[var(--color-error-bg)] border border-[var(--color-error-border)] text-sm text-[var(--color-error)] flex items-center gap-2"
                    >
                      <AlertCircle size={16} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
                      <span>{saveError}</span>
                    </div>
                  )}
                </div>

                {/* Display Name */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`${baseId}-displayName`}
                      className="block text-sm font-medium text-[var(--color-text)]"
                    >
                      Display name
                    </label>
                    <span className="text-xs text-[var(--color-text-subtle-aa)]">
                      2–{DISPLAY_NAME_MAX} characters
                    </span>
                  </div>
                  <input
                    id={`${baseId}-displayName`}
                    name="displayName"
                    type="text"
                    required
                    maxLength={DISPLAY_NAME_MAX}
                    value={form.displayName}
                    onChange={(e) => handleFieldChange('displayName', e.target.value)}
                    onBlur={() => handleFieldBlur('displayName')}
                    aria-invalid={Boolean(fieldErrors.displayName)}
                    aria-describedby={
                      fieldErrors.displayName ? `${baseId}-displayName-error` : undefined
                    }
                    placeholder="Your display name"
                    className={`${inputBaseClass} ${
                      fieldErrors.displayName
                        ? 'border-[var(--color-error)]'
                        : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)]'
                    }`}
                  />
                  {fieldErrors.displayName && (
                    <p
                      id={`${baseId}-displayName-error`}
                      className="text-xs text-[var(--color-error)] mt-1"
                    >
                      {fieldErrors.displayName}
                    </p>
                  )}
                </div>

                {/* Bio */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`${baseId}-bio`}
                      className="block text-sm font-medium text-[var(--color-text)]"
                    >
                      Bio
                    </label>
                    <span
                      id={`${baseId}-bio-counter`}
                      className={`font-mono text-xs ${
                        bioExceeded
                          ? 'text-[var(--color-error)]'
                          : 'text-[var(--color-text-subtle-aa)]'
                      }`}
                    >
                      {bioLength} / {BIO_MAX}
                    </span>
                  </div>
                  <textarea
                    id={`${baseId}-bio`}
                    name="bio"
                    rows={3}
                    value={form.bio}
                    onChange={(e) => handleFieldChange('bio', e.target.value)}
                    onBlur={() => handleFieldBlur('bio')}
                    aria-invalid={Boolean(fieldErrors.bio) || bioExceeded}
                    aria-describedby={
                      fieldErrors.bio
                        ? `${baseId}-bio-error ${baseId}-bio-counter`
                        : `${baseId}-bio-counter`
                    }
                    placeholder="Tell others what you are working on or learning"
                    className={`w-full px-3 py-2.5 rounded-[6px] bg-[var(--color-surface-raised)] border text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-subtle-aa)] transition-colors resize-y min-h-[88px] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] ${
                      fieldErrors.bio || bioExceeded
                        ? 'border-[var(--color-error)]'
                        : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)]'
                    }`}
                  />
                  {fieldErrors.bio && (
                    <p
                      id={`${baseId}-bio-error`}
                      className="text-xs text-[var(--color-error)] mt-1"
                    >
                      {fieldErrors.bio}
                    </p>
                  )}
                </div>

                {/* Academic details row: College & Branch */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor={`${baseId}-college`}
                      className="block text-sm font-medium text-[var(--color-text)]"
                    >
                      College
                    </label>
                    <input
                      id={`${baseId}-college`}
                      name="college"
                      type="text"
                      maxLength={COLLEGE_MAX}
                      value={form.college}
                      onChange={(e) => handleFieldChange('college', e.target.value)}
                      onBlur={() => handleFieldBlur('college')}
                      aria-invalid={Boolean(fieldErrors.college)}
                      aria-describedby={
                        fieldErrors.college ? `${baseId}-college-error` : undefined
                      }
                      placeholder="University or institute"
                      className={`${inputBaseClass} ${
                        fieldErrors.college
                          ? 'border-[var(--color-error)]'
                          : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)]'
                      }`}
                    />
                    {fieldErrors.college && (
                      <p
                        id={`${baseId}-college-error`}
                        className="text-xs text-[var(--color-error)] mt-1"
                      >
                        {fieldErrors.college}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor={`${baseId}-branch`}
                      className="block text-sm font-medium text-[var(--color-text)]"
                    >
                      Branch
                    </label>
                    <input
                      id={`${baseId}-branch`}
                      name="branch"
                      type="text"
                      maxLength={BRANCH_MAX}
                      value={form.branch}
                      onChange={(e) => handleFieldChange('branch', e.target.value)}
                      onBlur={() => handleFieldBlur('branch')}
                      aria-invalid={Boolean(fieldErrors.branch)}
                      aria-describedby={
                        fieldErrors.branch ? `${baseId}-branch-error` : undefined
                      }
                      placeholder="e.g. Computer Science"
                      className={`${inputBaseClass} ${
                        fieldErrors.branch
                          ? 'border-[var(--color-error)]'
                          : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)]'
                      }`}
                    />
                    {fieldErrors.branch && (
                      <p
                        id={`${baseId}-branch-error`}
                        className="text-xs text-[var(--color-error)] mt-1"
                      >
                        {fieldErrors.branch}
                      </p>
                    )}
                  </div>
                </div>

                {/* Year of study */}
                <div className="space-y-1.5 sm:max-w-[240px]">
                  <label
                    htmlFor={`${baseId}-yearOfStudy`}
                    className="block text-sm font-medium text-[var(--color-text)]"
                  >
                    Year of study
                  </label>
                  <select
                    id={`${baseId}-yearOfStudy`}
                    name="yearOfStudy"
                    value={form.yearOfStudy}
                    onChange={(e) => handleFieldChange('yearOfStudy', e.target.value)}
                    onBlur={() => handleFieldBlur('yearOfStudy')}
                    aria-invalid={Boolean(fieldErrors.yearOfStudy)}
                    aria-describedby={
                      fieldErrors.yearOfStudy ? `${baseId}-yearOfStudy-error` : undefined
                    }
                    className={`${inputBaseClass} cursor-pointer ${
                      fieldErrors.yearOfStudy
                        ? 'border-[var(--color-error)]'
                        : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)]'
                    }`}
                  >
                    {YEAR_OPTIONS.map((opt) => (
                      <option key={opt.value || 'none'} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.yearOfStudy && (
                    <p
                      id={`${baseId}-yearOfStudy-error`}
                      className="text-xs text-[var(--color-error)] mt-1"
                    >
                      {fieldErrors.yearOfStudy}
                    </p>
                  )}
                </div>

                {/* Action buttons */}
                <div className="pt-4 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {hasChanges ? 'Unsaved changes' : 'All changes saved'}
                  </p>

                  <div className="flex items-center gap-3 ml-auto">
                    <button
                      type="button"
                      onClick={handleReset}
                      disabled={!hasDraftEdits || isSaving}
                      className="h-9 px-4 rounded-[6px] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-sm font-medium text-[var(--color-text)] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[var(--color-surface-raised)] disabled:hover:border-[var(--color-border)]"
                    >
                      <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
                      <span>Cancel</span>
                    </button>

                    <button
                      type="submit"
                      disabled={!hasChanges || isSaving}
                      className="h-9 px-4 rounded-[6px] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-sm font-medium text-[var(--color-on-accent)] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[var(--color-accent)]"
                    >
                      {isSaving && (
                        <Loader2 size={15} strokeWidth={2} className="animate-spin" aria-hidden="true" />
                      )}
                      <span>{isSaving ? 'Saving...' : 'Save changes'}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

