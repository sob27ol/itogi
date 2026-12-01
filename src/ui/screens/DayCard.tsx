import { ScrollView,Text,View } from 'react-native';
import type { DayCard,LocalNow } from '../../core/index';
import { petGrowth,plural,streakOf } from '../../core/index';
import { Button } from '../components/Controls';
import { s } from '../components/styles';
import { Flame } from '../Icons';
import { Pet } from '../Pet';
type Props = {
    card: DayCard;
    now: LocalNow;
    showParts: number;
    onClose: () => void;
};
export function DayCard(props: Props) {
    const { card, now, showParts, onClose } = props;
    return <ScrollView contentContainerStyle={s.cardBody}>
        <Text style={s.eyebrow}>ТВОЙ ДЕНЬ ЗАПИСАН</Text>
        <Pet growth={petGrowth(streakOf(card.state, now).totalReports, card.state.settings.petName)} mood="happy" line="Вот это вечер!"
          size={165} showProgress={false}/>
        <View style={s.cardStreak}>
        <Flame size={42}/>
        <Text style={s.streakNumber}>{card.streak}</Text>
        </View>
        <Text style={s.streakLabel}>{plural(card.streak, ['день', 'дня', 'дней'])} подряд</Text>
        <View style={s.rewardBox}>{card.sparks.parts.slice(0, showParts).map((part, i) => <View style={s.rewardRow} key={i}>
        <Text style={s.body}>{part.label}</Text>
        <Text style={s.gold}>+{part.value} ✦</Text>
        </View>)}{showParts >= card.sparks.parts.length && <Text style={s.rewardTotal}>+{card.sparks.total} ✦</Text>}</View>

        <Text style={s.cardHeadline}>{card.state.reports[card.date]?.headline}</Text>{card.state.reports[card.date]?.wins.map((x, i) =>
          <Text style={s.gold} key={i}>★ {x}</Text>)}{card.state.reports[card.date]?.score != null && <Text
          style={s.muted}>Оценка дня · {card.state.reports[card.date].score}/10</Text>}<Button title="Класс!" onPress={onClose}/>
        </ScrollView>;
}
