import { LinearGradient } from 'expo-linear-gradient';
import { Animated,KeyboardAvoidingView,Platform,ScrollView,Text,TextInput,View } from 'react-native';
import { formatLongDay,QUESTIONS,streakOf } from '../../core/index';
import { Button,Heading,SmallButton } from '../components/Controls';
import { s } from '../components/styles';
import { Icon } from '../Icons';
type Props = {
    recordDate: string;
    info: ReturnType<typeof streakOf>;
    setRecordDate: (date: string) => void;
    typing: boolean;
    entryText: string;
    volume: number;
    question: number;
    questionOpacity: Animated.Value;
    speechError: string;
    onClose: () => void;
    onText: (value: string) => void;
    onFinish: () => void;
    onTyping: () => void;
};
export function Record(props: Props) {
    const { recordDate, info, setRecordDate, typing, entryText, volume, question, questionOpacity, speechError, onClose, onText,
      onFinish, onTyping } = props;
    return <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Heading title={`${recordDate === info.backfillDate ? 'Вчера' : 'Вечер'}, ${formatLongDay(recordDate).split(', ')[1]}`}
          close={onClose}/>
        <ScrollView contentContainerStyle={s.recordBody} keyboardShouldPersistTaps="handled">
          {info.backfillDate && <View style={s.pills}>
        <SmallButton title={recordDate === info.backfillDate ? '✓ За вчера' : 'За вчера'} onPress={() =>
          setRecordDate(info.backfillDate!)}/>
        <SmallButton title={recordDate === info.today ? '✓ За сегодня' : 'За сегодня'} onPress={() => setRecordDate(info.today)}/>
        </View>}
          {!typing && <>
        <Animated.Text style={[s.question, {
                    opacity: questionOpacity
                }]}>{entryText || question < 0 ? 'Я слушаю тебя' : QUESTIONS[question]}</Animated.Text>
        <View style={s.micAura}>
        <View style={[s.micRing, {
                    transform: [{
                            scale: 1 + Math.max(0, Math.min(0.15, volume / 100))
                        }]
                }]}>
        <LinearGradient colors={['#FF8A3D', '#FFC94D']} style={s.mic}>
        <Icon name="mic" size={46} color="#FFFFFF"/>
        </LinearGradient>
        </View>
        </View>
        <Text style={s.live}>{entryText || 'Расскажи, как прошёл твой день'}</Text>
        </>}
          {typing && <TextInput autoFocus multiline value={entryText} onChangeText={onText} placeholder="Как прошёл твой день?"
            placeholderTextColor="#817BA5" style={s.textArea}/>}
          {!!speechError && <Text style={s.muted}>{speechError}</Text>}
        </ScrollView>
        <View style={s.footer}>
        <Button title="Готово" disabled={!entryText.trim()} onPress={onFinish}/>{!typing && <SmallButton title="Печатать вместо голоса"
          onPress={onTyping}/>}</View>
      </KeyboardAvoidingView>;
}
