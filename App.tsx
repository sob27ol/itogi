import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState as NativeAppState, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text,
  TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Button, SmallButton, Heading } from './src/ui/components/Controls';
import { s } from './src/ui/components/styles';
import { Evening } from './src/ui/screens/Evening';
import { Record } from './src/ui/screens/Record';
import { Writing } from './src/ui/screens/Writing';
import { Report as ReportScreen } from './src/ui/screens/Report';
import { DayCard as DayCardScreen } from './src/ui/screens/DayCard';
import { CelebrationScreen } from './src/ui/screens/Celebrations';
import { Onboarding } from './src/ui/screens/Onboarding';
import { addEntry, addWin, applyGlossary, buildServerDayRequest, buildServerWeekRequest, cleanPetName, dayCard, deleteReport,
  formatDay, formatLongDay,
  freezeNotice, localNow, needsModel, parseDayReply, parseTime, parseWeekReply, petGrowth, petLine, petMood, plainDraft, plainWeek,
  plural, QUESTIONS, removeWin, saveWeek, scoreLevel, streakOf, totalSparks, updateReport, weekReports, weekStart, weekStats,
  weekToBuild, weekday, splitForServer, mergeDrafts, pendingServerText, reparseEntries, } from './src/core/index';
import type { AppState, DayCard, DayDraft, LocalNow, PetStage, Report } from './src/core/index';
import { demoPreset, type DemoPreset } from './src/demo/state';
import { Sky } from './src/ui/Sky';
import { Pet } from './src/ui/Pet';
import { Icon, Flame } from './src/ui/Icons';
import { Secondary, Settings } from './src/ui/Secondary';
import { colors, scoreColors } from './src/ui/theme';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { loadState, saveState, flushState, drainQueued, getOnboarded, setOnboarded, savePending, readPending, clearPending,
  type PendingEntry } from './src/native/storage';
import { initializeNotifications, requestNotificationPermission, syncReminders, onRecordRequest } from './src/native/notify';
import { registerBackground } from './src/native/background';
import { requestSpeechPermission, startSpeech, stopSpeech } from './src/native/speech';
import { getServer, serverParse } from './src/native/server';
import { playSound } from './src/native/sound';
import { haptic } from './src/native/haptics';
type Tab = 'evening' | 'history' | 'weeks' | 'wins';
type Screen = 'tabs' | 'record' | 'writing' | 'report' | 'card' | 'settings' | 'onboarding';
const stamp = () => new Date().toISOString();
const demo = Platform.OS === 'web';
async function parseStory(text: string, words: string[]): Promise<DayDraft> {
    const drafts: DayDraft[] = [];
    for (const part of splitForServer(applyGlossary(text))) {
        const parsed = parseDayReply((await serverParse(buildServerDayRequest(part, words))).reply);
        if (!parsed) throw new Error('Сервер вернул неполный ответ');
        drafts.push(parsed);
    }
    return mergeDrafts(drafts);
}
function Main() {
    const initial = demoPreset('evening', localNow());
    const [state, setState] = useState<AppState>(initial.state);
    const stateRef = useRef(state);
    stateRef.current = state;
    const [now, setNow] = useState<LocalNow>(demo ? initial.now : localNow());
    const nowRef = useRef(now);
    nowRef.current = now;
    const [ready, setReady] = useState(demo);
    const [screen, setScreen] = useState<Screen>('tabs');
    // Куда вернуться из настроек: на главную или обратно в первый запуск.
    const [settingsBack, setSettingsBack] = useState<Screen>('tabs');
    const [granted, setGranted] = useState({ notifications: false, speech: false });
    const screenRef = useRef(screen);
    screenRef.current = screen;
    const [tab, setTab] = useState<Tab>('evening');
    const [recordDate, setRecordDate] = useState(now.date);
    const [entryText, setEntryText] = useState('');
    const entryRef = useRef('');
    const [entrySource, setEntrySource] = useState<'voice' | 'text'>('voice');
    const sourceRef = useRef<'voice' | 'text'>('voice');
    const dateRef = useRef(recordDate);
    dateRef.current = recordDate;
    const [typing, setTyping] = useState(false);
    const [volume, setVolume] = useState(0);
    const [question, setQuestion] = useState(0);
    const [serverReady, setServerReady] = useState(demo);
    const [reparsing, setReparsing] = useState(false);
    const [draftState, setDraftState] = useState<AppState | null>(null);
    // Разбор на сервере идёт до 45 с: результат кладём в самый свежий черновик, чтобы не затереть правки за это время.
    const draftRef = useRef(draftState);
    draftRef.current = draftState;
    const [reportDate, setReportDate] = useState('');
    const [newReport, setNewReport] = useState(false);
    const [reportNotice, setReportNotice] = useState('');
    const [showEntries, setShowEntries] = useState(false);
    const [ownWin, setOwnWin] = useState('');
    const [card, setCard] = useState<DayCard | null>(null);
    const [celebrationIndex, setCelebrationIndex] = useState(0);
    const [previousStage, setPreviousStage] = useState<PetStage>('egg');
    const [showParts, setShowParts] = useState(0);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [toast, setToast] = useState('');
    const [speechError, setSpeechError] = useState('');
    const processing = useRef(false);
    const autoFinish = useRef(false);
    const transition = useRef(new Animated.Value(1)).current;
    const questionOpacity = useRef(new Animated.Value(1)).current;
    const commit = useCallback((next: AppState) => { stateRef.current = next; setState(next); if (!demo) {
        saveState(next);
        void syncReminders(next).catch(() => undefined);
    } }, []);
    useEffect(() => {
        if (demo)
            return;
        let mounted = true;
        void (async () => {
            await initializeNotifications().catch(() => undefined);
            await registerBackground().catch(() => undefined);
            setServerReady(!!await getServer().catch(() => null));
            let loaded = await drainQueued().catch(() => loadState());
            // Запись, которую не успели записать в отчёт (приложение упало или закрылось посреди разбора).
            const pending = await readPending().catch(() => null);
            const recovered = !!pending && !loaded.reports[pending.date]?.entries.some(e => e.at === pending.at && e.text === pending.text);
            if (pending && recovered)
                loaded = addEntry(loaded, pending.date, pending.draft ?? plainDraft(pending.text), { at: pending.at, text: pending.text,
                  source: pending.source, ...(needsModel(pending.text) && pending.structured !== 'model'
                    ? { needsServer: true as const } : {}) }, pending.structured ?? 'plain');
            const onboarded = await getOnboarded();
            if (!mounted)
                return;
            stateRef.current = loaded;
            setState(loaded);
            setNow(localNow());
            setReady(true);
            if (pending) {
                saveState(loaded);
                await flushState().catch(() => undefined);
                await clearPending().catch(() => undefined);
            }
            if (!onboarded && !Object.keys(loaded.reports).length)
                setScreen('onboarding');
            const notice = freezeNotice(loaded, localNow());
            const messages: string[] = [];
            if (recovered)
                messages.push('Прошлая запись сохранилась в отчёте.');
            if (notice) {
                commit(notice.state);
                messages.push(`Заморозка спасла серию · ${notice.streak}`);
            }
            if (messages.length)
                setToast(messages.join(' '));
            void syncReminders(loaded).catch(() => undefined);
        })();
        const sub = NativeAppState.addEventListener('change', status => {
            if (status === 'active')
                void (async () => { const next = await drainQueued(); setNow(localNow()); commit(next); })().catch(() => undefined);
            else
                void flushState().catch(() => undefined);
        });
        return () => { mounted = false; sub.remove(); void flushState(); };
    }, [commit]);
    useEffect(() => { transition.setValue(0); Animated.timing(transition, { toValue: 1, duration: 200, useNativeDriver: true
      }).start(); }, [screen, tab, transition]);
    useEffect(() => {
        if (screen !== 'record')
            return;
        questionOpacity.setValue(1);
        const timers = [6000, 12000, 18000].map(delay => setTimeout(() => {
            if (entryRef.current.trim())
                return;
            Animated.timing(questionOpacity, { toValue: 0, duration: 250, useNativeDriver: true }).start(({ finished }) => {
                if (!finished || entryRef.current.trim())
                    return;
                setQuestion(v => (v + 1) % QUESTIONS.length);
                Animated.timing(questionOpacity, { toValue: 1, duration: 250, useNativeDriver: true }).start();
            });
        }, delay));
        timers.push(setTimeout(() => setQuestion(-1), 20000));
        return () => { timers.forEach(clearTimeout); questionOpacity.stopAnimation(); questionOpacity.setValue(1); };
    }, [screen, questionOpacity]);
    useEffect(() => {
        if (entryText.trim()) {
            questionOpacity.stopAnimation();
            questionOpacity.setValue(1);
        }
    }, [entryText, questionOpacity]);
    useEffect(() => {
        if (screen !== 'card' || !card || celebrationIndex < card.celebrations.length)
            return;
        setShowParts(0);
        void playSound('save', state.settings.sound);
        void haptic('success', state.settings.haptics);
        const ids = card.sparks.parts.map((_, i) => setTimeout(() => { setShowParts(i + 1); void playSound('spark',
          state.settings.sound); void haptic('light', state.settings.haptics); }, 250 * (i + 1)));
        return () => ids.forEach(clearTimeout);
    }, [screen, card, celebrationIndex]);
    useEffect(() => { if (!toast)
        return; const t = setTimeout(() => setToast(''), Math.max(4500, toast.length * 70)); return () => clearTimeout(t); }, [toast]);
    const finish = useCallback(async (value?: string) => {
        const text = (value ?? entryRef.current).trim();
        if (!text || processing.current)
            return;
        processing.current = true;
        autoFinish.current = false;
        stopSpeech();
        const date = dateRef.current;
        const pending: PendingEntry = { date, text, source: sourceRef.current, at: stamp() };
        setScreen('writing');
        await savePending(pending).catch(() => undefined);
        let draft: DayDraft = plainDraft(text);
        let structured: 'plain' | 'model' = 'plain';
        let notice = '';
        if (needsModel(text)) {
            if (await getServer().catch(() => null)) {
                await activateKeepAwakeAsync('itogi-server').catch(() => undefined);
                try {
                    draft = await parseStory(text, stateRef.current.settings.words);
                    structured = 'model';
                } catch (error) {
                    const reason = error instanceof Error ? error.message : 'неизвестная ошибка';
                    notice = `Не получилось разобрать на сервере: ${reason}. Сохранил как сказано, разобрать можно кнопкой ниже.`;
                } finally {
                    try { deactivateKeepAwake('itogi-server'); } catch { /* Уже выключено. */ }
                }
            } else {
                notice = 'Сохранил как сказано. Чтобы рассказы разбирала нейросеть, подключи сервер в настройках.';
            }
        }
        await savePending({ ...pending, draft, structured }).catch(() => undefined);
        const next = addEntry(stateRef.current, date, draft, { at: pending.at, text, source: pending.source,
          ...(needsModel(text) && structured === 'plain' ? { needsServer: true as const } : {}) }, structured);
        setDraftState(next);
        setReportDate(date);
        setNewReport(true);
        setReportNotice(notice);
        setShowEntries(false);
        setOwnWin('');
        setScreen('report');
        processing.current = false;
    }, []);
    const beginRecord = useCallback((date?: string, textMode = false) => {
        const info = streakOf(stateRef.current, nowRef.current);
        const d = date ?? info.backfillDate ?? info.today;
        dateRef.current = d;
        setRecordDate(d);
        entryRef.current = '';
        setEntryText('');
        setTyping(textMode);
        sourceRef.current = textMode ? 'text' : 'voice';
        setEntrySource(textMode ? 'text' : 'voice');
        setSpeechError('');
        setQuestion(0);
        setScreen('record');
        autoFinish.current = demo && !textMode;
        if (!textMode)
            void (async () => { try {
                if (!await requestSpeechPermission())
                    throw new Error('Нет разрешения');
                startSpeech({ words: stateRef.current.settings.words, onText: text => { entryRef.current = text;
                  setEntryText(text); }, onVolume: setVolume, onError:
                  setSpeechError, onEnd: () => { if (autoFinish.current && entryRef.current)
                        void finish(entryRef.current); } });
            }
            catch {
                setSpeechError('Не удалось включить микрофон. Можно напечатать.');
                setTyping(true);
                sourceRef.current = 'text';
                setEntrySource('text');
            } })();
    }, [finish]);
    useEffect(() => {
        const route = (url: string) => { if (url.startsWith('itogi://record'))
            beginRecord();
        else if (url.startsWith('itogi://today')) {
            setTab('evening');
            setScreen('tabs');
        } };
        const off = onRecordRequest(date => beginRecord(date));
        const sub = Linking.addEventListener('url', event => route(event.url));
        void Linking.getInitialURL().then(url => { if (url)
            route(url); });
        return () => { off(); sub.remove(); };
    }, [beginRecord]);
    const chooseDemo = (preset: DemoPreset) => {
        stopSpeech();
        const next = demoPreset(preset, localNow());
        setNow(next.now);
        nowRef.current = next.now;
        commit(next.state);
        setTab('evening');
        setCard(null);
        setScreen(next.onboarded ? 'tabs' : 'onboarding');
    };
    const buildWeek = useCallback(async (start: string, snapshot?: AppState) => {
        const base = snapshot ?? stateRef.current;
        const reports = weekReports(base, start);
        if (!reports.length)
            return;
        let draft = plainWeek(reports);
        let structured: 'plain' | 'model' = 'plain';
        if (await getServer().catch(() => null)) {
            try {
                const reply = parseWeekReply((await serverParse(buildServerWeekRequest(reports))).reply);
                if (reply) { draft = reply; structured = 'model'; }
            } catch { /* Сохраняем простой итог. */ }
        }
        const current = stateRef.current;
        commit(saveWeek(current, { weekStart: start, ...draft, stats: weekStats(current, start, nowRef.current), reportDates:
          reports.map(r => r.date), structured, createdAt: stamp() }));
    }, [commit]);
    /** Отчёт записан в хранилище, значит запасная копия записи больше не нужна. */
    const persistPending = () => { void flushState().then(() => clearPending()).catch(() => undefined); };
    /** Новый отчёт закрыли крестиком: рассказ всё равно сохраняется, праздники покажутся при следующем сохранении. */
    const closeReport = () => {
        if (newReport && draftState) {
            commit(draftState);
            persistPending();
        }
        setScreen('tabs');
    };
    const save = () => {
        if (!draftState)
            return;
        if (!newReport) {
            commit(draftState);
            setScreen('tabs');
            return;
        }
        const result = dayCard(draftState, reportDate, now);
        setPreviousStage(draftState.seen.petStage);
        setCelebrationIndex(0);
        commit(result.state);
        persistPending();
        setCard(result);
        setScreen('card');
        if (weekday(reportDate) === 0 && weekToBuild(result.state, reportDate)?.reason === 'sunday')
            void buildWeek(weekStart(reportDate), result.state);
    };
    const updateDraft = (next: AppState) => { setDraftState(next); if (!newReport)
        commit(next); };
    const openReport = (date: string) => { setDraftState(stateRef.current); setReportDate(date); setNewReport(false);
      setReportNotice(''); setShowEntries(false); setOwnWin(''); setScreen('report'); };
    const reparse = async () => {
        if (!draftState || !report || reparsing) return;
        setReparsing(true);
        setReportNotice('');
        await activateKeepAwakeAsync('itogi-server').catch(() => undefined);
        const date = reportDate;
        try {
            const parsed = await parseStory(pendingServerText(report), draftState.settings.words);
            const latest = draftRef.current;
            if (latest) updateDraft(reparseEntries(latest, date, parsed, stamp()));
        } catch (error) {
            setReportNotice(error instanceof Error ? error.message : 'Не получилось разобрать запись');
        } finally {
            try { deactivateKeepAwake('itogi-server'); } catch { /* Уже выключено. */ }
            setReparsing(false);
        }
    };
    const info = streakOf(state, now);
    const growth = petGrowth(info.totalReports, state.settings.petName);
    const mood = petMood(now, info, parseTime(state.settings.reminderTime));
    const line = petLine(mood, info.today);
    const report: Report | undefined = draftState?.reports[reportDate];
    const update = (patch: Parameters<typeof updateReport>[2]) => { if (draftState)
        updateDraft(updateReport(draftState, reportDate, patch, stamp())); };
    const patchLine = (key: 'done' | 'tomorrow', index: number, value: string) => { if (!draftState || !report)
        return; const list = [...report[key]]; list[index] = value; const changed = { ...report, [key]: list, updatedAt: stamp() };
          updateDraft({ ...draftState, reports: { ...draftState.reports, [reportDate]: changed } }); };
    const chooseWin = (text: string) => { if (draftState)
        updateDraft(addWin(draftState, reportDate, text, stamp()).state); };
    if (!ready)
        return <Sky>
        <View style={s.center}>
        <Text style={s.muted}>Загружаю…</Text>
        </View>
        </Sky>;
    return <Sky>
        <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
    <Animated.View style={[s.flex, { opacity: transition, transform: [{ translateY: transition.interpolate({ inputRange: [0, 1],
      outputRange: [12, 0] }) }] }]}>
      {screen === 'tabs' && <>
        {tab === 'evening' ? <Evening state={state} info={info} growth={growth} mood={mood} line={line} beginRecord={beginRecord}
          openReport={openReport} onSettings={() => { setSettingsBack('tabs'); setScreen('settings'); }}/>
          : <Secondary tab={tab} state={state} now={now}
          onOpenReport={openReport} onUpdateState={commit} onBuildWeek={buildWeek}/>}
        <View style={s.tabs}>{([['evening', 'moon', 'Вечер'], ['history', 'calendar', 'История'], ['weeks', 'bars', 'Итоги'], ['wins',
          'star', 'Победы']] as const).map(([id, iconName, title]) => <Pressable key={id} accessibilityRole="button" onPress={() =>
          setTab(id)} style={s.tab}>
        <Icon name={iconName} size={23} color={tab === id ? '#FFC94D' : '#817BA5'}/>
        <Text style={[s.tabLabel, tab === id && s.tabActive]}>{title}</Text>
        </Pressable>)}</View>
      </>}
      {screen === 'settings' && <Settings state={state} now={now} onUpdateState={commit} onClose={() => setScreen(settingsBack)}
        onDemo={chooseDemo} onServerChange={setServerReady}/>}
      {screen === 'record' && <Record recordDate={recordDate} info={info} setRecordDate={setRecordDate} typing={typing}
        entryText={entryText} volume={volume} question={question} questionOpacity={questionOpacity} speechError={speechError}
        onClose={() => { autoFinish.current = false; stopSpeech(); setScreen('tabs'); }} onText={value => { entryRef.current = value;
        setEntryText(value); }} onFinish={() => void finish()} onTyping={() => {
                autoFinish.current = false;
                stopSpeech();
                setTyping(true);
                sourceRef.current = 'text';
                setEntrySource('text');
            }}/>}
      {screen === 'writing' && <Writing growth={growth} petName={cleanPetName(state.settings.petName)}/>}
      {screen === 'report' && report && draftState && <ReportScreen report={report} draftState={draftState} reportDate={reportDate}
        info={info} reportNotice={reportNotice} updateDraft={updateDraft} patchLine={patchLine} update={update} chooseWin={chooseWin}
        ownWin={ownWin} setOwnWin={setOwnWin} showEntries={showEntries} setShowEntries={setShowEntries} newReport={newReport}
        save={save} onClose={closeReport} onDelete={() => setConfirmDelete(true)}
        serverReady={serverReady} reparsing={reparsing} onReparse={() => void reparse()}/>}
      {screen === 'card' && card && (celebrationIndex < card.celebrations.length
        ? <CelebrationScreen key={celebrationIndex} celebration={card.celebrations[celebrationIndex]}
            petName={cleanPetName(card.state.settings.petName)} previousStage={previousStage} sound={state.settings.sound}
            haptics={state.settings.haptics} onNext={() => setCelebrationIndex(i => i + 1)}
            onSkip={() => setCelebrationIndex(card.celebrations.length)} />
        : <DayCardScreen card={card} now={now} showParts={showParts} onClose={() => {
            setTab('evening');
            setScreen('tabs');
          }} />)}
      {screen === 'onboarding' && <Onboarding petName={cleanPetName(state.settings.petName)} granted={granted}
        serverReady={serverReady}
        onNotification={() => void requestNotificationPermission().then(ok => setGranted(g => ({ ...g, notifications: ok })))
          .catch(() => undefined)}
        onSpeech={() => void requestSpeechPermission().then(ok => setGranted(g => ({ ...g, speech: ok }))).catch(() => undefined)}
        onSettings={() => { setSettingsBack('onboarding'); setScreen('settings'); }}
        onStart={() => { if (!demo)
            void setOnboarded(); beginRecord(); }}/>}
      {confirmDelete && <View style={s.overlay}>
        <View style={s.dialog}>
        <Text style={s.boxTitle}>Удалить отчёт?</Text>
        <Text style={s.muted}>Запись и победы за этот день тоже удалятся.</Text>
        <Button title="Удалить" onPress={() => { commit(deleteReport(stateRef.current, reportDate)); setConfirmDelete(false);
          setScreen('tabs'); }}/>
        <Button secondary title="Отмена" onPress={() => setConfirmDelete(false)}/>
        </View>
        </View>}
      {!!toast && <View style={s.toast}>
        <Text style={s.body}>{toast}</Text>
        </View>}
    </Animated.View>
  </SafeAreaView>
        </Sky>;
}
export default function App() { return <SafeAreaProvider>
        <View style={s.page}>
        <View style={s.phone}>
        <Main />
        </View>
        </View>
        </SafeAreaProvider>; }
