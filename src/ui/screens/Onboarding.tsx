import { ScrollView,Text,View } from 'react-native';
import { petGrowth } from '../../core/index';
import { Button,SmallButton } from '../components/Controls';
import { s } from '../components/styles';
import { Pet } from '../Pet';
type Props = {
    petName: string;
    granted: { notifications: boolean; speech: boolean };
    serverReady: boolean;
    onNotification: () => void;
    onSpeech: () => void;
    onSettings: () => void;
    onStart: () => void;
};
export function Onboarding(props: Props) {
    const { petName, granted, serverReady, onNotification, onSpeech, onSettings, onStart } = props;
    const done = <Text style={s.gold}>✓ Готово</Text>;
    return <ScrollView contentContainerStyle={s.onboarding}>
        <Text style={s.eyebrow}>ПЕРВЫЙ ОГОНЁК</Text>
        <Pet growth={petGrowth(0, petName)} mood="calm" line="Привет!" size={230} showProgress={false}/>
        <Text style={s.onboardTitle}>Это {petName}</Text>
        <Text style={s.onboardText}>Он вылупится, когда ты расскажешь про первый вечер</Text>
        <View style={s.box}>
        <View style={s.setupRow}>
        <Text style={s.body}>Напоминания в 20:00</Text>
        {granted.notifications ? done : <SmallButton title="Разрешить" onPress={onNotification}/>}
        </View>
        <View style={s.setupRow}>
        <Text style={s.body}>Распознавание речи</Text>
        {granted.speech ? done : <SmallButton title="Разрешить" onPress={onSpeech}/>}
        </View>
        <View style={s.setupRow}>
        <Text style={s.body}>Сервер для разбора</Text>
        {serverReady ? done : <SmallButton title="Подключить" onPress={onSettings}/>}
        </View>
        <Text style={s.caption}>Каждый шаг можно пропустить</Text>
        </View>
        <Button title="Рассказать про первый день" onPress={onStart}/>
        </ScrollView>;
}
