// Чистые функции над AppState. Хранение (AsyncStorage) — в src/native/storage.ts.
import { cleanWords, MAX_WINS, needsModel, plainDraft, tidyItem } from './prompts.ts';
import { cleanPetName, DEFAULT_PET_NAME, PET_STAGE_ORDER, petGrowth, reportSparks } from './rewards.ts';
import { computeStreak } from './streak.ts';
import type { StreakInfo } from './streak.ts';
import type { AppState, DayDraft, Entry, LocalNow, PetStage, QuickEntry, Report, Settings, WeekSummary } from './types.ts';

export const STORAGE_KEY = 'itogi.state.v1';
export const QUICK_QUEUE_KEY = 'itogi.quick-queue.v1';

export const DEFAULT_SETTINGS: Settings = {
  reminders: true, reminderTime: '20:00', morningNudge: true, sound: true, haptics: true, petName: DEFAULT_PET_NAME,
  words: [],
};

export function emptyState(): AppState {
  return {
    version: 1, reports: {}, weeks: {}, settings: { ...DEFAULT_SETTINGS },
    seen: { petStage: 'egg', freezeNotice: null, freezesEarned: 0, bestStreak: 0 },
  };
}

export const streakOf = (state: AppState, now: LocalNow): StreakInfo => computeStreak(Object.keys(state.reports), now);

/**
 * Новая запись за день. Если отчёт за этот день уже есть («Добавить к сегодня»), новые пункты дописываются
 * в конец, а правки, которые пользователь уже сделал в строках, сохраняются.
 */
export function addEntry(state: AppState, date: string, draft: DayDraft, entry: Entry, structured: Report['structured']): AppState {
  const old = state.reports[date];
  const at = entry.at;
  if (!old) {
    const report: Report = {
      date, headline: draft.headline, done: draft.done, tomorrow: draft.tomorrow, suggestedWins: draft.wins.slice(0, MAX_WINS),
      wins: [], score: null, entries: [entry], structured, createdAt: at, updatedAt: at,
    };
    return { ...state, reports: { ...state.reports, [date]: report } };
  }
  const known = new Set([...old.wins, ...old.suggestedWins].map(norm));
  const merged: Report = {
    ...old,
    // Главное заменяется, только если прежнее было короткой записью без нейросети, а новое — полноценный отчёт.
    headline: old.structured === 'plain' && structured === 'model' ? draft.headline : old.headline,
    done: uniq([...old.done, ...draft.done]),
    tomorrow: uniq([...old.tomorrow, ...draft.tomorrow]),
    suggestedWins: [...old.suggestedWins, ...draft.wins.filter(w => !known.has(norm(w)))].slice(0, 6),
    entries: [...old.entries, entry],
    structured: old.structured === 'model' || structured === 'model' ? 'model' : 'plain',
    updatedAt: at,
  };
  return { ...state, reports: { ...state.reports, [date]: merged } };
}

export type ReportPatch = Partial<Pick<Report, 'headline' | 'done' | 'tomorrow' | 'score'>>;

export function pendingServerText(report: Report): string {
  return report.entries.filter(e => e.needsServer).slice().sort((a, b) => a.at.localeCompare(b.at))
    .map(e => e.text).join(' ');
}

export function reparseEntries(state: AppState, date: string, draft: DayDraft, at: string): AppState {
  const old = state.reports[date];
  const pending = old?.entries.filter(e => e.needsServer) ?? [];
  if (!old || !pending.length) return state;
  const plain = pending.map(e => plainDraft(e.text));
  const fallback = new Set(plain.map(p => norm(p.done[0] ?? '')));
  const known = new Set([...old.wins, ...old.suggestedWins].map(norm));
  const report: Report = {
    ...old,
    headline: plain.some(p => norm(p.headline) === norm(old.headline)) ? draft.headline : old.headline,
    done: uniq([...old.done.filter(x => !fallback.has(norm(x))), ...draft.done]),
    tomorrow: uniq([...old.tomorrow, ...draft.tomorrow]),
    suggestedWins: uniq([...old.suggestedWins, ...draft.wins.filter(w => !known.has(norm(w)))]).slice(0, 6),
    entries: old.entries.map(e => { const { needsServer, ...rest } = e; return rest; }),
    structured: 'model', updatedAt: at,
  };
  return { ...state, reports: { ...state.reports, [date]: report } };
}

export function updateReport(state: AppState, date: string, patch: ReportPatch, at: string): AppState {
  const old = state.reports[date];
  if (!old) return state;
  const next: Report = { ...old, ...patch, updatedAt: at };
  if (patch.headline !== undefined) next.headline = tidyItem(patch.headline) || old.headline;
  if (patch.done) next.done = patch.done.map(tidyItem).filter(Boolean);
  if (patch.tomorrow) next.tomorrow = patch.tomorrow.map(tidyItem).filter(Boolean);
  if (patch.score !== undefined && patch.score !== null) next.score = Math.min(10, Math.max(1, Math.round(patch.score)));
  return { ...state, reports: { ...state.reports, [date]: next } };
}

/** Подтвердить предложенную победу или добавить свою. Не больше MAX_WINS; false в ok — места нет. */
export function addWin(state: AppState, date: string, text: string, at: string): { state: AppState; ok: boolean } {
  const old = state.reports[date];
  const t = tidyItem(text);
  if (!old || !t) return { state, ok: false };
  if (old.wins.some(w => norm(w) === norm(t))) return { state, ok: true };
  if (old.wins.length >= MAX_WINS) return { state, ok: false };
  const next: Report = { ...old, wins: [...old.wins, t], suggestedWins: old.suggestedWins.filter(w => norm(w) !== norm(t)), updatedAt: at };
  return { state: { ...state, reports: { ...state.reports, [date]: next } }, ok: true };
}

/** Убрать победу; если она была предложена нейросетью, она возвращается в предложения. */
export function removeWin(state: AppState, date: string, text: string, at: string): AppState {
  const old = state.reports[date];
  if (!old) return state;
  const next: Report = { ...old, wins: old.wins.filter(w => w !== text), suggestedWins: uniq([text, ...old.suggestedWins]), updatedAt: at };
  return { ...state, reports: { ...state.reports, [date]: next } };
}

export function dismissSuggestion(state: AppState, date: string, text: string, at: string): AppState {
  const old = state.reports[date];
  if (!old) return state;
  return { ...state, reports: { ...state.reports, [date]: { ...old, suggestedWins: old.suggestedWins.filter(w => w !== text),
    updatedAt: at } } };
}

export function deleteReport(state: AppState, date: string): AppState {
  if (!state.reports[date]) return state;
  const reports = { ...state.reports };
  delete reports[date];
  return { ...state, reports };
}

export function saveWeek(state: AppState, week: WeekSummary): AppState {
  return { ...state, weeks: { ...state.weeks, [week.weekStart]: week } };
}

export function updateSettings(state: AppState, patch: Partial<Settings>): AppState {
  const settings = { ...state.settings, ...patch };
  if (patch.petName !== undefined) settings.petName = cleanPetName(patch.petName);
  if (patch.words !== undefined) settings.words = cleanWords(patch.words);
  return { ...state, settings };
}

/** Ответы одной фразой из уведомлений: дописываются как короткие записи своих дней. */
export function drainQuick(state: AppState, queue: QuickEntry[], toDraft: (text: string) => DayDraft): AppState {
  let s = state;
  for (const q of queue) {
    if (!q.text.trim()) continue;
    s = addEntry(s, q.date, toDraft(q.text), { at: q.at, text: q.text.trim(), source: 'notification',
      ...(needsModel(q.text) ? { needsServer: true as const } : {}) }, 'plain');
  }
  return s;
}

// ---------- Что праздновать после сохранения ----------

export type Celebration =
  | { kind: 'hatch' }
  | { kind: 'grow'; stage: PetStage; name: string }
  | { kind: 'record'; best: number }
  | { kind: 'freeze-earned'; freezes: number }
  | { kind: 'freeze-used'; date: string }
  | { kind: 'comeback'; was: number };

export type DayCard = {
  date: string;
  streak: number;
  sparks: ReturnType<typeof reportSparks>;
  celebrations: Celebration[];
  /** Состояние с отмеченными «уже показано», сохранять его. */
  state: AppState;
};

/** Карточка дня после сохранения отчёта: искры, серия и праздники, которые ещё не показывали. */
export function dayCard(state: AppState, date: string, now: LocalNow): DayCard {
  const streak = streakOf(state, now);
  const report = state.reports[date];
  const comeback = streak.comebackDates.includes(date);
  const sparks = report ? reportSparks(report, comeback) : { total: 0, parts: [], comeback: false };
  const celebrations: Celebration[] = [];
  const seen = { ...state.seen };
  const growth = petGrowth(streak.totalReports, state.settings.petName);
  if (PET_STAGE_ORDER.indexOf(growth.stage) > PET_STAGE_ORDER.indexOf(seen.petStage)) {
    celebrations.push(seen.petStage === 'egg' ? { kind: 'hatch' } : { kind: 'grow', stage: growth.stage, name: growth.name });
    seen.petStage = growth.stage;
  }
  if (comeback && streak.lastBrokenLength > 0) celebrations.push({ kind: 'comeback', was: streak.lastBrokenLength });
  if (streak.best > seen.bestStreak && streak.best >= 3 && streak.best === streak.current) {
    celebrations.push({ kind: 'record', best: streak.best });
  }
  seen.bestStreak = Math.max(seen.bestStreak, streak.best);
  if (streak.freezesEarned > seen.freezesEarned) { celebrations.push({ kind: 'freeze-earned', freezes: streak.freezes });
    seen.freezesEarned = streak.freezesEarned; }
  return { date, streak: streak.current, sparks, celebrations, state: { ...state, seen } };
}

/** Утреннее сообщение «Заморозка спасла серию», один раз на каждый спасённый день. */
export function freezeNotice(state: AppState, now: LocalNow): { date: string; streak: number; state: AppState } | null {
  const streak = streakOf(state, now);
  const last = streak.frozenDates[streak.frozenDates.length - 1];
  if (!last || last === state.seen.freezeNotice) return null;
  return { date: last, streak: streak.current, state: { ...state, seen: { ...state.seen, freezeNotice: last } } };
}

// ---------- Копия ----------

export function exportData(state: AppState, at: string): string {
  return JSON.stringify({ app: 'itogi', exportedAt: at, ...state }, null, 2);
}

/** Настройки из сохранения или копии: недостающие поля по умолчанию, свои слова всегда списком. */
function reviveSettings(base: Settings, saved: unknown): Settings {
  const input = saved && typeof saved === 'object' ? saved as Record<string, unknown> : {};
  const allowed = Object.fromEntries(Object.keys(base).filter(k => k in input).map(k => [k, input[k]]));
  const merged = { ...base, ...allowed } as Settings;
  return { ...merged, words: cleanWords(merged.words) };
}

/** Восстановление из копии. null — файл не похож на копию «Итогов». */
export function importData(json: string): AppState | null {
  try {
    const d = JSON.parse(json);
    if (d?.app !== 'itogi' || d.version !== 1 || typeof d.reports !== 'object') return null;
    const base = emptyState();
    return { version: 1, reports: d.reports, weeks: d.weeks ?? {}, settings: reviveSettings(base.settings, d.settings),
    seen: { ...base.seen, ...d.seen } };
  } catch {
    return null;
  }
}

/** Старое сохранение с недостающими полями дополняется значениями по умолчанию. */
export function reviveState(raw: string | null): AppState {
  if (!raw) return emptyState();
  try {
    const d = JSON.parse(raw);
    const base = emptyState();
    if (d?.version !== 1) return base;
    return { version: 1, reports: d.reports ?? {}, weeks: d.weeks ?? {}, settings: reviveSettings(base.settings, d.settings),
    seen: { ...base.seen, ...d.seen } };
  } catch {
    return emptyState();
  }
}

const norm = (s: string) => s.toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const uniq = (list: string[]) => {
  const seen = new Set<string>();
  return list.filter(x => { const k = norm(x); if (!k || seen.has(k)) return false; seen.add(k); return true; });
};
