// Данные «Итогов». Всё хранится на телефоне одним объектом AppState.

/** Часы телефона: календарная дата YYYY-MM-DD и минуты от полуночи. Строит слой native/ui из new Date(). */
export type LocalNow = { date: string; minutes: number };

export type EntrySource = 'voice' | 'text' | 'notification';
/** Одна запись «как было сказано». За день их может быть несколько («Добавить к сегодня»). */
export type Entry = { at: string; text: string; source: EntrySource };

/** То, что вернула нейросеть (или простой разбор короткой записи). */
export type DayDraft = { headline: string; done: string[]; tomorrow: string[]; wins: string[] };

export type Report = {
  /** Логический день отчёта: вечер длится до 04:00 следующего календарного дня. */
  date: string;
  headline: string;
  done: string[];
  tomorrow: string[];
  /** Победы, которые предложила нейросеть и которые ещё не подтверждены. */
  suggestedWins: string[];
  /** Подтверждённые победы, не больше MAX_WINS. */
  wins: string[];
  /** Оценка дня 1–10 или null, если не поставлена. */
  score: number | null;
  entries: Entry[];
  /** model — отчёт собрала нейросеть; plain — короткая запись или запасной разбор без нейросети. */
  structured: 'model' | 'plain';
  createdAt: string;
  updatedAt: string;
};

export type WeekStats = {
  reports: number;
  /** Средняя оценка с одной цифрой после запятой или null, если оценок нет. */
  avgScore: number | null;
  /** Лучший день по оценке (при равенстве — более поздний) или null. */
  bestDay: string | null;
  wins: number;
  /** Серия на конец недели (или на сегодня для текущей недели). */
  streak: number;
};

export type WeekSummary = {
  /** Понедельник недели. */
  weekStart: string;
  headline: string;
  highlights: string[];
  wins: string[];
  stats: WeekStats;
  /** Даты отчётов, из которых собран итог: если отчёты поменялись, итог можно пересобрать. */
  reportDates: string[];
  structured: 'model' | 'plain';
  createdAt: string;
};

export type VoiceModelId = 'qwen35-4b' | 'qwen35-2b';

export type Settings = {
  reminders: boolean;
  /** Время первого напоминания HH:MM. */
  reminderTime: string;
  /** Утреннее «Дописать вчера» в 10:00, если вчера без отчёта. */
  morningNudge: boolean;
  /** Выбранная модель; null — выбрать по памяти телефона. */
  model: VoiceModelId | null;
  sound: boolean;
  haptics: boolean;
  /** Имя питомца (по умолчанию «Космик»), до 16 символов. */
  petName: string;
  /** Свои слова: имена и названия, которые распознавание речи и нейросеть должны писать именно так. Только на телефоне. */
  words: string[];
};

export type PetStage = 'egg' | 'baby' | 'teen' | 'adult' | 'radiant';

/** Что пользователь уже видел: чтобы праздники и сообщения показывались один раз. */
export type Seen = {
  /** Последняя стадия питомца, которую показали (вылупление и рост празднуются один раз). */
  petStage: PetStage;
  /** Последний день, спасённый заморозкой, о котором уже сказали. */
  freezeNotice: string | null;
  /** Последняя заработанная заморозка, о которой сказали (по числу заработанных за всё время). */
  freezesEarned: number;
  /** Последний рекорд серии, который отпраздновали. */
  bestStreak: number;
};

export type AppState = {
  version: 1;
  reports: Record<string, Report>;
  weeks: Record<string, WeekSummary>;
  settings: Settings;
  seen: Seen;
};

/** Ответ одной фразой прямо из уведомления. Обработчик кладёт его в очередь, ядро забирает при запуске. */
export type QuickEntry = { date: string; text: string; at: string };
