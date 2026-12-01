/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays, addEntry, addWin, applyGlossary, computeStreak, dayCard, emptyState, exportData, freezeNotice, importData,
  logicalToday, MAX_WINS, parseDayReply, petGrowth, petMood, plainDraft, planReminders, reminderIdsFor, removeWin,
  reportSparks, reviveState, scoreLevel, updateReport, weekStats, weekToBuild, buildDayRequest, needsModel, defaultModel,
  cleanPetName, petNameGenitive, updateSettings, cleanWords, DAY_SYSTEM,
} from '../src/core/index.ts';
import type { AppState, DayDraft, LocalNow, Report } from '../src/core/index.ts';

const AT = '2026-12-01T20:00:00.000Z';
const evening = (date: string): LocalNow => ({ date, minutes: 21 * 60 });
const range = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i));
const draft = (headline: string, extra: Partial<DayDraft> = {}): DayDraft => ({ headline, done: [headline], tomorrow: [], wins: [], ...extra });

function withReports(dates: string[], patch: Partial<Report> = {}): AppState {
  let s = emptyState();
  for (const d of dates) s = addEntry(s, d, draft('Работал'), { at: AT, text: 'работал', source: 'text' }, 'plain');
  if (Object.keys(patch).length) for (const d of dates) s.reports[d] = { ...s.reports[d], ...patch };
  return s;
}

test('вечер длится до 04:00', () => {
  assert.equal(logicalToday({ date: '2026-12-02', minutes: 90 }), '2026-12-01');
  assert.equal(logicalToday({ date: '2026-12-02', minutes: 4 * 60 }), '2026-12-02');
});

test('серия: сегодня без отчёта ещё не прерывает', () => {
  const s = computeStreak(range('2026-11-26', 5), evening('2026-12-01'));
  assert.equal(s.current, 5);
  assert.equal(s.todayDone, false);
  const done = computeStreak(range('2026-11-26', 6), evening('2026-12-01'));
  assert.equal(done.current, 6);
  assert.equal(done.todayDone, true);
});

test('серия: пропуск без заморозки обнуляет, рекорд и возвращение запоминаются', () => {
  const dates = [...range('2026-11-20', 4), '2026-11-26'];
  const s = computeStreak(dates, evening('2026-11-26'));
  assert.equal(s.current, 1);
  assert.equal(s.best, 4);
  assert.equal(s.lastBreak, '2026-11-24');
  assert.equal(s.lastBrokenLength, 4);
  assert.deepEqual(s.comebackDates, ['2026-11-26']);
});

test('серия: 7 дней подряд дают заморозку, она спасает пропуск', () => {
  const dates = [...range('2026-11-01', 7), ...range('2026-11-09', 3)];
  const s = computeStreak(dates, evening('2026-11-11'));
  assert.deepEqual(s.frozenDates, ['2026-11-08']);
  assert.equal(s.current, 10);
  assert.equal(s.freezes, 0);
  assert.equal(s.freezesEarned, 1);
  assert.equal(s.comebackDates.length, 0);
});

test('серия: заморозок не больше двух', () => {
  const s = computeStreak(range('2026-11-01', 21), evening('2026-11-21'));
  assert.equal(s.freezes, 2);
  assert.equal(s.freezesEarned, 2);
  assert.equal(s.nextFreezeIn, null);
  const s2 = computeStreak(range('2026-11-01', 9), evening('2026-11-10'));
  assert.equal(s2.nextFreezeIn, 5);
});

test('серия: вчера можно дописать до 12:00', () => {
  const dates = range('2026-11-25', 5); // до 29-го, 30-го нет
  const morning = computeStreak(dates, { date: '2026-12-01', minutes: 10 * 60 });
  assert.equal(morning.backfillDate, '2026-11-30');
  assert.equal(morning.current, 5);
  const noon = computeStreak(dates, { date: '2026-12-01', minutes: 12 * 60 });
  assert.equal(noon.backfillDate, null);
  assert.equal(noon.current, 0);
  assert.equal(noon.lastBreak, '2026-11-30');
  const filled = computeStreak([...dates, '2026-11-30'], { date: '2026-12-01', minutes: 11 * 60 });
  assert.equal(filled.current, 6);
});

test('искры: подробный отчёт, победы, оценка и двойные за возвращение', () => {
  let s = withReports(['2026-12-01']);
  const long = Array.from({ length: 60 }, () => 'слово').join(' ');
  s.reports['2026-12-01'] = { ...s.reports['2026-12-01'], entries: [{ at: AT, text: long, source: 'voice' }], wins: ['А', 'Б'], score: 8 };
  assert.equal(reportSparks(s.reports['2026-12-01'], false).total, 10 + 5 + 6 + 2);
  assert.equal(reportSparks(s.reports['2026-12-01'], true).total, 46);
});

test('питомец растёт от числа отчётов', () => {
  assert.equal(petGrowth(0).stage, 'egg');
  assert.equal(petGrowth(1).stage, 'baby');
  assert.equal(petGrowth(6).next?.left, 1);
  assert.equal(petGrowth(7).stage, 'teen');
  assert.equal(petGrowth(30).stage, 'adult');
  assert.equal(petGrowth(100).stage, 'radiant');
  assert.equal(petGrowth(100).next, null);
  assert.ok(Math.abs(petGrowth(18).progress - 11 / 23) < 1e-9);
});

test('настроение питомца', () => {
  const dates = range('2026-11-25', 5);
  const s = computeStreak(dates, { date: '2026-11-30', minutes: 15 * 60 });
  assert.equal(petMood({ date: '2026-11-30', minutes: 15 * 60 }, s, 20 * 60), 'calm');
  assert.equal(petMood({ date: '2026-11-30', minutes: 20 * 60 + 5 }, s, 20 * 60), 'waiting');
  assert.equal(petMood({ date: '2026-11-30', minutes: 23 * 60 + 10 }, s, 20 * 60), 'sleepy');
  const m = computeStreak(dates, { date: '2026-12-01', minutes: 9 * 60 });
  assert.equal(petMood({ date: '2026-12-01', minutes: 9 * 60 }, m, 20 * 60), 'missed');
  const h = computeStreak([...dates, '2026-11-30'], { date: '2026-11-30', minutes: 21 * 60 });
  assert.equal(petMood({ date: '2026-11-30', minutes: 21 * 60 }, h, 20 * 60), 'happy');
});

test('напоминания: не больше 64, без дней с отчётом, прошедшее время пропускается', () => {
  const s = withReports(range('2026-11-25', 6)); // включая 30.11
  const now = { date: '2026-11-30', minutes: 20 * 60 + 30 };
  const plan = planReminders(s, computeStreak(Object.keys(s.reports), now), now);
  assert.ok(plan.length <= 64);
  assert.equal(new Set(plan.map(p => p.id)).size, plan.length);
  assert.ok(!plan.some(p => p.date === '2026-11-30' && p.level !== 'm'), 'сегодня отчёт есть');
  const dec1 = plan.filter(p => p.date === '2026-12-01').map(p => p.level);
  assert.deepEqual(dec1, [1, 2, 3]); // утреннего нет: за 30.11 отчёт есть
  assert.ok(plan.some(p => p.id === 'itogi:2026-12-02:m'));
  const empty = withReports(range('2026-11-25', 5));
  const now2 = { date: '2026-11-30', minutes: 21 * 60 + 40 };
  const plan2 = planReminders(empty, computeStreak(Object.keys(empty.reports), now2), now2);
  assert.deepEqual(plan2.filter(p => p.date === '2026-11-30').map(p => p.level), [3]);
  assert.match(plan2[0].body, /^Серия 5 дней 🔥/);
  assert.deepEqual(reminderIdsFor('2026-11-30'), ['itogi:2026-11-30:1', 'itogi:2026-11-30:2', 'itogi:2026-11-30:3', 'itogi:2026-12-01:m']);
  const off = { ...empty, settings: { ...empty.settings, reminders: false } };
  assert.deepEqual(planReminders(off, computeStreak([], now2), now2), []);
});

test('напоминания: позднее время первого убирает второе', () => {
  const s = emptyState();
  s.settings.reminderTime = '22:00';
  const now = { date: '2026-12-01', minutes: 12 * 60 };
  const plan = planReminders(s, computeStreak([], now), now);
  assert.deepEqual(plan.filter(p => p.date === '2026-12-01').map(p => p.level), [1, 3]);
  assert.ok(!plan.some(p => p.level === 'm'), 'без единого отчёта утренних нет');
});

test('ответ нейросети разбирается и чистится', () => {
  const d = parseDayReply(JSON.stringify({ headline: 'главное.', done: ['Сделал А.', 'сделал а', ' Б '], tomorrow: [], wins: ['А', 'Б', 'В', 'Г'] }));
  assert.deepEqual(d, { headline: 'Главное', done: ['Сделал А', 'Б'], tomorrow: [], wins: ['А', 'Б', 'В'] });
  assert.equal(parseDayReply('не json'), null);
  assert.equal(parseDayReply(JSON.stringify({ headline: '', done: [] })), null);
});

test('короткая запись: без нейросети, паразиты убраны', () => {
  assert.equal(needsModel('устал короче, только чаты разбирал'), false);
  assert.deepEqual(plainDraft('ну короче устал, только чаты разбирал').done, ['Устал, только чаты разбирал']);
  assert.equal(plainDraft('поставил на айфон').headline, 'Поставил на iPhone');
});

test('словарь и свои слова: iPhone латиницей, свои слова идут в подсказку нейросети', () => {
  assert.equal(applyGlossary('поставил на айфоне'), 'поставил на iPhone');
  assert.equal(applyGlossary('гуляли на реку'), 'гуляли на реку');
  const req = buildDayRequest('поставил на айфон приложение и показал Кате');
  assert.equal(req.messages.at(-1)?.content, 'поставил на iPhone приложение и показал Кате');
  assert.equal(req.messages[0].content, DAY_SYSTEM);
  const own = buildDayRequest('созвонился с катей по фигме', ['Катя', ' Figma ', 'катя', '']);
  assert.ok(own.messages[0].content.endsWith('- Эти имена и названия пиши именно так: Катя, Figma.'));
  assert.deepEqual(cleanWords('Катя, Figma;\nОзон,, катя'), ['Катя', 'Figma', 'Озон']);
  assert.deepEqual(cleanWords(42), []);
  const s = updateSettings(emptyState(), { words: ['Катя', 'катя', 'Озон'] });
  assert.deepEqual(s.settings.words, ['Катя', 'Озон']);
  assert.deepEqual(reviveState(JSON.stringify({ version: 1, settings: { petName: 'Лучик' } })).settings.words, []);
});

test('«Добавить к сегодня» дописывает и не трогает правки', () => {
  let s = addEntry(emptyState(), '2026-12-01', draft('Утро', { done: ['Разобрал меню'], wins: ['Разобрал меню'] }), { at: AT, text: 'a', source: 'voice' }, 'model');
  s = updateReport(s, '2026-12-01', { done: ['Разобрал каталог магазина'] }, AT);
  s = addEntry(s, '2026-12-01', draft('Вечер', { done: ['Сходил в зал', 'разобрал каталог магазина'], wins: ['Сходил в зал'] }), { at: AT, text: 'b', source: 'voice' }, 'model');
  const r = s.reports['2026-12-01'];
  assert.deepEqual(r.done, ['Разобрал каталог магазина', 'Сходил в зал']);
  assert.equal(r.headline, 'Утро');
  assert.equal(r.entries.length, 2);
  assert.deepEqual(r.suggestedWins, ['Разобрал меню', 'Сходил в зал']);
});

test('победы: не больше трёх, снятая возвращается в предложения', () => {
  let s = withReports(['2026-12-01']);
  for (const w of ['А', 'Б', 'В']) s = addWin(s, '2026-12-01', w, AT).state;
  const full = addWin(s, '2026-12-01', 'Г', AT);
  assert.equal(full.ok, false);
  assert.equal(s.reports['2026-12-01'].wins.length, MAX_WINS);
  s = removeWin(s, '2026-12-01', 'Б', AT);
  assert.deepEqual(s.reports['2026-12-01'].wins, ['А', 'В']);
  assert.ok(s.reports['2026-12-01'].suggestedWins.includes('Б'));
});

test('карточка дня: вылупление, рост, возвращение, рекорд — по одному разу', () => {
  let s = withReports(['2026-12-01']);
  let card = dayCard(s, '2026-12-01', evening('2026-12-01'));
  assert.deepEqual(card.celebrations.map(c => c.kind), ['hatch']);
  s = card.state;
  assert.deepEqual(dayCard(s, '2026-12-01', evening('2026-12-01')).celebrations, []);

  let t = withReports(range('2026-11-01', 7));
  t.seen = { ...t.seen, petStage: 'baby', bestStreak: 6, freezesEarned: 0 };
  card = dayCard(t, '2026-11-07', evening('2026-11-07'));
  assert.deepEqual(card.celebrations.map(c => c.kind), ['grow', 'record', 'freeze-earned']);

  let c = withReports([...range('2026-11-01', 4), '2026-11-10']);
  c.seen = { ...c.seen, petStage: 'baby', bestStreak: 4 };
  card = dayCard(c, '2026-11-10', evening('2026-11-10'));
  assert.deepEqual(card.celebrations, [{ kind: 'comeback', was: 4 }]);
  assert.equal(card.sparks.comeback, true);
});

test('утреннее «заморозка спасла серию» один раз', () => {
  const s = withReports(range('2026-11-01', 7));
  const n = freezeNotice(s, { date: '2026-11-09', minutes: 13 * 60 });
  assert.equal(n?.date, '2026-11-08');
  assert.equal(freezeNotice(n!.state, { date: '2026-11-09', minutes: 14 * 60 }), null);
});

test('неделя: цифры кодом и когда собирать итог', () => {
  let s = withReports(range('2026-11-23', 7));
  const scores = [7, 4, 9, 6, 8, 5, 9];
  range('2026-11-23', 7).forEach((d, i) => { s.reports[d] = { ...s.reports[d], score: scores[i] }; });
  const st = weekStats(s, '2026-11-23', evening('2026-12-01'));
  assert.equal(st.reports, 7);
  assert.equal(st.avgScore, 6.9);
  assert.equal(st.bestDay, '2026-11-29');
  assert.equal(st.streak, 7);
  assert.deepEqual(weekToBuild(s, '2026-11-29'), { weekStart: '2026-11-23', reason: 'sunday' });
  assert.deepEqual(weekToBuild(s, '2026-12-01'), { weekStart: '2026-11-23', reason: 'last-week' });
  assert.equal(weekToBuild(s, '2026-12-03'), null);
  assert.equal(scoreLevel(null), 0);
  assert.equal(scoreLevel(1), 1);
  assert.equal(scoreLevel(10), 5);
});

test('копия и восстановление', () => {
  const s = withReports(['2026-12-01']);
  const back = importData(exportData(s, AT));
  assert.deepEqual(back?.reports, s.reports);
  assert.equal(importData('{"app":"other"}'), null);
  assert.equal(reviveState(null).version, 1);
  assert.equal(reviveState('{"version":1,"reports":{},"settings":{"reminderTime":"21:00"}}').settings.reminderTime, '21:00');
});

test('модель по умолчанию — точная, лёгкая только при малой памяти', () => {
  assert.equal(defaultModel(null), 'qwen35-4b');
  assert.equal(defaultModel(8e9), 'qwen35-4b');
  assert.equal(defaultModel(6e9), 'qwen35-2b');
});

test('имя питомца: по умолчанию Космик, своё имя в стадиях, падеже и напоминаниях', () => {
  assert.equal(petGrowth(8).name, 'Юный Космик');
  assert.equal(petGrowth(8).next?.nameGenitive, 'Космика');
  assert.equal(petGrowth(3).next?.nameGenitive, 'Юного Космика');
  assert.equal(petGrowth(0).next?.name, 'Малыш Космик');
  assert.equal(petGrowth(120, 'Бублик').name, 'Радужный Бублик');
  assert.equal(petNameGenitive('Гоша'), 'Гоши');
  assert.equal(petNameGenitive('Нова'), 'Новы');
  assert.equal(petNameGenitive('Чарли'), 'Чарли');
  assert.equal(petNameGenitive('Лучик'), 'Лучика');
  assert.equal(petNameGenitive('Pixel'), 'Pixel');
  assert.equal(cleanPetName('   '), 'Космик');
  assert.equal(cleanPetName('  бублик  '), 'Бублик');
  assert.equal(cleanPetName('очень-очень-длинное-имя'), 'Очень-очень-длин');
  const s = updateSettings(withReports(range('2026-11-25', 5)), { petName: ' лучик ' });
  assert.equal(s.settings.petName, 'Лучик');
  const now = { date: '2026-11-30', minutes: 12 * 60 };
  const plan = planReminders(s, computeStreak(Object.keys(s.reports), now), now);
  assert.ok(plan.every(p => !p.body.includes('{pet}')));
  assert.ok(plan.some(p => p.body.includes('Лучик')));
  assert.ok(plan.every(p => !p.body.includes('Космик')));
  assert.equal(reviveState('{"version":1,"reports":{}}').settings.petName, 'Космик');
});
