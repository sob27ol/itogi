// Промпты, схемы и разбор ответов нейросети. Подобраны на стенде из выдуманных вечеров (Qwen3.5 4B).
import type { DayDraft, Report } from './types.ts';
import { wordCount } from './rewards.ts';

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };
/** temperature 0: на стенде с 0.2 модель исказила факт в длинном рассказе, с 0 — 4 из 4 новых вечеров верно. */
export type ModelRequest = { messages: ChatMessage[]; schema: object; maxTokens: number; temperature: number };

/** Записи короче этого не идут в нейросеть: их достаточно аккуратно оформить кодом. */
export const MIN_WORDS_FOR_MODEL = 15;
export const MAX_WINS = 3;

export const daySchema = {
  type: 'object', additionalProperties: false, required: ['headline', 'done', 'tomorrow', 'wins'],
  properties: {
    headline: { type: 'string', minLength: 1, maxLength: 160 },
    done: { type: 'array', minItems: 1, maxItems: 12, items: { type: 'string', minLength: 1, maxLength: 220 } },
    tomorrow: { type: 'array', maxItems: 5, items: { type: 'string', minLength: 1, maxLength: 160 } },
    wins: { type: 'array', maxItems: 3, items: { type: 'string', minLength: 1, maxLength: 120 } },
  },
};

export const DAY_SYSTEM = `Ты превращаешь надиктованный вечерний рассказ человека о его дне в короткий аккуратный отчёт. Возвращаешь только JSON.
Правила:
- Пиши от первого лица, прошедшим временем, простыми словами самого рассказчика. Ничего не добавляй от себя, не хвали, не оценивай, не додумывай.
- Убери слова-паразиты («короче», «ну», «эээ», «так», «значит»), повторы и оговорки.
- Имена людей пиши точно как сказано: «Женя» остаётся «Женя», не «Евгений». Названия сайтов и программ не меняй.
- Чужие слова и реакции передавай как сказано («она сказала, что всё понятно»), не усиливай и не пересказывай по-своему.
- Не заменяй его слова своими: кто и что — как у него («ребята по игре» не превращай в «игроков»).
- Числа пиши цифрами: «двести десять тысяч» → «210 тысяч», «тридцать пять» → «35».
- headline: одна короткая фраза — главное за день, только из сказанного. Если он сказал, как себя чувствует («устал», «кайфовый день»), можно добавить это в конце.
- done: что он сделал, по порядку рассказа. Один пункт — одно дело, одной фразой. Цифры, имена и детали сохраняй. Мелочи одного дела объединяй в один пункт. Без рубрик и заголовков.
- tomorrow: только то, что он прямо собирается сделать завтра или дальше. Если не сказал — пустой список. Планы на завтра не повторяй в done («накидал планы на завтра» не пиши).
- wins: до трёх пунктов, только настоящие достижения из done: закончил, получилось, договорился, вырос результат, рекорд, впервые. Обычную рутину и начатое, но не законченное («написал половину») победой не считай. Если побед нет — пустой список.`;

export const DAY_EXAMPLES: [string, DayDraft][] = [
  ['ну короче сегодня с утра сидел с отчётом по продажам, эээ, свёл наконец за ноябрь, вышло двести сорок тысяч. Потом с Женей обсуждали новый сайт, договорились что он сделает первую версию к пятнице. Вечером ничего, отдыхал. Завтра надо съездить в банк', {
    headline: 'Свёл продажи за ноябрь, 240 тысяч, и договорился с Женей о первой версии сайта',
    done: ['Свёл отчёт по продажам за ноябрь: вышло 240 тысяч', 'Обсудил с Женей новый сайт: он сделает первую версию к пятнице', 'Вечером отдыхал'],
    tomorrow: ['Съездить в банк'],
    wins: ['Свёл отчёт по продажам за ноябрь', 'Договорился с Женей о первой версии сайта к пятнице'],
  }],
];

export const weekSchema = {
  type: 'object', additionalProperties: false, required: ['headline', 'highlights', 'wins'],
  properties: {
    headline: { type: 'string', minLength: 1, maxLength: 200 },
    highlights: { type: 'array', minItems: 1, maxItems: 8, items: { type: 'string', minLength: 1, maxLength: 220 } },
    wins: { type: 'array', maxItems: 5, items: { type: 'string', minLength: 1, maxLength: 140 } },
  },
};

export const WEEK_SYSTEM = `Ты собираешь итог недели человека из его ежедневных отчётов. Возвращаешь только JSON.
Правила:
- Пиши от первого лица, прошедшим временем, простыми словами. Используй только то, что есть в отчётах; ничего не додумывай и не хвали.
- headline: одна фраза — чем была эта неделя.
- highlights: главное, что сделано за неделю, 4–8 пунктов. Один пункт — одно дело или одна тема; разные дела в один пункт не склеивай. Дело, которое шло несколько дней, — один пункт («Написал и отправил план для Макса»). Отдых и личное — одним последним пунктом. Цифры и имена сохраняй. Без точки в конце пункта.
- wins: до пяти самых сильных побед недели из отчётов, коротко, без точки в конце.`;

type WeekInputReport = Pick<Report, 'date' | 'headline' | 'done' | 'wins' | 'score'>;

export function weekInput(reports: WeekInputReport[]): string {
  return reports.map(r => [
    r.score !== null ? `${r.date}, оценка дня ${r.score}/10` : r.date,
    `Главное: ${r.headline}`,
    ...r.done.map(x => `- ${x}`),
    r.wins.length ? `Победы: ${r.wins.join('; ')}` : '',
  ].filter(Boolean).join('\n')).join('\n\n');
}

// Слова, которые распознавание речи пишет по-русски. Применяется к расшифровке до нейросети и к коротким записям.
export const GLOSSARY: [RegExp, string][] = [[/айфон[а-яё]*/giu, 'iPhone']];
export const applyGlossary = (text: string) => GLOSSARY.reduce((t, [re, to]) => t.replace(re, to), text);

/** Подсказка распознаванию речи iPhone (contextualStrings). Свои слова человек добавляет в настройках. */
export const SPEECH_CONTEXT = ['iPhone'];
export const MAX_WORDS = 40;

/** «Свои слова» из настроек: имена и названия через запятую или с новой строки, без повторов. */
export function cleanWords(value: unknown): string[] {
  const parts = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[,;\n]/u) : [];
  const seen = new Set<string>();
  return parts.filter((x): x is string => typeof x === 'string').map(x => x.replace(/\s+/g, ' ').trim().slice(0, 40))
    .filter(x => { const k = x.toLocaleLowerCase('ru'); if (!x || seen.has(k)) return false; seen.add(k); return true; }).slice(0, MAX_WORDS);
}

export const needsModel = (text: string) => wordCount(text) >= MIN_WORDS_FOR_MODEL;

export function buildDayRequest(text: string, words: string[] = []): ModelRequest {
  const own = cleanWords(words);
  const system = own.length ? `${DAY_SYSTEM}\n- Эти имена и названия пиши именно так: ${own.join(', ')}.` : DAY_SYSTEM;
  const messages: ChatMessage[] = [{ role: 'system', content: system }];
  for (const [u, a] of DAY_EXAMPLES) messages.push({ role: 'user', content: u }, { role: 'assistant', content: JSON.stringify(a) });
  messages.push({ role: 'user', content: applyGlossary(text) });
  return { messages, schema: daySchema, maxTokens: 700, temperature: 0 };
}

export function buildWeekRequest(reports: WeekInputReport[]): ModelRequest {
  return { messages: [{ role: 'system', content: WEEK_SYSTEM }, { role: 'user', content: weekInput(reports) }], schema: weekSchema, maxTokens: 700, temperature: 0 };
}

const FILLERS = /(^|[\s,.!?])(?:ну|короче|эээ+|эм+|типа|как бы|значит|в общем|так вот)(?=[\s,.!?]|$)/giu;

/** Пункт отчёта: без лишних пробелов и точки в конце, с заглавной буквы. */
export function tidyItem(s: string): string {
  const t = s.replace(/\s+/g, ' ').trim().replace(/[.;,]+$/u, '').trim();
  return t ? t[0].toLocaleUpperCase('ru') + t.slice(1) : '';
}

/** Короткая запись или запасной разбор без нейросети: убираем паразитов, ставим заглавную букву. */
export function plainDraft(text: string): DayDraft {
  const cleaned = applyGlossary(text).replace(FILLERS, '$1').replace(/\s+([,.!?])/g, '$1').replace(/^[\s,.]+/u, '').replace(/,\s*,/g, ',').replace(/\s+/g, ' ').trim();
  const item = tidyItem(cleaned || text);
  return { headline: item, done: item ? [item] : [], tomorrow: [], wins: [] };
}

const key = (s: string) => s.toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const cleanList = (v: unknown, max: number): string[] => {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  return v.filter((x): x is string => typeof x === 'string').map(tidyItem)
    .filter(x => { const k = key(x); if (!k || seen.has(k)) return false; seen.add(k); return true; }).slice(0, max);
};

/** Разбор ответа нейросети. null — ответ негодный, тогда используется plainDraft. */
export function parseDayReply(raw: string): DayDraft | null {
  let data: Record<string, unknown>;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!data || typeof data !== 'object') return null;
  const done = cleanList(data.done, 12);
  const headline = typeof data.headline === 'string' ? tidyItem(data.headline) : '';
  if (!done.length || !headline) return null;
  const tomorrow = cleanList(data.tomorrow, 5);
  // Модель иногда оставляет в сделанном «накидал планы на завтра», хотя сами планы уже в tomorrow.
  const doneClean = tomorrow.length ? done.filter(x => !/на\s+завтра/iu.test(x)) : done;
  return { headline, done: doneClean.length ? doneClean : done, tomorrow, wins: cleanList(data.wins, MAX_WINS) };
}

export type WeekDraft = { headline: string; highlights: string[]; wins: string[] };

export function parseWeekReply(raw: string): WeekDraft | null {
  let data: Record<string, unknown>;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!data || typeof data !== 'object') return null;
  const highlights = cleanList(data.highlights, 8);
  const headline = typeof data.headline === 'string' ? tidyItem(data.headline) : '';
  if (!highlights.length || !headline) return null;
  return { headline, highlights, wins: cleanList(data.wins, 5) };
}

/** Итог недели без нейросети: главное каждого дня и подтверждённые победы. */
export function plainWeek(reports: WeekInputReport[]): WeekDraft {
  const highlights = reports.map(r => r.headline).filter(Boolean).slice(0, 8);
  const wins = [...new Set(reports.flatMap(r => r.wins))].slice(0, 5);
  return { headline: `${reports.length} ${reports.length === 1 ? 'отчёт' : reports.length < 5 ? 'отчёта' : 'отчётов'} за неделю`, highlights, wins };
}

/** Вопросы на экране записи, если не знаешь, с чего начать. */
export const QUESTIONS = [
  'С чем сегодня возился дольше всего?',
  'Что сегодня получилось?',
  'Что было неожиданно?',
  'С кем сегодня говорил и о чём договорились?',
  'Что сдвинулось с места?',
  'Чем можешь гордиться сегодня?',
  'Что бесило и как разрулил?',
  'Какие цифры сегодня порадовали?',
  'Что сделал для себя?',
  'Что оставил на завтра?',
];
