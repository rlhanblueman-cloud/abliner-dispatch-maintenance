import { isConfiguredApiUrl, OFFLINE_ACCOUNTS } from '../config';
import {
  ArrivalLog,
  AutocompleteLists,
  CachedDispatchData,
  DispatchLog,
  DispatchOrigin,
  SummaryData,
  SyncActionType,
  TroubleLog,
  UserRole,
} from '../types';
import {
  compareDateTimeDesc,
  normalizeDateString,
  normalizeTime24,
} from '../utils/dateTime';

const REQUEST_TIMEOUT_MS = 18000;

async function fetchWithTimeout(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...init,
      redirect: 'follow',
      signal: controller.signal,
    });
  } finally {
    window.clearTimeout(timer);
  }
}

function normalizeUpperName(raw: unknown): string {
  return String(raw ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
}

function uniqueSorted(values: unknown[]): string[] {
  const set = new Set<string>();
  for (const val of values) {
    const s = String(val ?? '').trim();
    if (s) set.add(s);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

function uniqueSortedUpper(values: unknown[]): string[] {
  const set = new Set<string>();
  for (const val of values) {
    const s = normalizeUpperName(val);
    if (s) set.add(s);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

function normalizeOrigin(raw: unknown): DispatchOrigin {
  const s = String(raw ?? '').trim().toUpperCase();
  if (s.startsWith('TQ') || s.includes('TAGKAWAYAN')) return 'TQ';
  return 'GQ';
}

function normalizeDispatchLog(item: Record<string, unknown>, idx: number): DispatchLog {
  const date = normalizeDateString(item.date ?? item.Date ?? item.dispatchDate);
  const time = normalizeTime24(item.time ?? item.Time ?? item.dispatchTime);
  const rawRowIndex = item.rowIndex ?? item.row ?? item.rowNumber;
  const parsedRowIndex =
    typeof rawRowIndex === 'number'
      ? rawRowIndex
      : typeof rawRowIndex === 'string' && /^\d+$/.test(rawRowIndex.trim())
        ? Number(rawRowIndex.trim())
        : undefined;
  const rawRowId = item.rowId ?? item.id ?? item.ID;

  return {
    id: String(rawRowId ?? parsedRowIndex ?? `DISP-${date}-${time}-${idx}`),
    ...(rawRowId !== undefined ? { rowId: rawRowId as string | number } : {}),
    ...(parsedRowIndex !== undefined ? { rowIndex: parsedRowIndex } : {}),
    date,
    time,
    origin: normalizeOrigin(item.origin ?? item.Origin ?? item.terminal),
    dispatcher: normalizeUpperName(item.dispatcher ?? item.Dispatcher ?? item.dispatcherName),
    busNo: String(item.busNo ?? item.bus ?? item.BusNo ?? item['Bus No'] ?? item['Bus No.'] ?? '').trim(),
    driver: String(item.driver ?? item.Driver ?? item.driverName ?? '').trim(),
    conductor: String(item.conductor ?? item.Conductor ?? item.conductorName ?? '').trim(),
    route: normalizeUpperName(item.route ?? item.Route ?? item.destination),
    createdAt: item.createdAt ? String(item.createdAt) : undefined,
    updatedAt: item.updatedAt ? String(item.updatedAt) : undefined,
  };
}

function normalizeArrivalLog(item: Record<string, unknown>, idx: number): ArrivalLog {
  const date = normalizeDateString(item.date ?? item.Date ?? item.arrivalDate);
  const time = normalizeTime24(item.time ?? item.Time ?? item.arrivalTime);
  return {
    id: String(item.id ?? item.rowId ?? item.ID ?? `ARR-${date}-${time}-${idx}`),
    date,
    time,
    busNo: String(item.busNo ?? item.bus ?? item.BusNo ?? item['Bus No'] ?? item['Bus No.'] ?? '').trim(),
    driver: String(item.driver ?? item.Driver ?? '').trim(),
    conductor: String(item.conductor ?? item.Conductor ?? '').trim(),
    createdAt: item.createdAt ? String(item.createdAt) : undefined,
  };
}

function normalizeTroubleLog(item: Record<string, unknown>, idx: number): TroubleLog {
  const dateReported = normalizeDateString(
    item.dateReported ?? item.date ?? item.DateReported ?? item.Date
  );
  const timeReported = normalizeTime24(
    item.timeReported ?? item.time ?? item.TimeReported ?? item.Time
  );
  const returnDate = normalizeDateString(item.returnDate ?? item.ReturnDate);
  const returnTime = normalizeTime24(item.returnTime ?? item.ReturnTime);
  const rawStatus = String(item.status ?? item.Status ?? '').trim().toLowerCase();
  const isReturned =
    rawStatus.includes('return') ||
    Boolean(returnDate) ||
    Boolean(item.returnedBy ?? item.ReturnedBy);

  return {
    id: String(item.id ?? item.rowId ?? item.ID ?? `TRB-${dateReported}-${timeReported}-${idx}`),
    dateReported,
    timeReported,
    busNo: String(item.busNo ?? item.bus ?? item.BusNo ?? item['Bus No'] ?? item['Bus No.'] ?? '').trim(),
    troubleDetails: String(
      item.troubleDetails ?? item.details ?? item.trouble ?? item.TroubleDetails ?? ''
    ).trim(),
    status: isReturned ? 'Returned to Operation' : 'Trouble Reported',
    returnDate: returnDate || undefined,
    returnTime: returnTime || undefined,
    returnedBy: normalizeUpperName(item.returnedBy ?? item.ReturnedBy) || undefined,
    createdAt: item.createdAt ? String(item.createdAt) : undefined,
  };
}

export function deriveListsFromData(
  baseLists: Partial<AutocompleteLists> | undefined,
  logs: DispatchLog[],
  arrivalLogs: ArrivalLog[],
  troubleLogs: TroubleLog[]
): AutocompleteLists {
  return {
    buses: uniqueSorted([
      ...(baseLists?.buses ?? []),
      ...logs.map((l) => l.busNo),
      ...arrivalLogs.map((a) => a.busNo),
      ...troubleLogs.map((t) => t.busNo),
    ]),
    drivers: uniqueSorted([
      ...(baseLists?.drivers ?? []),
      ...logs.map((l) => l.driver),
      ...arrivalLogs.map((a) => a.driver),
    ]),
    conductors: uniqueSorted([
      ...(baseLists?.conductors ?? []),
      ...logs.map((l) => l.conductor),
      ...arrivalLogs.map((a) => a.conductor),
    ]),
    routes: uniqueSortedUpper([
      ...(baseLists?.routes ?? []),
      ...logs.map((l) => l.route),
    ]),
    dispatchers: uniqueSortedUpper([
      ...logs.map((l) => l.dispatcher),
      ...troubleLogs.map((t) => t.returnedBy ?? ''),
    ]),
  };
}

export function normalizeServerResponse(raw: unknown): CachedDispatchData {
  const root = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const dataObj =
    root.data && typeof root.data === 'object'
      ? (root.data as Record<string, unknown>)
      : root;

  const rawLogs = Array.isArray(dataObj.logs) ? dataObj.logs : [];
  const rawArrivals = Array.isArray(dataObj.arrivalLogs)
    ? dataObj.arrivalLogs
    : Array.isArray(dataObj.arrivals)
      ? dataObj.arrivals
      : [];
  const rawTroubles = Array.isArray(dataObj.troubleLogs)
    ? dataObj.troubleLogs
    : Array.isArray(dataObj.troubles)
      ? dataObj.troubles
      : [];

  const logs = rawLogs
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map(normalizeDispatchLog)
    .sort((a, b) => compareDateTimeDesc(a.date, a.time, b.date, b.time));

  const arrivalLogs = rawArrivals
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map(normalizeArrivalLog)
    .sort((a, b) => compareDateTimeDesc(a.date, a.time, b.date, b.time));

  const troubleLogs = rawTroubles
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map(normalizeTroubleLog)
    .sort((a, b) => compareDateTimeDesc(a.dateReported, a.timeReported, b.dateReported, b.timeReported));

  const rawLists =
    dataObj.lists && typeof dataObj.lists === 'object'
      ? (dataObj.lists as Partial<AutocompleteLists>)
      : undefined;

  const summary =
    dataObj.summary && typeof dataObj.summary === 'object'
      ? (dataObj.summary as SummaryData)
      : {};

  return {
    logs,
    arrivalLogs,
    troubleLogs,
    summary,
    lists: deriveListsFromData(rawLists, logs, arrivalLogs, troubleLogs),
    lastSynced: new Date().toISOString(),
  };
}

export async function loginWithApiOrOffline(
  apiUrl: string,
  username: string,
  password: string,
  isOnline: boolean
): Promise<{ ok: boolean; role?: UserRole; username?: string; mode?: 'online' | 'offline'; error?: string }> {
  const cleanUser = username.trim().toLowerCase();
  const cleanPass = password.trim();

  if (!cleanUser || !cleanPass) {
    return { ok: false, error: 'Please enter both username and password.' };
  }

  // Try online API login if online and configured
  if (isOnline && isConfiguredApiUrl(apiUrl)) {
    try {
      const res = await fetchWithTimeout(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'login',
          payload: { username: username.trim(), password: cleanPass },
        }),
      });
      const text = await res.text();
      const json = JSON.parse(text) as Record<string, unknown>;
      const isSuccess = json.status === 'success' || json.success === true || json.ok === true;
      if (isSuccess) {
        const rawRole = String(json.role ?? (json.data as Record<string, unknown> | undefined)?.role ?? '').toUpperCase();
        const role: UserRole = rawRole === 'GUEST' ? 'GUEST' : 'ADMIN';
        return {
          ok: true,
          role,
          username: String(json.username ?? username.trim()),
          mode: 'online',
        };
      }
      if (json.status === 'error' || json.success === false) {
        return {
          ok: false,
          error: String(json.message ?? json.error ?? 'Invalid username or password.'),
        };
      }
    } catch {
      // Fall back to offline credentials check if network fails
    }
  }

  // Offline / default credential verification
  const account = OFFLINE_ACCOUNTS[cleanUser];
  if (account && account.password === cleanPass) {
    return {
      ok: true,
      role: account.role,
      username: account.displayName,
      mode: isOnline && isConfiguredApiUrl(apiUrl) ? 'online' : 'offline',
    };
  }

  return {
    ok: false,
    error: 'Invalid username or password. Please verify your credentials.',
  };
}

export async function fetchLatestDispatchData(apiUrl: string): Promise<CachedDispatchData> {
  if (!isConfiguredApiUrl(apiUrl)) {
    throw new Error('Apps Script Web App URL is not configured yet.');
  }
  const sep = apiUrl.includes('?') ? '&' : '?';
  const res = await fetchWithTimeout(`${apiUrl}${sep}t=${Date.now()}`, {
    method: 'GET',
  });
  if (!res.ok) {
    throw new Error(`Server returned HTTP ${res.status}`);
  }
  const text = await res.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Invalid JSON response from Apps Script endpoint.');
  }
  return normalizeServerResponse(parsed);
}

export async function postSyncAction(
  apiUrl: string,
  action: SyncActionType,
  payload: Record<string, unknown>
): Promise<void> {
  if (!isConfiguredApiUrl(apiUrl)) {
    throw new Error('Apps Script Web App URL is not configured.');
  }
  const res = await fetchWithTimeout(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, payload }),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} while sending ${action}`);
  }
  const text = await res.text();
  if (text.trim()) {
    try {
      const json = JSON.parse(text) as Record<string, unknown>;
      if (json.status === 'error' || json.success === false) {
        throw new Error(String(json.message ?? json.error ?? `Action ${action} failed`));
      }
    } catch (err) {
      if (err instanceof SyntaxError) {
        // Non-JSON 200 OK response from simple Apps Script handler; accept as success
        return;
      }
      throw err;
    }
  }
}

export async function testApiConnection(apiUrl: string): Promise<{ ok: boolean; message: string; counts?: { logs: number; arrivals: number; troubles: number } }> {
  if (!isConfiguredApiUrl(apiUrl)) {
    return {
      ok: false,
      message: 'URL is still set to default placeholder. Paste your deployed Google Apps Script Web App URL first.',
    };
  }
  try {
    const data = await fetchLatestDispatchData(apiUrl);
    return {
      ok: true,
      message: `Connected! Loaded ${data.logs.length} dispatches, ${data.arrivalLogs.length} arrivals, ${data.troubleLogs.length} trouble records.`,
      counts: {
        logs: data.logs.length,
        arrivals: data.arrivalLogs.length,
        troubles: data.troubleLogs.length,
      },
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Connection test failed.',
    };
  }
}
