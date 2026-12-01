import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { addMonths, formatDay, formatMonth, monthGrid, monthKey, scoreLevel, streakOf, weekday } from '../../core/index';
import { Icon } from '../Icons';
import { colors, count, number, scores, styles } from '../components/secondary';
import type { SecondaryProps } from '../components/secondaryTypes';
export function History({ state, now, onOpenReport }: SecondaryProps) {
    const [month, setMonth] = useState(monthKey(now.date));
    const days = monthGrid(state, month, streakOf(state, now).frozenDates);
    const offset = (weekday(`${month}-01`) + 6) % 7;
    const reports = Object.values(state.reports).filter(r => monthKey(r.date) === month).sort((a, b) => b.date.localeCompare(a.date));
    const scored = reports.filter(r => r.score !== null);
    const avg = scored.length ? scored.reduce((sum, r) => sum + (r.score ?? 0), 0) / scored.length : null;
    const wins = reports.reduce((sum, r) => sum + r.wins.length, 0);
    return <ScrollView contentContainerStyle={styles.content}>
    <Text style={styles.title}>История</Text>
    <View style={styles.card}>
      <View style={styles.monthHeader}>
        <Pressable accessibilityRole="button" accessibilityLabel="Предыдущий месяц" onPress={() => setMonth(addMonths(month, -1))}
          style={styles.arrow}>
        <Text style={styles.arrowText}>‹</Text>
        </Pressable>
        <Text style={styles.monthTitle}>{formatMonth(month)}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Следующий месяц" onPress={() => setMonth(addMonths(month, 1))}
          style={styles.arrow}>
        <Text style={styles.arrowText}>›</Text>
        </Pressable>
      </View>
      <View style={styles.grid}>{['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(d => <View key={d} style={styles.cell}>
        <Text style={styles.caption}>{d}</Text>
        </View>)}
        {Array.from({
            length: offset
        }, (_, i) => <View key={`empty-${i}`} style={styles.cell}/>)}
        {days.map(day => <Pressable key={day.date} accessibilityRole="button"
          accessibilityLabel={`${formatDay(day.date, now.date)}${day.hasReport ? ', есть отчёт' : ''}`} disabled={!day.hasReport}
          onPress={() => onOpenReport(day.date)} style={styles.cell}>
          <View style={[styles.dayCircle, day.hasReport && {
                    backgroundColor: scores[scoreLevel(day.score)]
                }, day.frozen && {
                    borderWidth: 1.5,
                    borderColor: colors.ice
                }, day.date === now.date && {
                    borderWidth: 1.5,
                    borderColor: 'white'
                }, day.date > now.date && {
                    opacity: 0.3
                }]}>
            <Text style={styles.dayText}>{Number(day.date.slice(-2))}</Text>{day.frozen && <View style={styles.snow}>
        <Icon name="snowflake" size={12} color={colors.ice}/>
        </View>}
          </View>
        </Pressable>)}
      </View>
      <Text style={[styles.caption, {
                textAlign: 'center',
                marginTop: 12
            }]}>{count(reports.length, ['отчёт', 'отчёта', 'отчётов'])} · средняя {number(avg)} · {count(wins, ['победа', 'победы',
              'побед'])}</Text>
    </View>
    {reports.map(report => <Pressable key={report.date} onPress={() => onOpenReport(report.date)} style={styles.card}
      accessibilityRole="button">
      <View style={styles.row}>
        <Text style={styles.caption}>{formatDay(report.date, now.date)}</Text>
        <View style={styles.grow}/>
        <Text style={styles.gold}>★ {report.wins.length}</Text>{report.score !== null && <View style={[styles.score, {
                        backgroundColor: scores[scoreLevel(report.score)]
                    }]}>
        <Text style={styles.scoreText}>{report.score}</Text>
        </View>}</View>
      <Text style={styles.headline}>{report.headline}</Text>
    </Pressable>)}
    {!reports.length && <Text style={styles.empty}>В этом месяце пока нет отчётов</Text>}
  </ScrollView>;
}
