import React, { useMemo, useState } from 'react';
import { Edit2, Search, Trash2, X } from 'lucide-react';
import { DispatchLog } from '../../types';
import { formatDisplayDate, formatTime12h, MONTH_NAMES } from '../../utils/dateTime';
import { ConfirmModal } from '../ConfirmModal';

interface LogsTabProps {
  isAdmin: boolean;
  logs: DispatchLog[];
  onEditDispatch: (log: DispatchLog) => void;
  onDeleteDispatch: (log: DispatchLog) => Promise<void>;
}

export const LogsTab: React.FC<LogsTabProps> = ({
  isAdmin,
  logs,
  onEditDispatch,
  onDeleteDispatch,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [originFilter, setOriginFilter] = useState<'ALL' | 'GQ' | 'TQ'>('ALL');
  const [monthFilter, setMonthFilter] = useState<string>('ALL');
  const [yearFilter, setYearFilter] = useState<string>('ALL');
  const [deletingLog, setDeletingLog] = useState<DispatchLog | null>(null);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    years.add(String(new Date().getFullYear()));
    for (const log of logs) {
      const m = log.date.match(/^(\d{4})-/);
      if (m) years.add(m[1]);
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      if (originFilter !== 'ALL' && log.origin !== originFilter) return false;
      if (q) {
        const raw = log as unknown as Record<string, unknown>;
        const fields = [
          log.busNo,
          raw.busNumber,
          log.driver,
          log.conductor,
          log.dispatcher,
          raw.terminalMaster,
          log.route,
        ];
        const matches = fields.some((val) =>
          String(val ?? '').trim().toLowerCase().includes(q)
        );
        if (!matches) return false;
      }

      const dateMatch = log.date.match(/^(\d{4})-(\d{2})-/);
      if (yearFilter !== 'ALL') {
        if (!dateMatch || dateMatch[1] !== yearFilter) return false;
      }
      if (monthFilter !== 'ALL') {
        if (!dateMatch || dateMatch[2] !== monthFilter) return false;
      }
      return true;
    });
  }, [logs, searchQuery, originFilter, monthFilter, yearFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    originFilter !== 'ALL' ||
    monthFilter !== 'ALL' ||
    yearFilter !== 'ALL';

  const clearFilters = () => {
    setSearchQuery('');
    setOriginFilter('ALL');
    setMonthFilter('ALL');
    setYearFilter('ALL');
  };

  return (
    <div className="space-y-4">
      {/* Filter Card */}
      <section className="rounded-2xl border border-[#1E3A5F] bg-[#112240] p-4 shadow-xl">
        <div className="space-y-3">
          {/* Multi-Field Search Bar */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4a4a3a]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bus number, driver, conductor..."
              aria-label="Search bus number, driver, conductor, terminal master, or route"
              className="min-h-[48px] w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] pl-10 pr-10 text-sm font-bold text-[#1a1a1a] placeholder-[#6e6b53] focus:border-[#64FFDA] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#4a4a3a] hover:bg-black/10"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Origin Segmented Control + Month / Year Filters */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#1E3A5F] bg-[#0A192F] p-1 sm:col-span-5">
              {(['ALL', 'GQ', 'TQ'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setOriginFilter(opt)}
                  className={`min-h-[40px] rounded-lg text-xs font-extrabold transition ${
                    originFilter === opt
                      ? 'bg-[#64FFDA] text-[#0A192F]'
                      : 'text-[#8892B0] hover:text-[#E6F1FF]'
                  }`}
                >
                  {opt === 'ALL' ? 'All Origins' : opt}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:col-span-7">
              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                aria-label="Filter by month"
                className="min-h-[48px] w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] px-3 text-sm font-bold text-[#1a1a1a] focus:border-[#64FFDA] focus:outline-none"
              >
                <option value="ALL">All Months</option>
                {MONTH_NAMES.map((name, idx) => {
                  const val = String(idx + 1).padStart(2, '0');
                  return (
                    <option key={val} value={val}>
                      {name}
                    </option>
                  );
                })}
              </select>

              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                aria-label="Filter by year"
                className="min-h-[48px] w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] px-3 text-sm font-bold text-[#1a1a1a] font-mono-tabular focus:border-[#64FFDA] focus:outline-none"
              >
                <option value="ALL">All Years</option>
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Total Count Indicator */}
          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="font-semibold text-[#CCD6F6] tabular-nums">
              Showing <strong className="text-[#64FFDA]">{filteredLogs.length}</strong> of{' '}
              <strong>{logs.length}</strong> dispatch logs
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="font-bold text-[#64FFDA] hover:underline"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Mobile Card List (Grid on Desktop) */}
      {filteredLogs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#1E3A5F] bg-[#112240]/60 p-8 text-center">
          <p className="text-base font-bold text-[#E6F1FF]">No matching dispatch logs</p>
          <p className="mt-1 text-xs text-[#8892B0]">
            {logs.length === 0
              ? 'Add a new dispatch or pull latest data in Sync & Setup.'
              : 'Try adjusting your search query or date filters.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredLogs.map((log) => (
            <article
              key={log.id}
              className="flex flex-col justify-between rounded-2xl border border-[#1E3A5F] bg-[#112240] p-4 shadow-md"
            >
              <div>
                {/* Card Header: Date/Time + Origin */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-[#8892B0]">
                    <span className="font-semibold text-[#CCD6F6]">{formatDisplayDate(log.date)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular font-bold text-[#FFF9C4]">
                      {formatTime12h(log.time)}
                    </span>
                  </div>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold tracking-wide ${
                      log.origin === 'GQ'
                        ? 'bg-[#64FFDA]/15 text-[#64FFDA] border border-[#64FFDA]/30'
                        : 'bg-sky-400/15 text-sky-300 border border-sky-400/30'
                    }`}
                  >
                    {log.origin === 'GQ' ? 'GQ · Guinayangan' : 'TQ · Tagkawayan'}
                  </span>
                </div>

                {/* Bus & Route Headline */}
                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <h3 className="text-lg font-extrabold text-[#E6F1FF]">{log.route}</h3>
                  <span className="shrink-0 rounded-lg bg-[#0A192F] px-2.5 py-1 font-mono-tabular text-sm font-extrabold text-[#64FFDA]">
                    Bus {log.busNo}
                  </span>
                </div>

                {/* Crew & Dispatcher Metadata */}
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[#1E3A5F]/80 pt-3 text-xs">
                  <div>
                    <dt className="text-[#8892B0]">Driver</dt>
                    <dd className="mt-0.5 font-semibold text-[#E6F1FF]">{log.driver}</dd>
                  </div>
                  <div>
                    <dt className="text-[#8892B0]">Conductor</dt>
                    <dd className="mt-0.5 font-semibold text-[#E6F1FF]">{log.conductor}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="inline text-[#8892B0]">Terminal Master: </dt>
                    <dd className="inline font-semibold text-[#CCD6F6]">{log.dispatcher || '—'}</dd>
                  </div>
                </dl>
              </div>

              {/* Admin Action Buttons */}
              {isAdmin && (
                <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#1E3A5F]/60 pt-3">
                  <button
                    type="button"
                    onClick={() => onEditDispatch(log)}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#64FFDA]/40 bg-[#0A192F] text-xs font-bold text-[#64FFDA] transition hover:bg-[#64FFDA]/10 active:scale-[0.98]"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingLog(log)}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-red-500/35 bg-[#0A192F] text-xs font-bold text-red-300 transition hover:bg-red-500/15 active:scale-[0.98]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletingLog)}
        title="Delete Dispatch Log"
        message={
          deletingLog
            ? `Delete dispatch for Bus ${deletingLog.busNo} (${deletingLog.route}) on ${formatDisplayDate(deletingLog.date)} at ${formatTime12h(deletingLog.time)}?`
            : ''
        }
        confirmLabel="Delete Record"
        danger
        onCancel={() => setDeletingLog(null)}
        onConfirm={() => {
          if (deletingLog) {
            const target = deletingLog;
            setDeletingLog(null);
            void onDeleteDispatch(target);
          }
        }}
      />
    </div>
  );
};
