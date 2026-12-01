import { addDays, DAY_END_MINUTES } from './dates.ts';
import type { StreakInfo } from './streak.ts';
import type { AppState, LocalNow, PetStage, Report } from './types.ts';

// ---------- Искры ----------

export const SPARKS = { report: 10, detailed: 5, detailedWords: 60, win: 3, score: 2, comebackMultiplier: 2 } as const;

export function wordCount(text: string): number {
  return (text.match(/[\p{L}\p{N}]+/gu) || []).length;
}

export function reportWords(r: Report): number {
  return r.entries.reduce((n, e) => n + wordCount(e.text), 0);
}

export type SparksBreakdown = { total: number; parts: { label: string; value: number }[]; comeback: boolean };

/** Искры за один отчёт с разбивкой для карточки дня. */
export function reportSparks(r: Report, comeback: boolean): SparksBreakdown {
  const parts: { label: string; value: number }[] = [{ label: 'Отчёт', value: SPARKS.report }];
  if (reportWords(r) >= SPARKS.detailedWords) parts.push({ label: 'Подробно', value: SPARKS.detailed });
  if (r.wins.length) parts.push({ label: r.wins.length === 1 ? 'Победа' : `Победы ×${r.wins.length}`, value: SPARKS.win * r.wins.length });
  if (r.score !== null) parts.push({ label: 'Оценка дня', value: SPARKS.score });
  let total = parts.reduce((n, p) => n + p.value, 0);
  if (comeback) { parts.push({ label: 'С возвращением ×2', value: total }); total *= SPARKS.comebackMultiplier; }
  return { total, parts, comeback };
}

/** Все искры считаются из отчётов: отдельный счётчик не хранится и не расходится с данными. */
export function totalSparks(state: AppState, streak: StreakInfo): number {
  const comeback = new Set(streak.comebackDates);
  return Object.values(state.reports).reduce((n, r) => n + reportSparks(r, comeback.has(r.date)).total, 0);
}

// ---------- Питомец ----------

/** Имя питомца по умолчанию; меняется в настройках (Settings.petName). */
export const DEFAULT_PET_NAME = 'Космик';
export const PET_NAME_MAX = 16;

export function cleanPetName(name: string | undefined | null): string {
  const t = (name ?? '').replace(/\s+/g, ' ').trim().slice(0, PET_NAME_MAX);
  return t ? t[0].toLocaleUpperCase('ru') + t.slice(1) : DEFAULT_PET_NAME;
}

/** Родительный падеж имени для «до Юного Космика». Простые правила; несклоняемое имя остаётся как есть. */
export function petNameGenitive(name: string): string {
  if (!/[а-яё]$/iu.test(name)) return name;
  if (/[йь]$/iu.test(name)) return name.slice(0, -1) + 'я';
  if (/[гкхжчшщ]а$/iu.test(name)) return name.slice(0, -1) + 'и';
  if (/а$/iu.test(name)) return name.slice(0, -1) + 'ы';
  if (/я$/iu.test(name)) return name.slice(0, -1) + 'и';
  if (/[оеёиуыэю]$/iu.test(name)) return name;
  return name + 'а';
}

export const PET_STAGES: { stage: PetStage; from: number }[] = [
  { stage: 'egg', from: 0 },
  { stage: 'baby', from: 1 },
  { stage: 'teen', from: 7 },
  { stage: 'adult', from: 30 },
  { stage: 'radiant', from: 100 },
];

/** «Звёздное яйцо», «Малыш Космик», «Юный Космик», «Космик», «Радужный Космик». */
export function petStageName(stage: PetStage, name: string): string {
  return { egg: 'Звёздное яйцо', baby: `Малыш ${name}`, teen: `Юный ${name}`, adult: name, radiant: `Радужный ${name}` }[stage];
}

/** То же в родительном падеже: «до Юного Космика». */
export function petStageNameGenitive(stage: PetStage, name: string): string {
  const g = petNameGenitive(name);
  return { egg: 'Звёздного яйца', baby: `Малыша ${g}`, teen: `Юного ${g}`, adult: g, radiant: `Радужного ${g}` }[stage];
}

export type PetGrowth = {
  stage: PetStage;
  name: string;
  /** Следующая стадия: сколько всего отчётов нужно и сколько осталось; nameGenitive — для «до …». */
  next: { stage: PetStage; name: string; nameGenitive: string; at: number; left: number } | null;
  /** Доля пути до следующей стадии 0..1. */
  progress: number;
};

/** Растёт от общего числа отчётов, поэтому пропуск рост не откатывает. */
export function petGrowth(totalReports: number, petName: string = DEFAULT_PET_NAME): PetGrowth {
  const name = cleanPetName(petName);
  let i = 0;
  while (i + 1 < PET_STAGES.length && totalReports >= PET_STAGES[i + 1].from) i++;
  const cur = PET_STAGES[i];
  const nxt = PET_STAGES[i + 1];
  if (!nxt) return { stage: cur.stage, name: petStageName(cur.stage, name), next: null, progress: 1 };
  return {
    stage: cur.stage, name: petStageName(cur.stage, name),
    next: { stage: nxt.stage, name: petStageName(nxt.stage, name), nameGenitive: petStageNameGenitive(nxt.stage, name), at: nxt.from, left: nxt.from - totalReports },
    progress: (totalReports - cur.from) / (nxt.from - cur.from),
  };
}

export const PET_STAGE_ORDER: PetStage[] = PET_STAGES.map(s => s.stage);

export type PetMood = 'happy' | 'calm' | 'waiting' | 'sleepy' | 'missed';

/**
 * happy — сегодня отчёт есть; missed — вчера пропуск (дописать, заморозка или сгорело);
 * sleepy — после 23:00 и до 04:00 без отчёта; waiting — после времени напоминания; иначе calm.
 */
export function petMood(now: LocalNow, streak: StreakInfo, reminderMinutes: number): PetMood {
  if (streak.todayDone) return 'happy';
  if (now.minutes >= 23 * 60 || now.minutes < DAY_END_MINUTES) return 'sleepy';
  const yesterday = addDays(streak.today, -1);
  if (streak.totalReports > 0 && (streak.backfillDate === yesterday || streak.frozenDates.includes(yesterday) || streak.lastBreak === yesterday)) return 'missed';
  if (now.minutes >= reminderMinutes) return 'waiting';
  return 'calm';
}

const PET_LINES: Record<PetMood, string[]> = {
  happy: ['День записан. Я горжусь тобой!', 'Ура, огонёк горит!', 'Записал в свою звёздную книжку.', 'Вот это вечер. Спасибо, что рассказал.'],
  calm: ['Я тут, жду вечера.', 'Как идёт день?', 'Копи победы, вечером расскажешь.', 'Отдыхаю на облачке.'],
  waiting: ['Ну что, как прошёл день?', 'Я жду твой рассказ!', 'Две фразы, и огонёк горит.', 'Расскажешь? Я весь внимание.'],
  sleepy: ['Зеваю… но рассказ послушаю.', 'Ещё успеем до 04:00. Одна фраза?', 'Глаза слипаются. Расскажи коротко?'],
  missed: ['Я скучал! Рад, что ты здесь.', 'Ничего страшного, начнём с сегодня.', 'Вчера было тихо. Расскажешь про сегодня?'],
};

export function petLine(mood: PetMood, seed: string): string {
  const lines = PET_LINES[mood];
  return lines[hash(seed + mood) % lines.length];
}

/** Простой устойчивый хеш строки для чередования текстов. */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
