import { UserRole } from './types';

export const DEFAULT_API_URL = 'PASTE_YOUR_WEB_APP_URL_HERE';

export const STORAGE_KEYS = {
  API_URL: 'ab_liner_api_url',
  SESSION: 'ab_liner_session',
} as const;

export function getApiUrl(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.API_URL);
    if (saved && saved.trim().length > 0) {
      return saved.trim();
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_API_URL;
}

export function setApiUrl(url: string): string {
  const cleaned = url.trim() || DEFAULT_API_URL;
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
  } catch {
    // ignore storage errors
  }
  return DEFAULT_API_URL;
}

export function isConfiguredApiUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed === DEFAULT_API_URL) return false;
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
