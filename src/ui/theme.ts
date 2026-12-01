import type { ViewStyle } from 'react-native';

export const colors = {
  background: '#0B0A1F', backgroundBottom: '#1A1240',
  card: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.08)',
  text: '#F4F1FF', secondary: '#A9A3C9', muted: '#6E6893',
  fire: '#FF8A3D', gold: '#FFC94D', fireText: '#2A1600',
  spark: '#FFD166', purple: '#8B5CF6', glow: '#E879F9', ice: '#7DD3FC',
  tab: 'rgba(11,10,31,0.92)', white: '#FFFFFF',
} as const;
export const fireGradient = ['#FF8A3D', '#FFC94D'] as const;
export const skyGradient = ['#0B0A1F', '#1A1240'] as const;
export const scoreColors = ['#3A3360', '#4B3F72', '#6D4FA8', '#8F5BD6', '#C86BE0', '#FFB547'] as const;
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radii = { card: 20, pill: 999 } as const;
export const type = { streak: 56, title: 28, headline: 20, body: 16, caption: 13 } as const;
export const cardStyle: ViewStyle = { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: radii.card, padding: spacing.md };
