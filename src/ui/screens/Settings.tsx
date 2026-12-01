import React, { useEffect, useState } from 'react';
import { AppState as NativeAppState, Linking, Modal, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { cleanPetName, cleanWords, defaultModel, formatTime, LIGHT_MODEL_WARNING, parseTime, updateSettings } from '../../core/index';
import type { AppState, VoiceModelId } from '../../core/index';
import { cancelModelDownload, deleteModel, downloadModel, getModelSafety, getModelStatus, pauseModelDownload, resetModelSafety,
  resumeModelDownload, subscribeModelDownload, totalMemory } from '../../native/llm';
import type { ModelDownloadState } from '../../native/llm';
import { pickBackup, shareBackup } from '../../native/backup';
import { notificationPermissionDenied, requestNotificationPermission } from '../../native/notify';
import { Button, colors, styles } from '../components/secondary';
import type { DemoPreset, SettingsProps } from '../components/secondaryTypes';
import { BackTap } from './BackTap';
export function Settings({ state, onUpdateState, onClose, onDemo, actions }: SettingsProps) {
    const [showTime, setShowTime] = useState(false);
    const [showBackTap, setShowBackTap] = useState(false);
    const [copied, setCopied] = useState(false);
    const [petName, setPetName] = useState(state.settings.petName);
    const [backup, setBackup] = useState<AppState | null>(null);
    const [message, setMessage] = useState('');
    const [notificationsDenied, setNotificationsDenied] = useState(false);
    const [safety, setSafety] = useState(getModelSafety);
    const lastFailure = safety.failures[safety.failures.length - 1];
    const patch = (value: Partial<AppState['settings']>) => onUpdateState(updateSettings(state, value));
    const savePetName = () => {
        const name = cleanPetName(petName);
        setPetName(name);
        patch({
            petName: name
        });
    };
    useEffect(() => {
        setPetName(state.settings.petName);
    }, [state.settings.petName]);
    const [words, setWords] = useState(state.settings.words.join(', '));
    const saveWords = () => {
        const list = cleanWords(words);
        setWords(list.join(', '));
        patch({
            words: list
        });
    };
    useEffect(() => {
        setWords(state.settings.words.join(', '));
    }, [state.settings.words]);
    const chosen = state.settings.model ?? defaultModel(totalMemory);
    const [model, setModel] = useState<ModelDownloadState>(() => ({
        id: chosen,
        status: getModelStatus(chosen)
    }));
    useEffect(() => {
        setModel({
            id: chosen,
            status: getModelStatus(chosen)
        });
        return subscribeModelDownload(update => {
            if (update.id === chosen)
                setModel(update);
        });
    }, [chosen]);
    useEffect(() => {
        if (Platform.OS === 'web')
            return;
        const refresh = () => {
            void notificationPermissionDenied().then(setNotificationsDenied).catch(() => { });
        };
        refresh();
        const subscription = NativeAppState.addEventListener('change', next => {
            if (next === 'active')
                refresh();
        });
        return () => subscription.remove();
    }, []);
    const run = (action: () => Promise<unknown>) => {
        setMessage('');
        void action().catch(error => setMessage(error instanceof Error ? error.message : 'Не получилось выполнить действие'));
    };
    const progress = model.progress?.totalBytes ? ` ${Math.round(model.progress.bytesWritten / model.progress.totalBytes * 100)} %` : '';
    const status = model.status === 'ready' ? 'Готова' : model.status === 'missing' ?
      `Не скачана · ${chosen === 'qwen35-4b' ? '2,7' : '1,3'} ГБ` :
      `${model.status === 'paused' ? 'Пауза' : 'Скачивается'}${progress}`;
    const date = new Date();
    date.setHours(Math.floor(parseTime(state.settings.reminderTime) / 60), parseTime(state.settings.reminderTime) % 60, 0, 0);
    return <ScrollView contentContainerStyle={styles.content}>
    <View style={styles.row}>
        <Text style={[styles.title, styles.grow]}>{showBackTap ? 'Двойное касание' : 'Настройки'}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Закрыть настройки" onPress={showBackTap ? () => setShowBackTap(false)
          : onClose} style={styles.arrow}>
        <Text style={styles.arrowText}>×</Text>
        </Pressable>
        </View>
    {showBackTap ? <BackTap copied={copied} setCopied={setCopied} /> : <>
      <Text style={styles.section}>Питомец</Text>
      <View style={styles.card}>
        <Text style={styles.body}>Имя питомца</Text>
        <TextInput accessibilityLabel="Имя питомца" value={petName} onChangeText={setPetName} placeholder="Космик"
          placeholderTextColor={colors.muted} maxLength={16} returnKeyType="done" onBlur={savePetName} onSubmitEditing={savePetName}
          style={styles.petNameInput}/>
      </View>
      <Text style={styles.section}>Напоминания</Text>
        <View style={styles.card}>
        <SettingToggle title="Напоминания" value={state.settings.reminders} onChange={v => {
                patch({
                    reminders: v
                });
                if (v)
                    void requestNotificationPermission().then(granted => setNotificationsDenied(!granted));
            }}/>
        <Pressable style={styles.settingRow} onPress={() => setShowTime(!showTime)}>
        <Text style={[styles.body, styles.grow]}>Первое напоминание</Text>
        <Text style={styles.pill}>{state.settings.reminderTime}</Text>
        </Pressable>
        {showTime && (Platform.OS === 'web' ? <ScrollView style={{
                    maxHeight: 180
                }} nestedScrollEnabled>
        <View style={styles.times}>{Array.from({
                    length: 96
                }, (_, i) => formatTime(i * 15)).map(t => <Pressable key={t} onPress={() => {
                        patch({
                            reminderTime: t
                        });
                        setShowTime(false);
                    }} style={styles.timeOption}>
        <Text style={styles.body}>{t}</Text>
        </Pressable>)}</View>
        </ScrollView> : <DateTimePicker value={date} mode="time" is24Hour display="spinner" minuteInterval={15} onChange={(_, value) => {
                    if (value)
                        patch({
                            reminderTime: formatTime(value.getHours() * 60 + value.getMinutes())
                        });
                }}/>)}
        <Text style={styles.caption}>Ещё через 1,5 часа и в 23:00, если отчёта нет</Text>
        <SettingToggle title="Утром напомнить дописать вчера" value={state.settings.morningNudge} onChange={v => patch({
                morningNudge: v
            })}/>
        {(notificationsDenied || actions?.notificationsDenied) && <View>
        <Text style={styles.caption}>Уведомления выключены в iPhone</Text>
        <Button title="Открыть настройки" secondary onPress={() => void Linking.openSettings()}/>
        </View>}
      </View>
      <Text style={styles.section}>Свои слова</Text>
      <View style={styles.card}>
        <TextInput accessibilityLabel="Свои слова" value={words} onChangeText={setWords} placeholder="Например: Катя, Figma, Озон"
          placeholderTextColor={colors.muted} multiline submitBehavior="blurAndSubmit" returnKeyType="done" onBlur={saveWords}
          onSubmitEditing={saveWords} style={[styles.petNameInput, { minHeight: 64, textAlignVertical: 'top' }]}/>
        <Text style={styles.caption}>Имена и названия через запятую: так голос и нейросеть напишут их правильно. Хранятся только на телефоне</Text>
      </View>
      <Text style={styles.section}>Нейросеть</Text>
        <View style={styles.card}>
        <Text style={styles.headline}>{actions?.modelStatus ?? status}</Text>
        <View style={styles.modelChoices}>{(['qwen35-4b', 'qwen35-2b'] as VoiceModelId[]).map(id => <Pressable key={id}
          disabled={model.status === 'downloading' || model.status === 'paused'} onPress={() => patch({
                    model: id
                })} style={[styles.modelChoice, chosen === id && styles.selected]}>
        <Text style={styles.body}>{id === 'qwen35-4b' ? 'Точная' : 'Лёгкая'}</Text>
        </Pressable>)}</View>{chosen === 'qwen35-2b' && <Text style={styles.caption}>{LIGHT_MODEL_WARNING}</Text>}<Text
          style={styles.caption}>Скачивай по Wi-Fi</Text>{model.error && <Text style={styles.caption}>{model.error}</Text>}
        {model.status === 'missing' && <Button title="Скачать" onPress={() => actions?.downloadModel ? actions.downloadModel() :
          run(() => downloadModel(chosen))}/>}
        {model.status === 'ready' && <Button title="Удалить" secondary onPress={() => actions?.removeModel ? actions.removeModel() :
          run(() => deleteModel(chosen))}/>}
        {model.status === 'downloading' && <Button title="Пауза" secondary onPress={() => run(pauseModelDownload)}/>}
        {model.status === 'paused' && <Button title="Продолжить" secondary onPress={() => run(resumeModelDownload)}/>}
        {(model.status === 'downloading' || model.status === 'paused') && <Button title="Отменить скачивание" secondary
          onPress={cancelModelDownload}/>}
        {lastFailure && <Text style={styles.caption}>
          {`Сбой ${new Date(lastFailure.at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}: ${
            lastFailure.step === 'load' ? 'при загрузке' : 'при разборе'}, ${lastFailure.gpu ? 'видеоядро' : 'процессор'}, ${
            lastFailure.id === 'qwen35-4b' ? 'Точная' : 'Лёгкая'}. ${safety.disabled ? 'Нейросеть отключена.' : safety.gpu ? ''
            : 'Сейчас разбор идёт на процессоре.'}`}
        </Text>}
        {(safety.disabled || !safety.gpu) && <Button title={safety.disabled ? 'Включить нейросеть снова' : 'Снова попробовать видеоядро'}
          secondary onPress={() => run(async () => setSafety(await resetModelSafety()))}/>}
      </View>
      <View style={styles.card}>
        <SettingToggle title="Звук" value={state.settings.sound} onChange={v => patch({
                sound: v
            })}/>
        <SettingToggle title="Вибрация" value={state.settings.haptics} onChange={v => patch({
                haptics: v
            })}/>
        <Pressable onPress={() => setShowBackTap(true)} style={styles.settingRow}>
        <Text style={styles.body}>Запись двойным тапом по крышке ›</Text>
        </Pressable>
        </View>
      <Text style={styles.section}>Данные</Text>
        <View style={styles.card}>
        <Button title="Сохранить копию" secondary onPress={() => actions?.exportData ? actions.exportData() : run(() =>
          shareBackup(state))}/>
        <Button title="Восстановить из копии" secondary onPress={() => actions?.importData ? actions.importData() : run(async () => {
                const imported = await pickBackup();
                if (imported)
                    setBackup(imported);
            })}/>
        </View>
      {!!message && <Text style={styles.caption}>{message}</Text>}
      {Platform.OS === 'web' && onDemo && <>
        <Text style={styles.section}>Демо</Text>
        <View style={styles.card}>{([['evening', 'Вечер'], ['first', 'Первый запуск'], ['morning', 'Утро, вчера пропущен'],
          ['comeback', 'Возвращение']] as [
                    DemoPreset,
                    string
                ][]).map(([id, label]) => <Button key={id} title={label} secondary onPress={() => onDemo(id)}/>)}</View>
        </>}
      <Text style={[styles.caption, {
                    textAlign: 'center',
                    marginVertical: 16
                }]}>Итоги 0.1</Text>
    </>}
    <Modal visible={backup !== null} transparent animationType="fade" onRequestClose={() => setBackup(null)}>
        <View style={styles.overlay}>
        <View style={styles.dialog}>
        <Text style={styles.weekHeadline}>Заменить всё на копию?</Text>
        <Text style={styles.body}>Текущие отчёты и настройки будут заменены данными из файла.</Text>
        <Button title="Заменить" onPress={() => {
            if (backup)
                onUpdateState(backup);
            setBackup(null);
        }}/>
        <Button title="Отмена" secondary onPress={() => setBackup(null)}/>
        </View>
        </View>
        </Modal>
  </ScrollView>;
}
function SettingToggle({ title, value, onChange }: {
    title: string;
    value: boolean;
    onChange: (value: boolean) => void;
}) {
    return <View style={styles.settingRow}>
        <Text style={[styles.body, styles.grow]}>{title}</Text>
        <Switch accessibilityLabel={title} value={value} onValueChange={onChange} thumbColor="#FFFFFF" ios_backgroundColor="#3A3360"
          {...(Platform.OS === 'web' ? { activeThumbColor: '#FFFFFF' } : {})}
          trackColor={{
            false: '#3A3360',
            true: '#8B5CF6'
        }}/>
        </View>;
}
