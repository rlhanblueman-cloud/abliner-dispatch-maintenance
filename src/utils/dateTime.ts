const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getTodayDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentTime24(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function normalizeDateString(raw: unknown): string {
  if (!raw) return '';
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  // Handle ISO strings or MM/DD/YYYY
  const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})T/);
  if (isoMatch) return isoMatch[1];
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return str;
}

export function normalizeTime24(raw: unknown): string {
  if (!raw) return '';
  const str = String(raw).trim();
  // Already HH:mm
  const m24 = str.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (m24) {
    return `${m24[1].padStart(2, '0')}:${m24[2]}`;
  }
  // 12h format e.g. 5:30 PM
  const m12 = str.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (m12) {
    let h = parseInt(m12[1], 10);
    const min = m12[2];
    const period = m12[3].toUpperCase();
    if (period === 'PM' && h < 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${min}`;
  }
  // Google Sheets serial / ISO date-time for time-only cells
  const isoTime = str.match(/T(\d{2}):(\d{2})/);
  if (isoTime) {
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      return `${String(parsed.getHours()).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}`;
    }
    return `${isoTime[1]}:${isoTime[2]}`;
  }
  return str;
}

export function formatTime12h(timeStr: string): string {
  if (!timeStr) return '--:--';
  const norm = normalizeTime24(timeStr);
  const match = norm.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return timeStr;
  let hours = parseInt(match[1], 10);
  const minutes = match[2];
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${hours}:${minutes} ${ampm}`;
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '---';
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr;
  const year = match[1];
  const monthIdx = parseInt(match[2], 10) - 1;
  const day = parseInt(match[3], 10);
  const monthLabel = MONTH_NAMES[monthIdx] || match[2];
  return `${monthLabel} ${day}, ${year}`;
}

export function getMonthYearLabel(dateStr: string): string {
  const match = dateStr.match(/^(\d{4})-(\d{2})/);
  if (!match) return 'Unknown';
  const year = match[1];
  const monthIdx = parseInt(match[2], 10) - 1;
  const monthLabel = MONTH_NAMES[monthIdx] || match[2];
  return `${monthLabel} ${year}`;
}

export function getDaysSince(dateStr: string): number {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return 999;
  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = today.getTime() - target.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function compareDateTimeDesc(
  aDate: string,
  aTime: string,
  bDate: string,
  bTime: string
): number {
  const keyA = `${aDate || '0000-00-00'}T${normalizeTime24(aTime) || '00:00'}`;
  const keyB = `${bDate || '0000-00-00'}T${normalizeTime24(bTime) || '00:00'}`;
  return keyB.localeCompare(keyA);
}

export function formatSyncTimestamp(iso: string | null): string {
  if (!iso) return 'Never synced';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const month = MONTH_NAMES[d.getMonth()];
  const day = d.getDate();
  const year = d.getFullYear();
  const time = formatTime12h(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
  return `${month} ${day}, ${year} · ${time}`;
}

export { MONTH_NAMES };
