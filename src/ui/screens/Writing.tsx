import { Text,View } from 'react-native';
import { petGrowth } from '../../core/index';
import { s } from '../components/styles';
import { Pet } from '../Pet';
type Props = {
    growth: ReturnType<typeof petGrowth>;
    phase: string;
    petName: string;
};
export function Writing(props: Props) {
    const { growth, phase, petName } = props;
    return <View style={s.writing}>
        <Pet growth={growth} mood="calm" line="Записываю твою историю" size={200} showProgress={false}/>
        <Text style={s.title}>{petName} пишет отчёт…</Text>
        <Text style={s.muted}>{phase}</Text>
        <Text style={s.dots}>✦  ·  ✦</Text>
        <Text style={s.caption}>Не сворачивай приложение, пока пишется отчёт. Рассказ уже сохранён</Text>
        </View>;
}
