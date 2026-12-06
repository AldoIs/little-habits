/**
 * Local-date utilities using YYYY-MM-DD strings to prevent timezone shifts.
 */

export type LocalDate = string; // Format: YYYY-MM-DD

export function toLocalDate(date: Date = new Date()): LocalDate {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(localDate: LocalDate): Date {
  const [y, m, d] = localDate.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function addDays(localDate: LocalDate, days: number): LocalDate {
  const d = parseLocalDate(localDate);
  d.setDate(d.getDate() + days);
  return toLocalDate(d);
}

export function diffDays(from: LocalDate, to: LocalDate): number {
  const a = parseLocalDate(from);
  const b = parseLocalDate(to);
  const msPerDay = 86_400_000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

/**
 * Returns 0 = Sunday .. 6 = Saturday
 */
export function getDayOfWeek(localDate: LocalDate): number {
  return parseLocalDate(localDate).getDay();
}

/**
 * Returns Monday-based week start (YYYY-MM-DD) for a given local date.
 */
export function getWeekStart(localDate: LocalDate): LocalDate {
  const dow = getDayOfWeek(localDate);
  const offsetToMonday = dow === 0 ? -6 : 1 - dow;
  return addDays(localDate, offsetToMonday);
}

export function getWeekEnd(localDate: LocalDate): LocalDate {
  return addDays(getWeekStart(localDate), 6);
}

export function getMonthStart(localDate: LocalDate): LocalDate {
  const [y, m] = localDate.split('-');
  return `${y}-${m}-01`;
}

export function getMonthEnd(localDate: LocalDate): LocalDate {
  const [y, m] = localDate.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
}

export function enumerateDates(start: LocalDate, end: LocalDate): LocalDate[] {
  if (start > end) return [];
  const result: LocalDate[] = [];
  let cursor = start;
  while (cursor <= end) {
    result.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return result;
}

export function isValidLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = parseLocalDate(value);
  return toLocalDate(parsed) === value;
}

export function formatReadableDate(localDate: LocalDate, locale = 'es-ES'): string {
  const date = parseLocalDate(localDate);
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}
