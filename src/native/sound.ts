import { createAudioPlayer } from 'expo-audio';
const sources = { spark: require('../../assets/sounds/spark.wav'), hatch: require('../../assets/sounds/hatch.wav'), save: require('../../assets/sounds/save.wav') };
export function playSound(name: keyof typeof sources, enabled: boolean): void { if (!enabled) return; try { const player = createAudioPlayer(sources[name]); player.play(); setTimeout(() => player.remove(), 5000); } catch {} }
