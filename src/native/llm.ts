import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import * as Device from 'expo-device';
import { Directory, DownloadTask, File, Paths } from 'expo-file-system';
import { initLlama, type LlamaContext } from 'llama.rn';
import { MODELS } from '../core';
import type { ModelRequest } from '../core';
import type { VoiceModelId } from '../core';

export const totalMemory = Device.totalMemory ?? null;
export type ModelStatus = 'ready' | 'missing' | 'downloading' | 'paused';
export type ModelProgress = { bytesWritten: number; totalBytes: number };
export type ModelDownloadState = { id: VoiceModelId; status: ModelStatus; progress?: ModelProgress; error?: string };
export type VoicePhase = 'loading' | 'parsing';
const listeners = new Set<(state: ModelDownloadState) => void>();
let download: { id: VoiceModelId; task: DownloadTask; progress?: ModelProgress; cancelled: boolean } | null = null;
let context: LlamaContext | null = null;
let contextId: VoiceModelId | null = null;
let loading: { id: VoiceModelId; promise: Promise<void> } | null = null;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let generation = 0;
let busy = false;
const folder = () => new Directory(Paths.cache, 'models');
const modelFile = (id: VoiceModelId) => new File(folder(), MODELS[id].file);
function removeIncomplete(id: VoiceModelId) { const file = modelFile(id); if (file.exists && file.size !== MODELS[id].bytes) file.delete(); }
export function getModelStatus(id: VoiceModelId): ModelStatus {
  if (download?.id === id && !download.cancelled) return download.task.state === 'paused' ? 'paused' : 'downloading';
  const file = modelFile(id);
  return file.exists && file.size === MODELS[id].bytes ? 'ready' : 'missing';
}
function emitDownload(id: VoiceModelId, progress?: ModelProgress, error?: string) {
  const state = { id, status: getModelStatus(id), progress, error };
  for (const listener of listeners) { try { listener(state); } catch {} }
}
export function subscribeModelDownload(listener: (state: ModelDownloadState) => void): () => void {
  listeners.add(listener);
  if (download && !download.cancelled) listener({ id: download.id, status: getModelStatus(download.id), progress: download.progress });
  return () => { listeners.delete(listener); };
}
async function finishDownload(current: NonNullable<typeof download>, promise: Promise<File | null>) {
  let failure: unknown;
  try {
    const result = await promise;
    if (current.cancelled) return;
    if (result && result.size !== MODELS[current.id].bytes) {
      if (result.exists) result.delete();
      throw new Error('Файл модели скачан не полностью. Попробуй ещё раз.');
    }
  } catch (error) {
    debug('download failed', error instanceof Error ? error.message : String(error));
    // Системные ошибки iOS приходят по-английски: человеку показываем понятный русский текст.
    failure = error instanceof Error && /[а-яё]/i.test(error.message) ? error :
      new Error('Не получилось скачать нейросеть. Проверь интернет и нажми «Скачать» ещё раз.');
    removeIncomplete(current.id);
  }
  finally {
    if ((failure || current.task.state !== 'paused') && download === current) { current.task.release(); download = null; }
    emitDownload(current.id, current.progress, failure && !current.cancelled ? (failure instanceof Error ? failure.message : 'Не удалось скачать модель.') : undefined);
  }
  if (failure && !current.cancelled) throw failure;
}
export async function downloadModel(id: VoiceModelId, onProgress?: (p: ModelProgress) => void): Promise<void> {
  if (download) throw new Error('Другая модель уже скачивается.');
  if (getModelStatus(id) === 'ready') return;
  folder().create({ intermediates: true, idempotent: true });
  removeIncomplete(id);
  // На телефоне скачивание идёт и в свёрнутом приложении. В симуляторе службы фоновых загрузок iOS нет: там обычная загрузка.
  const sessionType = Device.isDevice === false ? 'foreground' : 'background';
  const task = new DownloadTask(MODELS[id].url, modelFile(id), { sessionType, onProgress: progress => {
    if (download?.task !== task || download.cancelled) return;
    download.progress = progress; onProgress?.(progress); emitDownload(id, progress);
  } });
  const current = { id, task, cancelled: false }; download = current;
  emitDownload(id);
  await finishDownload(current, task.downloadAsync());
}
export async function pauseModelDownload(): Promise<void> {
  const current = download;
  if (current?.task.state === 'active') { await current.task.pauseAsync(); if (download === current) emitDownload(current.id, current.progress); }
}
export async function resumeModelDownload(): Promise<void> {
  const current = download;
  if (current?.task.state === 'paused') { const promise = current.task.resumeAsync(); emitDownload(current.id, current.progress); await finishDownload(current, promise); }
}
export function cancelModelDownload(): void {
  const current = download; if (!current) return;
  current.cancelled = true;
  const paused = current.task.state === 'paused'; current.task.cancel();
  if (paused) { current.task.release(); download = null; removeIncomplete(current.id); }
  emitDownload(current.id);
}
export async function deleteModel(id: VoiceModelId): Promise<void> {
  if (download?.id === id) cancelModelDownload();
  if (contextId === id || loading?.id === id) await releaseModel();
  const file = modelFile(id); if (file.exists) file.delete();
  emitDownload(id);
}
export async function releaseModel(): Promise<void> {
  generation++; if (idleTimer) clearTimeout(idleTimer); idleTimer = null;
  loading = null;
  const old = context; context = null; contextId = null;
  if (old) { try { await old.stopCompletion(); } catch {} try { await old.release(); } catch {} }
}
// ---------- Защита от падений ----------
// Перед загрузкой и разбором на телефон пишется отметка «нейросеть работает». Если приложение умерло посреди работы,
// при следующем запуске отметка найдётся: это сбой нейросети. Тогда разбор переходит с видеоядра на процессор,
// а после второго сбоя нейросеть отключается до ручного включения в настройках. Записи при этом не теряются (pending в storage).
const GUARD_KEY = 'itogi.model-guard.v1';
const SAFETY_KEY = 'itogi.model-safety.v1';
export type ModelStep = 'load' | 'run';
export type ModelFailure = { id: VoiceModelId; step: ModelStep; gpu: boolean; at: string };
export type ModelSafety = { gpu: boolean; disabled: boolean; failures: ModelFailure[] };
type Guard = ModelFailure & { background?: boolean };
let safety: ModelSafety = { gpu: true, disabled: false, failures: [] };
let guard: Guard | null = null;
// В проверочной сборке для симулятора (процессор без видеоядра) сроки длиннее и шаги пишутся в журнал.
const SLOW = process.env.EXPO_PUBLIC_SLOW_MODEL === '1' ? 4 : 1;
const LOAD_TIMEOUT = 90_000 * SLOW;
const RUN_TIMEOUT = 120_000 * SLOW;
const debug = (label: string, data?: unknown) => { if (SLOW > 1) console.error(`[itogi-llm] ${label} ${data === undefined ? '' : JSON.stringify(data)}`); };
async function readJson<T>(key: string): Promise<T | null> {
  try { const raw = await AsyncStorage.getItem(key); return raw ? JSON.parse(raw) as T : null; } catch { return null; }
}
async function setGuard(value: Guard | null): Promise<void> {
  guard = value;
  try { if (value) await AsyncStorage.setItem(GUARD_KEY, JSON.stringify(value)); else await AsyncStorage.removeItem(GUARD_KEY); } catch {}
}
export function getModelSafety(): ModelSafety { return safety; }
/** Вернуть видеоядро и включить нейросеть после сбоя (кнопка в настройках). История сбоев сохраняется. */
export async function resetModelSafety(): Promise<ModelSafety> {
  safety = { gpu: true, disabled: false, failures: safety.failures };
  await AsyncStorage.setItem(SAFETY_KEY, JSON.stringify(safety));
  return safety;
}
/** Вызывается при запуске до любой работы нейросети. */
export async function checkModelCrash(): Promise<{ failure: ModelFailure; next: 'cpu' | 'off' } | null> {
  safety = { ...safety, ...(await readJson<ModelSafety>(SAFETY_KEY)) };
  const last = await readJson<Guard>(GUARD_KEY);
  await setGuard(null);
  // Свёрнутое посреди разбора приложение система могла закрыть сама: это не сбой нейросети.
  if (!last || last.background) return null;
  const failure: ModelFailure = { id: last.id, step: last.step, gpu: last.gpu, at: last.at };
  const next = last.gpu ? 'cpu' : 'off';
  safety = { gpu: false, disabled: next === 'off', failures: [...safety.failures, failure].slice(-5) };
  await AsyncStorage.setItem(SAFETY_KEY, JSON.stringify(safety));
  return { failure, next };
}
// Видеоядру iOS не даёт работать в фоне: при сворачивании останавливаем разбор и выгружаем модель.
AppState.addEventListener('change', state => {
  if (state !== 'background') return;
  if (guard) void setGuard({ ...guard, background: true });
  void releaseModel();
});
export class ModelMemoryError extends Error { constructor() { super('Модель не поместилась в память — переключить на «Легче»?'); this.name = 'ModelMemoryError'; } }
export async function preloadModel(id: VoiceModelId): Promise<void> {
  if (getModelStatus(id) !== 'ready') throw new Error('Модель не скачана.');
  if (safety.disabled) throw new Error('Нейросеть отключена после сбоя.');
  if (idleTimer) clearTimeout(idleTimer);
  if (context && contextId === id) return;
  if (loading?.id === id) return loading.promise;
  const released = releaseModel();
  const epoch = generation;
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout>;
  const work = (async () => {
    await released;
    if (generation !== epoch) throw new Error('Загрузка остановлена.');
    const gpu = safety.gpu;
    await setGuard({ id, step: 'load', gpu, at: new Date().toISOString() });
    const started = Date.now();
    let loaded: LlamaContext;
    // 4096 токенов хватает с запасом: запрос дня ~1000 токенов, ответ до 700.
    try { loaded = await initLlama({ model: modelFile(id).uri, n_ctx: 4096, n_gpu_layers: gpu ? 99 : 0, use_mlock: false }); }
    catch (error) {
      await setGuard(null); debug('load-failed', String(error));
      if (generation !== epoch || timedOut) throw new Error('Загрузка остановлена.'); throw new ModelMemoryError();
    }
    await setGuard(null);
    debug('loaded', { id, gpu, ms: Date.now() - started, usedGpu: loaded.gpu, reasonNoGPU: loaded.reasonNoGPU });
    if (timedOut || generation !== epoch) { await loaded.release(); throw new Error('Загрузка остановлена.'); }
    context = loaded; contextId = id;
    idleTimer = setTimeout(() => void releaseModel(), 120_000);
  })();
  const promise = Promise.race([work, new Promise<never>((_, reject) => {
    timer = setTimeout(() => { timedOut = true; if (generation === epoch) void releaseModel(); reject(new Error('Время загрузки нейросети истекло.')); }, LOAD_TIMEOUT);
  })]).finally(() => { clearTimeout(timer!); if (loading?.promise === promise) loading = null; });
  loading = { id, promise };
  return promise;
}
export async function runModel(id: VoiceModelId, request: ModelRequest, onPhase?: (phase: VoicePhase) => void): Promise<string> {
  if (busy) throw new Error('Модель ещё занята.');
  if (safety.disabled) throw new Error('Нейросеть отключена после сбоя.');
  busy = true;
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let work: ReturnType<LlamaContext['completion']> | null = null;
  try {
    if (!context || contextId !== id) onPhase?.('loading');
    await preloadModel(id);
    const active = context;
    if (idleTimer) clearTimeout(idleTimer);
    if (!active || contextId !== id) throw new Error('Разбор остановлен.');
    onPhase?.('parsing');
    await setGuard({ id, step: 'run', gpu: safety.gpu, at: new Date().toISOString() });
    const started = Date.now();
    const current = active.completion({ messages: request.messages, response_format: { type: 'json_schema', json_schema: { schema: request.schema, strict: true } },
      temperature: request.temperature, n_predict: request.maxTokens, enable_thinking: false });
    work = current;
    const result = await Promise.race([current, new Promise<never>((_, reject) => {
      timer = setTimeout(() => { timedOut = true; void releaseModel(); reject(new Error('Время разбора истекло.')); }, RUN_TIMEOUT);
    })]);
    debug('completion', { id, ms: Date.now() - started, timings: result.timings });
    return result.content || result.text;
  } catch (error) {
    debug('run-failed', String(error));
    throw error;
  } finally {
    if (timer) clearTimeout(timer);
    const done = () => {
      busy = false;
      if (guard?.step === 'run') void setGuard(null);
    };
    // Не запускаем следующую генерацию, пока предыдущая действительно не завершилась.
    if (work) void work.catch(() => undefined).finally(() => {
      done(); if (!timedOut && context) idleTimer = setTimeout(() => void releaseModel(), 120_000);
    });
    else done();
  }
}
