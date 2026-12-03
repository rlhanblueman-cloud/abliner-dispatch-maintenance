import React, { useMemo, useState } from 'react';
import { AlertOctagon, CheckCircle2, Clock, Truck, Wrench, X } from 'lucide-react';
import { ArrivalLog, AutocompleteLists, TroubleLog } from '../../types';
import { formatDisplayDate, formatTime12h, getCurrentTime24, getTodayDate } from '../../utils/dateTime';
import { AutocompleteInput } from '../AutocompleteInput';

interface ArrivalTroubleTabProps {
  isAdmin: boolean;
  lists: AutocompleteLists;
  arrivalLogs: ArrivalLog[];
  troubleLogs: TroubleLog[];
  onSaveArrival: (payload: Omit<ArrivalLog, 'id'>) => Promise<void>;
  onSaveTrouble: (payload: Omit<TroubleLog, 'id' | 'status'>) => Promise<void>;
  onMarkReturned: (payload: {
    id: string;
    busNo: string;
    returnDate: string;
    returnTime: string;
    returnedBy: string;
  }) => Promise<void>;
}

export const ArrivalTroubleTab: React.FC<ArrivalTroubleTabProps> = ({
  isAdmin,
  lists,
  arrivalLogs,
  troubleLogs,
  onSaveArrival,
  onSaveTrouble,
  onMarkReturned,
}) => {
  const [subTab, setSubTab] = useState<'arrival' | 'trouble'>('arrival');

  // Arrival form state
  const [arrDate, setArrDate] = useState(getTodayDate);
  const [arrTime, setArrTime] = useState(getCurrentTime24);
  const [arrBus, setArrBus] = useState('');
  const [arrDriver, setArrDriver] = useState('');
  const [arrConductor, setArrConductor] = useState('');
  const [arrSubmitting, setArrSubmitting] = useState(false);

  // Trouble form state
  const [trbDate, setTrbDate] = useState(getTodayDate);
  const [trbTime, setTrbTime] = useState(getCurrentTime24);
  const [trbBus, setTrbBus] = useState('');
  const [trbDetails, setTrbDetails] = useState('');
  const [trbSubmitting, setTrbSubmitting] = useState(false);

  // Mark Returned Modal state
  const [returningTrouble, setReturningTrouble] = useState<TroubleLog | null>(null);
  const [retDate, setRetDate] = useState(getTodayDate);
  const [retTime, setRetTime] = useState(getCurrentTime24);
  const [retBy, setRetBy] = useState('');
  const [retSubmitting, setRetSubmitting] = useState(false);

  const unresolvedCount = useMemo(
    () => troubleLogs.filter((t) => t.status === 'Trouble Reported').length,
    [troubleLogs]
  );

  const handleArrivalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || arrSubmitting) return;
    if (!arrDate || !arrTime || !arrBus.trim() || !arrDriver.trim() || !arrConductor.trim()) return;
    setArrSubmitting(true);
    try {
      await onSaveArrival({
        date: arrDate,
        time: arrTime,
        busNo: arrBus.trim(),
        driver: arrDriver.trim().replace(/\s+/g, ' ').toUpperCase(),
        conductor: arrConductor.trim().replace(/\s+/g, ' ').toUpperCase(),
      });
      setArrDate(getTodayDate());
      setArrTime(getCurrentTime24());
      setArrBus('');
      setArrDriver('');
      setArrConductor('');
    } finally {
      setArrSubmitting(false);
    }
  };

  const handleTroubleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || trbSubmitting) return;
    if (!trbDate || !trbTime || !trbBus.trim() || !trbDetails.trim()) return;
    setTrbSubmitting(true);
    try {
      await onSaveTrouble({
        dateReported: trbDate,
        timeReported: trbTime,
        busNo: trbBus.trim(),
        troubleDetails: trbDetails.trim(),
      });
      setTrbDate(getTodayDate());
      setTrbTime(getCurrentTime24());
      setTrbBus('');
      setTrbDetails('');
    } finally {
      setTrbSubmitting(false);
    }
  };

  const openReturnModal = (trouble: TroubleLog) => {
    setReturningTrouble(trouble);
    setRetDate(getTodayDate());
    setRetTime(getCurrentTime24());
    setRetBy('');
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !returningTrouble || retSubmitting) return;
    if (!retDate || !retTime || !retBy.trim()) return;
    setRetSubmitting(true);
    try {
      await onMarkReturned({
        id: returningTrouble.id,
        busNo: returningTrouble.busNo,
        returnDate: retDate,
        returnTime: retTime,
        returnedBy: retBy.trim().replace(/\s+/g, ' ').toUpperCase(),
      });
      setReturningTrouble(null);
    } finally {
      setRetSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-toggle */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[#1E3A5F] bg-[#112240] p-1.5">
        <button
          type="button"
          onClick={() => setSubTab('arrival')}
          className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-extrabold transition sm:text-sm ${
            subTab === 'arrival'
              ? 'bg-[#64FFDA] text-[#0A192F] shadow'
              : 'text-[#CCD6F6] hover:bg-[#0A192F]/60'
          }`}
        >
          <Truck className="h-4 w-4 shrink-0" />
          <span className="truncate">Arrival Unit (No Trouble)</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('trouble')}
          className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-extrabold transition sm:text-sm ${
            subTab === 'trouble'
              ? 'bg-[#64FFDA] text-[#0A192F] shadow'
              : 'text-[#CCD6F6] hover:bg-[#0A192F]/60'
          }`}
        >
          <Wrench className="h-4 w-4 shrink-0" />
          <span className="truncate">Bus Trouble &amp; Return</span>
          {unresolvedCount > 0 && (
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                subTab === 'trouble' ? 'bg-red-600 text-white' : 'bg-red-500 text-white'
              }`}
            >
              {unresolvedCount}
            </span>
          )}
        </button>
      </div>

      {subTab === 'arrival' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Arrival Form */}
          <section className="lg:col-span-6">
            <div className="rounded-2xl border border-[#1E3A5F] bg-[#112240] p-4 shadow-xl sm:p-6">
              <h2 className="text-lg font-extrabold text-[#E6F1FF]">Log Arrival Unit (No Trouble)</h2>
              <p className="mt-0.5 text-xs text-[#8892B0]">
                Record buses arriving cleanly at the terminal
              </p>

              <form onSubmit={handleArrivalSubmit} className="mt-4 space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#CCD6F6]">Arrival Date &amp; Time</span>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setArrDate(getTodayDate());
                          setArrTime(getCurrentTime24());
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#64FFDA]/40 bg-[#64FFDA]/10 px-3 py-1 text-xs font-bold text-[#64FFDA]"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        Now
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="date"
                      value={arrDate}
                      disabled={!isAdmin}
                      required
                      onChange={(e) => setArrDate(e.target.value)}
                      aria-label="Arrival Date"
                      className="min-h-[48px] w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] px-3 text-sm font-bold text-[#1a1a1a] font-mono-tabular focus:border-[#64FFDA] focus:outline-none disabled:opacity-60"
                    />
                    <input
                      type="time"
                      value={arrTime}
                      disabled={!isAdmin}
                      required
                      onChange={(e) => setArrTime(e.target.value)}
                      aria-label="Arrival Time"
                      className="min-h-[48px] w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] px-3 text-sm font-bold text-[#1a1a1a] font-mono-tabular focus:border-[#64FFDA] focus:outline-none disabled:opacity-60"
                    />
                  </div>
                </div>

                <AutocompleteInput
                  id="arrival-bus"
                  label="Bus No."
                  value={arrBus}
                  onChange={setArrBus}
                  options={lists.buses}
                  placeholder="Enter bus number"
                  disabled={!isAdmin}
                  required
                  autoUpperCase
                />

                <AutocompleteInput
                  id="arrival-driver"
                  label="Driver Name"
                  value={arrDriver}
                  onChange={setArrDriver}
                  options={lists.drivers}
                  placeholder="e.g. DELA CRUZ JUAN"
                  disabled={!isAdmin}
                  required
                  autoUpperCase
                  helperText="If not in dropdown, enter ALL CAPS — FAMILY NAME FIRST (e.g., DELA CRUZ JUAN)."
                  emptyDropdownMessage="If not in dropdown, enter ALL CAPS — FAMILY NAME FIRST (e.g., DELA CRUZ JUAN)."
                />

                <AutocompleteInput
                  id="arrival-conductor"
                  label="Conductor Name"
                  value={arrConductor}
                  onChange={setArrConductor}
                  options={lists.conductors}
                  placeholder="e.g. DELA CRUZ JUAN"
                  disabled={!isAdmin}
                  required
                  autoUpperCase
                  helperText="If not in dropdown, enter ALL CAPS — FAMILY NAME FIRST (e.g., DELA CRUZ JUAN)."
                  emptyDropdownMessage="If not in dropdown, enter ALL CAPS — FAMILY NAME FIRST (e.g., DELA CRUZ JUAN)."
                />

                {isAdmin && (
                  <button
                    type="submit"
                    disabled={arrSubmitting}
                    className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#64FFDA] px-5 text-base font-extrabold text-[#0A192F] shadow-lg transition hover:bg-[#52E8C4] active:scale-[0.98] disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-5 w-5" />
                    {arrSubmitting ? 'Saving Arrival...' : 'Save Arrival'}
                  </button>
                )}
              </form>
            </div>
          </section>

          {/* Recent Arrival Unit Cards */}
          <section className="lg:col-span-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#E6F1FF]">Recent Arrival Units</h3>
              <span className="text-xs text-[#8892B0] tabular-nums">{arrivalLogs.length} recorded</span>
            </div>

            {arrivalLogs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#1E3A5F] bg-[#112240]/60 p-6 text-center">
                <p className="text-sm font-semibold text-[#CCD6F6]">No arrival logs yet</p>
                <p className="mt-1 text-xs text-[#8892B0]">Logged terminal arrivals will appear here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {arrivalLogs.slice(0, 25).map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-[#1E3A5F] bg-[#112240] p-4 shadow-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-[#64FFDA]/15 px-2.5 py-1 font-mono-tabular text-sm font-extrabold text-[#64FFDA]">
                          Bus {item.busNo}
                        </span>
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 border border-emerald-500/30">
                          Arrived Clean
                        </span>
                      </div>
                      <span className="font-mono-tabular text-xs font-semibold text-[#FFF9C4]">
                        {formatTime12h(item.time)}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#8892B0]">
                      <span>{formatDisplayDate(item.date)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#CCD6F6]">Driver: {item.driver}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#CCD6F6]">Conductor: {item.conductor}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Trouble Report Form */}
          <section className="lg:col-span-5">
            <div className="rounded-2xl border border-[#1E3A5F] bg-[#112240] p-4 shadow-xl sm:p-6">
              <h2 className="text-lg font-extrabold text-[#E6F1FF]">Report Bus Trouble</h2>
              <p className="mt-0.5 text-xs text-[#8892B0]">
                Units with unresolved trouble are excluded from idle-time dispatch readiness
              </p>

              <form onSubmit={handleTroubleSubmit} className="mt-4 space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#CCD6F6]">Date &amp; Time Reported</span>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setTrbDate(getTodayDate());
                          setTrbTime(getCurrentTime24());
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#64FFDA]/40 bg-[#64FFDA]/10 px-3 py-1 text-xs font-bold text-[#64FFDA]"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        Now
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="date"
                      value={trbDate}
                      disabled={!isAdmin}
                      required
                      onChange={(e) => setTrbDate(e.target.value)}
                      aria-label="Date Reported"
                      className="min-h-[48px] w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] px-3 text-sm font-bold text-[#1a1a1a] font-mono-tabular focus:border-[#64FFDA] focus:outline-none disabled:opacity-60"
                    />
                    <input
                      type="time"
                      value={trbTime}
                      disabled={!isAdmin}
                      required
                      onChange={(e) => setTrbTime(e.target.value)}
                      aria-label="Time Reported"
                      className="min-h-[48px] w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] px-3 text-sm font-bold text-[#1a1a1a] font-mono-tabular focus:border-[#64FFDA] focus:outline-none disabled:opacity-60"
                    />
                  </div>
                </div>

                <AutocompleteInput
                  id="trouble-bus"
                  label="Bus No."
                  value={trbBus}
                  onChange={setTrbBus}
                  options={lists.buses}
                  placeholder="Enter bus number"
                  disabled={!isAdmin}
                  required
                  autoUpperCase
                />

                <div>
                  <label htmlFor="trouble-details" className="mb-1.5 block text-xs font-semibold text-[#CCD6F6]">
                    Trouble Details <span className="text-[#64FFDA]">*</span>
                  </label>
                  <textarea
                    id="trouble-details"
                    rows={3}
                    value={trbDetails}
                    disabled={!isAdmin}
                    required
                    onChange={(e) => setTrbDetails(e.target.value)}
                    placeholder="Describe mechanical, electrical, or tire issue..."
                    className="w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] p-3.5 text-base font-semibold text-[#1a1a1a] placeholder-[#6e6b53] focus:border-[#64FFDA] focus:outline-none disabled:opacity-60"
                  />
                </div>

                {isAdmin && (
                  <button
                    type="submit"
                    disabled={trbSubmitting}
                    className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-red-500 px-5 text-base font-extrabold text-white shadow-lg transition hover:bg-red-600 active:scale-[0.98] disabled:opacity-60"
                  >
                    <AlertOctagon className="h-5 w-5" />
                    {trbSubmitting ? 'Saving Trouble...' : 'Save Trouble Report'}
                  </button>
                )}
              </form>
            </div>
          </section>

          {/* Trouble Records Cards */}
          <section className="lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#E6F1FF]">Trouble &amp; Return Records</h3>
              <span className="text-xs text-[#8892B0] tabular-nums">
                {unresolvedCount} active · {troubleLogs.length} total
              </span>
            </div>

            {troubleLogs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#1E3A5F] bg-[#112240]/60 p-6 text-center">
                <p className="text-sm font-semibold text-[#CCD6F6]">No bus trouble records</p>
                <p className="mt-1 text-xs text-[#8892B0]">All units are operating normally.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {troubleLogs.map((item) => {
                  const isResolved = item.status === 'Returned to Operation';
                  return (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-[#1E3A5F] bg-[#112240] p-4 shadow-md"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-[#0A192F] px-2.5 py-1 font-mono-tabular text-sm font-extrabold text-[#64FFDA]">
                            Bus {item.busNo}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                              isResolved
                                ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                                : 'border-red-500/40 bg-red-500/20 text-red-200'
                            }`}
                          >
                            {isResolved ? 'Returned to Operation' : 'Trouble Reported'}
                          </span>
                        </div>

                        <span className="font-mono-tabular text-xs text-[#8892B0]">
                          {formatDisplayDate(item.dateReported)} · {formatTime12h(item.timeReported)}
                        </span>
                      </div>

                      <p className="mt-3 text-sm font-medium leading-relaxed text-[#E6F1FF]">
                        {item.troubleDetails}
                      </p>

                      {isResolved && (
                        <div className="mt-3 rounded-xl border border-emerald-500/25 bg-[#0A192F]/70 px-3 py-2 text-xs text-emerald-200">
                          Returned on {formatDisplayDate(item.returnDate || '')} at{' '}
                          {formatTime12h(item.returnTime || '')}
                          {item.returnedBy ? ` · By ${item.returnedBy}` : ''}
                        </div>
                      )}

                      {!isResolved && isAdmin && (
                        <button
                          type="button"
                          onClick={() => openReturnModal(item)}
                          className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#64FFDA] px-4 text-sm font-extrabold text-[#0A192F] transition hover:bg-[#52E8C4] active:scale-[0.98]"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Mark Returned
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Mark Returned Modal */}
      {returningTrouble && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#1E3A5F] bg-[#112240] p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#E6F1FF]">
                  Mark Bus {returningTrouble.busNo} Returned
                </h3>
                <p className="text-xs text-[#8892B0]">{returningTrouble.troubleDetails}</p>
              </div>
              <button
                type="button"
                onClick={() => setReturningTrouble(null)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-[#8892B0] hover:bg-[#0A192F] hover:text-white"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleReturnSubmit} className="mt-4 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#CCD6F6]">Return Date &amp; Time</span>
                  <button
                    type="button"
                    onClick={() => {
                      setRetDate(getTodayDate());
                      setRetTime(getCurrentTime24());
                    }}
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#64FFDA]/40 bg-[#64FFDA]/10 px-2.5 text-xs font-bold text-[#64FFDA]"
                  >
                    <Clock className="h-3 w-3" />
                    Now
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="date"
                    value={retDate}
                    required
                    onChange={(e) => setRetDate(e.target.value)}
                    aria-label="Return Date"
                    className="min-h-[48px] w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] px-3 text-sm font-bold text-[#1a1a1a] font-mono-tabular focus:border-[#64FFDA] focus:outline-none"
                  />
                  <input
                    type="time"
                    value={retTime}
                    required
                    onChange={(e) => setRetTime(e.target.value)}
                    aria-label="Return Time"
                    className="min-h-[48px] w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] px-3 text-sm font-bold text-[#1a1a1a] font-mono-tabular focus:border-[#64FFDA] focus:outline-none"
                  />
                </div>
              </div>

              <AutocompleteInput
                id="return-by"
                label="Returned By"
                value={retBy}
                onChange={setRetBy}
                options={lists.dispatchers}
                placeholder="Name of mechanic or terminal master"
                required
                autoUpperCase
              />

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setReturningTrouble(null)}
                  className="min-h-[48px] rounded-xl border border-[#1E3A5F] bg-[#0A192F] text-sm font-bold text-[#CCD6F6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={retSubmitting}
                  className="min-h-[48px] rounded-xl bg-[#64FFDA] text-sm font-extrabold text-[#0A192F] disabled:opacity-60"
                >
                  {retSubmitting ? 'Saving...' : 'Confirm Return'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
