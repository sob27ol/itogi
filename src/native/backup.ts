import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { exportData, importData, localNow } from '../core';
import type { AppState } from '../core';
export async function shareBackup(state: AppState): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('На этом устройстве нельзя открыть меню отправки файла.');
  const file = new File(Paths.cache, `itogi-${localNow().date}.json`);
  file.write(exportData(state, new Date().toISOString()));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Сохранить копию', UTI: 'public.json' });
}
export async function pickBackup(): Promise<AppState | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  if (result.canceled) return null;
  return importData(await new File(result.assets[0].uri).text());
}
