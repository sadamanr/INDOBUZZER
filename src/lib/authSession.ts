import { type User } from 'firebase/auth';

export const AUTH_SESSION_STORAGE_KEY = 'bp_auth_session_v1';
export const SESSION_DURATION_DAYS = 30;
export const SESSION_DURATION_MS = SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000;

export type AuthLoginProvider = 'password' | 'google';

export interface AuthSessionRecord {
  uid: string;
  provider: AuthLoginProvider;
  username?: string;
  loginAtMs: number;
  expiresAtMs: number;
}

export function getAuthSession(): AuthSessionRecord | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSessionRecord>;
    if (
      typeof parsed.uid !== 'string' ||
      !parsed.uid ||
      typeof parsed.loginAtMs !== 'number' ||
      !Number.isFinite(parsed.loginAtMs) ||
      typeof parsed.expiresAtMs !== 'number' ||
      !Number.isFinite(parsed.expiresAtMs)
    ) {
      return null;
    }
    return {
      uid: parsed.uid,
      provider: parsed.provider === 'password' ? 'password' : 'google',
      username: typeof parsed.username === 'string' && parsed.username ? parsed.username : undefined,
      loginAtMs: parsed.loginAtMs,
      expiresAtMs: parsed.expiresAtMs,
    };
  } catch {
    return null;
  }
}

export function saveAuthSession(
  uid: string,
  provider: AuthLoginProvider,
  username?: string
): AuthSessionRecord {
  const now = Date.now();
  const record: AuthSessionRecord = {
    uid,
    provider,
    username: username || undefined,
    loginAtMs: now,
    expiresAtMs: now + SESSION_DURATION_MS,
  };
  try {
    localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // ignore storage quota errors
  }
  return record;
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function ensureAuthSessionForUser(user: User): AuthSessionRecord {
  const existing = getAuthSession();
  if (existing && existing.uid === user.uid) {
    return existing;
  }

  const parsedLastSignIn = user.metadata?.lastSignInTime
    ? Date.parse(user.metadata.lastSignInTime)
    : NaN;
  const loginAtMs = Number.isFinite(parsedLastSignIn) ? parsedLastSignIn : Date.now();
  const providerId = user.providerData?.[0]?.providerId;
  const provider: AuthLoginProvider = providerId === 'password' ? 'password' : 'google';
  const username =
    user.email && user.email.toLowerCase().endsWith('@users.buzzerpanel.app')
      ? user.email.split('@')[0].toLowerCase()
      : undefined;

  const record: AuthSessionRecord = {
    uid: user.uid,
    provider,
    username,
    loginAtMs,
    expiresAtMs: loginAtMs + SESSION_DURATION_MS,
  };
  try {
    localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // ignore storage quota errors
  }
  return record;
}

export function isAuthSessionExpired(session: AuthSessionRecord, now = Date.now()): boolean {
  return now >= session.expiresAtMs;
}

export function formatRemainingSessionDuration(expiresAtMs: number, now = Date.now()): string {
  const diff = Math.max(0, expiresAtMs - now);
  if (diff === 0) return 'Berakhir';
  const totalMinutes = Math.floor(diff / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) {
    return `${days} hari ${hours} jam`;
  }
  if (hours > 0) {
    return `${hours} jam ${minutes} menit`;
  }
  return `${Math.max(1, minutes)} menit`;
}
