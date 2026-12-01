import { DEMO_REPLY, demoNow, demoState } from '../demo/state';
import { localNow, parseLink } from '../core';
import type { ServerLink, ServerRequest } from '../core';

let access: ServerLink = { baseUrl: 'https://script.google.com/macros/s/DEMO/exec', key: 'demo' };
export async function getServer(): Promise<ServerLink | null> { return access; }
export async function connectServer(text: string): Promise<ServerLink> { return access = parseLink(text); }
export async function disconnectServer(): Promise<void> { /* В демо сервер всегда подключён. */ }
export async function serverParse(request: ServerRequest, _timeoutMs = 45_000): Promise<{ reply: string }> {
  await new Promise(resolve => setTimeout(resolve, 1500));
  if ('highlights' in (request.schema as { properties: Record<string, unknown> }).properties) {
    const week = Object.values(demoState(demoNow(localNow())).weeks)[0];
    return { reply: JSON.stringify(week ? { headline: week.headline, highlights: week.highlights, wins: week.wins }
      : { headline: 'Итоги недели', highlights: ['Сохранил итоги'], wins: [] }) };
  }
  return { reply: JSON.stringify(DEMO_REPLY) };
}
