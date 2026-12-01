import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { plural } from '../core/dates.ts';
import type { PetGrowth, PetMood } from '../core/rewards.ts';
import type { PetStage } from '../core/types.ts';
import { colors } from './theme';

export type PetProps = { growth: PetGrowth; mood: PetMood; line?: string; size?: number; showProgress?: boolean };
const stageImages = {
  egg: require('../../assets/pet/stage-egg.png'),
  baby: require('../../assets/pet/stage-baby.png'),
  teen: require('../../assets/pet/stage-teen.png'),
  adult: require('../../assets/pet/starwing.png'),
  radiant: require('../../assets/pet/stage-radiant.png'),
} as const;

/** Изображение стадии; общий запасной вариант виден, если файл не загрузился. */
export function PetArt({ stage, size }: { stage: PetStage; size: number }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [stage]);
  const artSize = size * (stage === 'egg' ? 0.8 : 1);
  return failed ? <Egg size={artSize * 0.85} /> : <Image source={stageImages[stage]} resizeMode="contain"
    style={{ width: artSize, height: artSize }} onError={() => setFailed(true)} />;
}

export function Pet({ growth, mood, line, size = 220, showProgress = true }: PetProps) {
  const float = useRef(new Animated.Value(0)).current;
  const gesture = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const time = mood === 'missed' ? 2300 : 1500;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(float, { toValue: 1, duration: time, useNativeDriver: true }),
      Animated.timing(float, { toValue: 0, duration: time, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [float, mood]);
  useEffect(() => {
    gesture.setValue(0);
    if (mood !== 'happy' && mood !== 'waiting' && growth.stage !== 'egg') return;
    const duration = mood === 'happy' ? 1250 : 2000;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(gesture, { toValue: 1, duration, useNativeDriver: true }),
      Animated.timing(gesture, { toValue: 0, duration, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [gesture, mood, growth.stage]);
  useEffect(() => {
    if (growth.stage !== 'radiant') return;
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 10000, useNativeDriver: true }));
    loop.start();
    return () => { loop.stop(); spin.setValue(0); };
  }, [spin, growth.stage]);
  const rotation = gesture.interpolate({ inputRange: [0, 1],
    outputRange: growth.stage === 'egg' ? ['-4deg', '4deg'] : mood === 'waiting' ? ['-3deg', '3deg'] : ['0deg', '0deg'] });
  const vertical = float.interpolate({ inputRange: [0, 1], outputRange: mood === 'missed' ? [6, -2] : [6, -6] });
  const jump = gesture.interpolate({ inputRange: [0, 1], outputRange: [0, mood === 'happy' ? -8 : 0] });
  return <View style={styles.container}>
    {line ? <View style={styles.bubble}><Text style={styles.line}>{line}</Text></View> : null}
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }} accessible={false}>
        <Defs><RadialGradient id="pet-glow">
          <Stop offset="0" stopColor={colors.glow} stopOpacity="0.35" />
          <Stop offset="0.45" stopColor={colors.purple} stopOpacity="0.22" />
          <Stop offset="1" stopColor={colors.purple} stopOpacity="0" />
        </RadialGradient></Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#pet-glow)" />
      </Svg>
      {growth.stage === 'radiant' && <Animated.View style={{
        position: 'absolute', width: size, height: size,
        transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
      }}>
        <Svg width={size} height={size} accessible={false}>
          <Defs>
            {['#FFC94D', '#E879F9', '#8B5CF6', '#7DD3FC'].map((color, i) => <RadialGradient key={color} id={`rainbow-${i}`}>
              <Stop offset="0" stopColor={color} stopOpacity="0.5" />
              <Stop offset="1" stopColor={color} stopOpacity="0" />
            </RadialGradient>)}
          </Defs>
          {[[0.5, 0.25], [0.75, 0.5], [0.5, 0.75], [0.25, 0.5]].map(([x, y], i) =>
            <Circle key={i} cx={size * x} cy={size * y} r={size * 0.38} fill={`url(#rainbow-${i})`} />)}
        </Svg>
      </Animated.View>}
      <Animated.View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center',
        opacity: mood === 'sleepy' ? 0.85 : 1, transform: [{ translateY: vertical }, { translateY: jump }, { rotate: rotation }] }}>
        <PetArt stage={growth.stage} size={size} />
      </Animated.View>
      {mood === 'happy' && <>
        <Text style={[styles.sparkle, { top: size * 0.21, left: size * 0.12 }]}>✦</Text>
        <Text style={[styles.sparkle, { right: size * 0.1, top: size * 0.35 }]}>✧</Text>
      </>}
      {mood === 'sleepy' && <Animated.Text style={[styles.sleep,
        { right: size * 0.16, top: size * 0.12, transform: [{ translateY: vertical }] }]}>z z</Animated.Text>}
    </View>
    {showProgress && <View style={styles.progressBox}>
      <Text style={styles.stage}>{growth.name}</Text>
      {growth.next && <>
        <View style={styles.track}><View style={[styles.fill, { width: `${Math.min(100, Math.max(0, growth.progress * 100))}%` }]} /></View>
        <Text style={styles.caption}>ещё {growth.next.left} {plural(growth.next.left, ['отчёт', 'отчёта', 'отчётов'])}
          {' '}до {growth.next.nameGenitive}</Text>
      </>}
    </View>}
  </View>;
}

function Egg({ size }: { size: number }) {
  return <Svg width={size} height={size * 1.15} viewBox="0 0 100 115" accessible={false}>
    <Defs><LinearGradient id="egg-gradient" x1="0" y1="0" x2="1" y2="1">
      <Stop offset="0" stopColor="#2B1E5C" /><Stop offset="1" stopColor="#8B5CF6" />
    </LinearGradient></Defs>
    <Path d="M50 4C29 4 12 39 12 67c0 26 16 42 38 42s38-16 38-42C88 39 71 4 50 4Z"
      fill="url(#egg-gradient)" stroke="#BBA0FF" strokeWidth="1.5" />
    <Ellipse cx="37" cy="37" rx="9" ry="15" fill="#FFFFFF" opacity="0.08" />
    <Path d="m18 72 16-8 9 6 11-11 10 7 18-7M41 70l-3 10m16-21 2-9"
      fill="none" stroke="#FFC94D" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M29 43v8m-4-4h8M66 31v8m-4-4h8M62 84v6m-3-3h6" stroke="#FFF2B0" strokeWidth="1.6" strokeLinecap="round" />
  </Svg>;
}

const styles = StyleSheet.create({
  container: { alignItems: 'center' },
  bubble: { maxWidth: 280, backgroundColor: 'rgba(255,255,255,0.08)', borderColor: colors.border,
    borderWidth: 1, borderRadius: 18, paddingHorizontal: 15, paddingVertical: 10, marginBottom: 4 },
  line: { color: colors.text, fontSize: 15, textAlign: 'center' },
  sparkle: { position: 'absolute', color: colors.spark, fontSize: 22 },
  sleep: { position: 'absolute', color: colors.secondary, fontSize: 17, fontWeight: '700' },
  progressBox: { alignItems: 'center', width: 220 },
  stage: { color: colors.text, fontSize: 15, fontWeight: '600', textAlign: 'center' },
  track: { height: 5, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.12)', width: '100%', marginTop: 9, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.purple, borderRadius: 5 },
  caption: { color: colors.secondary, fontSize: 13, marginTop: 6, textAlign: 'center' },
});
