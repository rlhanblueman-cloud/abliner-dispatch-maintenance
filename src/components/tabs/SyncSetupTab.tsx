import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CloudDownload,
  Link2,
  LogOut,
  RefreshCw,
  RotateCcw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { DEFAULT_API_URL, isConfiguredApiUrl } from '../../config';
import { testApiConnection } from '../../services/api';
import { SyncQueueItem, UserSession } from '../../types';
import { formatSyncTimestamp } from '../../utils/dateTime';
import { ConfirmModal } from '../ConfirmModal';
import { PWAInstallButton } from '../PWAInstallButton';

interface SyncSetupTabProps {
  session: UserSession;
  isOnline: boolean;
  apiUrl: string;
  lastSynced: string | null;
  pendingQueue: SyncQueueItem[];
  isSyncing: boolean;
  isPulling: boolean;
  onPullLatest: () => Promise<void>;
  onSyncQueueNow: () => Promise<void>;
  onRemoveQueueItem: (id: string) => Promise<void>;
  onUpdateApiUrl: (nextUrl: string) => void;
  onResetApiUrl: () => void;
  onLogout: () => void;
}

export const SyncSetupTab: React.FC<SyncSetupTabProps> = ({
  session,
  isOnline,
  apiUrl,
  lastSynced,
  pendingQueue,
  isSyncing,
  isPulling,
  onPullLatest,
  onSyncQueueNow,
  onRemoveQueueItem,
  onUpdateApiUrl,
  onResetApiUrl,
  onLogout,
}) => {
  const [urlDraft, setUrlDraft] = useState(apiUrl);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    setUrlDraft(apiUrl);
  }, [apiUrl]);

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setTestResult(null);
    const trimmed = urlDraft.trim();
    setUrlDraft(trimmed || DEFAULT_API_URL);
    onUpdateApiUrl(trimmed);
  };

  const handleTestUrl = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const target = urlDraft.trim() || DEFAULT_API_URL;
      const result = await testApiConnection(target);
      setTestResult(result);
    } finally {
      setTesting(false);
    }
  };

  const handleReset = () => {
    setTestResult(null);
    onResetApiUrl();
    setUrlDraft(DEFAULT_API_URL);
  };

  const isUrlConfigured = isConfiguredApiUrl(apiUrl);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Sync Controls & Pending Queue */}
      <div className="space-y-5 lg:col-span-6">
        <section className="rounded-2xl border border-[#1E3A5F] bg-[#112240] p-4 shadow-xl sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#E6F1FF]">Data Synchronization</h2>
              <p className="mt-0.5 text-xs text-[#8892B0]">
                Last Synced:{' '}
                <span className="font-semibold text-[#CCD6F6]">{formatSyncTimestamp(lastSynced)}</span>
              </p>
            </div>
            <span
              className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                isOnline
                  ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              }`}
            >
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={!isOnline || isPulling || !isUrlConfigured}
              onClick={() => void onPullLatest()}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#64FFDA]/40 bg-[#0A192F] px-4 text-sm font-extrabold text-[#64FFDA] transition hover:bg-[#64FFDA]/10 active:scale-[0.98] disabled:opacity-50"
            >
              <CloudDownload className={`h-4 w-4 ${isPulling ? 'animate-bounce' : ''}`} />
              {isPulling ? 'Pulling...' : 'Pull Latest Data'}
            </button>

            <button
              type="button"
              disabled={!isOnline || isSyncing || pendingQueue.length === 0 || !isUrlConfigured}
              onClick={() => void onSyncQueueNow()}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#64FFDA] px-4 text-sm font-extrabold text-[#0A192F] transition hover:bg-[#52E8C4] active:scale-[0.98] disabled:opacity-50"
            >
              <UploadCloud className={`h-4 w-4 ${isSyncing ? 'animate-pulse' : ''}`} />
              {isSyncing ? 'Syncing Queue...' : `Sync Offline Queue Now (${pendingQueue.length})`}
            </button>
          </div>

          {!isUrlConfigured && (
            <p className="mt-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              Offline caching is active. Configure your Google Apps Script Web App URL on the right to enable cloud sheet sync.
            </p>
          )}
        </section>

        {/* Pending Queue List */}
        <section className="rounded-2xl border border-[#1E3A5F] bg-[#112240] p-4 shadow-xl sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#E6F1FF]">Pending Offline Queue</h3>
            <span className="font-mono-tabular text-xs font-bold text-[#64FFDA]">
              {pendingQueue.length} item{pendingQueue.length === 1 ? '' : 's'}
            </span>
          </div>

          {pendingQueue.length === 0 ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-[#1E3A5F] bg-[#0A192F]/60 p-4 text-xs text-[#8892B0]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>All local changes are synced. Zero pending items in queue.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {pendingQueue.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-amber-500/30 bg-[#0A192F]/80 p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-amber-200">
                        {item.action}
                      </span>
                      <span className="text-[11px] text-[#8892B0]">
                        {formatSyncTimestamp(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-semibold text-[#E6F1FF]">{item.label}</p>
                    {item.lastError && (
                      <p className="mt-1 text-[11px] text-red-300">{item.lastError}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void onRemoveQueueItem(item.id)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#8892B0] hover:bg-red-500/15 hover:text-red-300"
                    title="Remove queued item"
                    aria-label="Remove queued item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Apps Script URL Config, PWA Install & Session */}
      <div className="space-y-5 lg:col-span-6">
        <section className="rounded-2xl border border-[#1E3A5F] bg-[#112240] p-4 shadow-xl sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <Link2 className="h-4 w-4 text-[#64FFDA]" />
            <h3 className="text-sm font-extrabold text-[#E6F1FF]">Apps Script Web App URL</h3>
          </div>

          <form onSubmit={handleSaveUrl} className="space-y-3">
            <input
              type="text"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder={DEFAULT_API_URL}
              aria-label="Google Apps Script Web App URL"
              className="min-h-[48px] w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] px-3.5 text-xs font-bold text-[#1a1a1a] font-mono-tabular placeholder-[#6e6b53] focus:border-[#64FFDA] focus:outline-none sm:text-sm"
            />

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button
                type="submit"
                className="min-h-[48px] rounded-xl bg-[#64FFDA] px-4 text-sm font-extrabold text-[#0A192F] transition hover:bg-[#52E8C4] active:scale-[0.98]"
              >
                Save URL
              </button>
              <button
                type="button"
                disabled={testing || !isOnline}
                onClick={() => void handleTestUrl()}
                className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[#64FFDA]/40 bg-[#0A192F] px-3 text-sm font-bold text-[#64FFDA] transition hover:bg-[#64FFDA]/10 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${testing ? 'animate-spin' : ''}`} />
                {testing ? 'Testing...' : 'Test URL'}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[#1E3A5F] bg-[#0A192F] px-3 text-sm font-bold text-[#CCD6F6] transition hover:border-amber-400/50 hover:text-amber-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to Default
              </button>
            </div>
          </form>

          {testResult && (
            <div
              className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                testResult.ok
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-red-500/40 bg-red-500/15 text-red-200'
              }`}
            >
              {testResult.message}
            </div>
          )}
        </section>

        {/* PWA Install & Account Logout */}
        <section className="space-y-4 rounded-2xl border border-[#1E3A5F] bg-[#112240] p-4 shadow-xl sm:p-5">
          <PWAInstallButton variant="card" />

          <div className="flex items-center justify-between rounded-xl border border-[#1E3A5F] bg-[#0A192F]/60 px-4 py-3">
            <div>
              <p className="text-xs text-[#8892B0]">Active Terminal Session</p>
              <p className="text-sm font-bold text-[#E6F1FF]">
                {session.username} <span className="text-[#64FFDA]">({session.role})</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="flex min-h-[46px] items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/15 px-4 text-sm font-bold text-red-200 transition hover:bg-red-500/25 active:scale-[0.98]"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </section>
      </div>

      <ConfirmModal
        open={showLogoutConfirm}
        title="Confirm Logout"
        message={`Log out from ${session.username} (${session.role})? Cached offline data and any pending sync items will stay safely stored on this device.`}
        confirmLabel="Logout"
        danger
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={() => {
          setShowLogoutConfirm(false);
          onLogout();
        }}
      />
    </div>
  );
};
