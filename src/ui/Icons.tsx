import React from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { colors } from './theme';

export type IconName = 'mic' | 'moon' | 'calendar' | 'bars' | 'star' | 'settings' | 'keyboard' | 'close' | 'snowflake' | 'flame';
export type IconProps = { name: IconName; size?: number; color?: string };

export function Icon({ name, size = 24, color = colors.text }: IconProps) {
  if (name === 'flame') return <Flame size={size} />;
  const common = { fill: 'none', stroke: color, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
    <G {...common}>
      {name === 'mic' && <><Rect x="8.5" y="2.5" width="7" height="12" rx="3.5" /><Path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M9 21.5h6" /></>}
      {name === 'moon' && <Path d="M20.5 14.6A9 9 0 0 1 9.4 3.5 9.1 9.1 0 1 0 20.5 14.6Z" />}
      {name === 'calendar' && <><Rect x="3" y="5" width="18" height="16" rx="3" /><Path d="M7 3v4M17 3v4M3 9h18M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01" /></>}
      {name === 'bars' && <><Path d="M4 20V12M10 20V5M16 20v-9M22 20V3" /><Path d="M2 20.5h20" /></>}
      {name === 'star' && <Path d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9Z" />}
      {name === 'settings' && <><Circle cx="12" cy="12" r="3" /><Path d="M19 13.8l1.5 1.2-1.6 2.8-1.9-.7a8.3 8.3 0 0 1-1.6.9l-.3 2h-3.2l-.4-2a8.3 8.3 0 0 1-1.6-.9l-1.9.7-1.6-2.8L7.8 14a8.2 8.2 0 0 1 0-1.9L6.3 11l1.6-2.8 1.9.7a8.3 8.3 0 0 1 1.6-.9l.4-2H15l.3 2a8.3 8.3 0 0 1 1.6.9l1.9-.7 1.6 2.8-1.5 1.1a8.2 8.2 0 0 1 .1 1.7Z" transform="translate(-1 -1)" /></>}
      {name === 'keyboard' && <><Rect x="2" y="5.5" width="20" height="13" rx="2.5" /><Path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M8 15h8" /></>}
      {name === 'close' && <Path d="M5 5l14 14M19 5 5 19" />}
      {name === 'snowflake' && <><Path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5M4.6 10.1 8 9.2l-.9-3.4M16.9 18.2 16 14.8l3.4-.9M4.6 13.9 8 14.8l-.9 3.4M16.9 5.8 16 9.2l3.4.9" /></>}
    </G>
  </Svg>;
}

export function Flame({ size = 24 }: { size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
    <Defs><LinearGradient id="flame-gradient" x1="0" y1="1" x2="1" y2="0"><Stop offset="0" stopColor={colors.fire} /><Stop offset="1" stopColor={colors.gold} /></LinearGradient></Defs>
    <Path fill="url(#flame-gradient)" d="M12.4 1.5c.5 4.5-3 5.8-3 9.1-1.4-.9-1.7-2.3-1.6-3.7C5.1 9 4 11.5 4 14.2a8 8 0 0 0 16 0c0-4.1-2.3-6.9-4.6-8.8.2 2.1-.4 3.5-1.2 4.2.1-3.6-.5-5.7-1.8-8.1Z" />
  </Svg>;
}
