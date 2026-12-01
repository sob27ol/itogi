import { exportData, importData, localNow } from '../core';
import type { AppState } from '../core';
export async function shareBackup(state: AppState): Promise<void> {
  const blob = new Blob([exportData(state, new Date().toISOString())], { type: 'application/json' });
  const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `itogi-${localNow().date}.json`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function pickBackup(): Promise<AppState | null> {
  return new Promise(resolve => { const input = document.createElement('input'); input.type = 'file'; input.accept = '.json,application/json'; input.onchange = async () => { const file = input.files?.[0]; if (!file) return resolve(null); try { resolve(importData(await file.text())); } catch { resolve(null); } }; input.oncancel = () => resolve(null); input.click(); });
}
