import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, type ViewStyle, type StyleProp } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { skyGradient } from './theme';

// Seeded once: positions stay the same between renders and across screens.
let seed = 120126;
function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
const stars = Array.from({ length: 60 }, (_, i) => ({ x: random() * 100, y: random() * 100, size: 1 + random(), opacity: 0.15 + random() * 0.45, duration: 3000 + Math.round(random() * 2000), twinkle: i < 6 }));

function Star({ star }: { star: typeof stars[number] }) {
  const phase = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!star.twinkle) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(phase, { toValue: 1, duration: star.duration / 2, useNativeDriver: true }),
      Animated.timing(phase, { toValue: 0, duration: star.duration / 2, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [phase, star]);
  return <Animated.View style={{ position: 'absolute', left: `${star.x}%`, top: `${star.y}%`, width: star.size, height: star.size, borderRadius: star.size / 2, backgroundColor: 'white', opacity: star.twinkle ? phase.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.8] }) : star.opacity }} />;
}

export function Sky({ children, style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.root, style]}><LinearGradient colors={skyGradient} style={StyleSheet.absoluteFill} /><View pointerEvents="none" style={StyleSheet.absoluteFill}>{stars.map((star, i) => <Star key={i} star={star} />)}</View>{children}</View>;
}
const styles = StyleSheet.create({ root: { flex: 1, overflow: 'hidden' } });
