import type { AppState, LocalNow } from '../../core/index';

/** Владелец состояния собирает и сохраняет итог в onBuildWeek. Кнопки доступны и для пересборки. */
export type SecondaryProps = {
  tab: 'history' | 'weeks' | 'wins';
  state: AppState;
  now: LocalNow;
  onOpenReport: (date: string) => void;
  onUpdateState: (state: AppState) => void;
  onBuildWeek: (start: string) => Promise<void>;
};
export type DemoPreset = 'evening' | 'first' | 'morning' | 'comeback';
/** Состояние и операции модели/копий предоставляет нативный слой. Необязательные операции не показываются. */
export type SettingsActions = {
  modelStatus?: string;
  downloadModel?: () => void;
  removeModel?: () => void;
  exportData?: () => void;
  importData?: () => void;
  notificationsDenied?: boolean;
};
export type SettingsProps = {
  state: AppState;
  now: LocalNow;
  onUpdateState: (state: AppState) => void;
  onClose: () => void;
  onDemo?: (preset: DemoPreset) => void;
  actions?: SettingsActions;
};
