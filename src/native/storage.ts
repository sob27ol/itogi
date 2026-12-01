import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState as Lifecycle } from 'react-native';
import { STORAGE_KEY, QUICK_QUEUE_KEY, reviveState, drainQuick, plainDraft } from '../core';
import type { AppState, DayDraft, EntrySource, QuickEntry } from '../core';
const ONBOARDED = 'itogi.onboarded.v1';
let pending: AppState | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let writing: Promise<void> = Promise.resolve();
let queueLock: Promise<unknown> = Promise.resolve();
export async function loadState(): Promise<AppState> { await flushState(); return reviveState(await AsyncStorage.getItem(STORAGE_KEY)); }
export function saveState(state: AppState): void { pending = state; if (timer) clearTimeout(timer); timer = setTimeout(() => { void flushState(); }, 300); }
export async function flushState(): Promise<void> {
  if (timer) clearTimeout(timer); timer = null;
  const value = pending; pending = null;
  if (value) writing = writing.catch(() => {}).then(() => AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(value)));
  await writing;
}
function locked<T>(f: () => Promise<T>): Promise<T> { const next = queueLock.then(f, f); queueLock = next.catch(() => {}); return next; }
async function readQueue(): Promise<QuickEntry[]> { try { const q = JSON.parse((await AsyncStorage.getItem(QUICK_QUEUE_KEY)) || '[]'); return Array.isArray(q) ? q.filter(x => x && typeof x.date === 'string' && typeof x.text === 'string' && typeof x.at === 'string') : []; } catch { return []; } }
export function enqueueQuick(entry: QuickEntry): Promise<void> { return locked(async () => { const q = await readQueue(); if (!q.some(x => x.date === entry.date && x.at === entry.at && x.text === entry.text)) q.push(entry); await AsyncStorage.setItem(QUICK_QUEUE_KEY, JSON.stringify(q)); }); }
export function drainQueued(): Promise<AppState> { return locked(async () => { const state = await loadState(); const q = await readQueue(); if (!q.length) return state; const fresh = q.filter(item => !state.reports[item.date]?.entries.some(entry => entry.source === 'notification' && entry.at === item.at && entry.text === item.text.trim())); const next = drainQuick(state, fresh, plainDraft); saveState(next); await flushState(); await AsyncStorage.removeItem(QUICK_QUEUE_KEY); return next; }); }
/**
 * Запись, которая ещё не попала в отчёт: сохраняется сразу после «Готово», до нейросети, и после её ответа (вместе с черновиком).
 * Убирается, когда отчёт записан. Если приложение упало посреди разбора, при запуске запись восстанавливается.
 */
const PENDING = 'itogi.pending.v1';
export type PendingEntry = { date: string; text: string; source: EntrySource; at: string; draft?: DayDraft; structured?: 'model' | 'plain' };
export async function savePending(entry: PendingEntry): Promise<void> { await AsyncStorage.setItem(PENDING, JSON.stringify(entry)); }
export async function readPending(): Promise<PendingEntry | null> {
  try {
    const p = JSON.parse((await AsyncStorage.getItem(PENDING)) || 'null');
    return p && typeof p.date === 'string' && typeof p.text === 'string' && typeof p.at === 'string' && p.text.trim() ? p : null;
  } catch { return null; }
}
export async function clearPending(): Promise<void> { await AsyncStorage.removeItem(PENDING); }
export async function getOnboarded(): Promise<boolean> { return (await AsyncStorage.getItem(ONBOARDED)) === '1'; }
export async function setOnboarded(value = true): Promise<void> { await AsyncStorage.setItem(ONBOARDED, value ? '1' : '0'); }
Lifecycle.addEventListener('change', state => { if (state !== 'active') void flushState(); });
