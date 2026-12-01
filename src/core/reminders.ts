import { addDays, parseTime, plural } from './dates.ts';
import { cleanPetName, hash } from './rewards.ts';
import type { StreakInfo } from './streak.ts';
import type { AppState, LocalNow } from './types.ts';

/** iOS держит до 64 местных уведомлений: 15 дней × (3 вечерних + 1 утреннее) = 60. */
export const REMINDER_DAYS = 15;
export const LAST_CALL_MINUTES = 23 * 60;
export const MORNING_MINUTES = 10 * 60;
export const REMINDER_PREFIX = 'itogi:';
/** Категория уведомления с кнопками «Записать голосом» и «Одной фразой». */
export const EVENING_CATEGORY = 'evening';
export const ACTION_RECORD = 'record';
export const ACTION_QUICK = 'quick';

export type ReminderLevel = 1 | 2 | 3 | 'm';
export type PlannedReminder = {
  /** itogi:YYYY-MM-DD:1|2|3|m — устойчивый id: синхронизация по разнице и отмена после отчёта. */
  id: string;
  /** Календарная дата, когда сработает. */
  date: string;
  minutes: number;
  level: ReminderLevel;
  /** День отчёта, о котором напоминание (для утреннего — вчерашний). */
  reportDate: string;
  title: string;
  body: string;
};

export const reminderId = (date: string, level: ReminderLevel) => `${REMINDER_PREFIX}${date}:${level}`;

/** Вечерние напоминания о дне `date`: id, которые надо снять после отчёта за этот день. */
export function reminderIdsFor(reportDate: string): string[] {
  return [reminderId(reportDate, 1), reminderId(reportDate, 2), reminderId(reportDate, 3), reminderId(addDays(reportDate, 1), 'm')];
}

const SOFT = [
  'Как прошёл день? Расскажи в двух словах.',
  '{pet} ждёт твой вечер.',
  'Время итогов. Что сегодня получилось?',
  'Одна фраза про день, и огонёк горит.',
  'Что было главным сегодня?',
  'Вечерний рассказ? Я весь внимание.',
  'Пора сохранить день, пока он свежий.',
  'Расскажи, что сделал. Даже мелочи считаются.',
  'Минутка на итоги?',
  'Сегодняшний день просится в книжку.',
];
const FIRM = [
  'Огонёк ещё не зажжён. Две фразы?',
  '{pet} поглядывает на тебя. Ну что там за день?',
  'Можно коротко: «устал, но сделал…». Это засчитается.',
  'Не обязательно длинно. Скажи одно главное.',
  'День уходит. Сохрани его одной фразой.',
  'Нажми «Одной фразой» прямо здесь, приложение открывать не нужно.',
  'Ещё есть время записать вечер.',
  'Твоя победа дня ждёт, чтобы её записали.',
];
const LAST = [
  'Пока не поздно: одна фраза спасёт серию.',
  'Последний звонок: хватит одной фразы.',
  '{pet} засыпает. Расскажешь коротко?',
  'Огонёк гаснет. Ответь прямо из уведомления.',
  'Одна строчка, и завтра огонёк больше.',
  'Даже «просто устал» считается. Спаси серию.',
];
const MORNING = [
  'Вчера осталось без итогов. До 12:00 можно дописать.',
  'Дописать вчерашний день? До полудня серия цела.',
  '{pet} держит вчерашнюю страницу открытой до 12:00.',
  'Две фразы про вчера, и серия не прервётся.',
];
const TITLES: Record<string, string> = { 1: 'Итоги дня', 2: 'Итоги дня', 3: 'Огонёк гаснет 🔥', m: 'Вчерашний день' };

function pick(list: string[], seed: string) {
  return list[hash(seed) % list.length];
}

const withPet = (text: string, pet: string) => text.replaceAll('{pet}', pet);

/**
 * План напоминаний на REMINDER_DAYS дней вперёд. Только для дней без отчёта.
 * Вечером: время из настроек, через 90 минут и в 23:00 (второе пропускается, если до 23:00 меньше 15 минут).
 * Утром в 10:00: «дописать вчера», если вчерашнего отчёта нет (для будущих дней — пока неизвестно, поэтому ставится;
 * после отчёта планировщик перезапускается и снимает лишнее).
 */
export function planReminders(state: AppState, streak: StreakInfo, now: LocalNow, days = REMINDER_DAYS): PlannedReminder[] {
  const s = state.settings;
  if (!s.reminders) return [];
  const pet = cleanPetName(s.petName);
  const first = parseTime(s.reminderTime);
  const times: { level: 1 | 2 | 3; minutes: number }[] = [];
  if (first < LAST_CALL_MINUTES) times.push({ level: 1, minutes: first });
  if (first + 90 < LAST_CALL_MINUTES - 15) times.push({ level: 2, minutes: first + 90 });
  times.push({ level: 3, minutes: LAST_CALL_MINUTES });

  const out: PlannedReminder[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(now.date, i);
    const isToday = i === 0;
    // Утро: про вчерашний день, только когда уже есть хотя бы один отчёт.
    const yesterday = addDays(date, -1);
    if (s.morningNudge && streak.totalReports > 0 && !state.reports[yesterday] && (!isToday || now.minutes < MORNING_MINUTES)) {
      out.push(make(date, MORNING_MINUTES, 'm', yesterday, withPet(pick(MORNING, date + 'm'), pet)));
    }
    // Вечер: про этот день. До 04:00 «сегодняшний вечер» — это вчерашний календарный день, его напоминания уже прошли.
    if (state.reports[date]) continue;
    for (const t of times) {
      if (isToday && t.minutes <= now.minutes) continue;
      out.push(make(date, t.minutes, t.level, date, withPet(eveningBody(t.level, date, isToday ? streak.current : 0), pet)));
    }
  }
  return out.slice(0, 64);
}

function eveningBody(level: 1 | 2 | 3, date: string, streakNow: number): string {
  const base = pick(level === 1 ? SOFT : level === 2 ? FIRM : LAST, date + level);
  if (streakNow >= 2 && level !== 1) return `Серия ${streakNow} ${plural(streakNow, ['день', 'дня', 'дней'])} 🔥 ${base}`;
  return base;
}

function make(date: string, minutes: number, level: ReminderLevel, reportDate: string, body: string): PlannedReminder {
  return { id: reminderId(date, level), date, minutes, level, reportDate, title: TITLES[String(level)], body };
}

