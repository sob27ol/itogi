import React, { useCallback, useState } from 'react';
import { Pressable,ScrollView,Text,TextInput,View } from 'react-native';
import type { AppState,Report } from '../../core/index';
import { formatDay,pendingServerText,removeWin,scoreLevel,streakOf } from '../../core/index';
import { Button,Heading,SmallButton } from '../components/Controls';
import { s } from '../components/styles';
import { scoreColors } from '../theme';
type Props = {
    report: Report;
    draftState: AppState;
    reportDate: string;
    info: ReturnType<typeof streakOf>;
    reportNotice: string;
    updateDraft: (state: AppState) => void;
    patchLine: (key: 'done' | 'tomorrow', index: number, value: string) => void;
    update: (patch: Partial<Report>) => void;
    chooseWin: (text: string) => void;
    ownWin: string;
    setOwnWin: (value: string) => void;
    showEntries: boolean;
    setShowEntries: (value: boolean) => void;
    newReport: boolean;
    save: () => void;
    onClose: () => void;
    onDelete: () => void;
    serverReady: boolean;
    reparsing: boolean;
    onReparse: () => void;
};
export function Report(props: Props) {
    const { report, draftState, reportDate, info, reportNotice, updateDraft, patchLine, update, chooseWin, ownWin, setOwnWin,
      showEntries, setShowEntries, newReport, save, onClose, onDelete, serverReady, reparsing, onReparse } = props;
    return <>
        <Heading title={formatDay(reportDate, info.today)} close={onClose}/>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.reportBody}>
        {!!reportNotice && <View style={s.notice}>
        <Text style={s.muted}>{reportNotice}</Text>
        </View>}
        <Text style={s.section}>Главное</Text>
        <TextInput multiline value={report.headline} onChangeText={v => {
            const r = {
                ...report,
                headline: v,
                updatedAt: new Date().toISOString()
            };
            updateDraft({
                ...draftState,
                reports: {
                    ...draftState.reports,
                    [reportDate]: r
                }
            });
        }} style={s.headlineInput} placeholder="Главное за день" placeholderTextColor="#817BA5"/>
        {(['done', 'tomorrow'] as const).map(key => <View key={key}>
        <Text style={s.section}>{key === 'done' ? 'Что сделал' : 'На завтра'}</Text>{report[key].map((x, i) => <View style={s.inputRow}
          key={i}>
        <Text style={s.bullet}>•</Text>
        <ReportLine value={x} onChangeText={v => patchLine(key, i, v)} />
        <Pressable style={s.remove} accessibilityLabel="Удалить строку" onPress={() => update({
                    [key]: report[key].filter((_, j) => i !== j)
                })}>
        <Text style={s.muted}>×</Text>
        </Pressable>
        </View>)}<SmallButton title={key === 'done' ? '+ строка' : '+ на завтра'} onPress={() => {
                const r = {
                    ...report,
                    [key]: [...report[key], '']
                };
                updateDraft({
                    ...draftState,
                    reports: {
                        ...draftState.reports,
                        [reportDate]: r
                    }
                });
            }}/>
        </View>)}
        {!!pendingServerText(report) && (serverReady
          ? <Pressable accessibilityRole="button" disabled={reparsing} onPress={onReparse}>
              <Text style={s.gold}>{reparsing ? 'Разбираю…' : 'Разобрать нейросетью'}</Text>
            </Pressable>
          : <Text style={s.caption}>Подключи сервер в настройках, чтобы разобрать запись</Text>)}
        <Text style={s.section}>Победы <Text style={s.caption}>до трёх</Text>
        </Text>
        <View style={s.winWrap}>{report.wins.map((x, i) => <Pressable key={i} style={s.win} onPress={() =>
          updateDraft(removeWin(draftState, reportDate, x, new Date().toISOString()))}>
        <Text style={s.winText}>★ {x}  ×</Text>
        </Pressable>)}{report.suggestedWins.map((x, i) => <Pressable key={i} style={[s.winSuggestion, report.wins.length >= 3 && {
                    opacity: 0.35
                }]} onPress={() => chooseWin(x)}>
        <Text style={s.winText}>+ {x}</Text>
        </Pressable>)}</View>
        <View style={s.inputRow}>
        <TextInput value={ownWin} onChangeText={setOwnWin} placeholder="+ своя победа" placeholderTextColor="#A99ACF"
          style={s.lineInput} onSubmitEditing={() => {
            chooseWin(ownWin);
            setOwnWin('');
        }}/>
        <SmallButton title="Добавить" onPress={() => {
            chooseWin(ownWin);
            setOwnWin('');
        }}/>
        </View>
        <Text style={s.section}>Оценка дня</Text>
        <View style={s.scores}>{Array.from({
            length: 10
        }, (_, i) => i + 1).map(n => <Pressable key={n} accessibilityLabel={`Оценка ${n}`} onPress={() => update({
                score: n
            })} style={[s.score, {
                    backgroundColor: scoreColors[scoreLevel(n)]
                }, report.score === n && s.scoreSelected]}>
        <Text style={s.scoreText}>{n}</Text>
        </Pressable>)}</View>
        <SmallButton title={showEntries ? 'Как было сказано  −' : 'Как было сказано  +'} onPress={() =>
          setShowEntries(!showEntries)}/>{showEntries && report.entries.map((entry, i) => <View key={i} style={s.entry}>
        <Text style={s.caption}>{new Date(entry.at).toLocaleTimeString('ru-RU', {
                hour: '2-digit',
                minute: '2-digit'
            })}</Text>
        <Text style={s.body}>{entry.text}</Text>
        </View>)}
        {!newReport && <SmallButton title="Удалить отчёт" onPress={onDelete}/>}
      </ScrollView>
        <View style={s.footer}>
        <Button title={newReport ? 'Сохранить' : 'Готово'} onPress={save}/>
        </View>
        </>;
}

function ReportLine({ value, onChangeText }: { value: string; onChangeText: (value: string) => void }) {
    const [height, setHeight] = useState(22);
    const onContentSizeChange = useCallback((event: { nativeEvent: { contentSize: { height: number } } }) => {
        setHeight(Math.max(22, event.nativeEvent.contentSize.height));
    }, []);
    return <TextInput multiline numberOfLines={1} value={value} onChangeText={onChangeText}
      onContentSizeChange={onContentSizeChange} style={[s.lineInput, { height }]} />;
}
