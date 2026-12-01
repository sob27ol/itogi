import { demoNow, demoState } from '../demo/state';
import { localNow, drainQuick, plainDraft } from '../core';
import type { AppState, DayDraft, EntrySource, QuickEntry } from '../core';
let state = demoState(demoNow(localNow())); let onboarded = true; let queue: QuickEntry[] = [];
export async function loadState(): Promise<AppState> { return state; }
export function saveState(value: AppState): void { state = value; }
export async function flushState(): Promise<void> {}
export async function enqueueQuick(value: QuickEntry): Promise<void> { queue.push(value); }
export async function drainQueued(): Promise<AppState> { state = drainQuick(state, queue, plainDraft); queue = []; return state; }
export type PendingEntry = { date: string; text: string; source: EntrySource; at: string; draft?: DayDraft; structured?: 'model' | 'plain' };
let pending: PendingEntry | null = null;
export async function savePending(entry: PendingEntry): Promise<void> { pending = entry; }
export async function readPending(): Promise<PendingEntry | null> { return pending; }
export async function clearPending(): Promise<void> { pending = null; }
export async function getOnboarded(): Promise<boolean> { return onboarded; }
export async function setOnboarded(value = true): Promise<void> { onboarded = value; }
