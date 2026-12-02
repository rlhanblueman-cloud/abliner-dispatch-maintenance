import React, { useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, Clock } from 'lucide-react';
import { AutocompleteLists, DispatchLog, SummaryData, TroubleLog } from '../../types';
import { formatDisplayDate, getDaysSince, getMonthYearLabel } from '../../utils/dateTime';

interface MonitoringTabProps {
  logs: DispatchLog[];
  troubleLogs: TroubleLog[];
  lists: AutocompleteLists;
  serverSummary: SummaryData;
}

interface IdleEntry {
  name: string;
  lastDate: string;
  lastRoute: string;
  daysWaiting: number;
}

function buildIdleList(
  names: string[],
  logs: DispatchLog[],
  getter: (log: DispatchLog) => string
): IdleEntry[] {
  const latestByKey = new Map<string, { date: string; route: string }>();

  for (const log of logs) {
    const key = getter(log).trim();
    if (!key) continue;
    const prev = latestByKey.get(key);
    if (!prev || log.date > prev.date) {
      latestByKey.set(key, { date: log.date, route: log.route });
    }
  }

  for (const n of names) {
    const clean = n.trim();
    if (clean && !latestByKey.has(clean)) {
      latestByKey.set(clean, { date: '', route: 'No dispatch history' });
    }
  }

  const entries: IdleEntry[] = [];
  latestByKey.forEach((val, name) => {
    const daysWaiting = val.date ? getDaysSince(val.date) : 999;
    entries.push({
      name,
      lastDate: val.date,
      lastRoute: val.route,
      daysWaiting,
    });
  });

  return entries.sort((a, b) => b.daysWaiting - a.daysWaiting || a.name.localeCompare(b.name));
}

function getIdleBadgeStyle(days: number): { label: string; classes: string } {
  if (days >= 999) {
    return {
      label: 'No Trips',
      classes: 'border-slate-500/40 bg-slate-500/15 text-slate-300',
    };
  }
  if (days === 0) {
    return {
      label: 'Today',
      classes: 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300',
    };
  }
  if (days === 1) {
    return {
      label: '1 day',
      classes: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    };
  }
  if (days <= 3) {
    return {
      label: `${days} days`,
      classes: 'border-amber-400/50 bg-amber-500/20 text-amber-200',
    };
  }
  return {
    label: `${days} days`,
    classes: 'border-red-500/45 bg-red-500/20 text-red-200',
  };
}

export const MonitoringTab: React.FC<MonitoringTabProps> = ({
  logs,
  troubleLogs,
  lists,
  serverSummary,
}) => {
  const [subTab, setSubTab] = useState<'idle' | 'summary'>('idle');
  const [idleCategory, setIdleCategory] = useState<'drivers' | 'conductors' | 'buses'>('drivers');
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');

  const unresolvedTroubleBuses = useMemo(() => {
    const set = new Set<string>();
    for (const t of troubleLogs) {
      if (t.status === 'Trouble Reported' && t.busNo.trim()) {
        set.add(t.busNo.trim().toUpperCase());
      }
    }
    return set;
  }, [troubleLogs]);

  const driverIdle = useMemo(
    () => buildIdleList(lists.drivers, logs, (l) => l.driver),
    [lists.drivers, logs]
  );

  const conductorIdle = useMemo(
    () => buildIdleList(lists.conductors, logs, (l) => l.conductor),
    [lists.conductors, logs]
  );

  const activeBusIdle = useMemo(() => {
    const filteredBuses = lists.buses.filter(
      (b) => !unresolvedTroubleBuses.has(b.trim().toUpperCase())
    );
    const filteredLogs = logs.filter(
      (l) => !unresolvedTroubleBuses.has(l.busNo.trim().toUpperCase())
    );
    return buildIdleList(filteredBuses, filteredLogs, (l) => l.busNo);
  }, [lists.buses, logs, unresolvedTroubleBuses]);

  const activeIdleRows =
    idleCategory === 'drivers'
      ? driverIdle
      : idleCategory === 'conductors'
        ? conductorIdle
        : activeBusIdle;

  // Trip Summary computations
  const availableMonths = useMemo(() => {
    const map = new Map<string, string>(); // 'YYYY-MM' -> 'MMM YYYY'
    for (const l of logs) {
      const m = l.date.match(/^(\d{4}-\d{2})/);
      if (m) {
        map.set(m[1], getMonthYearLabel(l.date));
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([, label]) => label);
  }, [logs]);

  const summaryStats = useMemo(() => {
    if (logs.length === 0 && selectedMonth === 'ALL' && serverSummary) {
      return {
        byMonth: serverSummary.byMonth ?? [],
        byBus: serverSummary.byBus ?? [],
        byDriver: serverSummary.byDriver ?? [],
        byConductor: serverSummary.byConductor ?? [],
        totalTrips: (serverSummary.byMonth ?? []).reduce((acc, i) => acc + i.trips, 0),
      };
    }

    const scopedLogs =
      selectedMonth === 'ALL'
        ? logs
        : logs.filter((l) => getMonthYearLabel(l.date) === selectedMonth);

    const countBy = (getter: (l: DispatchLog) => string) => {
      const counts = new Map<string, number>();
      for (const log of scopedLogs) {
        const key = getter(log).trim();
        if (!key) continue;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      return Array.from(counts.entries())
        .map(([name, trips]) => ({ name, trips }))
        .sort((a, b) => b.trips - a.trips || a.name.localeCompare(b.name));
    };

    const monthCounts = new Map<string, { label: string; trips: number }>();
    for (const log of scopedLogs) {
      const m = log.date.match(/^(\d{4}-\d{2})/);
      const sortKey = m ? m[1] : '0000-00';
      const label = getMonthYearLabel(log.date);
      const cur = monthCounts.get(sortKey) || { label, trips: 0 };
      cur.trips += 1;
      monthCounts.set(sortKey, cur);
    }

    const byMonth = Array.from(monthCounts.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([, v]) => ({ name: v.label, trips: v.trips }));

    return {
      byMonth,
      byBus: countBy((l) => `Bus ${l.busNo}`),
      byDriver: countBy((l) => l.driver),
      byConductor: countBy((l) => l.conductor),
      totalTrips: scopedLogs.length,
    };
  }, [logs, selectedMonth, serverSummary]);

  return (
    <div className="space-y-4">
      {/* Sub-toggle */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[#1E3A5F] bg-[#112240] p-1.5">
        <button
          type="button"
          onClick={() => setSubTab('idle')}
          className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-extrabold transition sm:text-sm ${
            subTab === 'idle'
              ? 'bg-[#64FFDA] text-[#0A192F] shadow'
              : 'text-[#CCD6F6] hover:bg-[#0A192F]/60'
          }`}
        >
          <Clock className="h-4 w-4 shrink-0" />
          <span className="truncate">Idle Time (Days Waiting)</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('summary')}
          className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-extrabold transition sm:text-sm ${
            subTab === 'summary'
              ? 'bg-[#64FFDA] text-[#0A192F] shadow'
              : 'text-[#CCD6F6] hover:bg-[#0A192F]/60'
          }`}
        >
          <BarChart3 className="h-4 w-4 shrink-0" />
          <span className="truncate">Trip Summary</span>
        </button>
      </div>

      {subTab === 'idle' ? (
        <div className="space-y-4">
          {/* Category Selector */}
          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[#1E3A5F] bg-[#112240] p-1.5">
            <button
              type="button"
              onClick={() => setIdleCategory('drivers')}
              className={`min-h-[44px] rounded-xl px-2 text-xs font-bold transition ${
                idleCategory === 'drivers'
                  ? 'bg-[#0A192F] text-[#64FFDA] border border-[#64FFDA]/40'
                  : 'text-[#8892B0] hover:text-[#E6F1FF]'
              }`}
            >
              Drivers ({driverIdle.length})
            </button>
            <button
              type="button"
              onClick={() => setIdleCategory('conductors')}
              className={`min-h-[44px] rounded-xl px-2 text-xs font-bold transition ${
                idleCategory === 'conductors'
                  ? 'bg-[#0A192F] text-[#64FFDA] border border-[#64FFDA]/40'
                  : 'text-[#8892B0] hover:text-[#E6F1FF]'
              }`}
            >
              Conductors ({conductorIdle.length})
            </button>
            <button
              type="button"
              onClick={() => setIdleCategory('buses')}
              className={`min-h-[44px] rounded-xl px-2 text-xs font-bold transition ${
                idleCategory === 'buses'
                  ? 'bg-[#0A192F] text-[#64FFDA] border border-[#64FFDA]/40'
                  : 'text-[#8892B0] hover:text-[#E6F1FF]'
              }`}
            >
              Active Buses ({activeBusIdle.length})
            </button>
          </div>

          {idleCategory === 'buses' && unresolvedTroubleBuses.size > 0 && (
            <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
              <span>
                Excluded {unresolvedTroubleBuses.size} unit(s) with unresolved trouble:{' '}
                <strong className="font-mono-tabular">
                  {Array.from(unresolvedTroubleBuses).join(', ')}
                </strong>
              </span>
            </div>
          )}

          {activeIdleRows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#1E3A5F] bg-[#112240]/60 p-8 text-center">
              <p className="text-sm font-bold text-[#E6F1FF]">No dispatch history available</p>
              <p className="mt-1 text-xs text-[#8892B0]">
                Record dispatches or pull data from Sync &amp; Setup to calculate idle days.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {activeIdleRows.map((entry) => {
                const badge = getIdleBadgeStyle(entry.daysWaiting);
                return (
                  <div
                    key={entry.name}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#1E3A5F] bg-[#112240] p-4 shadow-sm"
                  >
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-extrabold text-[#E6F1FF]">
                        {idleCategory === 'buses' ? `Bus ${entry.name}` : entry.name}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-[#8892B0]">
                        {entry.lastDate
                          ? `Last trip: ${formatDisplayDate(entry.lastDate)} · ${entry.lastRoute}`
                          : 'No recorded trips'}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-3 py-1 text-xs font-extrabold tabular-nums ${badge.classes}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Month Filter Card */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#1E3A5F] bg-[#112240] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#E6F1FF]">Trip Summary Breakdown</h2>
              <p className="text-xs text-[#8892B0] tabular-nums">
                Total trips counted: <strong className="text-[#64FFDA]">{summaryStats.totalTrips}</strong>
              </p>
            </div>

            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Filter trip summary by month"
              className="min-h-[48px] rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] px-3.5 text-sm font-bold text-[#1a1a1a] focus:border-[#64FFDA] focus:outline-none sm:w-52"
            >
              <option value="ALL">All Months</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <SummarySection title="Trips by Month" items={summaryStats.byMonth} />
            <SummarySection title="Trips by Bus No." items={summaryStats.byBus} />
            <SummarySection title="Trips by Driver" items={summaryStats.byDriver} />
            <SummarySection title="Trips by Conductor" items={summaryStats.byConductor} />
          </div>
        </div>
      )}
    </div>
  );
};

const SummarySection: React.FC<{
  title: string;
  items: { name: string; trips: number }[];
}> = ({ title, items }) => {
  const maxTrips = items.length > 0 ? Math.max(...items.map((i) => i.trips), 1) : 1;

  return (
    <section className="rounded-2xl border border-[#1E3A5F] bg-[#112240] p-4 shadow-md">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-[#E6F1FF]">{title}</h3>
        <span className="text-xs text-[#8892B0] tabular-nums">{items.length} entries</span>
      </div>

      {items.length === 0 ? (
        <p className="py-4 text-center text-xs text-[#8892B0]">No trip data for selection</p>
      ) : (
        <div className="space-y-2.5">
          {items.slice(0, 15).map((item) => {
            const pct = Math.round((item.trips / maxTrips) * 100);
            return (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-semibold text-[#CCD6F6]">{item.name}</span>
                  <span className="ml-2 shrink-0 font-mono-tabular font-extrabold text-[#64FFDA]">
                    {item.trips} {item.trips === 1 ? 'trip' : 'trips'}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0A192F]">
                  <div
                    className="h-full rounded-full bg-[#64FFDA]/80"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
