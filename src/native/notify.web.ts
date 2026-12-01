import type { AppState } from '../core';
export async function requestNotificationPermission(): Promise<boolean> { return true; }
export async function notificationPermissionDenied(): Promise<boolean> { return false; }
export async function initializeNotifications(): Promise<void> {}
export function onRecordRequest(_callback: (date: string) => void): () => void { return () => {}; }
export async function syncReminders(_state: AppState): Promise<void> {}
