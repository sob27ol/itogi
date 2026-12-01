import { ExpoSpeechRecognitionModule as Speech } from 'expo-speech-recognition';
import { SPEECH_CONTEXT } from '../core';
export type SpeechCallbacks = { words?: string[]; onText: (text: string) => void; onVolume?: (value: number) => void; onError?: (error: string) => void; onEnd?: () => void };
let active = false; let prefix = ''; let segment = ''; let context: string[] = SPEECH_CONTEXT; let callbacks: SpeechCallbacks | null = null;
let subscriptions: { remove: () => void }[] = [];
let restart: ReturnType<typeof setTimeout> | null = null;
export async function requestSpeechPermission(): Promise<boolean> { return (await Speech.requestPermissionsAsync()).granted; }
function begin() { Speech.start({ lang: 'ru-RU', interimResults: true, continuous: true, addsPunctuation: true, requiresOnDeviceRecognition: Speech.supportsOnDeviceRecognition(), contextualStrings: context, volumeChangeEventOptions: { enabled: true, intervalMillis: 100 } }); }
export function startSpeech(options: SpeechCallbacks): void {
  if (active) stopSpeech(); prefix = ''; segment = ''; callbacks = options; active = true;
  context = [...SPEECH_CONTEXT, ...(options.words ?? [])];
  subscriptions = [
    Speech.addListener('result', event => { segment = event.results[0]?.transcript ?? segment; options.onText([prefix, segment].filter(Boolean).join(' ')); }),
    Speech.addListener('volumechange', event => options.onVolume?.(Math.max(0, Math.min(1, event.value / 10)))),
    Speech.addListener('error', event => { if (event.error !== 'no-speech' && event.error !== 'speech-timeout' && event.error !== 'aborted') { active = false; options.onError?.(event.message || event.error); } }),
    Speech.addListener('end', () => { if (active) { prefix = [prefix, segment].filter(Boolean).join(' '); segment = ''; restart = setTimeout(() => { if (active) begin(); }, 250); } else { cleanup(); options.onEnd?.(); } }),
  ];
  begin();
}
function cleanup() { if (restart) clearTimeout(restart); restart = null; subscriptions.forEach(s => s.remove()); subscriptions = []; callbacks = null; }
export function stopSpeech(): void { if (!active && !callbacks) return; active = false; if (restart) { const done = callbacks?.onEnd; cleanup(); done?.(); return; } Speech.stop(); }
