import * as TaskManager from 'expo-task-manager';
import * as BackgroundTask from 'expo-background-task';
import { drainQueued } from './storage';
import { syncReminders } from './notify';
const TASK = 'itogi-refresh';
TaskManager.defineTask(TASK, async () => { try { const state = await drainQueued(); await syncReminders(state); return BackgroundTask.BackgroundTaskResult.Success; } catch { return BackgroundTask.BackgroundTaskResult.Failed; } });
export async function registerBackground(): Promise<void> { if (!(await TaskManager.isTaskRegisteredAsync(TASK))) await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 60 }); }
