// Синтез коротких звуков карточки дня в WAV (свои, без чужих лицензий). node tools/make-sounds.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const RATE = 44100;

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.max(-1, Math.min(1, s)) * 32767 | 0, i * 2));
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVE', 8);
  head.write('fmt ', 12); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22);
  head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34);
  head.write('data', 36); head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}

/** Колокольчик: основной тон и обертоны с быстрым затуханием. */
function bell(out, start, freq, dur, gain) {
  const n = Math.floor(dur * RATE);
  const s0 = Math.floor(start * RATE);
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const env = Math.min(1, t / 0.004) * Math.exp(-t * (5 / dur));
    const v = Math.sin(2 * Math.PI * freq * t) + 0.45 * Math.sin(2 * Math.PI * freq * 2.76 * t) * Math.exp(-t * 8) + 0.2 * Math.sin(2 * Math.PI * freq * 5.4 * t) * Math.exp(-t * 14);
    out[s0 + i] = (out[s0 + i] || 0) + v * env * gain;
  }
}

function render(total, fn) {
  const out = new Array(Math.floor(total * RATE)).fill(0);
  fn(out);
  const peak = Math.max(...out.map(Math.abs)) || 1;
  return out.map(v => (v / peak) * 0.8);
}

const note = m => 440 * 2 ** ((m - 69) / 12);
mkdirSync(new URL('../assets/sounds/', import.meta.url), { recursive: true });
const save = (name, samples) => writeFileSync(new URL(`../assets/sounds/${name}.wav`, import.meta.url), wav(samples));

// Искра: один яркий короткий звон.
save('spark', render(0.35, o => { bell(o, 0, note(93), 0.3, 1); }));
// Сохранение: восходящее арпеджио до-ми-соль-до.
save('save', render(1.1, o => { [84, 88, 91, 96].forEach((m, i) => bell(o, i * 0.085, note(m), 0.8, 1 - i * 0.1)); }));
// Вылупление и рост: мерцающий подъём и аккорд.
save('hatch', render(1.8, o => {
  for (let i = 0; i < 14; i++) bell(o, i * 0.05, note(79 + i * 1.5), 0.25, 0.35);
  [84, 88, 91, 96, 100].forEach(m => bell(o, 0.72, note(m), 1.0, 0.5));
}));
console.log('assets/sounds: spark.wav, save.wav, hatch.wav');
