import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { allWins, formatDay, formatWeek, petGrowth, weekStart } from '../../core/index';
import { Pet } from '../Pet';
import { count, styles } from '../components/secondary';
import type { SecondaryProps } from '../components/secondaryTypes';
export function Wins({ state, now }: SecondaryProps) {
    const wins = allWins(state);
    const current = weekStart(now.date);
    const thisWeek = wins.filter(w => weekStart(w.date) === current).length;
    const groups = new Map<string, typeof wins>();
    for (const win of wins) {
        const start = weekStart(win.date);
        groups.set(start, [...(groups.get(start) ?? []), win]);
    }
    return <ScrollView contentContainerStyle={styles.content}>
    <Text style={styles.title}>Победы</Text>
        <Text style={styles.subtitle}>{count(wins.length, ['победа', 'победы', 'побед'])} · {thisWeek} на этой неделе</Text>
    {Array.from(groups.entries()).map(([start, items]) => <View key={start} style={styles.card}>
        <Text style={styles.caption}>{start === current ? 'Эта неделя' : formatWeek(start)}</Text>{items.map((win, i) => <View
          key={`${win.date}-${i}`} style={styles.winRow}>
        <Text style={[styles.gold, {
                        fontSize: 20
                    }]}>★</Text>
        <View style={styles.grow}>
        <Text style={styles.body}>{win.text}</Text>
        <Text style={styles.caption}>{formatDay(win.date, now.date)}</Text>
        </View>
        </View>)}</View>)}
    {!wins.length && <View style={[styles.card, {
                    alignItems: 'center',
                    paddingVertical: 36
                }]}>
        <Pet growth={petGrowth(Object.keys(state.reports).length)} mood="calm" size={140} showProgress={false}/>
        <Text style={[styles.body, {
                    textAlign: 'center'
                }]}>Здесь будут твои победы. Первую добавишь сегодня вечером</Text>
        </View>}
  </ScrollView>;
}
