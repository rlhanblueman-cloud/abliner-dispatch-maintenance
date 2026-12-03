import { UserRole } from './types';

export const LEGACY_PLACEHOLDER_URL = 'PASTE_YOUR_WEB_APP_URL_HERE';
export const DEFAULT_API_URL = 'PASTE_YOUR_DISPATCH_EXEC_URL_HERE';

export const STORAGE_KEYS = {
  API_URL: 'abliner_dispatch_script_url',
  LEGACY_API_URL: 'ab_liner_api_url',
  SESSION: 'ab_liner_session',
} as const;

export function getApiUrl(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.API_URL);
    const trimmed = saved ? saved.trim() : '';
    if (trimmed && trimmed !== LEGACY_PLACEHOLDER_URL) {
      return trimmed;
    }

    // Migrate valid URL from legacy storage key if present
    const legacySaved = localStorage.getItem(STORAGE_KEYS.LEGACY_API_URL);
    const legacyTrimmed = legacySaved ? legacySaved.trim() : '';
    if (
      legacyTrimmed &&
      legacyTrimmed !== LEGACY_PLACEHOLDER_URL &&
      legacyTrimmed !== DEFAULT_API_URL
    ) {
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
  const cleaned =
    !trimmed || trimmed === LEGACY_PLACEHOLDER_URL ? DEFAULT_API_URL : trimmed;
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

export function isConfiguredApiUrl(url: string): boolean {
  const trimmed = url.trim();
  if (
    !trimmed ||
    trimmed === DEFAULT_API_URL ||
    trimmed === LEGACY_PLACEHOLDER_URL
  ) {
    return false;
  }
  return /^https?:\/\/.+/i.test(trimmed);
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

export const TERMINAL_QUICK_ROUTES = ['Alabang', 'Sampaloc', 'Cubao', 'PITX'];
