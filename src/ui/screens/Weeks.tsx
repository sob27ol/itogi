import React, { useState } from 'react';
import { ScrollView, Share, Text, View } from 'react-native';
import { addDays, formatDay, formatWeek, petGrowth, weekIsStale, weekReports, weekStart, weekToBuild } from '../../core/index';
import type { WeekSummary } from '../../core/index';
import { Pet } from '../Pet';
import { Button, count, number, styles } from '../components/secondary';
import type { SecondaryProps } from '../components/secondaryTypes';
function weekShare(week: WeekSummary) {
    const lines = [`Итоги недели ${formatWeek(week.weekStart)}`, week.headline, ...week.highlights.map(x => `• ${x}`),
      ...week.wins.map(x => `★ ${x}`),
      `${count(week.stats.reports, ['отчёт', 'отчёта', 'отчётов'])} · средняя ${number(week.stats.avgScore)} · серия ${week.stats.streak}`];
    void Share.share({
        message: lines.join('\n')
    });
}
export function Weeks({ state, now, onBuildWeek }: SecondaryProps) {
    const [building, setBuilding] = useState<string | null>(null);
    const [error, setError] = useState(false);
    const current = weekStart(now.date);
    const offer = weekToBuild(state, now.date);
    const currentReports = weekReports(state, current);
    const weeks = Object.values(state.weeks).sort((a, b) => b.weekStart.localeCompare(a.weekStart));
    const build = async (start: string) => {
        if (building)
            return;
        setBuilding(start);
        setError(false);
        try {
            await onBuildWeek(start);
        }
        catch {
            setError(true);
        }
        finally {
            setBuilding(null);
        }
    };
    return <ScrollView contentContainerStyle={styles.content}>
    <Text style={styles.title}>Итоги</Text>
    {building && <View style={[styles.card, {
                    alignItems: 'center'
                }]}>
        <Pet growth={petGrowth(Object.keys(state.reports).length)} mood="calm" size={120} showProgress={false}/>
        <Text style={styles.headline}>Собираю неделю…</Text>
        </View>}
    {error && <Text style={styles.caption}>Не получилось собрать итог. Попробуй ещё раз.</Text>}
    {offer && <View style={styles.card}>
        <Text style={styles.headline}>Собрать итог недели {formatWeek(offer.weekStart)}</Text>
        <Button title="Собрать" disabled={!!building} onPress={() => void build(offer.weekStart)}/>
        </View>}
    <View style={styles.card}>
        <Text style={styles.headline}>Неделя идёт: {count(currentReports.length, ['отчёт', 'отчёта', 'отчётов'])}</Text>
        <Text style={styles.caption}>Итог будет неполным</Text>
        <Button title="Собрать сейчас" secondary disabled={!currentReports.length || !!building} onPress={() => void build(current)}/>
        </View>
    {weeks.map(w => {
            const stale = weekIsStale(state, w.weekStart);
            const incomplete = addDays(w.weekStart, 6) > w.createdAt.slice(0, 10);
            return <View style={styles.card} key={w.weekStart}>
        <Text style={styles.caption}>{formatWeek(w.weekStart)}{incomplete ? ' · неполная неделя' : ''}</Text>
        <Text style={styles.weekHeadline}>{w.headline}</Text>
        {w.highlights.map((item, i) => <Text style={styles.body} key={`${i}-${item}`}>• {item}</Text>)}
        {w.wins.map((item, i) => <Text style={styles.gold} key={`${i}-${item}`}>★ {item}</Text>)}
        <Text style={[styles.caption, {
                        marginTop: 12
                    }]}>{count(w.stats.reports, ['отчёт', 'отчёта', 'отчётов'])} · средняя {number(w.stats.avgScore)}
                      · лучший день {w.stats.bestDay ? formatDay(w.stats.bestDay, now.date) : '—'} · серия {w.stats.streak}</Text>
        {stale && <View>
        <Text style={[styles.caption, {
                            marginTop: 12
                        }]}>Отчёты менялись. Пересобрать?</Text>
        <Button title="Пересобрать" secondary disabled={!!building} onPress={() => void build(w.weekStart)}/>
        </View>}
        <Button title="Поделиться" secondary onPress={() => weekShare(w)}/>
      </View>;
        })}
    {!weeks.length && <Text style={styles.empty}>Здесь появятся итоги недель</Text>}
  </ScrollView>;
}
