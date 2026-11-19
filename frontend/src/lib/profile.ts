import { apiFetch } from './api';

export type AuthProviderType = 'GOOGLE' | 'GITHUB' | 'LOCAL';

export interface UserProfile {
  id: number;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  authProvider: AuthProviderType;
  bio: string | null;
  college: string | null;
  branch: string | null;
  yearOfStudy: number | null;
  createdAt: string | null;
}

export interface ProfileFormValues {
  displayName: string;
  bio: string;
  college: string;
  branch: string;
  yearOfStudy: string; // '' | '1' | '2' | '3' | '4'
}

export type ProfileFieldName = keyof ProfileFormValues;
export type ProfileFieldErrors = Partial<Record<ProfileFieldName, string>>;

export interface UpdateProfilePayload {
  displayName?: string;
  bio?: string | null;
  college?: string | null;
  branch?: string | null;
  yearOfStudy?: number | null;
}

export const DISPLAY_NAME_MIN = 2;
export const DISPLAY_NAME_MAX = 50;
export const BIO_MAX = 200;
export const COLLEGE_MAX = 100;
export const BRANCH_MAX = 100;

export async function getMyProfile(): Promise<UserProfile> {
  return await apiFetch<UserProfile>('/api/users/me', {
    method: 'GET',
  });
}

export async function updateMyProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
  return await apiFetch<UserProfile>('/api/users/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function profileToFormValues(profile: UserProfile): ProfileFormValues {
  return {
    displayName: profile.displayName ?? '',
    bio: profile.bio ?? '',
    college: profile.college ?? '',
    branch: profile.branch ?? '',
    yearOfStudy:
      profile.yearOfStudy !== null && profile.yearOfStudy !== undefined
        ? String(profile.yearOfStudy)
        : '',
  };
}

export function sanitizePlainText(raw: string, preserveNewlines = false): string {
  const withoutBlocks = raw.replace(/<(script|style)\b[^>]*>[\s\S]*?(?:<\/\1>|$)/gi, '');
  const withoutTags = withoutBlocks.replace(/<[^>]+>/g, '');
  if (preserveNewlines) {
    return withoutTags.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  }
  return withoutTags.trim();
}

export function validateProfileForm(values: ProfileFormValues): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {};

  const displayName = sanitizePlainText(values.displayName, false);
  if (!displayName) {
    errors.displayName = 'Display name cannot be blank.';
  } else if (displayName.length < DISPLAY_NAME_MIN || displayName.length > DISPLAY_NAME_MAX) {
    errors.displayName = `Display name must be between ${DISPLAY_NAME_MIN} and ${DISPLAY_NAME_MAX} characters.`;
  }

  const bio = sanitizePlainText(values.bio, true);
  if (bio.length > BIO_MAX) {
    errors.bio = `Bio must not exceed ${BIO_MAX} characters.`;
  }

  const college = sanitizePlainText(values.college, false);
  if (college.length > COLLEGE_MAX) {
    errors.college = `College must not exceed ${COLLEGE_MAX} characters.`;
  }

  const branch = sanitizePlainText(values.branch, false);
  if (branch.length > BRANCH_MAX) {
    errors.branch = `Branch must not exceed ${BRANCH_MAX} characters.`;
  }

  if (values.yearOfStudy !== '') {
    const yearNum = Number(values.yearOfStudy);
    if (!Number.isInteger(yearNum) || yearNum < 1 || yearNum > 4) {
      errors.yearOfStudy = 'Year of study must be between 1 and 4.';
    }
  }

  return errors;
}

export function buildPatchPayload(
  initial: ProfileFormValues,
  current: ProfileFormValues
): UpdateProfilePayload {
  const payload: UpdateProfilePayload = {};

  const nextName = current.displayName.trim();
  if (nextName !== initial.displayName.trim()) {
    payload.displayName = nextName;
  }

  const nextBio = current.bio.trim();
  if (nextBio !== initial.bio.trim()) {
    payload.bio = nextBio;
  }

  const nextCollege = current.college.trim();
  if (nextCollege !== initial.college.trim()) {
    payload.college = nextCollege;
  }

  const nextBranch = current.branch.trim();
  if (nextBranch !== initial.branch.trim()) {
    payload.branch = nextBranch;
  }

  if (current.yearOfStudy !== initial.yearOfStudy) {
    payload.yearOfStudy = current.yearOfStudy === '' ? null : Number(current.yearOfStudy);
  }

  return payload;
}

export function getSafeAvatarUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(https?:\/\/|\/|data:image\/)/i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export function getAvatarInitials(name: string | null | undefined): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }
  return 'U';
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

