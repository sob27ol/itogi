import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { plural } from '../../core/index';
import { colors as theme, fireGradient, scoreColors } from '../theme';
export const colors = {
  text: theme.text,
  muted: theme.secondary,
  gold: theme.spark,
  orange: theme.gold,
  ice: theme.ice,
  purple: theme.purple,
  card: theme.card,
  border: theme.border
};
export const scores = scoreColors;
export const number = (n: number | null) => n === null ? '—' : n.toFixed(1).replace('.', ',');
export const count = (n: number, forms: [string, string, string]) => `${n} ${plural(n, forms)}`;
export function Button({
  title,
  onPress,
  disabled = false,
  secondary = false
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.button, !secondary && {
    paddingHorizontal: 0,
    overflow: 'hidden'
  }, secondary && styles.secondaryButton, disabled && {
    opacity: 0.45
  }]}>{secondary ? <Text style={[styles.buttonText, {
      color: colors.text
    }]}>{title}</Text> : <LinearGradient 
        colors={fireGradient} 
        style={styles.buttonGradient}><Text 
        style={styles.buttonText}>{title}</Text></LinearGradient>}</Pressable>;
}
export const styles = StyleSheet.create({
  petNameInput: {
    color: colors.text,
    minHeight: 48,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12
  },
  buttonGradient: {
    minHeight: 48,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center'
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: 24
  },
  dialog: {
    backgroundColor: '#1A1240',
    padding: 20,
    borderRadius: 20,
    gap: 12,
    borderColor: colors.border,
    borderWidth: 1
  },
  content: {
    padding: 20,
    paddingBottom: 110,
    gap: 12
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 6
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    marginBottom: 8
  },
  section: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 8,
    marginLeft: 4
  },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    gap: 8
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  grow: {
    flex: 1
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  monthTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '600'
  },
  arrow: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center'
  },
  arrowText: {
    color: colors.text,
    fontSize: 32
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap'
  },
  cell: {
    width: '14.2857%',
    height: 46,
    justifyContent: 'center',
    alignItems: 'center'
  },
  dayCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center'
  },
  dayText: {
    color: colors.text,
    fontSize: 14
  },
  snow: {
    color: colors.ice,
    fontSize: 10,
    position: 'absolute',
    right: -3,
    bottom: -3
  },
  caption: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19
  },
  headline: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 23
  },
  weekHeadline: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 25
  },
  body: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 23
  },
  gold: {
    color: colors.gold,
    fontSize: 15,
    lineHeight: 23
  },
  score: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center'
  },
  scoreText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 12
  },
  button: {
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: colors.orange,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6
  },
  secondaryButton: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: colors.border
  },
  buttonText: {
    color: '#2A1600',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center'
  },
  empty: {
    color: colors.muted,
    textAlign: 'center',
    marginTop: 24,
    lineHeight: 22
  },
  winRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8
  },
  settingRow: {
    flexDirection: 'row',
    minHeight: 48,
    alignItems: 'center',
    gap: 8
  },
  pill: {
    color: colors.text,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14
  },
  times: {
    maxHeight: 180,
    flexDirection: 'row',
    flexWrap: 'wrap',
    overflow: 'scroll'
  },
  timeOption: {
    width: '25%',
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modelChoices: {
    flexDirection: 'row',
    gap: 8
  },
  modelChoice: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border
  },
  selected: {
    borderColor: colors.purple,
    backgroundColor: 'rgba(139,92,246,0.2)'
  }
});
