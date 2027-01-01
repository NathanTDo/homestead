import { MIN_PASSWORD_LENGTH } from './validation';

export interface RecoveryTokens {
  accessToken: string;
  refreshToken: string;
}

/** Reads the tokens from a reset link such as `homestead://reset-password#access_token=...`. */
export function parseRecoveryUrl(url: string | null): RecoveryTokens | null {
  const hash = url?.split('#')[1];
  if (!hash) return null;
  const params = new URLSearchParams(hash);
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (!accessToken || !refreshToken || params.get('type') !== 'recovery') return null;
  return { accessToken, refreshToken };
}

export function validateEmail(email: string): string | null {
  return /^\S+@\S+\.\S+$/.test(email.trim()) ? null : 'Enter a valid email address.';
}

export function validateNewPassword(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return password === confirm ? null : 'The passwords do not match.';
}
