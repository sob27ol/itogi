import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { ACTION_QUICK, ACTION_RECORD, EVENING_CATEGORY, REMINDER_PREFIX, localNow, planReminders, reminderIdsFor, streakOf } from '../core';
import type { AppState } from '../core';
import { drainQueued, enqueueQuick } from './storage';
let recordListener: ((date: string) => void) | null = null; let pendingRecord: string | null = null;
const NOTIFICATION_TASK = 'itogi-notification-response';
TaskManager.defineTask<Notifications.NotificationTaskPayload>(NOTIFICATION_TASK, async ({ data }) => {
  if (data && 'actionIdentifier' in data) await responseReceived(data);
});
let initialized = false; let listening = false; let syncLock: Promise<void> = Promise.resolve();
const handled = new Set<string>();
export async function requestNotificationPermission(): Promise<boolean> { return (await Notifications.requestPermissionsAsync()).granted; }
/** Пользователь запретил уведомления в настройках iPhone (повторный запрос не покажет окно). */
export async function notificationPermissionDenied(): Promise<boolean> { const p = await Notifications.getPermissionsAsync(); return !p.granted && !p.canAskAgain; }
export function onRecordRequest(callback: (date: string) => void): () => void { recordListener = callback; if (pendingRecord) { callback(pendingRecord); pendingRecord = null; } return () => { if (recordListener === callback) recordListener = null; }; }
async function responseReceived(response: Notifications.NotificationResponse) {
  const request = response.notification.request; const date = request.content.data?.reportDate;
  if (typeof date !== 'string') return;
  const key = `${request.identifier}:${response.actionIdentifier}:${response.userText ?? ''}`;
  if (handled.has(key)) return; handled.add(key);
  if (response.actionIdentifier === ACTION_RECORD || response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) { if (recordListener) recordListener(date); else pendingRecord = date; }
  if (response.actionIdentifier === ACTION_QUICK && response.userText?.trim()) {
    await enqueueQuick({ date, text: response.userText.trim(), at: new Date(response.notification.date).toISOString() });
    await Promise.all(reminderIdsFor(date).map(id => Notifications.cancelScheduledNotificationAsync(id)));
    const state = await drainQueued(); await syncReminders(state);
    await Notifications.scheduleNotificationAsync({ content: { title: `Записано! Огонёк 🔥 ${streakOf(state, localNow()).current}` }, trigger: null });
  }
}
export async function initializeNotifications(): Promise<void> {
  if (initialized) return; initialized = true;
  Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });
  if (!listening) { listening = true; Notifications.addNotificationResponseReceivedListener(response => { void responseReceived(response).then(() => Notifications.clearLastNotificationResponseAsync()).catch(() => {}); }); }
  await Notifications.setNotificationCategoryAsync(EVENING_CATEGORY, [
    { identifier: ACTION_RECORD, buttonTitle: 'Записать голосом', options: { opensAppToForeground: true } },
    { identifier: ACTION_QUICK, buttonTitle: 'Одной фразой', textInput: { submitButtonTitle: 'Сохранить', placeholder: 'Как прошёл день?' }, options: { opensAppToForeground: false } },
  ]);
  await Notifications.registerTaskAsync(NOTIFICATION_TASK);
  const last = await Notifications.getLastNotificationResponseAsync(); if (last) { await responseReceived(last); await Notifications.clearLastNotificationResponseAsync(); }
}
export function syncReminders(state: AppState): Promise<void> {
  const run = async () => {
    const now = localNow(); const planned = planReminders(state, streakOf(state, now), now);
    const existing = (await Notifications.getAllScheduledNotificationsAsync()).filter(x => x.identifier.startsWith(REMINDER_PREFIX));
    const desired = new Map(planned.map(x => [x.id, x]));
    for (const old of existing) {
      const p = desired.get(old.identifier);
      // Embed the time in data so changes to settings replace the existing request.
      const signature = p && `${p.date}:${p.minutes}:${p.title}:${p.body}:${p.reportDate}`;
      if (!p || old.content.data?.signature !== signature) await Notifications.cancelScheduledNotificationAsync(old.identifier);
      else desired.delete(old.identifier);
    }
    for (const p of desired.values()) {
      const [y, m, d] = p.date.split('-').map(Number);
      const date = new Date(y, m - 1, d, Math.floor(p.minutes / 60), p.minutes % 60);
      await Notifications.scheduleNotificationAsync({ identifier: p.id, content: { title: p.title, body: p.body, categoryIdentifier: EVENING_CATEGORY, data: { reportDate: p.reportDate, signature: `${p.date}:${p.minutes}:${p.title}:${p.body}:${p.reportDate}` } }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date } });
    }
  };
  const next = syncLock.then(run, run); syncLock = next.catch(() => {}); return next;
}

// The listener and task must exist before the root component mounts.
void initializeNotifications().catch(() => { initialized = false; });
