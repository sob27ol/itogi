import React, { useEffect, useState } from 'react';
import { AppState as NativeAppState, Linking, Modal, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { cleanPetName, cleanWords, formatTime, parseTime, updateSettings } from '../../core/index';
import type { AppState, ServerLink } from '../../core/index';
import { connectServer, disconnectServer, getServer } from '../../native/server';
import { pickBackup, shareBackup } from '../../native/backup';
import { notificationPermissionDenied, requestNotificationPermission } from '../../native/notify';
import { Button, colors, styles } from '../components/secondary';
import type { DemoPreset, SettingsProps } from '../components/secondaryTypes';
import { BackTap } from './BackTap';
export function Settings({ state, onUpdateState, onClose, onDemo, actions, onServerChange }: SettingsProps) {
    const [showTime, setShowTime] = useState(false);
    const [showBackTap, setShowBackTap] = useState(false);
    const [copied, setCopied] = useState(false);
    const [petName, setPetName] = useState(state.settings.petName);
    const [backup, setBackup] = useState<AppState | null>(null);
    const [message, setMessage] = useState('');
    const [notificationsDenied, setNotificationsDenied] = useState(false);
    const [server, setServer] = useState<ServerLink | null>(null);
    const [link, setLink] = useState('');
    const [serverError, setServerError] = useState('');
    const [checking, setChecking] = useState(false);
    useEffect(() => { void getServer().then(value => {
        setServer(value);
        onServerChange?.(!!value);
    }).catch(() => undefined); }, []);
    const connect = async () => {
        setChecking(true);
        setServerError('');
        try {
            const value = await connectServer(link);
            setServer(value);
            setLink('');
            onServerChange?.(true);
        } catch (error) {
            setServerError(error instanceof Error ? error.message : 'Не получилось подключить сервер');
        } finally { setChecking(false); }
    };
    const disconnect = async () => {
        try { await disconnectServer(); setServer(null); onServerChange?.(false); }
        catch { setServerError('Не получилось отключить сервер'); }
    };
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
        <TextInput accessibilityLabel="Свои слова" value={words} onChangeText={setWords} placeholder="Например: Лада, проект Маяк"
          placeholderTextColor={colors.muted} multiline submitBehavior="blurAndSubmit" returnKeyType="done" onBlur={saveWords}
          onSubmitEditing={saveWords} style={[styles.petNameInput, { minHeight: 64, textAlignVertical: 'top' }]}/>
        <Text style={styles.caption}>
          Имена и названия через запятую: так голос и нейросеть напишут их правильно. Хранятся только на телефоне
        </Text>
      </View>
      <Text style={styles.section}>Разбор рассказов</Text>
      <View style={styles.card}>
        {server ? <>
          <Text style={styles.headline}>Сервер подключён ✓</Text>
          <Text style={styles.caption}>script.google.com/…/exec</Text>
          <Button title="Отключить" secondary onPress={() => void disconnect()}/>
        </> : <>
          <TextInput accessibilityLabel="Ссылка на сервер" value={link} onChangeText={setLink}
            placeholder="https://script.google.com/macros/s/…/exec?k=…" placeholderTextColor={colors.muted}
            autoCapitalize="none" autoCorrect={false} keyboardType="url" textContentType="URL" style={styles.petNameInput}/>
          <Button title={checking ? 'Проверяю…' : 'Подключить'} disabled={checking} onPress={() => void connect()}/>
        </>}
        {!!serverError && <Text style={styles.caption}>{serverError}</Text>}
        <Text style={styles.caption}>
          Рассказ уходит на твой сервер „Мои задачи“ и в Claude. Ключ нейросети хранится на сервере, не в телефоне.
        </Text>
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
