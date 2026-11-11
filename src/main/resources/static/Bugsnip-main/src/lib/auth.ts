import { apiFetch, ApiError, getApiBaseUrl } from './api';
import { broadcastLogout } from './authSync';

export interface User {
  id?: string | number;
  name: string;
  email: string;
  avatarUrl?: string;
  role?: string;
  [key: string]: any;
}

export interface AuthResponse {
  user?: User;
  message?: string;
  [key: string]: any;
}

/**
 * Log in with email and password via POST /api/auth/login
 * The backend sets an httpOnly JWT cookie upon success.
 */
export async function login(email: string, password: string): Promise<User | AuthResponse> {
  return await apiFetch<User | AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

/**
 * Register a new user via POST /api/auth/signup
 */
export async function signup(
  name: string,
  email: string,
  password: string
): Promise<User | AuthResponse> {
  return await apiFetch<User | AuthResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
}

/**
 * Terminate the user session via POST /api/auth/logout
 * Clears the httpOnly JWT cookie on the backend.
 */
export async function logout(): Promise<void> {
  try {
    await apiFetch('/api/auth/logout', {
      method: 'POST',
    });
  } catch (error) {
    // Even if logout request fails on network, treat as logged out locally
    console.error('Logout error:', error);
  } finally {
    broadcastLogout();
  }
}

/**
 * Retrieve the currently authenticated user via GET /api/me
 * Returns null if unauthenticated (401/403) or if session is invalid.
 */
export async function getCurrentUser(): Promise<User | null> {
  try {
    const data = await apiFetch<User>('/api/me', {
      method: 'GET',
    });
    return data || null;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      return null;
    }
    return null;
  }
}

export { ApiError } from './api';

/**
 * Generates absolute OAuth authorization URL for Spring Boot OAuth2 flow
 */
export function getOAuthUrl(provider: 'google' | 'github', redirectUri?: string): string {
  const baseUrl = getApiBaseUrl();
  const url = new URL(`${baseUrl}/oauth2/authorization/${provider}`);
  if (redirectUri) {
    url.searchParams.set('redirect_uri', redirectUri);
  }
  return url.toString();
}

export interface VerificationResponse {
  message: string;
  email?: string;
  verified?: boolean;
}

/**
 * Verify 6-digit email verification code via POST /api/auth/verify-email
 */
export async function verifyEmail(email: string, code: string): Promise<VerificationResponse> {
  return await apiFetch<VerificationResponse>('/api/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim().toLowerCase(), code: code.trim() }),
  });
}

/**
 * Resend 6-digit email verification code via POST /api/auth/resend-code
 */
export async function resendVerificationCode(email: string): Promise<VerificationResponse> {
  return await apiFetch<VerificationResponse>('/api/auth/resend-code', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });
}

export interface VerifyResetCodeResult {
  message?: string;
  resetToken: string;
}

export interface PasswordResetResponse {
  message: string;
}

/**
 * Request a 6-digit password reset code via POST /api/auth/forgot-password
 */
export async function requestPasswordReset(email: string): Promise<PasswordResetResponse> {
  return await apiFetch<PasswordResetResponse>('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });
}

/**
 * Verify 6-digit password reset code via POST /api/auth/verify-reset-code
 * Returns single-use resetToken
 */
export async function verifyResetCode(email: string, code: string): Promise<VerifyResetCodeResult> {
  return await apiFetch<VerifyResetCodeResult>('/api/auth/verify-reset-code', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim().toLowerCase(), code: code.trim() }),
  });
}

/**
 * Reset password using single-use resetToken via POST /api/auth/reset-password
 */
export async function resetPassword(
  email: string,
  resetToken: string,
  newPassword: string
): Promise<PasswordResetResponse> {
  return await apiFetch<PasswordResetResponse>('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      resetToken: resetToken.trim(),
      newPassword,
    }),
  });
}

