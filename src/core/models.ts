import type { VoiceModelId } from './types.ts';

// Закреплённые версии файлов на Hugging Face.
export const MODELS = {
  'qwen35-4b': {
    label: 'Точная',
    file: 'Qwen3.5-4B-Q4_K_M.gguf',
    url: 'https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/resolve/e87f176479d0855a907a41277aca2f8ee7a09523/Qwen3.5-4B-Q4_K_M.gguf',
    bytes: 2740937888,
    sha256: '00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4',
  },
  'qwen35-2b': {
    label: 'Лёгкая',
    file: 'Qwen3.5-2B-Q4_K_M.gguf',
    url: 'https://huggingface.co/unsloth/Qwen3.5-2B-GGUF/resolve/f6d5376be1edb4d416d56da11e5397a961aca8ae/Qwen3.5-2B-Q4_K_M.gguf',
    bytes: 1280835840,
    sha256: 'aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223',
  },
} as const satisfies Record<VoiceModelId, { label: string; file: string; url: string; bytes: number; sha256: string }>;

/**
 * Для отчётов нужна точная модель: на стенде лёгкая путала факты («40к» вместо 140 тысяч) и придумывала события.
 * Лёгкая — только если памяти телефона меньше 7,5 ГБ, с предупреждением в настройках.
 */
export function defaultModel(totalMemoryBytes: number | null): VoiceModelId {
  return totalMemoryBytes !== null && totalMemoryBytes < 7_500_000_000 ? 'qwen35-2b' : 'qwen35-4b';
}

export const LIGHT_MODEL_WARNING = 'Лёгкая модель быстрее, но иногда путает цифры и имена. Проверяй отчёт перед сохранением.';
