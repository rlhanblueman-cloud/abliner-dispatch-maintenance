import { CachedDispatchData, SyncQueueItem } from '../types';

const DB_NAME = 'ab_liner_dispatch_db';
const DB_VERSION = 1;
const STORE_CACHE = 'cache';
const STORE_QUEUE = 'syncQueue';
const CACHE_KEY = 'dispatchData';

export const EMPTY_CACHED_DATA: CachedDispatchData = {
  logs: [],
  arrivalLogs: [],
  troubleLogs: [],
  summary: {
    byMonth: [],
    byBus: [],
    byDriver: [],
    byConductor: [],
  },
  lists: {
    buses: [],
    drivers: [],
    conductors: [],
    routes: [],
    dispatchers: [],
  },
  lastSynced: null,
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_CACHE)) {
        db.createObjectStore(STORE_CACHE);
      }
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        const queueStore = db.createObjectStore(STORE_QUEUE, { keyPath: 'id' });
        queueStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

const LOCAL_CACHE_KEY = 'abliner_dispatch_cache_v1';

function readLocalCacheFallback(): CachedDispatchData | null {
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedDispatchData;
    if (parsed && Array.isArray(parsed.logs)) {
      return { ...EMPTY_CACHED_DATA, ...parsed };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeLocalCacheMirror(data: CachedDispatchData): void {
  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

function sanitizeCachedData(raw: CachedDispatchData): CachedDispatchData {
  const merged = { ...EMPTY_CACHED_DATA, ...raw };
  const logs = (merged.logs || []).map((log) => ({
    ...log,
    dispatcher: String(log.dispatcher ?? '').trim().replace(/\s+/g, ' ').toUpperCase(),
    route: String(log.route ?? '').trim().replace(/\s+/g, ' ').toUpperCase(),
  }));
  const troubleLogs = (merged.troubleLogs || []).map((t) => ({
    ...t,
    returnedBy: t.returnedBy
      ? String(t.returnedBy).trim().replace(/\s+/g, ' ').toUpperCase()
      : undefined,
  }));

  const dispatcherSet = new Set<string>();
  for (const l of logs) {
    if (l.dispatcher) dispatcherSet.add(l.dispatcher);
  }
  for (const t of troubleLogs) {
    if (t.returnedBy) dispatcherSet.add(t.returnedBy);
  }
  if (dispatcherSet.size === 0) {
    for (const d of merged.lists?.dispatchers ?? []) {
      const clean = String(d ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
      if (clean) dispatcherSet.add(clean);
    }
  }

  const routeSet = new Set<string>();
  for (const r of merged.lists?.routes ?? []) {
    const clean = String(r ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
    if (clean) routeSet.add(clean);
  }
  for (const l of logs) {
    if (l.route) routeSet.add(l.route);
  }

  return {
    ...merged,
    logs,
    troubleLogs,
    lists: {
      ...EMPTY_CACHED_DATA.lists,
      ...merged.lists,
      routes: Array.from(routeSet).sort((a, b) => a.localeCompare(b)),
      dispatchers: Array.from(dispatcherSet).sort((a, b) => a.localeCompare(b)),
    },
  };
}

export async function getCachedData(): Promise<CachedDispatchData> {
  try {
    const db = await openDatabase();
    return await new Promise<CachedDispatchData>((resolve, reject) => {
      const tx = db.transaction(STORE_CACHE, 'readonly');
      const store = tx.objectStore(STORE_CACHE);
      const req = store.get(CACHE_KEY);
      req.onsuccess = () => {
        const data = req.result as CachedDispatchData | undefined;
        if (data) {
          resolve(sanitizeCachedData(data));
        } else {
          const fallback = readLocalCacheFallback();
          resolve(fallback ? sanitizeCachedData(fallback) : { ...EMPTY_CACHED_DATA });
        }
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    const fallback = readLocalCacheFallback();
    return fallback ? sanitizeCachedData(fallback) : { ...EMPTY_CACHED_DATA };
  }
}

export async function saveCachedData(data: CachedDispatchData): Promise<void> {
  writeLocalCacheMirror(data);
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CACHE, 'readwrite');
      const store = tx.objectStore(STORE_CACHE);
      const req = store.put(data, CACHE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    // localStorage mirror already saved
  }
}

export async function getSyncQueue(): Promise<SyncQueueItem[]> {
  try {
    const db = await openDatabase();
    return await new Promise<SyncQueueItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_QUEUE, 'readonly');
      const store = tx.objectStore(STORE_QUEUE);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as SyncQueueItem[]) || [];
        items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return [];
  }
}

export async function enqueueSyncItem(item: SyncQueueItem): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    const store = tx.objectStore(STORE_QUEUE);
    const req = store.put(item);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export async function removeSyncItem(id: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    const store = tx.objectStore(STORE_QUEUE);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export async function clearSyncQueue(): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    const store = tx.objectStore(STORE_QUEUE);
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}
