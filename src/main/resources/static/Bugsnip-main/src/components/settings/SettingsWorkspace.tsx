import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  Code2,
  Database,
  Download,
  Loader2,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  RotateCcw,
  Shield,
  Sliders,
  Trash2,
} from 'lucide-react';
import { ApiError } from '../../lib/api';
import { logout } from '../../lib/auth';
import { setupBfcacheProtection, setupMultiTabLogoutListener } from '../../lib/authSync';
import {
  DEFAULT_PREFERENCES,
  FONT_SIZE_MAX,
  FONT_SIZE_MIN,
  SUPPORTED_LANGUAGES,
  TAB_SIZE_OPTIONS,
  buildSettingsPatchPayload,
  exportMyData,
  formatMemberSince,
  getMySettings,
  saveEditorPreferencesLocally,
  settingsToFormValues,
  updateMySettings,
  validateSettingsForm,
  type AuthProviderType,
  type SettingsFieldErrors,
  type SettingsFieldName,
  type SettingsFormValues,
  type UserSettings,
} from '../../lib/settings';
import DeleteAccountModal from './DeleteAccountModal';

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

function SettingsSkeleton() {
  return (
    <div className="space-y-8 animate-pulse" aria-busy="true" aria-label="Loading settings">
      <div className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 space-y-4">
        <div className="h-5 w-32 rounded-[6px] bg-[var(--color-surface-raised)]" />
        <div className="h-4 w-64 rounded-[6px] bg-[var(--color-surface-raised)]" />
        <div className="h-10 w-full rounded-[6px] bg-[var(--color-surface-raised)]" />
      </div>
      <div className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 space-y-4">
        <div className="h-5 w-40 rounded-[6px] bg-[var(--color-surface-raised)]" />
        <div className="h-4 w-72 rounded-[6px] bg-[var(--color-surface-raised)]" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="h-10 rounded-[6px] bg-[var(--color-surface-raised)]" />
          <div className="h-10 rounded-[6px] bg-[var(--color-surface-raised)]" />
          <div className="h-10 rounded-[6px] bg-[var(--color-surface-raised)]" />
        </div>
        <div className="h-32 rounded-[8px] bg-[var(--color-surface-raised)]" />
      </div>
    </div>
  );
}

const SAMPLE_CODE_SNIPPETS: Record<string, (indent: string) => string> = {
  python: (indent) =>
    `def two_sum(nums: list[int], target: int) -> list[int]:\n${indent}lookup = {}\n${indent}for i, num in enumerate(nums):\n${indent}${indent}diff = target - num\n${indent}${indent}if diff in lookup:\n${indent}${indent}${indent}return [lookup[diff], i]\n${indent}${indent}lookup[num] = i\n${indent}return []`,
  java: (indent) =>
    `class Solution {\n${indent}public int[] twoSum(int[] nums, int target) {\n${indent}${indent}Map<Integer, Integer> map = new HashMap<>();\n${indent}${indent}for (int i = 0; i < nums.length; i++) {\n${indent}${indent}${indent}int complement = target - nums[i];\n${indent}${indent}${indent}if (map.containsKey(complement)) {\n${indent}${indent}${indent}${indent}return new int[] { map.get(complement), i };\n${indent}${indent}${indent}}\n${indent}${indent}${indent}map.put(nums[i], i);\n${indent}${indent}}\n${indent}${indent}return new int[0];\n${indent}}\n}`,
  cpp: (indent) =>
    `class Solution {\npublic:\n${indent}vector<int> twoSum(vector<int>& nums, int target) {\n${indent}${indent}unordered_map<int, int> seen;\n${indent}${indent}for (int i = 0; i < nums.size(); ++i) {\n${indent}${indent}${indent}int complement = target - nums[i];\n${indent}${indent}${indent}if (seen.count(complement)) return {seen[complement], i};\n${indent}${indent}${indent}seen[nums[i]] = i;\n${indent}${indent}}\n${indent}${indent}return {};\n${indent}}\n};`,
  javascript: (indent) =>
    `function twoSum(nums, target) {\n${indent}const map = new Map();\n${indent}for (let i = 0; i < nums.length; i++) {\n${indent}${indent}const complement = target - nums[i];\n${indent}${indent}if (map.has(complement)) {\n${indent}${indent}${indent}return [map.get(complement), i];\n${indent}${indent}}\n${indent}${indent}map.set(nums[i], i);\n${indent}}\n${indent}return [];\n}`,
};

export default function SettingsWorkspace() {
  const baseId = useId();

  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [initialForm, setInitialForm] = useState<SettingsFormValues>(DEFAULT_PREFERENCES);
  const [form, setForm] = useState<SettingsFormValues>(DEFAULT_PREFERENCES);
  const [fieldErrors, setFieldErrors] = useState<SettingsFieldErrors>({});

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const [activeNav, setActiveNav] = useState<'account' | 'preferences' | 'privacy'>('preferences');

  // Multi-tab logout listener & bfcache protection
  useEffect(() => {
    const unsubBfcache = setupBfcacheProtection();
    const unsubLogout = setupMultiTabLogoutListener();
    return () => {
      unsubBfcache();
      unsubLogout();
    };
  }, []);

  // Fetch settings on mount
  const fetchSettings = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await getMySettings();
      setSettings(data);
      const values = settingsToFormValues(data);
      setInitialForm(values);
      setForm(values);
      saveEditorPreferencesLocally(values);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401 || error.status === 403) {
          window.location.replace(`/login?next=${encodeURIComponent('/settings')}`);
          return;
        }
        setLoadError(error.message || 'Unable to load settings.');
      } else {
        setLoadError('Unable to connect to the server. Please verify backend service.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSettings();
  }, [fetchSettings]);

  // Track dirty changes
  const hasChanges = useMemo(() => {
    return (
      form.preferredLanguage !== initialForm.preferredLanguage ||
      form.editorFontSize !== initialForm.editorFontSize ||
      form.tabSize !== initialForm.tabSize
    );
  }, [form, initialForm]);

  // Unsaved changes confirmation before unload
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (hasChanges) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasChanges]);

  const handleFieldChange = <K extends SettingsFieldName>(field: K, value: SettingsFormValues[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSaveSuccess(null);
    setSaveError(null);
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleReset = () => {
    setForm(initialForm);
    setFieldErrors({});
    setSaveError(null);
    setSaveSuccess(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasChanges || isSaving) return;

    setSaveError(null);
    setSaveSuccess(null);

    const validationErrors = validateSettingsForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    const payload = buildSettingsPatchPayload(initialForm, form);
    if (Object.keys(payload).length === 0) return;

    setIsSaving(true);
    try {
      const updated = await updateMySettings(payload);
      setSettings(updated);
      const syncedForm = settingsToFormValues(updated);
      setInitialForm(syncedForm);
      setForm(syncedForm);
      setFieldErrors({});
      setSaveSuccess('Preferences saved successfully.');
      saveEditorPreferencesLocally(syncedForm);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401 || error.status === 403) {
          window.location.replace(`/login?next=${encodeURIComponent('/settings')}`);
          return;
        }
        const backendErrors = error.data?.errors;
        if (backendErrors && typeof backendErrors === 'object') {
          setFieldErrors(backendErrors as SettingsFieldErrors);
          setSaveError('Please review the highlighted options and try again.');
        } else {
          setSaveError(error.message || 'Unable to save settings.');
        }
      } else {
        setSaveError('Unable to connect to the server. Please try again.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      window.location.replace('/login');
    } catch {
      window.location.replace('/login');
    }
  };

  const handleExportData = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await exportMyData();
    } catch (err) {
      console.error('Export error:', err);
      alert('Unable to download data export. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Preview code generator
  const activeIndent = form.tabSize === 2 ? '  ' : '    ';
  const previewSnippet = (
    SAMPLE_CODE_SNIPPETS[form.preferredLanguage] || SAMPLE_CODE_SNIPPETS.python
  )(activeIndent);

  const inputBaseClass =
    'w-full h-10 px-3 rounded-[6px] bg-[var(--color-surface-raised)] border text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-subtle-aa)] transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]';

  return (
    <section className="w-full py-10 sm:py-16 bg-[var(--color-canvas)] border-b border-[var(--color-border)] min-h-[80vh]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
        {/* Left-aligned page header */}
        <header className="space-y-2 border-b border-[var(--color-border)] pb-6">
          <p className="font-mono text-[12px] leading-4 uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
            Account
          </p>
          <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-[1.2] text-[var(--color-text)]">
            Settings
          </h1>
          <p className="text-[14px] sm:text-[15px] leading-[22px] text-[var(--color-text-muted)] max-w-[640px]">
            Manage your account details, coding environment preferences, and data privacy.
          </p>
        </header>

        {isLoading ? (
          <SettingsSkeleton />
        ) : loadError ? (
          <div
            className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-8 sm:p-12 text-center space-y-4 max-w-[600px] mx-auto"
            role="alert"
          >
            <div className="w-12 h-12 rounded-[12px] bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text-muted)] flex items-center justify-center mx-auto">
              <AlertCircle size={22} strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[var(--color-text)]">
                Unable to load settings
              </h2>
              <p className="text-xs text-[var(--color-text-muted)] max-w-sm mx-auto">
                {loadError}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchSettings()}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-[6px] border border-[var(--color-border)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] hover:border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text)] transition-colors cursor-pointer"
            >
              <RefreshCw size={13} strokeWidth={1.5} aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 items-start">
            {/* Sidebar Navigation */}
            <aside className="lg:sticky lg:top-24 space-y-1">
              <nav aria-label="Settings sections" className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveNav('account');
                    document.getElementById('account-section')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`inline-flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap text-left w-full ${
                    activeNav === 'account'
                      ? 'bg-[var(--color-surface-raised)] text-[var(--color-text)] font-semibold border-l-2 border-[var(--color-accent)]'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
                  }`}
                >
                  <Shield size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Account</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveNav('preferences');
                    document.getElementById('preferences-section')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`inline-flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap text-left w-full ${
                    activeNav === 'preferences'
                      ? 'bg-[var(--color-surface-raised)] text-[var(--color-text)] font-semibold border-l-2 border-[var(--color-accent)]'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
                  }`}
                >
                  <Sliders size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Preferences</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveNav('privacy');
                    document.getElementById('privacy-section')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`inline-flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap text-left w-full ${
                    activeNav === 'privacy'
                      ? 'bg-[var(--color-surface-raised)] text-[var(--color-text)] font-semibold border-l-2 border-[var(--color-accent)]'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
                  }`}
                >
                  <Database size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Data and privacy</span>
                </button>
              </nav>
            </aside>

            {/* Main Content Panels */}
            <div className="space-y-8 min-w-0">
              {/* SECTION 1: ACCOUNT */}
              <section
                id="account-section"
                className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 sm:p-8 space-y-6"
                aria-labelledby="account-heading"
              >
                <div className="border-b border-[var(--color-border)] pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-1">
                    <h2
                      id="account-heading"
                      className="text-lg font-semibold tracking-[-0.01em] text-[var(--color-text)]"
                    >
                      Account details
                    </h2>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Email address and login provider are managed through your sign-in method.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-[6px] border border-[var(--color-border)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] hover:border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text)] transition-colors cursor-pointer disabled:opacity-50 self-start sm:self-auto"
                  >
                    {isLoggingOut ? (
                      <Loader2 size={13} strokeWidth={1.75} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <LogOut size={13} strokeWidth={1.5} aria-hidden="true" />
                    )}
                    <span>Log out</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5 p-4 rounded-[8px] bg-[var(--color-surface-raised)] border border-[var(--color-border)]">
                    <span className="block text-[11px] font-mono uppercase tracking-[0.05em] text-[var(--color-text-subtle-aa)]">
                      Email address
                    </span>
                    <p className="text-sm font-medium text-[var(--color-text)] truncate">
                      {settings?.email || '—'}
                    </p>
                  </div>

                  <div className="space-y-1.5 p-4 rounded-[8px] bg-[var(--color-surface-raised)] border border-[var(--color-border)]">
                    <span className="block text-[11px] font-mono uppercase tracking-[0.05em] text-[var(--color-text-subtle-aa)]">
                      Login method
                    </span>
                    <div className="pt-0.5">
                      {settings && <ProviderBadge provider={settings.authProvider} />}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 text-xs font-mono text-[var(--color-text-subtle-aa)]">
                  <Calendar size={13} strokeWidth={1.5} aria-hidden="true" />
                  <span>{formatMemberSince(settings?.createdAt)}</span>
                </div>
              </section>

              {/* SECTION 2: CODING PREFERENCES */}
              <section
                id="preferences-section"
                className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 sm:p-8 space-y-6"
                aria-labelledby="preferences-heading"
              >
                <div className="border-b border-[var(--color-border)] pb-4 space-y-1">
                  <h2
                    id="preferences-heading"
                    className="text-lg font-semibold tracking-[-0.01em] text-[var(--color-text)]"
                  >
                    Coding preferences
                  </h2>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Set your preferred default language and editor layout across Algorithmic Problems and tool runners.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Preferences Inputs Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Language Select */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor={`${baseId}-lang`}
                        className="block text-xs font-medium text-[var(--color-text)]"
                      >
                        Default language
                      </label>
                      <select
                        id={`${baseId}-lang`}
                        value={form.preferredLanguage}
                        onChange={(e) => handleFieldChange('preferredLanguage', e.target.value)}
                        aria-invalid={Boolean(fieldErrors.preferredLanguage)}
                        aria-describedby={
                          fieldErrors.preferredLanguage ? `${baseId}-lang-error` : undefined
                        }
                        className={`${inputBaseClass} cursor-pointer ${
                          fieldErrors.preferredLanguage
                            ? 'border-[var(--color-error)]'
                            : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)]'
                        }`}
                      >
                        {SUPPORTED_LANGUAGES.map((lang) => (
                          <option key={lang.key} value={lang.key}>
                            {lang.label}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.preferredLanguage && (
                        <p id={`${baseId}-lang-error`} className="text-xs text-[var(--color-error)] mt-1">
                          {fieldErrors.preferredLanguage}
                        </p>
                      )}
                    </div>

                    {/* Editor Font Size */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor={`${baseId}-fontSize`}
                        className="block text-xs font-medium text-[var(--color-text)]"
                      >
                        Font size ({form.editorFontSize}px)
                      </label>
                      <select
                        id={`${baseId}-fontSize`}
                        value={form.editorFontSize}
                        onChange={(e) => handleFieldChange('editorFontSize', Number(e.target.value))}
                        aria-invalid={Boolean(fieldErrors.editorFontSize)}
                        aria-describedby={
                          fieldErrors.editorFontSize ? `${baseId}-fontSize-error` : undefined
                        }
                        className={`${inputBaseClass} cursor-pointer ${
                          fieldErrors.editorFontSize
                            ? 'border-[var(--color-error)]'
                            : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)]'
                        }`}
                      >
                        {Array.from({ length: FONT_SIZE_MAX - FONT_SIZE_MIN + 1 }, (_, i) => i + FONT_SIZE_MIN).map((size) => (
                          <option key={size} value={size}>
                            {size} px {size === 14 ? '(Default)' : ''}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.editorFontSize && (
                        <p id={`${baseId}-fontSize-error`} className="text-xs text-[var(--color-error)] mt-1">
                          {fieldErrors.editorFontSize}
                        </p>
                      )}
                    </div>

                    {/* Tab Size */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor={`${baseId}-tabSize`}
                        className="block text-xs font-medium text-[var(--color-text)]"
                      >
                        Tab size
                      </label>
                      <select
                        id={`${baseId}-tabSize`}
                        value={form.tabSize}
                        onChange={(e) => handleFieldChange('tabSize', Number(e.target.value))}
                        aria-invalid={Boolean(fieldErrors.tabSize)}
                        aria-describedby={
                          fieldErrors.tabSize ? `${baseId}-tabSize-error` : undefined
                        }
                        className={`${inputBaseClass} cursor-pointer ${
                          fieldErrors.tabSize
                            ? 'border-[var(--color-error)]'
                            : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)]'
                        }`}
                      >
                        {TAB_SIZE_OPTIONS.map((size) => (
                          <option key={size} value={size}>
                            {size} spaces {size === 4 ? '(Default)' : ''}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.tabSize && (
                        <p id={`${baseId}-tabSize-error`} className="text-xs text-[var(--color-error)] mt-1">
                          {fieldErrors.tabSize}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Live Code Preview */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="block text-xs font-medium text-[var(--color-text)]">
                        Live preview
                      </span>
                      <span className="font-mono text-[11px] text-[var(--color-text-subtle-aa)]">
                        {form.editorFontSize}px · {form.tabSize} spaces
                      </span>
                    </div>

                    <div className="rounded-[8px] bg-[var(--color-canvas)] border border-[var(--color-border)] overflow-hidden">
                      <div className="h-7 px-3 bg-[var(--color-surface-raised)] border-b border-[var(--color-border)] flex items-center justify-between text-[11px] font-mono text-[var(--color-text-subtle-aa)] select-none">
                        <div className="flex items-center gap-1.5">
                          <Code2 size={12} strokeWidth={1.5} aria-hidden="true" />
                          <span>solution.{form.preferredLanguage === 'python' ? 'py' : form.preferredLanguage === 'java' ? 'java' : form.preferredLanguage === 'cpp' ? 'cpp' : 'js'}</span>
                        </div>
                        <span>Monaco Simulation</span>
                      </div>
                      <pre
                        tabIndex={0}
                        aria-label="Code editor styling preview"
                        style={{
                          fontSize: `${form.editorFontSize}px`,
                          lineHeight: '1.5',
                          tabSize: form.tabSize,
                        }}
                        className="p-4 font-mono text-[var(--color-text)] overflow-x-auto whitespace-pre selection:bg-[var(--color-surface-hover)] focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-accent)]"
                      >
                        <code>{previewSnippet}</code>
                      </pre>
                    </div>
                  </div>

                  {/* Status Alerts */}
                  {saveSuccess && (
                    <div
                      className="p-3 rounded-[6px] bg-[var(--color-success-bg)] border border-[var(--color-success)]/30 text-xs text-[var(--color-success)] flex items-center gap-2"
                      role="status"
                      aria-live="polite"
                    >
                      <Check size={14} strokeWidth={2} aria-hidden="true" />
                      <span>{saveSuccess}</span>
                    </div>
                  )}

                  {saveError && (
                    <div
                      className="p-3 rounded-[6px] bg-[var(--color-error-bg)] border border-[var(--color-error)]/30 text-xs text-[var(--color-error)] flex items-center gap-2"
                      role="alert"
                      aria-live="assertive"
                    >
                      <AlertCircle size={14} strokeWidth={2} aria-hidden="true" />
                      <span>{saveError}</span>
                    </div>
                  )}

                  {/* Submit / Reset Actions */}
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--color-border)]">
                    <span className="text-xs text-[var(--color-text-subtle-aa)]">
                      {hasChanges ? 'Unsaved changes' : 'All changes saved'}
                    </span>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleReset}
                        disabled={!hasChanges || isSaving}
                        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[6px] border border-[var(--color-border)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] hover:border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text)] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <RotateCcw size={12} strokeWidth={1.5} aria-hidden="true" />
                        <span>Cancel</span>
                      </button>

                      <button
                        type="submit"
                        disabled={!hasChanges || isSaving}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-[6px] bg-[var(--color-accent)] text-[var(--color-on-accent)] hover:bg-[var(--color-accent-hover)] font-medium text-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
                      >
                        {isSaving ? (
                          <>
                            <Loader2 size={13} strokeWidth={2} className="animate-spin" aria-hidden="true" />
                            <span>Saving...</span>
                          </>
                        ) : (
                          <span>Save changes</span>
                        )}
                      </button>
                    </div>
                  </div>
                </form>
              </section>

              {/* SECTION 3: DATA AND PRIVACY */}
              <section
                id="privacy-section"
                className="space-y-6"
                aria-labelledby="privacy-heading"
              >
                {/* Export Data */}
                <div className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 sm:p-8 space-y-4">
                  <div className="space-y-1">
                    <h2
                      id="privacy-heading"
                      className="text-lg font-semibold tracking-[-0.01em] text-[var(--color-text)]"
                    >
                      Data and privacy
                    </h2>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Download an archive of your account information, editor preferences, and all problem submissions.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-[8px] bg-[var(--color-surface-raised)] border border-[var(--color-border)]">
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium text-[var(--color-text)]">
                        Export personal data
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        Archive format: JSON containing profile, settings, and code submission history.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportData}
                      disabled={isExporting}
                      className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-[6px] border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] hover:border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text)] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {isExporting ? (
                        <Loader2 size={13} strokeWidth={1.75} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Download size={13} strokeWidth={1.5} aria-hidden="true" />
                      )}
                      <span>Export my data</span>
                    </button>
                  </div>
                </div>

                {/* Danger Zone: Delete Account */}
                <div className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-error)]/30 transition-colors p-6 sm:p-8 space-y-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Lock size={15} strokeWidth={1.5} className="text-[var(--color-error)]" aria-hidden="true" />
                      <h3 className="text-base font-semibold text-[var(--color-text)]">
                        Danger zone
                      </h3>
                    </div>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Irreversible actions that permanently delete your account data.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-[8px] bg-[var(--color-surface-raised)] border border-[var(--color-border)]">
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium text-[var(--color-text)]">
                        Delete this account
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        Once deleted, your profile, preferences, and all coding solutions cannot be recovered.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsDeleteModalOpen(true)}
                      className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-[6px] border border-[var(--color-error)]/40 hover:border-[var(--color-error)] bg-[var(--color-surface)] hover:bg-[var(--color-error-bg)] text-xs font-medium text-[var(--color-error)] transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 size={13} strokeWidth={1.5} aria-hidden="true" />
                      <span>Delete account</span>
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
      </div>

      {/* Delete Account Modal Dialog */}
      {settings && (
        <DeleteAccountModal
          isOpen={isDeleteModalOpen}
          userEmail={settings.email}
          onClose={() => setIsDeleteModalOpen(false)}
        />
      )}
    </section>
  );
}
