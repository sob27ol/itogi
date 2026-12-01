import React from 'react';
import { Pressable,ScrollView,Text,View } from 'react-native';
import type { AppState } from '../../core/index';
import { formatLongDay,petGrowth,plural,streakOf,totalSparks } from '../../core/index';
import { Button,SmallButton } from '../components/Controls';
import { s } from '../components/styles';
import { Flame,Icon } from '../Icons';
import { Pet } from '../Pet';
type Props = {
    state: AppState;
    info: ReturnType<typeof streakOf>;
    growth: ReturnType<typeof petGrowth>;
    mood: React.ComponentProps<typeof Pet>['mood'];
    line: string;
    beginRecord: (date?: string, textMode?: boolean) => void;
    openReport: (date: string) => void;
    onSettings: () => void;
};
export function Evening(props: Props) {
    const { state, info, growth, mood, line, beginRecord, openReport, onSettings } = props;
    return <ScrollView contentContainerStyle={s.home} showsVerticalScrollIndicator={false}>
          <View style={s.topRow}>
        <View style={s.sparkPill}>
        <Text style={s.gold}>✦ {totalSparks(state, info)}</Text>
        </View>
        <Pressable accessibilityLabel="Настройки" onPress={onSettings} style={s.iconButton}>
        <Icon name="settings" size={23} color="#F4F1FF"/>
        </Pressable>
        </View>
          <Text style={s.date}>{formatLongDay(info.today)}</Text>
          <View style={s.streak}>
        <Flame size={42}/>
        <Text style={s.streakNumber}>{info.current}</Text>
        </View>
          <Text style={s.streakLabel}>{plural(info.current, ['день', 'дня', 'дней'])} подряд</Text>
          <View style={s.pills}>
        <View style={s.pill}>
        <Icon name="snowflake" size={15} color="#9DDEFF"/>
        <Text style={s.pillText}>{info.freezes ? `${info.freezes} ${plural(info.freezes, ['заморозка', 'заморозки', 'заморозок'])}` :
          `0 · ещё ${info.nextFreezeIn ?? 0} ${plural(info.nextFreezeIn ?? 0, ['день', 'дня', 'дней'])}`}</Text>
        </View>
        <View style={s.pill}>
        <Text style={s.pillText}>Рекорд {info.best}</Text>
        </View>
        </View>
          <Text style={s.todayStatus}>{info.todayDone ? 'Сегодня записан ✓' : 'Сегодня ещё не записан'}</Text>
          <Pet growth={growth} mood={mood} line={line} size={220}/>
          {info.backfillDate && <View style={s.box}>
        <Text style={s.boxTitle}>Вчера без итогов</Text>
        <Text style={s.muted}>До 12:00 можно дописать</Text>
        <SmallButton title="Дописать вчера →" onPress={() => beginRecord(info.backfillDate!)}/>
        </View>}
          {state.reports[info.today] ? <>
        <Pressable onPress={() => openReport(info.today)} style={s.box}>
        <Text style={s.eyebrow}>СЕГОДНЯ</Text>
        <Text style={s.boxTitle}>{state.reports[info.today].headline}</Text>{state.reports[info.today].done.slice(0, 3).map((x, i) =>
          <Text style={s.body} key={i}>· {x}</Text>)}{state.reports[info.today].wins.map((x, i) => <Text style={s.gold}
          key={i}>★ {x}</Text>)}</Pressable>
        <Button secondary title="Добавить к сегодня" onPress={() => beginRecord(info.today)}/>
        </> : <>
        <Button title="Рассказать про день" icon onPress={() => beginRecord()}/>
        <SmallButton title="Напечатать" onPress={() => beginRecord(undefined, true)}/>
        </>}
        </ScrollView>;
}
