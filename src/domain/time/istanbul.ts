/**
 * Pure TypeScript date/week helpers anchored to Europe/Istanbul (permanent UTC+03:00).
 * No external or Node-only dependencies allowed in src/domain/.
 */

export const ISTANBUL_TIMEZONE = "Europe/Istanbul";
const ISTANBUL_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface WeekRange {
  /** YYYY-MM-DD (Monday) */
  startDate: string;
  /** YYYY-MM-DD (Sunday) */
  endDate: string;
  /** 7 ISO dates from Monday to Sunday */
  days: string[];
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function shiftedUtcFromInstant(instant: Date): Date {
  return new Date(instant.getTime() + ISTANBUL_OFFSET_MS);
}

function formatShiftedDate(shifted: Date): string {
  const y = shifted.getUTCFullYear();
  const m = pad2(shifted.getUTCMonth() + 1);
  const d = pad2(shifted.getUTCDate());
  return `${y}-${m}-${d}`;
}

/**
 * Parses a YYYY-MM-DD date string strictly into a UTC midnight Date object
 * for calendar arithmetic without local OS timezone drift.
 */
export function parseIsoDateUtc(isoDate: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    throw new Error(`Geçersiz tarih formatı (YYYY-MM-DD bekleniyor): ${isoDate}`);
  }
  const [yStr, mStr, dStr] = isoDate.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() + 1 !== m ||
    dt.getUTCDate() !== d
  ) {
    throw new Error(`Geçersiz takvim tarihi: ${isoDate}`);
  }
  return dt;
}

/**
 * Returns today's YYYY-MM-DD in Europe/Istanbul (UTC+03:00).
 */
export function getIstanbulDateString(now: Date = new Date()): string {
  return formatShiftedDate(shiftedUtcFromInstant(now));
}

/**
 * Adds `days` (positive or negative) to a YYYY-MM-DD calendar date.
 */
export function addDaysIso(isoDate: string, days: number): string {
  const base = parseIsoDateUtc(isoDate);
  const target = new Date(base.getTime() + days * DAY_MS);
  return formatShiftedDate(target);
}

/**
 * Computes the Monday..Sunday week range containing `isoDate` (or today in Istanbul).
 */
export function getIstanbulWeekRange(isoDate?: string, now: Date = new Date()): WeekRange {
  const anchorIso = isoDate ?? getIstanbulDateString(now);
  const anchor = parseIsoDateUtc(anchorIso);
  // getUTCDay(): 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const utcDay = anchor.getUTCDay();
  const diffToMonday = utcDay === 0 ? -6 : 1 - utcDay;
  const mondayIso = addDaysIso(anchorIso, diffToMonday);
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    days.push(addDaysIso(mondayIso, i));
  }
  return {
    startDate: days[0],
    endDate: days[6],
    days,
  };
}

const TURKISH_WEEKDAYS_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"] as const;
const TURKISH_WEEKDAYS_LONG = [
  "Pazartesi",
  "Salı",
  "Çarşamba",
  "Perşembe",
  "Cuma",
  "Cumartesi",
  "Pazar",
] as const;
const TURKISH_MONTHS = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
] as const;

export function getMondayBasedWeekdayIndex(isoDate: string): number {
  const dt = parseIsoDateUtc(isoDate);
  const day = dt.getUTCDay();
  return day === 0 ? 6 : day - 1;
}

export function formatTurkishDayLabel(isoDate: string, long = false): string {
  const dt = parseIsoDateUtc(isoDate);
  const idx = getMondayBasedWeekdayIndex(isoDate);
  const dayName = long ? TURKISH_WEEKDAYS_LONG[idx] : TURKISH_WEEKDAYS_SHORT[idx];
  const monthName = TURKISH_MONTHS[dt.getUTCMonth()];
  return `${dt.getUTCDate()} ${monthName} ${dayName}`;
}

export function formatTurkishShortDate(isoDate: string): string {
  const dt = parseIsoDateUtc(isoDate);
  const monthName = TURKISH_MONTHS[dt.getUTCMonth()];
  return `${dt.getUTCDate()} ${monthName}`;
}

export function daysUntilIso(fromIso: string, targetIso: string): number {
  const from = parseIsoDateUtc(fromIso);
  const target = parseIsoDateUtc(targetIso);
  return Math.round((target.getTime() - from.getTime()) / DAY_MS);
}
