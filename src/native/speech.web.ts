import { DEMO_TRANSCRIPT } from '../demo/state';
export type SpeechCallbacks = { words?: string[]; onText: (text: string) => void; onVolume?: (value: number) => void; onError?: (error: string) => void; onEnd?: () => void };
let timer: ReturnType<typeof setInterval> | null = null; let callbacks: SpeechCallbacks | null = null;
export async function requestSpeechPermission(): Promise<boolean> { return true; }
export function startSpeech(options: SpeechCallbacks): void { stopSpeech(); callbacks = options; const words = DEMO_TRANSCRIPT.split(' '); let index = 0; timer = setInterval(() => { index++; options.onText(words.slice(0, index).join(' ')); options.onVolume?.(0.25 + 0.6 * Math.abs(Math.sin(index))); if (index >= words.length) { if (timer) clearInterval(timer); timer = null; callbacks = null; options.onVolume?.(0); options.onEnd?.(); } }, 5000 / words.length); }
export function stopSpeech(): void { if (timer) clearInterval(timer); timer = null; callbacks?.onVolume?.(0); callbacks = null; }
