import * as SecureStore from 'expo-secure-store';
import { parseLink, safeMessage } from '../core';
import type { ServerLink, ServerRequest } from '../core';

const SLOT = 'itogi.server-link.v1';
const OPTIONS = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };
const TEST_BASE = process.env.EXPO_PUBLIC_TEST_SERVER;
let cached: ServerLink | null | undefined;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

export async function getServer(): Promise<ServerLink | null> {
  if (cached !== undefined) return cached;
  const value = await SecureStore.getItemAsync(SLOT, OPTIONS);
  if (!value) return cached = null;
  try { return cached = parseLink(value, TEST_BASE); } catch { return cached = null; }
}

async function request(access: ServerLink, body: object, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => { reject(new Error(`Сервер не ответил за ${timeoutMs / 1000} секунд`)); controller.abort(); }, timeoutMs);
  });
  try {
    return await Promise.race([timeout, (async () => {
      let response: Response;
      try {
        response = await fetch(access.baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...body, key: access.key }), redirect: 'follow', signal: controller.signal });
      } catch { throw new Error('Не удалось связаться с сервером. Проверь интернет'); }
      let data: unknown;
      try { data = await response.json(); } catch { throw new Error(`Сервер ответил не JSON (HTTP ${response.status})`); }
      if (record(data) && data.ok === true && 'data' in data) return data.data;
      if (record(data) && data.ok === false) {
        const message = safeMessage(data.error, access.key, 'Сервер отклонил запрос');
        const unescaped = message.replace(/\\\//g, '/').replace(/(?:%[0-9a-f]{2})+/gi, block => {
          try { return decodeURIComponent(block); } catch { return block; }
        });
        throw new Error(/https?:\/\//i.test(unescaped) ? 'Сервер отклонил запрос' : message);
      }
      throw new Error('Сервер вернул неполный ответ');
    })()]);
  } finally { clearTimeout(timer!); }
}

export async function connectServer(text: string): Promise<ServerLink> {
  const access = parseLink(text, TEST_BASE);
  const data = await request(access, { action: 'version' }, 20_000);
  if (!record(data) || typeof data.version !== 'string' || typeof data.today !== 'string' || typeof data.syncError !== 'string') {
    throw new Error('Сервер вернул неполный ответ');
  }
  try { await SecureStore.setItemAsync(SLOT, text, OPTIONS); }
  catch { throw new Error('Не получилось сохранить подключение'); }
  cached = access;
  return access;
}
export async function disconnectServer(): Promise<void> {
  await SecureStore.deleteItemAsync(SLOT, OPTIONS);
  cached = null;
}
export async function serverParse(input: ServerRequest, timeoutMs = 45_000): Promise<{ reply: string; model?: string; ms?: number }> {
  const access = await getServer();
  if (!access) throw new Error('Сервер не подключён');
  const data = await request(access, { action: 'parse', ...input }, timeoutMs);
  if (!record(data) || typeof data.reply !== 'string') throw new Error('Сервер вернул неполный ответ');
  return { reply: data.reply, ...(typeof data.model === 'string' ? { model: data.model } : {}),
    ...(typeof data.ms === 'number' ? { ms: data.ms } : {}) };
}
