import { addDays, monthDates, weekDates, weekStart } from './dates.ts';
import { computeStreak } from './streak.ts';
import type { AppState, LocalNow, Report, WeekStats } from './types.ts';

/** Отчёты недели по порядку дней. */
export function weekReports(state: AppState, start: string): Report[] {
  return weekDates(start).map(d => state.reports[d]).filter((r): r is Report => !!r);
}

/** Цифры недели считает код, не нейросеть. */
export function weekStats(state: AppState, start: string, now: LocalNow): WeekStats {
  const reports = weekReports(state, start);
  const scored = reports.filter(r => r.score !== null);
  const avg = scored.length ? Math.round((scored.reduce((n, r) => n + (r.score as number), 0) / scored.length) * 10) / 10 : null;
  let best: Report | null = null;
  for (const r of scored) if (!best || (r.score as number) >= (best.score as number)) best = r;
  // Серия на конец недели: считаем так, будто сейчас вечер воскресенья (или сегодня, если неделя идёт).
  const end = addDays(start, 6);
  const at: LocalNow = end < now.date ? { date: end, minutes: 23 * 60 + 59 } : now;
  const streak = computeStreak(Object.keys(state.reports).filter(d => d <= end), at);
  return { reports: reports.length, avgScore: avg, bestDay: best?.date ?? null, wins: reports.reduce((n, r) => n + r.wins.length, 0), streak: streak.current };
}

export type WeekOffer = { weekStart: string; reason: 'sunday' | 'last-week' };

/**
 * Когда собрать итог недели сам:
 * - в воскресенье, как только сохранён отчёт за воскресенье;
 * - с понедельника по среду за прошлую неделю, если в ней были отчёты, а итога нет.
 */
export function weekToBuild(state: AppState, today: string): WeekOffer | null {
  const start = weekStart(today);
  const isSunday = addDays(start, 6) === today;
  if (isSunday && state.reports[today] && !state.weeks[start]) return { weekStart: start, reason: 'sunday' };
  const prev = addDays(start, -7);
  const dow = (new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7; // 0 — понедельник
  if (dow <= 2 && !state.weeks[prev] && weekReports(state, prev).length > 0) return { weekStart: prev, reason: 'last-week' };
  return null;
}

/** Итог устарел: отчёты недели поменялись после сборки. */
export function weekIsStale(state: AppState, start: string): boolean {
  const w = state.weeks[start];
  if (!w) return false;
  const reports = weekReports(state, start);
  if (reports.map(r => r.date).join() !== w.reportDates.join()) return true;
  return reports.some(r => r.updatedAt > w.createdAt);
}

export type MonthDay = { date: string; score: number | null; hasReport: boolean; wins: number; frozen: boolean };

/** Клетки календаря месяца: есть ли отчёт, оценка (для цвета), победы, день спасён заморозкой. */
export function monthGrid(state: AppState, month: string, frozenDates: string[]): MonthDay[] {
  const frozen = new Set(frozenDates);
  return monthDates(month).map(date => {
    const r = state.reports[date];
    return { date, score: r?.score ?? null, hasReport: !!r, wins: r?.wins.length ?? 0, frozen: frozen.has(date) };
  });
}

/** Цвет оценки в календаре: 5 ступеней по 1–10 (0 — отчёт без оценки). */
export function scoreLevel(score: number | null): 0 | 1 | 2 | 3 | 4 | 5 {
  if (score === null) return 0;
  return Math.min(5, Math.max(1, Math.ceil(score / 2))) as 1 | 2 | 3 | 4 | 5;
}

/** Все победы лентой, новые сверху. */
export function allWins(state: AppState): { date: string; text: string }[] {
  return Object.values(state.reports)
    .sort((a, b) => b.date.localeCompare(a.date))
    .flatMap(r => r.wins.map(text => ({ date: r.date, text })));
}
