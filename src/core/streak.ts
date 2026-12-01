import { addDays, BACKFILL_UNTIL_MINUTES, DAY_END_MINUTES, logicalToday } from './dates.ts';
import type { LocalNow } from './types.ts';

/** За каждые 7 дней с отчётом подряд даётся заморозка. */
export const FREEZE_EVERY = 7;
/** Заморозок копится не больше двух. */
export const FREEZE_MAX = 2;

export type StreakInfo = {
  /** Логический сегодняшний день. */
  today: string;
  /** Текущая серия: дни с отчётом подряд (дни, спасённые заморозкой, не прерывают и не добавляют). Сегодня без отчёта ещё не прерывает. */
  current: number;
  best: number;
  /** Заморозки, доступные сейчас. */
  freezes: number;
  /** Сколько заморозок заработано за всё время. */
  freezesEarned: number;
  /** Сколько ещё отчётов подряд до следующей заморозки; null, если копилка полна. */
  nextFreezeIn: number | null;
  todayDone: boolean;
  /** Вчера без отчёта, но до 12:00 его можно дописать, и серия цела. */
  backfillDate: string | null;
  /** Дни без отчёта, которые спасла заморозка. */
  frozenDates: string[];
  /** Отчёты, написанные сразу после сгоревшей серии (двойные искры, «С возвращением»). */
  comebackDates: string[];
  /** Последний день, на котором серия сгорела. */
  lastBreak: string | null;
  /** Серия, которая сгорела последней (для мягкого «было 12, начинаем заново»). */
  lastBrokenLength: number;
  totalReports: number;
};

/**
 * Серия считается заново из дат отчётов при каждом вызове: хранить её отдельно не нужно,
 * и дописанный задним числом отчёт сразу всё исправляет.
 */
export function computeStreak(reportDates: Iterable<string>, now: LocalNow): StreakInfo {
  const dates = new Set(reportDates);
  const today = logicalToday(now);
  const yesterday = addDays(today, -1);
  // Окно «дописать вчера»: с 04:00 до 12:00 текущего календарного дня.
  const inBackfillWindow = now.minutes >= DAY_END_MINUTES && now.minutes < BACKFILL_UNTIL_MINUTES;
  const sorted = [...dates].filter(d => d <= today).sort();
  const info: StreakInfo = {
    today, current: 0, best: 0, freezes: 0, freezesEarned: 0, nextFreezeIn: FREEZE_EVERY, todayDone: dates.has(today),
    backfillDate: null, frozenDates: [], comebackDates: [], lastBreak: null, lastBrokenLength: 0, totalReports: sorted.length,
  };
  if (!sorted.length) return info;

  let run = 0; // дни с отчётом подряд с последнего пропуска — для заморозок
  let broken = false;
  for (let d = sorted[0]; d <= today; d = addDays(d, 1)) {
    if (dates.has(d)) {
      if (broken) { info.comebackDates.push(d); broken = false; }
      info.current++;
      run++;
      if (run % FREEZE_EVERY === 0 && info.freezes < FREEZE_MAX) { info.freezes++; info.freezesEarned++; }
      info.best = Math.max(info.best, info.current);
      continue;
    }
    if (d === today) break; // вечер ещё не кончился
    if (d === yesterday && inBackfillWindow) { info.backfillDate = d; continue; }
    run = 0;
    if (info.freezes > 0) { info.freezes--; info.frozenDates.push(d); continue; }
    if (info.current > 0) { info.lastBrokenLength = info.current; info.lastBreak = d; broken = true; }
    info.current = 0;
  }
  info.nextFreezeIn = info.freezes >= FREEZE_MAX ? null : FREEZE_EVERY - (run % FREEZE_EVERY);
  return info;
}
