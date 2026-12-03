import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Edit3, RotateCcw, Send, X } from 'lucide-react';
import { TERMINAL_QUICK_ROUTES } from '../../config';
import { AutocompleteLists, DispatchLog, DispatchOrigin } from '../../types';
import {
  formatDisplayDate,
  formatTime12h,
  getCurrentTime24,
  getTodayDate,
  normalizeDateString,
  normalizeTime24,
} from '../../utils/dateTime';
import { AutocompleteInput } from '../AutocompleteInput';

interface DispatchTabProps {
  isAdmin: boolean;
  lists: AutocompleteLists;
  recentLogs: DispatchLog[];
  editingDispatch: DispatchLog | null;
  onCancelEdit: () => void;
  onSaveDispatch: (payload: Omit<DispatchLog, 'id'>) => Promise<void>;
  onUpdateDispatch: (payload: DispatchLog) => Promise<void>;
  onJumpToLogs: () => void;
}

export const DispatchTab: React.FC<DispatchTabProps> = ({
  isAdmin,
  lists,
  recentLogs,
  editingDispatch,
  onCancelEdit,
  onSaveDispatch,
  onUpdateDispatch,
  onJumpToLogs,
}) => {
  const [date, setDate] = useState<string>(getTodayDate);
  const [time, setTime] = useState<string>(getCurrentTime24);
  const [origin, setOrigin] = useState<DispatchOrigin>('GQ');
  const [dispatcher, setDispatcher] = useState<string>('');
  const [busNo, setBusNo] = useState<string>('');
  const [driver, setDriver] = useState<string>('');
  const [conductor, setConductor] = useState<string>('');
  const [route, setRoute] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setFormError(null);
    if (editingDispatch) {
      setDate(normalizeDateString(editingDispatch.date) || getTodayDate());
      setTime(normalizeTime24(editingDispatch.time) || getCurrentTime24());
      setOrigin(editingDispatch.origin || 'GQ');
      setDispatcher(
        (editingDispatch.dispatcher || '').trim().replace(/\s+/g, ' ').toUpperCase()
      );
      setBusNo(editingDispatch.busNo || '');
      setDriver(editingDispatch.driver || '');
      setConductor(editingDispatch.conductor || '');
      setRoute((editingDispatch.route || '').trim().replace(/\s+/g, ' ').toUpperCase());
    }
  }, [editingDispatch]);

  const routeOptions = useMemo(() => {
    const normalized = [...lists.routes, ...TERMINAL_QUICK_ROUTES]
      .map((r) => r.trim().replace(/\s+/g, ' ').toUpperCase())
      .filter(Boolean);
    return Array.from(new Set(normalized)).sort((a, b) => a.localeCompare(b));
  }, [lists.routes]);

  const routeChips = useMemo(() => {
    const normalized = [...TERMINAL_QUICK_ROUTES, ...lists.routes]
      .map((r) => r.trim().replace(/\s+/g, ' ').toUpperCase())
      .filter(Boolean);
    return Array.from(new Set(normalized)).slice(0, 6);
  }, [lists.routes]);

  const handleSetNow = () => {
    setDate(getTodayDate());
    setTime(getCurrentTime24());
  };

  const resetFormFields = () => {
    setDate(getTodayDate());
    setTime(getCurrentTime24());
    setBusNo('');
    setDriver('');
    setConductor('');
    setRoute('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || submitting) return;
    setFormError(null);
    if (!date || !time || !busNo.trim() || !driver.trim() || !conductor.trim() || !route.trim() || !dispatcher.trim()) {
      setFormError('Please fill in all required fields before saving.');
      return;
    }

    const cleanDispatcher = dispatcher.trim().replace(/\s+/g, ' ').toUpperCase();
    const cleanDriver = driver.trim().replace(/\s+/g, ' ').toUpperCase();
    const cleanConductor = conductor.trim().replace(/\s+/g, ' ').toUpperCase();
    const cleanRoute = route.trim().replace(/\s+/g, ' ').toUpperCase();

    setSubmitting(true);
    try {
      if (editingDispatch) {
        await onUpdateDispatch({
          ...editingDispatch,
          date,
          time,
          origin,
          dispatcher: cleanDispatcher,
          busNo: busNo.trim(),
          driver: cleanDriver,
          conductor: cleanConductor,
          route: cleanRoute,
        });
        resetFormFields();
      } else {
        await onSaveDispatch({
          date,
          time,
          origin,
          dispatcher: cleanDispatcher,
          busNo: busNo.trim(),
          driver: cleanDriver,
          conductor: cleanConductor,
          route: cleanRoute,
        });
        resetFormFields();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const todayStr = getTodayDate();
  const todayDispatches = useMemo(
    () => recentLogs.filter((l) => l.date === todayStr).slice(0, 6),
    [recentLogs, todayStr]
  );

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Main Dispatch Entry Form */}
      <section className="lg:col-span-7">
        <div className="rounded-2xl border border-[#1E3A5F] bg-[#112240] p-4 shadow-xl sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-[#E6F1FF]">
                {editingDispatch ? 'Edit Dispatch Record' : 'New Dispatch Entry'}
              </h2>
              <p className="text-xs text-[#8892B0]">
                {editingDispatch
                  ? `Updating Bus ${editingDispatch.busNo} (${editingDispatch.route})`
                  : 'Record departing bus unit and assigned crew'}
              </p>
            </div>
            {editingDispatch && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#64FFDA]/15 px-2.5 py-1 text-xs font-bold text-[#64FFDA]">
                <Edit3 className="h-3.5 w-3.5" />
                Editing
              </span>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Date & Time with Quick Now Button */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#CCD6F6]">Date &amp; Departure Time</span>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={handleSetNow}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#64FFDA]/40 bg-[#64FFDA]/10 px-3 py-1 text-xs font-bold text-[#64FFDA] transition hover:bg-[#64FFDA]/20 active:scale-[0.97]"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Now
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dispatch-date" className="sr-only">
                    Date
                  </label>
                  <input
                    id="dispatch-date"
                    type="date"
                    value={date}
                    disabled={!isAdmin}
                    required
                    onChange={(e) => setDate(e.target.value)}
                    className="min-h-[48px] w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] px-3 text-sm font-bold text-[#1a1a1a] font-mono-tabular focus:border-[#64FFDA] focus:outline-none disabled:opacity-60"
                  />
                </div>
                <div>
                  <label htmlFor="dispatch-time" className="sr-only">
                    Time
                  </label>
                  <input
                    id="dispatch-time"
                    type="time"
                    value={time}
                    disabled={!isAdmin}
                    required
                    onChange={(e) => setTime(e.target.value)}
                    className="min-h-[48px] w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] px-3 text-sm font-bold text-[#1a1a1a] font-mono-tabular focus:border-[#64FFDA] focus:outline-none disabled:opacity-60"
                  />
                </div>
              </div>
            </div>

            {/* Origin Big 2-Button Toggle */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#CCD6F6]">
                Origin Terminal <span className="text-[#64FFDA]">*</span>
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => setOrigin('GQ')}
                  className={`min-h-[54px] rounded-xl border-2 px-3 py-2 text-left transition active:scale-[0.98] disabled:opacity-60 ${
                    origin === 'GQ'
                      ? 'border-[#64FFDA] bg-[#64FFDA] text-[#0A192F] shadow-md'
                      : 'border-[#1E3A5F] bg-[#0A192F] text-[#CCD6F6] hover:border-[#64FFDA]/40'
                  }`}
                >
                  <div className="text-sm font-extrabold">GQ - Guinayangan</div>
                  <div className={`text-[11px] font-medium ${origin === 'GQ' ? 'text-[#0A192F]/80' : 'text-[#8892B0]'}`}>
                    Main Terminal
                  </div>
                </button>

                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => setOrigin('TQ')}
                  className={`min-h-[54px] rounded-xl border-2 px-3 py-2 text-left transition active:scale-[0.98] disabled:opacity-60 ${
                    origin === 'TQ'
                      ? 'border-[#64FFDA] bg-[#64FFDA] text-[#0A192F] shadow-md'
                      : 'border-[#1E3A5F] bg-[#0A192F] text-[#CCD6F6] hover:border-[#64FFDA]/40'
                  }`}
                >
                  <div className="text-sm font-extrabold">TQ - Tagkawayan</div>
                  <div className={`text-[11px] font-medium ${origin === 'TQ' ? 'text-[#0A192F]/80' : 'text-[#8892B0]'}`}>
                    Branch Dispatch
                  </div>
                </button>
              </div>
            </div>

            {/* Searchable Autocomplete Inputs */}
            <AutocompleteInput
              id="dispatch-dispatcher"
              label="Terminal Master Name"
              value={dispatcher}
              onChange={setDispatcher}
              options={lists.dispatchers}
              placeholder="Enter terminal master name"
              disabled={!isAdmin}
              required
              autoUpperCase
            />

            <AutocompleteInput
              id="dispatch-bus"
              label="Bus No."
              value={busNo}
              onChange={setBusNo}
              options={lists.buses}
              placeholder="e.g. 108, AB-204"
              disabled={!isAdmin}
              required
              autoUpperCase
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AutocompleteInput
                id="dispatch-driver"
                label="Driver Name"
                value={driver}
                onChange={setDriver}
                options={lists.drivers}
                placeholder="e.g. DELA CRUZ JUAN"
                disabled={!isAdmin}
                required
                autoUpperCase
                helperText="If not in dropdown, enter ALL CAPS — FAMILY NAME FIRST (e.g., DELA CRUZ JUAN)."
                emptyDropdownMessage="If not in dropdown, enter ALL CAPS — FAMILY NAME FIRST (e.g., DELA CRUZ JUAN)."
              />

              <AutocompleteInput
                id="dispatch-conductor"
                label="Conductor Name"
                value={conductor}
                onChange={setConductor}
                options={lists.conductors}
                placeholder="e.g. DELA CRUZ JUAN"
                disabled={!isAdmin}
                required
                autoUpperCase
                helperText="If not in dropdown, enter ALL CAPS — FAMILY NAME FIRST (e.g., DELA CRUZ JUAN)."
                emptyDropdownMessage="If not in dropdown, enter ALL CAPS — FAMILY NAME FIRST (e.g., DELA CRUZ JUAN)."
              />
            </div>

            <AutocompleteInput
              id="dispatch-route"
              label="Route"
              value={route}
              onChange={setRoute}
              options={routeOptions}
              quickChips={routeChips}
              placeholder="e.g. ALABANG, SAMPALOC, CUBAO, PITX"
              disabled={!isAdmin}
              required
              autoUpperCase
            />

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/40 bg-red-500/15 px-3.5 py-2.5 text-xs font-medium text-red-200"
              >
                {formError}
              </div>
            )}

            {/* Submit / Edit Action Buttons (Admin Only) */}
            {isAdmin && (
              <div className="pt-2">
                {editingDispatch ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#64FFDA] px-5 text-base font-extrabold text-[#0A192F] shadow-lg transition hover:bg-[#52E8C4] active:scale-[0.98] disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-5 w-5" />
                      {submitting ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onCancelEdit();
                        resetFormFields();
                      }}
                      className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#1E3A5F] bg-[#0A192F] px-5 text-base font-bold text-[#CCD6F6] transition hover:border-red-400/50 hover:text-red-300 active:scale-[0.98]"
                    >
                      <X className="h-5 w-5" />
                      Cancel Edit
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#64FFDA] px-5 text-base font-extrabold text-[#0A192F] shadow-lg transition hover:bg-[#52E8C4] active:scale-[0.98] disabled:opacity-60"
                    >
                      <Send className="h-5 w-5" />
                      {submitting ? 'Saving Dispatch...' : 'Save Dispatch'}
                    </button>
                    <button
                      type="button"
                      onClick={resetFormFields}
                      className="flex min-h-[54px] w-14 shrink-0 items-center justify-center rounded-xl border border-[#1E3A5F] bg-[#0A192F] text-[#8892B0] transition hover:border-[#64FFDA]/40 hover:text-[#64FFDA] active:scale-[0.97]"
                      title="Clear fields"
                      aria-label="Clear form fields"
                    >
                      <RotateCcw className="h-5 w-5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </form>
        </div>
      </section>

      {/* Secondary Column: Today's Recent Dispatches Overview */}
      <aside className="lg:col-span-5">
        <div className="rounded-2xl border border-[#1E3A5F] bg-[#112240] p-4 shadow-xl sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#E6F1FF]">Today&apos;s Dispatches</h3>
              <p className="text-xs text-[#8892B0]">{formatDisplayDate(todayStr)}</p>
            </div>
            <button
              type="button"
              onClick={onJumpToLogs}
              className="min-h-[36px] rounded-lg border border-[#1E3A5F] bg-[#0A192F] px-3 text-xs font-semibold text-[#64FFDA] transition hover:border-[#64FFDA]/50"
            >
              All Logs ({recentLogs.length})
            </button>
          </div>

          {todayDispatches.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#1E3A5F] bg-[#0A192F]/50 p-5 text-center">
              <p className="text-sm font-semibold text-[#CCD6F6]">No dispatches recorded today</p>
              <p className="mt-1 text-xs text-[#8892B0]">
                {recentLogs.length > 0
                  ? `${recentLogs.length} historical dispatches cached offline.`
                  : 'New entries will appear here immediately.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#1E3A5F]/70">
              {todayDispatches.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-sm font-extrabold text-[#64FFDA]">
                        Bus {item.busNo}
                      </span>
                      <span className="text-xs text-[#8892B0]">·</span>
                      <span className="truncate text-sm font-bold text-[#E6F1FF]">{item.route}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#8892B0]">
                      {item.origin} · {item.driver} / {item.conductor}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-xs font-bold text-[#FFF9C4]">
                    {formatTime12h(item.time)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
