import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { BottomNav } from './components/BottomNav';
import { Header } from './components/Header';
import { LoginScreen } from './components/LoginScreen';
import { ArrivalTroubleTab } from './components/tabs/ArrivalTroubleTab';
import { DispatchTab } from './components/tabs/DispatchTab';
import { LogsTab } from './components/tabs/LogsTab';
import { MonitoringTab } from './components/tabs/MonitoringTab';
import { SyncSetupTab } from './components/tabs/SyncSetupTab';
import {
  getApiUrl,
  isConfiguredApiUrl,
  resetApiUrl,
  setApiUrl as persistApiUrl,
  STORAGE_KEYS,
} from './config';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  deriveListsFromData,
  fetchLatestDispatchData,
  loginWithApiOrOffline,
  postSyncAction,
} from './services/api';
import {
  EMPTY_CACHED_DATA,
  enqueueSyncItem,
  getCachedData,
  getSyncQueue,
  removeSyncItem,
  saveCachedData,
} from './services/db';
import {
  AppTab,
  ArrivalLog,
  CachedDispatchData,
  DispatchLog,
  SyncActionType,
  SyncQueueItem,
  ToastMessage,
  TroubleLog,
  UserSession,
} from './types';
import { compareDateTimeDesc } from './utils/dateTime';

function loadSavedSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserSession;
    if (parsed && parsed.username && (parsed.role === 'ADMIN' || parsed.role === 'GUEST')) {
      return parsed;
    }
  } catch {
    // ignore invalid stored session
  }
  return null;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [session, setSession] = useState<UserSession | null>(loadSavedSession);
  const [apiUrl, setApiUrlState] = useState<string>(getApiUrl);
  const [activeTab, setActiveTab] = useState<AppTab>('dispatch');
  const [data, setData] = useState<CachedDispatchData>(EMPTY_CACHED_DATA);
  const [pendingQueue, setPendingQueue] = useState<SyncQueueItem[]>([]);
  const [editingDispatch, setEditingDispatch] = useState<DispatchLog | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const syncingLockRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((type: ToastMessage['type'], text: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: makeId('TOAST'), type, text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3600);
  }, []);

  // Load IndexedDB cache & queue on startup
  useEffect(() => {
    let active = true;
    Promise.all([getCachedData(), getSyncQueue()])
      .then(([cached, queue]) => {
        if (!active) return;
        setData(cached);
        setPendingQueue(queue);
      })
      .catch(() => {
        // fallback to empty state
      });
    return () => {
      active = false;
    };
  }, []);

  const pullLatestData = useCallback(
    async (silent = false) => {
      if (!isOnline) {
        if (!silent) showToast('warning', 'Cannot pull data while offline.');
        return;
      }
      if (!isConfiguredApiUrl(apiUrl)) {
        if (!silent) showToast('info', 'Configure your Apps Script Web App URL in Sync & Setup first.');
        return;
      }

      // Never allow background auto-pull to overwrite locally edited/queued records
      const currentQueue = await getSyncQueue();
      if (silent && currentQueue.length > 0) {
        return;
      }

      setIsPulling(true);
      try {
        const fresh = await fetchLatestDispatchData(apiUrl);
        const queueAfterFetch = await getSyncQueue();
        if (silent && queueAfterFetch.length > 0) {
          return;
        }
        await saveCachedData(fresh);
        setData(fresh);
        if (!silent) {
          showToast('success', `Synced ${fresh.logs.length} dispatch logs from server.`);
        }
      } catch (err) {
        if (!silent) {
          showToast('error', err instanceof Error ? err.message : 'Failed to pull latest data.');
        }
      } finally {
        setIsPulling(false);
      }
    },
    [apiUrl, isOnline, showToast]
  );

  const flushSyncQueue = useCallback(
    async (silent = false) => {
      if (syncingLockRef.current) return;
      if (!isOnline || !isConfiguredApiUrl(apiUrl)) return;

      const queue = await getSyncQueue();
      if (queue.length === 0) return;

      syncingLockRef.current = true;
      setIsSyncing(true);
      let syncedCount = 0;

      try {
        for (const item of queue) {
          try {
            await postSyncAction(apiUrl, item.action, item.payload);
            await removeSyncItem(item.id);
            syncedCount += 1;
          } catch (err) {
            const updatedItem: SyncQueueItem = {
              ...item,
              retryCount: item.retryCount + 1,
              lastError: err instanceof Error ? err.message : 'Sync failed',
            };
            await enqueueSyncItem(updatedItem);
            const remaining = await getSyncQueue();
            setPendingQueue(remaining);
            if (!silent) {
              showToast('error', `Sync paused on "${item.label}": ${updatedItem.lastError}`);
            }
            return;
          }
        }

        const remaining = await getSyncQueue();
        setPendingQueue(remaining);

        if (syncedCount > 0) {
          await pullLatestData(true);
          if (!silent) {
            showToast('success', `Synced ${syncedCount} offline record(s) to server.`);
          }
        }
      } finally {
        syncingLockRef.current = false;
        setIsSyncing(false);
      }
    },
    [apiUrl, isOnline, pullLatestData, showToast]
  );

  // Pull initial data on login when online (only after queue is clear)
  useEffect(() => {
    if (!session) return;
    if (isOnline && isConfiguredApiUrl(apiUrl)) {
      void (async () => {
        await flushSyncQueue(true);
        const remaining = await getSyncQueue();
        if (remaining.length === 0) {
          await pullLatestData(true);
        }
      })();
    }
  }, [session, isOnline, apiUrl, flushSyncQueue, pullLatestData]);

  // Auto-flush queue when connectivity returns
  useEffect(() => {
    if (session && isOnline && isConfiguredApiUrl(apiUrl) && pendingQueue.length > 0) {
      void flushSyncQueue(false);
    }
  }, [session, isOnline, apiUrl, pendingQueue.length, flushSyncQueue]);

  const handleLogin = async (username: string, password: string) => {
    const res = await loginWithApiOrOffline(apiUrl, username, password, isOnline);
    if (!res.ok || !res.role || !res.username) {
      return { ok: false, error: res.error };
    }
    const nextSession: UserSession = {
      username: res.username,
      role: res.role,
      loggedInAt: new Date().toISOString(),
      mode: res.mode || (isOnline ? 'online' : 'offline'),
    };
    try {
      localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(nextSession));
    } catch {
      // ignore storage quota errors
    }
    setSession(nextSession);
    showToast('success', `Signed in as ${nextSession.username} (${nextSession.role}).`);
    return { ok: true };
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
    } catch {
      // ignore
    }
    setSession(null);
    setEditingDispatch(null);
    setActiveTab('dispatch');
  };

  const executeOfflineFirstAction = useCallback(
    async (
      action: SyncActionType,
      payload: Record<string, unknown>,
      label: string,
      updater: (prev: CachedDispatchData) => CachedDispatchData
    ) => {
      const nextRaw = updater(data);
      const nextData: CachedDispatchData = {
        ...nextRaw,
        lists: deriveListsFromData(
          nextRaw.lists,
          nextRaw.logs,
          nextRaw.arrivalLogs,
          nextRaw.troubleLogs
        ),
      };

      setData(nextData);
      await saveCachedData(nextData);

      const existingQueue = await getSyncQueue();
      if (isOnline && isConfiguredApiUrl(apiUrl) && existingQueue.length === 0) {
        try {
          await postSyncAction(apiUrl, action, payload);
          await pullLatestData(true);
          showToast('success', `${label} — synced to sheet.`);
          return;
        } catch {
          // Network or server failed — queue cleanly
        }
      }

      const queueItem: SyncQueueItem = {
        id: makeId('Q'),
        action,
        payload,
        label,
        createdAt: new Date().toISOString(),
        retryCount: 0,
      };
      await enqueueSyncItem(queueItem);
      const updatedQueue = await getSyncQueue();
      setPendingQueue(updatedQueue);
      showToast('info', `${label} — saved offline (Pending Sync).`);
    },
    [apiUrl, data, isOnline, pullLatestData, showToast]
  );

  // Action Handlers
  const handleSaveDispatch = async (draft: Omit<DispatchLog, 'id'>) => {
    const newRecord: DispatchLog = {
      ...draft,
      id: makeId('DISP'),
      createdAt: new Date().toISOString(),
    };
    await executeOfflineFirstAction(
      'saveDispatch',
      newRecord as unknown as Record<string, unknown>,
      `Dispatch Bus ${newRecord.busNo} (${newRecord.route})`,
      (prev) => ({
        ...prev,
        logs: [newRecord, ...prev.logs].sort((a, b) =>
          compareDateTimeDesc(a.date, a.time, b.date, b.time)
        ),
      })
    );
  };

  const handleUpdateDispatch = async (updated: DispatchLog) => {
    const record: DispatchLog = {
      ...updated,
      updatedAt: new Date().toISOString(),
    };
    const updatePayload: Record<string, unknown> = {
      ...record,
      id: record.id,
      rowId: record.rowId ?? record.id,
      ...(record.rowIndex !== undefined ? { rowIndex: record.rowIndex } : {}),
    };
    await executeOfflineFirstAction(
      'updateDispatch',
      updatePayload,
      `Update Bus ${record.busNo} (${record.route})`,
      (prev) => ({
        ...prev,
        logs: prev.logs
          .map((item) => (item.id === record.id ? record : item))
          .sort((a, b) => compareDateTimeDesc(a.date, a.time, b.date, b.time)),
      })
    );
    setEditingDispatch(null);
    setActiveTab('logs');
  };

  const handleDeleteDispatch = async (target: DispatchLog) => {
    await executeOfflineFirstAction(
      'deleteDispatch',
      { id: target.id, date: target.date, time: target.time, busNo: target.busNo },
      `Delete Bus ${target.busNo} (${target.route})`,
      (prev) => ({
        ...prev,
        logs: prev.logs.filter((item) => item.id !== target.id),
      })
    );
  };

  const handleSaveArrival = async (draft: Omit<ArrivalLog, 'id'>) => {
    const record: ArrivalLog = {
      ...draft,
      id: makeId('ARR'),
      createdAt: new Date().toISOString(),
    };
    await executeOfflineFirstAction(
      'saveArrivalUnit',
      record as unknown as Record<string, unknown>,
      `Arrival Bus ${record.busNo}`,
      (prev) => ({
        ...prev,
        arrivalLogs: [record, ...prev.arrivalLogs].sort((a, b) =>
          compareDateTimeDesc(a.date, a.time, b.date, b.time)
        ),
      })
    );
  };

  const handleSaveTrouble = async (draft: Omit<TroubleLog, 'id' | 'status'>) => {
    const record: TroubleLog = {
      ...draft,
      id: makeId('TRB'),
      status: 'Trouble Reported',
      createdAt: new Date().toISOString(),
    };
    await executeOfflineFirstAction(
      'saveBusTrouble',
      record as unknown as Record<string, unknown>,
      `Trouble Bus ${record.busNo}`,
      (prev) => ({
        ...prev,
        troubleLogs: [record, ...prev.troubleLogs].sort((a, b) =>
          compareDateTimeDesc(a.dateReported, a.timeReported, b.dateReported, b.timeReported)
        ),
      })
    );
  };

  const handleMarkReturned = async (payload: {
    id: string;
    busNo: string;
    returnDate: string;
    returnTime: string;
    returnedBy: string;
  }) => {
    await executeOfflineFirstAction(
      'markBusReturned',
      payload,
      `Returned Bus ${payload.busNo}`,
      (prev) => ({
        ...prev,
        troubleLogs: prev.troubleLogs.map((item) =>
          item.id === payload.id
            ? {
                ...item,
                status: 'Returned to Operation',
                returnDate: payload.returnDate,
                returnTime: payload.returnTime,
                returnedBy: payload.returnedBy,
              }
            : item
        ),
      })
    );
  };

  const handleRemoveQueueItem = async (id: string) => {
    await removeSyncItem(id);
    const updated = await getSyncQueue();
    setPendingQueue(updated);
    showToast('info', 'Removed item from offline sync queue.');
  };

  const handleUpdateApiUrl = (nextUrl: string) => {
    const saved = persistApiUrl(nextUrl);
    setApiUrlState(saved);
    showToast('success', 'URL Saved');
  };

  const handleResetApiUrl = () => {
    const def = resetApiUrl();
    setApiUrlState(def);
    showToast('info', 'Web App URL reset to default.');
  };

  const unresolvedTroublesCount = useMemo(
    () => data.troubleLogs.filter((t) => t.status === 'Trouble Reported').length,
    [data.troubleLogs]
  );

  if (!session) {
    return <LoginScreen isOnline={isOnline} onLogin={handleLogin} />;
  }

  const isAdmin = session.role === 'ADMIN';

  return (
    <div className="min-h-screen bg-[#0A192F] text-[#E6F1FF]">
      <Header
        isOnline={isOnline}
        pendingCount={pendingQueue.length}
        isSyncing={isSyncing}
        role={session.role}
        username={session.username}
        onSyncClick={() => setActiveTab('sync')}
      />

      <main className="mx-auto max-w-5xl px-4 pb-24 pt-4 sm:px-6">
        {activeTab === 'dispatch' && (
          <DispatchTab
            isAdmin={isAdmin}
            lists={data.lists}
            recentLogs={data.logs}
            editingDispatch={editingDispatch}
            onCancelEdit={() => setEditingDispatch(null)}
            onSaveDispatch={handleSaveDispatch}
            onUpdateDispatch={handleUpdateDispatch}
            onJumpToLogs={() => setActiveTab('logs')}
          />
        )}

        {activeTab === 'arrival' && (
          <ArrivalTroubleTab
            isAdmin={isAdmin}
            lists={data.lists}
            arrivalLogs={data.arrivalLogs}
            troubleLogs={data.troubleLogs}
            onSaveArrival={handleSaveArrival}
            onSaveTrouble={handleSaveTrouble}
            onMarkReturned={handleMarkReturned}
          />
        )}

        {activeTab === 'logs' && (
          <LogsTab
            isAdmin={isAdmin}
            logs={data.logs}
            onEditDispatch={(log) => {
              setEditingDispatch(log);
              setActiveTab('dispatch');
            }}
            onDeleteDispatch={handleDeleteDispatch}
          />
        )}

        {activeTab === 'monitoring' && (
          <MonitoringTab
            logs={data.logs}
            troubleLogs={data.troubleLogs}
            lists={data.lists}
            serverSummary={data.summary}
          />
        )}

        {activeTab === 'sync' && (
          <SyncSetupTab
            session={session}
            isOnline={isOnline}
            apiUrl={apiUrl}
            lastSynced={data.lastSynced}
            pendingQueue={pendingQueue}
            isSyncing={isSyncing}
            isPulling={isPulling}
            onPullLatest={() => pullLatestData(false)}
            onSyncQueueNow={() => flushSyncQueue(false)}
            onRemoveQueueItem={handleRemoveQueueItem}
            onUpdateApiUrl={handleUpdateApiUrl}
            onResetApiUrl={handleResetApiUrl}
            onLogout={handleLogout}
          />
        )}
      </main>

      {/* Non-intrusive Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-4 right-4 z-50 mx-auto max-w-md">
          <div
            role="status"
            className={`flex items-center justify-between gap-2.5 rounded-xl border px-3.5 py-3 text-xs font-semibold shadow-2xl backdrop-blur-md ${
              toast.type === 'success'
                ? 'border-emerald-500/50 bg-[#0F2922]/95 text-emerald-200'
                : toast.type === 'error'
                  ? 'border-red-500/50 bg-[#2C1219]/95 text-red-200'
                  : toast.type === 'warning'
                    ? 'border-amber-500/50 bg-[#2C220F]/95 text-amber-200'
                    : 'border-[#64FFDA]/45 bg-[#112240]/95 text-[#E6F1FF]'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : toast.type === 'error' || toast.type === 'warning' ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
              ) : (
                <Info className="h-4 w-4 shrink-0 text-[#64FFDA]" />
              )}
              <span>{toast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg hover:bg-white/10"
              aria-label="Dismiss message"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        pendingCount={pendingQueue.length}
        unresolvedTroublesCount={unresolvedTroublesCount}
      />
    </div>
  );
}
