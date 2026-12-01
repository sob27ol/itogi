import * as Haptics from 'expo-haptics';

export function haptic(kind: 'light' | 'success' | 'heavy', enabled: boolean): void {
  if (!enabled) return;
  const feedback = kind === 'success'
    ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    : Haptics.impactAsync(kind === 'heavy' ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light);
  void feedback.catch(() => {});
}
