import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import type { Celebration } from '../../core/store.ts';
import type { PetStage } from '../../core/types.ts';
import { plural } from '../../core/dates.ts';
import { haptic } from '../../native/haptics';
import { playSound } from '../../native/sound';
import { Flame, Icon } from '../Icons';
import { PetArt } from '../Pet';
import { colors } from '../theme';
export type CelebrationScreenProps = {
    celebration: Celebration;
    petName: string;
    previousStage: PetStage;
    sound: boolean;
    haptics: boolean;
    onNext: () => void;
    onSkip: () => void;
};
/** Один праздник; порядок и переход к карточке дня определяет родитель. */
export function CelebrationScreen({ celebration, petName, previousStage, sound, haptics, onNext, onSkip }: CelebrationScreenProps) {
    const progress = useRef(new Animated.Value(0)).current;
    const babySpring = useRef(new Animated.Value(0.3)).current;
  const snowSpin = useRef(new Animated.Value(0)).current;
    const [recordCount, setRecordCount] = useState(0);
    const recordBest = celebration.kind === 'record' ? celebration.best : 0;
    const kind = celebration.kind;
    useEffect(() => {
        progress.setValue(0);
        babySpring.setValue(0.3);
        setRecordCount(0);
        const listener = progress.addListener(({ value }) => {
            if (kind === 'record')
                setRecordCount(Math.round(recordBest * value));
        });
        const animation = Animated.timing(progress, {
            toValue: 1,
            duration: kind === 'hatch' ? 1800 : 1000,
            easing: Easing.linear,
            useNativeDriver: true
        });
        animation.start();
        let timer: ReturnType<typeof setTimeout> | undefined;
        if (kind === 'hatch') {
            timer = setTimeout(() => {
                playSound('hatch', sound);
                haptic('heavy', haptics);
                Animated.spring(babySpring, {
                    toValue: 1,
                    speed: 10,
                    bounciness: 12,
                    useNativeDriver: true
                }).start();
            }, 900);
        }
        else if (kind === 'grow') {
            playSound('hatch', sound);
            haptic('heavy', haptics);
        }
        return () => {
            animation.stop();
            babySpring.stopAnimation();
            progress.removeListener(listener);
            if (timer)
                clearTimeout(timer);
        };
    }, [kind, progress, babySpring, sound, haptics, recordBest]);
  useEffect(() => {
    if (kind !== 'freeze-earned' && kind !== 'freeze-used') return;
    const loop = Animated.loop(Animated.timing(snowSpin, {
      toValue: 1, duration: 4000, easing: Easing.linear, useNativeDriver: true
    }));
    loop.start();
    return () => { loop.stop(); snowSpin.setValue(0); };
  }, [kind, snowSpin]);
    const rotation = progress.interpolate({
    inputRange: [0, 1 / 14, 2 / 14, 3 / 14, 4 / 14, 5 / 14, 6 / 14, 7 / 14, 1],
    outputRange: ['0deg', '8deg', '-8deg', '8deg', '-8deg', '8deg', '-8deg', '0deg', '0deg']
    });
    const eggOpacity = progress.interpolate({
        inputRange: [0, 0.48, 0.54, 1],
        outputRange: [1, 1, 0, 0]
    });
    const cracksOpacity = progress.interpolate({
        inputRange: [0, 0.15, 0.3, 0.49, 0.54, 1],
        outputRange: [0, 0, 1, 1, 0, 0]
    });
    const flashOpacity = progress.interpolate({
    inputRange: [0, 0.5, 0.53, 0.722, 1],
        outputRange: [0, 0, 1, 0, 0]
    });
    const babyOpacity = progress.interpolate({
        inputRange: [0, 0.5, 0.6, 1],
        outputRange: [0, 0, 1, 1]
    });
    const flashScale = progress.interpolate({
    inputRange: [0, 0.5, 0.722, 1],
        outputRange: [0.1, 0.1, 1.6, 1.6]
    });
    const glowScale = progress.interpolate({
        inputRange: [0, 0.4, 0.7, 1],
        outputRange: [0.9, 1, 1.25, 1]
    });
  const snowRotation = snowSpin.interpolate({
        inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
    });
    const textRise = progress.interpolate({
        inputRange: [0, 0.5, 0.85, 1],
        outputRange: [24, 24, 0, 0]
    });
    const oldOpacity = progress.interpolate({
        inputRange: [0, 0.3, 0.7, 1],
        outputRange: [1, 1, 0, 0]
    });
    const newOpacity = progress.interpolate({
        inputRange: [0, 0.3, 0.7, 1],
        outputRange: [0, 0, 1, 1]
    });
    const newScale = progress.interpolate({
        inputRange: [0, 0.35, 0.7, 0.85, 1],
        outputRange: [0.8, 0.8, 1.12, 0.96, 1]
    });
    const sparkOpacity = progress.interpolate({
        inputRange: [0, 0.49, 0.55, 0.9, 1],
        outputRange: [0, 0, 1, 0.3, 0]
    });
    const textOpacity = kind === 'hatch' ? babyOpacity : progress.interpolate({
        inputRange: [0, 0.3, 0.65, 1],
        outputRange: [0, 0, 1, 1]
    });
    let heading = '';
    let detail = '';
    if (celebration.kind === 'hatch')
        heading = `${petName} вылупился!`;
    if (celebration.kind === 'grow') {
        heading = `${petName} подрос!`;
        detail = celebration.name;
    }
    if (celebration.kind === 'record')
        heading = 'Новый рекорд!';
    if (celebration.kind === 'freeze-earned') {
        heading = 'Новая заморозка';
        detail = 'Один пропуск не страшен';
    }
    if (celebration.kind === 'freeze-used') {
        heading = 'Заморозка спасла серию';
        detail = 'Огонёк продолжает гореть';
    }
    if (celebration.kind === 'comeback') {
        heading = 'С возвращением!';
        detail = `Было ${celebration.was} ${plural(celebration.was, ['день', 'дня', 'дней'])}, начинаем новый огонёк. Искры ×2`;
    }
    // Касание в любом месте ведёт дальше, но для VoiceOver экран не одна кнопка: читаются заголовок, «Дальше» и «Пропустить».
    return <Pressable style={styles.screen} onPress={onNext} accessible={false}>
    <View style={styles.content} pointerEvents="none">
      <View style={styles.art}>
        <Animated.View style={[styles.glow, {
                transform: [{
                        scale: kind === 'grow' ? glowScale : 1
                    }]
            }]}>
          <Svg width={300} height={300} accessible={false}>
            <Defs><RadialGradient id="celebration-glow">
              <Stop offset="0" stopColor={colors.glow} stopOpacity="0.4"/>
              <Stop offset="0.45" stopColor={colors.purple} stopOpacity="0.22"/>
              <Stop offset="1" stopColor={colors.purple} stopOpacity="0"/>
            </RadialGradient></Defs>
            <Circle cx={150} cy={150} r={150} fill="url(#celebration-glow)"/>
          </Svg>
        </Animated.View>
        {kind === 'hatch' && <>
          <Animated.View style={[styles.layer, {
                    opacity: eggOpacity,
                    transform: [{
                            rotate: rotation
                        }]
                }]}>
            <PetArt stage="egg" size={240}/>
            <Animated.View style={[styles.cracks, {
                    opacity: cracksOpacity
                }]}>
              <Svg width="110" height="115" viewBox="0 0 110 115">
                <Path d="M22 56 39 48 48 57 57 43 68 51 88 40M48 57l-4 14M57 43l-3-12" fill="none" stroke={colors.gold} strokeWidth="3"
                  strokeLinecap="round" strokeLinejoin="round"/>
              </Svg>
            </Animated.View>
          </Animated.View>
          <Animated.View style={[styles.layer, {
                    opacity: babyOpacity,
                    transform: [{
                            scale: babySpring
                        }]
                }]}>
            <PetArt stage="baby" size={240}/>
          </Animated.View>
          <Animated.View style={[styles.flash, {
                    opacity: flashOpacity,
                    transform: [{
                            scale: flashScale
                        }]
                }]}/>
          {Array.from({
                length: 12
            }, (_, i) => {
                const angle = i * Math.PI / 6;
                const x = Math.cos(angle) * 142;
                const y = Math.sin(angle) * 142;
                return <Animated.Text key={i} style={[styles.spark, {
                            opacity: sparkOpacity,
                            transform: [{
                                    translateX: progress.interpolate({
                                        inputRange: [0, 0.5, 1],
                                        outputRange: [0, 0, x]
                                    })
                                }, {
                                    translateY: progress.interpolate({
                                        inputRange: [0, 0.5, 1],
                                        outputRange: [0, 0, y]
                                    })
                                }]
                        }]}>✦</Animated.Text>;
            })}
        </>}
        {celebration.kind === 'grow' && <>
          <Animated.View style={[styles.layer, {
                    opacity: oldOpacity
                }]}>
        <PetArt stage={previousStage} size={240}/>
        </Animated.View>
          <Animated.View style={[styles.layer, {
                    opacity: newOpacity,
                    transform: [{
                            scale: newScale
                        }]
                }]}>
            <PetArt stage={celebration.stage} size={240}/>
          </Animated.View>
        </>}
        {celebration.kind === 'record' && <Animated.View style={{
                transform: [{
                        scale: newScale
                    }]
            }}>
          <Flame size={120}/>
        </Animated.View>}
        {(celebration.kind === 'freeze-earned' || celebration.kind === 'freeze-used') && <Animated.View style={{
                transform: [{
                        scale: newScale
                    }, {
                        rotate: snowRotation
                    }]
            }}>
            <Icon name="snowflake" size={120} color={colors.ice}/>
          </Animated.View>}
        {celebration.kind === 'comeback' && <Animated.View style={{
                transform: [{
                        scale: newScale
                    }]
            }}>
          <Flame size={120}/>
        </Animated.View>}
      </View>
      <Animated.View style={{
            opacity: textOpacity,
            transform: [{
                    translateY: textRise
                }]
        }}>
        <Text style={styles.heading}>{heading}</Text>
        {celebration.kind === 'record' && <Text style={styles.record}>
          {recordCount} {plural(recordCount, ['день', 'дня', 'дней'])}
        </Text>}
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </Animated.View>
    </View>
    <View style={styles.actions}>
      <Pressable accessibilityRole="button" onPress={event => {
            event.stopPropagation();
            onNext();
        }} style={styles.next}>
        <Text style={styles.nextText}>Дальше</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={event => {
            event.stopPropagation();
            onSkip();
        }} style={styles.skip}>
        <Text style={styles.skipText}>Пропустить</Text>
      </Pressable>
    </View>
  </Pressable>;
}
const styles = StyleSheet.create({
    screen: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 24
    },
    content: {
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
        width: '100%'
    },
    art: {
        width: 290,
    height: 220,
        justifyContent: 'center',
        alignItems: 'center'
    },
    glow: {
        position: 'absolute',
        width: 300,
        height: 300
    },
    layer: {
        position: 'absolute',
        width: 240,
        height: 240,
        alignItems: 'center',
        justifyContent: 'center'
    },
    cracks: {
        position: 'absolute',
        alignItems: 'center',
        justifyContent: 'center'
    },
    flash: {
        position: 'absolute',
        width: 250,
        height: 250,
        borderRadius: 125,
        backgroundColor: colors.white
    },
    spark: {
        position: 'absolute',
        color: colors.spark,
        fontSize: 22,
        textAlign: 'center'
    },
    heading: {
        color: colors.text,
        fontSize: 28,
        fontWeight: '700',
        textAlign: 'center',
        marginTop: 16
    },
    record: {
        color: colors.gold,
        fontSize: 36,
        fontWeight: '700',
        textAlign: 'center',
        marginTop: 12
    },
    detail: {
        color: colors.secondary,
        fontSize: 17,
        lineHeight: 25,
        textAlign: 'center',
        marginTop: 12
    },
    actions: {
        width: '100%',
        maxWidth: 340,
        alignItems: 'center',
        paddingBottom: 32
    },
    next: {
        width: '100%',
        minHeight: 56,
        borderRadius: 18,
        backgroundColor: colors.gold,
        alignItems: 'center',
        justifyContent: 'center'
    },
    nextText: {
        color: colors.fireText,
        fontSize: 17,
        fontWeight: '700'
    },
    skip: {
        minHeight: 48,
        justifyContent: 'center',
        paddingHorizontal: 24
    },
    skipText: {
        color: colors.secondary,
        fontSize: 15
    }
});
