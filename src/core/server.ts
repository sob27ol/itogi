import { applyGlossary, cleanWords, DAY_EXAMPLES, DAY_SYSTEM, daySchema, MAX_WINS, tidyItem,
  WEEK_SYSTEM, weekInput, weekSchema } from './prompts.ts';
import type { DayDraft, Report } from './types.ts';

export type ServerLink = { baseUrl: string; key: string };
export type ServerRequest = { system: string; examples: { user: string; assistant: string }[]; text: string; schema: object };
export const SERVER_TEXT_LIMIT = 3800;

export function parseLink(text: string, testBase?: string): ServerLink {
  const cleaned = text.replace(/\s/g, '')
    .replace(/^https:\/\/script\.google\.com\//i, 'https://script.google.com/')
    .replace(/^https:\/\/script\.google\.com\/(?:macros\/u\/\d+|a\/macros\/[A-Za-z0-9.-]+)\/s\//,
      'https://script.google.com/macros/s/')
    .replace(/^(https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec)\/(?=[?#]|$)/, '$1');
  const match = /^(https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec)(?:\?([^#]*))?(?:#.*)?$/.exec(cleaned);
  let baseUrl = match?.[1];
  let query = match?.[2] ?? '';
  if (!match && testBase && cleaned.startsWith(`${testBase}?`)) {
    baseUrl = testBase;
    query = cleaned.slice(testBase.length + 1).split('#')[0];
  }
  if (!baseUrl) throw new Error('Это не ссылка на сервер „Мои задачи“');
  for (const param of query.split('&')) {
    const [name, ...value] = param.split('=');
    try {
      if (decodeURIComponent(name) !== 'k') continue;
      const key = decodeURIComponent(value.join('=').replace(/\+/g, ' '));
      if (key.trim()) return { baseUrl, key };
    } catch { /* Содержимое ссылки не выводим. */ }
    break;
  }
  throw new Error('В ссылке нет ключа k');
}

export function safeMessage(value: unknown, key: string, fallback: string): string {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  const decoded = value.replace(/\+/g, ' ').replace(/(?:%[0-9a-f]{2})+/gi, block => {
    try { return decodeURIComponent(block); } catch { return block; }
  });
  const jsonKey = JSON.stringify(key).slice(1, -1);
  return key && (value.includes(key) || value.includes(jsonKey) || decoded.includes(key)) ? fallback : value;
}

export function toClaudeSchema<T>(schema: T): T {
  if (Array.isArray(schema)) return schema.map(toClaudeSchema) as T;
  if (!schema || typeof schema !== 'object') return schema;
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(schema)) {
    if (!['minLength', 'maxLength', 'minItems', 'maxItems'].includes(k)) result[k] = toClaudeSchema(v);
  }
  if (result.type === 'object') result.additionalProperties = false;
  return result as T;
}

export function splitForServer(text: string, limit = SERVER_TEXT_LIMIT): string[] {
  if (limit < 1) throw new Error('Неверный размер части');
  const source = text.trim();
  if (!source) return [];
  if (source.length <= limit) return [source];
  const parts: string[] = [];
  let rest = source;
  while (rest.length > limit) {
    const window = rest.slice(0, limit + 1);
    let end = -1;
    for (const m of window.matchAll(/[.!?…](?=\s|$)|\n/g)) {
      const n = m.index! + 1;
      if (n <= limit) end = n;
    }
    if (end < 1) {
      const space = window.slice(0, limit + 1).search(/\s+\S*$/u);
      end = space > 0 ? space : limit;
    }
    parts.push(rest.slice(0, end).trim());
    rest = rest.slice(end).trimStart();
  }
  if (rest.trim()) parts.push(rest.trim());
  return parts.filter(Boolean);
}

export function daySystem(words: string[] = []): string {
  const own = cleanWords(words);
  return own.length ? `${DAY_SYSTEM}\n- Эти имена и названия пиши именно так: ${own.join(', ')}.` : DAY_SYSTEM;
}

export function buildServerDayRequest(text: string, words: string[] = []): ServerRequest {
  return { system: daySystem(words), examples: DAY_EXAMPLES.map(([user, a]) => ({ user, assistant: JSON.stringify(a) })),
    text: applyGlossary(text), schema: toClaudeSchema(daySchema) };
}

const norm = (s: string) => s.toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function unique(items: string[]): string[] {
  const seen = new Set<string>();
  return items.map(tidyItem).filter(item => { const k = norm(item); if (!k || seen.has(k)) return false; seen.add(k); return true; });
}
export function mergeDrafts(drafts: DayDraft[]): DayDraft {
  if (!drafts.length) throw new Error('Нет разобранных записей');
  return { headline: drafts[0].headline, done: unique(drafts.flatMap(d => d.done)),
    tomorrow: unique(drafts.flatMap(d => d.tomorrow)), wins: unique(drafts.flatMap(d => d.wins)).slice(0, MAX_WINS) };
}

export function buildServerWeekRequest(reports: Pick<Report, 'date' | 'headline' | 'done' | 'wins' | 'score'>[]): ServerRequest {
  let text = weekInput(reports);
  if (text.length > SERVER_TEXT_LIMIT) {
    const days = reports.map(r => [r.date, `Главное: ${r.headline}`, r.wins.length ? `Победы: ${r.wins.join('; ')}` : '']
      .filter(Boolean).join('\n'));
    const selected: string[] = [];
    for (const day of days) {
      if ([...selected, day].join('\n\n').length > SERVER_TEXT_LIMIT) break;
      selected.push(day);
    }
    text = selected.join('\n\n');
    if (!text && days.length) text = days[0].slice(0, SERVER_TEXT_LIMIT);
  }
  return { system: WEEK_SYSTEM, examples: [], text, schema: toClaudeSchema(weekSchema) };
}
