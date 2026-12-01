import React from 'react';
import { History } from './screens/History';
import { Weeks } from './screens/Weeks';
import { Wins } from './screens/Wins';
import type { SecondaryProps } from './components/secondaryTypes';
export type { DemoPreset, SecondaryProps, SettingsActions, SettingsProps } from './components/secondaryTypes';
export { Settings } from './screens/Settings';
export function Secondary(props: SecondaryProps) {
  if (props.tab === 'history') return <History {...props} />;
  if (props.tab === 'weeks') return <Weeks {...props} />;
  return <Wins {...props} />;
}
