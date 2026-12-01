#!/usr/bin/env python3
"""Локальный сервер для сценариев симулятора, без сторонних пакетов."""
import datetime
import json
import re
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Handler(BaseHTTPRequestHandler):
    def log_message(self, _format, *args):
        # Стандартный журнал может содержать адрес запроса, поэтому он выключен.
        pass

    def do_POST(self):
        if self.path != '/macros/s/TEST/exec':
            self.send_error(404)
            return
        try:
            size = int(self.headers.get('Content-Length', '0'))
            body = json.loads(self.rfile.read(size))
            if not isinstance(body, dict):
                raise ValueError('Ожидался объект')
        except (ValueError, json.JSONDecodeError):
            self.respond({'ok': False, 'error': 'Неверный запрос'})
            return
        action = body.get('action')
        log_action = action if action in ('version', 'parse') else 'unknown'
        text = body.get('text') if isinstance(body.get('text'), str) else ''
        log = Path('sim-out/mock-server.log')
        log.parent.mkdir(parents=True, exist_ok=True)
        with log.open('a', encoding='utf-8', newline='\n') as out:
            out.write(f'{datetime.datetime.now().isoformat(timespec="seconds")} {log_action} {len(text)}\n')
        if body.get('key') != 'test':
            self.respond({'ok': False, 'error': 'Неверный ключ'})
            return
        if action == 'version':
            self.respond({'ok': True, 'data': {
                'version': '1', 'today': datetime.date.today().isoformat(), 'syncError': '',
            }})
            return
        if action != 'parse':
            self.respond({'ok': False, 'error': 'Неизвестное действие'})
            return
        if 'бухгалтер' in text.lower():
            time.sleep(25)
        schema = body.get('schema') if isinstance(body.get('schema'), dict) else {}
        props = schema.get('properties') if isinstance(schema.get('properties'), dict) else {}
        if 'highlights' in props:
            highlights = re.findall(r'^Главное:\s*(.+)$', text, flags=re.MULTILINE)[:4]
            reply = {'headline': 'Неделя прошла ровно', 'highlights': highlights, 'wins': []}
        else:
            sentences = [s.strip() for s in re.split(r'[.!?]+', text) if s.strip()]
            done = [s for s in sentences if not re.match(r'^Завтра\b', s, re.IGNORECASE)]
            tomorrow = [re.sub(r'^Завтра\s*', '', s, flags=re.IGNORECASE) for s in sentences
                        if re.match(r'^Завтра\b', s, re.IGNORECASE)]
            wins = [s for s in done if re.search(r'свёл|договорил|сделал', s, re.IGNORECASE)][:3]
            reply = {'headline': sentences[0] if sentences else '', 'done': done, 'tomorrow': tomorrow, 'wins': wins}
        self.respond({'ok': True, 'data': {'reply': json.dumps(reply, ensure_ascii=False)}})

    def respond(self, value):
        payload = json.dumps(value, ensure_ascii=False).encode('utf-8')
        try:
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
        except (BrokenPipeError, ConnectionResetError):
            pass


if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', 8787), Handler).serve_forever()
