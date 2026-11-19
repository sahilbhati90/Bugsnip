import { apiFetch } from './api';

export type AuthProviderType = 'GOOGLE' | 'GITHUB' | 'LOCAL';

export interface UserSettings {
  email: string;
  authProvider: AuthProviderType;
  createdAt: string | null;
  preferredLanguage: string;
  editorFontSize: number;
  tabSize: number;
}

export interface SettingsFormValues {
  preferredLanguage: string;
  editorFontSize: number;
  tabSize: number;
}

export type SettingsFieldName = keyof SettingsFormValues;
export type SettingsFieldErrors = Partial<Record<SettingsFieldName | 'confirmationEmail', string>>;

export interface UpdateSettingsPayload {
  preferredLanguage?: string;
  editorFontSize?: number;
  tabSize?: number;
}

export interface DeleteAccountPayload {
  confirmationEmail: string;
}

export const SUPPORTED_LANGUAGES = [
  { key: 'python', label: 'Python (3.x)', monacoLang: 'python' },
  { key: 'java', label: 'Java (OpenJDK)', monacoLang: 'java' },
  { key: 'cpp', label: 'C++ (GCC)', monacoLang: 'cpp' },
  { key: 'javascript', label: 'JavaScript (Node.js)', monacoLang: 'javascript' },
] as const;

export const FONT_SIZE_MIN = 12;
export const FONT_SIZE_MAX = 20;
export const TAB_SIZE_OPTIONS = [2, 4] as const;

export const DEFAULT_PREFERENCES: SettingsFormValues = {
  preferredLanguage: 'python',
  editorFontSize: 14,
  tabSize: 4,
};

export const EDITOR_PREFERENCES_STORAGE_KEY = 'bugsnip_editor_preferences';

export async function getMySettings(): Promise<UserSettings> {
  return await apiFetch<UserSettings>('/api/users/me/settings', {
    method: 'GET',
  });
}

export async function updateMySettings(payload: UpdateSettingsPayload): Promise<UserSettings> {
  return await apiFetch<UserSettings>('/api/users/me/settings', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteMyAccount(payload: DeleteAccountPayload): Promise<void> {
  await apiFetch<void>('/api/users/me', {
    method: 'DELETE',
    body: JSON.stringify(payload),
  });
}

export async function exportMyData(): Promise<void> {
  const data = await apiFetch<unknown>('/api/users/me/export', {
    method: 'GET',
  });

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `bugsnip-data-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function settingsToFormValues(settings: UserSettings): SettingsFormValues {
  return {
    preferredLanguage: settings.preferredLanguage || DEFAULT_PREFERENCES.preferredLanguage,
    editorFontSize: settings.editorFontSize || DEFAULT_PREFERENCES.editorFontSize,
    tabSize: settings.tabSize || DEFAULT_PREFERENCES.tabSize,
  };
}

export function validateSettingsForm(values: SettingsFormValues): SettingsFieldErrors {
  const errors: SettingsFieldErrors = {};

  const lang = (values.preferredLanguage || '').trim().toLowerCase();
  const isSupported = SUPPORTED_LANGUAGES.some((l) => l.key === lang);
  if (!lang || !isSupported) {
    errors.preferredLanguage = 'Preferred language must be one of: Python, Java, C++, JavaScript.';
  }

  const fontSize = Number(values.editorFontSize);
  if (!Number.isInteger(fontSize) || fontSize < FONT_SIZE_MIN || fontSize > FONT_SIZE_MAX) {
    errors.editorFontSize = `Editor font size must be between ${FONT_SIZE_MIN} and ${FONT_SIZE_MAX}.`;
  }

  const tabSize = Number(values.tabSize);
  if (tabSize !== 2 && tabSize !== 4) {
    errors.tabSize = 'Tab size must be 2 or 4.';
  }

  return errors;
}

export function buildSettingsPatchPayload(
  initial: SettingsFormValues,
  current: SettingsFormValues
): UpdateSettingsPayload {
  const payload: UpdateSettingsPayload = {};

  if (current.preferredLanguage !== initial.preferredLanguage) {
    payload.preferredLanguage = current.preferredLanguage;
  }
  if (current.editorFontSize !== initial.editorFontSize) {
    payload.editorFontSize = current.editorFontSize;
  }
  if (current.tabSize !== initial.tabSize) {
    payload.tabSize = current.tabSize;
  }

  return payload;
}

export function saveEditorPreferencesLocally(prefs: SettingsFormValues): void {
  try {
    localStorage.setItem(EDITOR_PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // localStorage might be unavailable or restricted
  }
}

export function loadEditorPreferencesLocally(): SettingsFormValues | null {
  try {
    const raw = localStorage.getItem(EDITOR_PREFERENCES_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      const fontSize = Number(parsed.editorFontSize);
      const tabSize = Number(parsed.tabSize);
      return {
        preferredLanguage: typeof parsed.preferredLanguage === 'string' ? parsed.preferredLanguage : DEFAULT_PREFERENCES.preferredLanguage,
        editorFontSize: fontSize >= FONT_SIZE_MIN && fontSize <= FONT_SIZE_MAX ? fontSize : DEFAULT_PREFERENCES.editorFontSize,
        tabSize: tabSize === 2 || tabSize === 4 ? tabSize : DEFAULT_PREFERENCES.tabSize,
      };
    }
  } catch {
    // Fall back to null on corrupt JSON
  }
  return null;
}

export function formatMemberSince(isoTimestamp: string | null | undefined): string {
  if (!isoTimestamp) return 'Member since recently';
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return 'Member since recently';
  const formatted = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(parsed);
  return `Member since ${formatted}`;
}
