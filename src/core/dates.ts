import type { LocalNow } from './types.ts';

const DAY = 86_400_000;
/** Вечер длится до 04:00: запись в 01:30 идёт во вчерашний день. */
export const DAY_END_MINUTES = 4 * 60;
/** До 12:00 можно дописать вчерашний отчёт, и серия не прерывается. */
export const BACKFILL_UNTIL_MINUTES = 12 * 60;

const WEEKDAYS_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

const pad = (n: number) => String(n).padStart(2, '0');

/** Часы телефона из Date (местное время устройства). */
export function localNow(d: Date = new Date()): LocalNow {
  return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, minutes: d.getHours() * 60 + d.getMinutes() };
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date + 'T00:00:00Z') + days * DAY).toISOString().slice(0, 10);
}

/** Число дней от a до b (b − a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DAY);
}

/** Логический день: до 04:00 — ещё вчерашний вечер. */
export function logicalToday(now: LocalNow): string {
  return now.minutes < DAY_END_MINUTES ? addDays(now.date, -1) : now.date;
}

/** 0 — воскресенье … 6 — суббота. */
export function weekday(date: string): number {
  return new Date(date + 'T00:00:00Z').getUTCDay();
}

/** Понедельник недели, в которую входит дата. */
export function weekStart(date: string): string {
  return addDays(date, -((weekday(date) + 6) % 7));
}

export function weekDates(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function monthKey(date: string): string {
  return date.slice(0, 7);
}

/** Все даты месяца YYYY-MM. */
export function monthDates(month: string): string[] {
  const first = month + '-01';
  const out: string[] = [];
  for (let d = first; d.slice(0, 7) === month; d = addDays(d, 1)) out.push(d);
  return out;
}

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}`;
}

/** «Сегодня», «Вчера», иначе «Пн, 23 ноября» (год, если не текущий). */
export function formatDay(date: string, today: string): string {
  if (date === today) return 'Сегодня';
  if (date === addDays(today, -1)) return 'Вчера';
  const d = new Date(date + 'T00:00:00Z');
  const label = `${WEEKDAYS_SHORT[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS_GEN[d.getUTCMonth()]}`;
  return date.slice(0, 4) === today.slice(0, 4) ? label : `${label} ${d.getUTCFullYear()}`;
}

/** «Вторник, 1 декабря». */
export function formatLongDay(date: string): string {
  const d = new Date(date + 'T00:00:00Z');
  const w = WEEKDAYS[d.getUTCDay()];
  return `${w[0].toUpperCase()}${w.slice(1)}, ${d.getUTCDate()} ${MONTHS_GEN[d.getUTCMonth()]}`;
}

/** «23–29 ноября» или «30 ноября – 6 декабря». */
export function formatWeek(start: string): string {
  const end = addDays(start, 6);
  const a = new Date(start + 'T00:00:00Z');
  const b = new Date(end + 'T00:00:00Z');
  return a.getUTCMonth() === b.getUTCMonth()
    ? `${a.getUTCDate()}–${b.getUTCDate()} ${MONTHS_GEN[b.getUTCMonth()]}`
    : `${a.getUTCDate()} ${MONTHS_GEN[a.getUTCMonth()]} – ${b.getUTCDate()} ${MONTHS_GEN[b.getUTCMonth()]}`;
}

/** «Декабрь 2026». */
export function formatMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export function parseTime(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return 20 * 60;
  return Math.min(23, Number(m[1])) * 60 + Math.min(59, Number(m[2]));
}

export function formatTime(minutes: number): string {
  return `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;
}

/** Русское склонение: plural(5, ['день', 'дня', 'дней']). */
export function plural(n: number, forms: [string, string, string]): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}
