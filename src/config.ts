import { UserRole } from './types';

export const DEFAULT_API_URL =
  'https://script.google.com/macros/s/AKfycby_Ql2c4cvuYVzneDsIF-T1GbwObV6dw0r1t-gPK8-oyj_QDpHXctolQItXA0xmSWOB/exec';

export const STORAGE_KEYS = {
  API_URL: 'abliner_dispatch_script_url',
  LEGACY_API_URL: 'ab_liner_api_url',
  SESSION: 'ab_liner_session',
} as const;

export function isConfiguredApiUrl(url: string): boolean {
  const trimmed = url.trim();
  return /^https?:\/\/.+/i.test(trimmed);
}

export function getApiUrl(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.API_URL);
    const trimmed = saved ? saved.trim() : '';
    if (isConfiguredApiUrl(trimmed)) {
      return trimmed;
    }

    // Migrate valid URL from legacy storage key if present
    const legacySaved = localStorage.getItem(STORAGE_KEYS.LEGACY_API_URL);
    const legacyTrimmed = legacySaved ? legacySaved.trim() : '';
    if (isConfiguredApiUrl(legacyTrimmed)) {
      localStorage.setItem(STORAGE_KEYS.API_URL, legacyTrimmed);
      return legacyTrimmed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_API_URL;
}

export function setApiUrl(url: string): string {
  const trimmed = url.trim();
  const cleaned = isConfiguredApiUrl(trimmed) ? trimmed : DEFAULT_API_URL;
  try {
    localStorage.setItem(STORAGE_KEYS.API_URL, cleaned);
  } catch {
    // ignore storage errors
  }
  return cleaned;
}

export function resetApiUrl(): string {
  try {
    localStorage.removeItem(STORAGE_KEYS.API_URL);
    localStorage.removeItem(STORAGE_KEYS.LEGACY_API_URL);
  } catch {
    // ignore storage errors
  }
  return DEFAULT_API_URL;
}

export const OFFLINE_ACCOUNTS: Record<string, { password: string; role: UserRole; displayName: string }> = {
  admin: {
    password: 'admin88',
    role: 'ADMIN',
    displayName: 'admin',
  },
  guest: {
    password: 'guest',
    role: 'GUEST',
    displayName: 'guest',
  },
};

export const TERMINAL_QUICK_ROUTES = ['ALABANG', 'SAMPALOC', 'CUBAO', 'PITX'];
