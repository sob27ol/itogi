import { DEMO_REPLY, demoNow, demoState } from '../demo/state';
import { localNow, weekSchema } from '../core';
import type { ModelRequest, VoiceModelId } from '../core';
export const totalMemory: number | null = null;
export type ModelStatus = 'ready' | 'missing' | 'downloading' | 'paused';
export type ModelProgress = { bytesWritten: number; totalBytes: number };
export type ModelDownloadState = { id: VoiceModelId; status: ModelStatus; progress?: ModelProgress; error?: string };
export type VoicePhase = 'loading' | 'parsing';
export type ModelStep = 'load' | 'run';
export type ModelFailure = { id: VoiceModelId; step: ModelStep; gpu: boolean; at: string };
export type ModelSafety = { gpu: boolean; disabled: boolean; failures: ModelFailure[] };
let safety: ModelSafety = { gpu: true, disabled: false, failures: [] };
export function getModelSafety(): ModelSafety { return safety; }
export async function resetModelSafety(): Promise<ModelSafety> { safety = { gpu: true, disabled: false, failures: safety.failures }; return safety; }
export async function checkModelCrash(): Promise<{ failure: ModelFailure; next: 'cpu' | 'off' } | null> { return null; }
export function getModelStatus(_id: VoiceModelId): ModelStatus { return 'ready'; }
export function subscribeModelDownload(_listener: (state: ModelDownloadState) => void): () => void { return () => {}; }
export async function downloadModel(_id: VoiceModelId, _onProgress?: (p: ModelProgress) => void): Promise<void> {}
export async function pauseModelDownload(): Promise<void> {}
export async function resumeModelDownload(): Promise<void> {}
export function cancelModelDownload(): void {}
export async function deleteModel(_id: VoiceModelId): Promise<void> {}
export async function releaseModel(): Promise<void> {}
export async function preloadModel(_id: VoiceModelId): Promise<void> {}
export async function runModel(_id: VoiceModelId, request: ModelRequest, onPhase?: (phase: VoicePhase) => void): Promise<string> {
  onPhase?.('parsing'); await new Promise(resolve => setTimeout(resolve, 2000));
  if (request.schema === weekSchema) { const weeks = Object.values(demoState(demoNow(localNow())).weeks); const week = weeks[0]; return JSON.stringify(week ? { headline: week.headline, highlights: week.highlights, wins: week.wins } : { headline: 'Итоги недели', highlights: ['Сохранил итоги'], wins: [] }); }
  return JSON.stringify(DEMO_REPLY);
}
