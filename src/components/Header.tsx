import React from 'react';
import { Bus, CloudOff, RefreshCw, Shield, Eye, Wifi, WifiOff } from 'lucide-react';
import { UserRole } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  role: UserRole;
  username: string;
  onSyncClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  isOnline,
  pendingCount,
  isSyncing,
  role,
  username,
  onSyncClick,
}) => {
  return (
    <header className="border-b border-[#1E3A5F] bg-[#0A192F] pt-safe">
      <div className="mx-auto max-w-5xl px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          {/* Brand Title & Terminal Subtitle */}
          <div className="flex min-w-0 items-start gap-2.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#64FFDA]/30 bg-[#112240]">
              <Bus className="h-5 w-5 text-[#64FFDA]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-[#E6F1FF] sm:text-lg whitespace-nowrap">
                  A&amp;B LINER INC.
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wide whitespace-nowrap ${
                    role === 'ADMIN'
                      ? 'bg-[#64FFDA]/15 text-[#64FFDA] border border-[#64FFDA]/30'
                      : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  }`}
                  title={`Signed in as ${username}`}
                >
                  {role === 'ADMIN' ? <Shield className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}
                  {role}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-[#8892B0]">
                BRGY. SISI, Guinayangan, Quezon (Alabang / Sampaloc / Cubao / PITX)
              </p>
            </div>
          </div>

          {/* Right Status Pills */}
          <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center">
            <PWAInstallButton variant="compact" />

            {/* Live Online / Offline Status Pill */}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${
                isOnline
                  ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              }`}
            >
              {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              {isOnline ? 'Online' : 'Offline'}
            </span>

            {/* Pending Sync Counter Badge */}
            <button
              type="button"
              onClick={onSyncClick}
              className={`inline-flex min-h-[28px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold tabular-nums whitespace-nowrap transition active:scale-[0.97] ${
                pendingCount > 0
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                  : 'border-[#1E3A5F] bg-[#112240] text-[#8892B0] hover:border-[#64FFDA]/40 hover:text-[#64FFDA]'
              }`}
              title="Open Sync & Setup"
            >
              {isSyncing ? (
                <RefreshCw className="h-3 w-3 animate-spin text-[#64FFDA]" />
              ) : pendingCount > 0 ? (
                <CloudOff className="h-3 w-3 text-amber-300" />
              ) : (
                <RefreshCw className="h-3 w-3 text-[#64FFDA]" />
              )}
              {isSyncing
                ? 'Syncing...'
                : pendingCount > 0
                  ? `${pendingCount} Pending Sync`
                  : '0 Pending'}
            </button>
          </div>
        </div>

        {/* View-Only Guest Mode Banner */}
        {role === 'GUEST' && (
          <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200">
            <Eye className="h-4 w-4 shrink-0 text-amber-300" />
            <span>View-only Guest Mode — Submitting, editing, and deleting records are disabled.</span>
          </div>
        )}
      </div>
    </header>
  );
};
