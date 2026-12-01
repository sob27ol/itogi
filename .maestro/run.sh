#!/bin/bash
# Запуск сценариев на симуляторе iPhone (облачный Мак GitHub). Пишет всё в sim-out/:
# shots/ — снимки экрана, video/ — видео каждого сценария, maestro/ — вывод Maestro, app.log — журнал приложения,
# summary.txt — что прошло и что нет, notifications.txt — запланированные напоминания, crash/ — отчёты о падениях.
set -u
# Управление заданиями включено: иначе фоновая запись видео не получает SIGINT и не останавливается.
set -m
ROOT=$(pwd)
OUT="$ROOT/sim-out"
mkdir -p "$OUT/shots" "$OUT/video" "$OUT/maestro" "$OUT/crash"
python3 .maestro/mock-server.py &
MOCKPID=$!
trap 'kill "$MOCKPID" 2>/dev/null || true' EXIT
sleep 1
if ! kill -0 "$MOCKPID" 2>/dev/null; then
  echo "Мок-сервер не запустился" >&2
  exit 1
fi
APP=$(ls -d build/Build/Products/Release-iphonesimulator/*.app | head -n 1)
echo "App: $APP" | tee "$OUT/summary.txt"

# Часовой пояс для проверки: Москва (симулятор берёт пояс у Мака при запуске).
sudo systemsetup -settimezone Europe/Moscow >/dev/null 2>&1 || true

UDID=$(xcrun simctl list devices available -j | python3 -c '
import json, re, sys
devices = json.load(sys.stdin)["devices"]
phones = [(rt, d) for rt, ds in devices.items() if "iOS" in rt for d in ds if d["name"].startswith("iPhone")]
def score(item):
    rt, d = item
    version = [int(v) for v in re.findall(r"\d+", rt)]
    m = re.match(r"iPhone (\d+) Pro Max$", d["name"])
    return (version, 1 if m else 0, int(m.group(1)) if m else 0)
phones.sort(key=score)
rt, d = phones[-1]
print(d["udid"])
print("Device:", d["name"], rt, file=sys.stderr)
' 2>>"$OUT/summary.txt")
echo "UDID: $UDID" | tee -a "$OUT/summary.txt"

xcrun simctl boot "$UDID"
xcrun simctl bootstatus "$UDID" -b >/dev/null
xcrun simctl install "$UDID" "$APP"
{ xcodebuild -version | head -n 1; maestro --version 2>&1 | tail -n 1; java -version 2>&1 | head -n 1; } | tee -a "$OUT/summary.txt"
DEV="$HOME/Library/Developer/CoreSimulator/Devices/$UDID"

xcrun simctl spawn "$UDID" log stream --level debug --style compact --predicate 'process == "Itogi"' > "$OUT/app.log" 2>&1 &
LOGPID=$!

# Логический день «Итогов» кончается в 04:00.
TODAY=$(TZ=Europe/Moscow date -v-4H +%Y-%m-%d)
echo "Moscow now: $(TZ=Europe/Moscow date '+%Y-%m-%d %H:%M'), logical today: $TODAY" | tee -a "$OUT/summary.txt"

run_flow() {
  local name=$1
  local start
  start=$(date +%s)
  echo "=== $name" | tee -a "$OUT/summary.txt"
  xcrun simctl io "$UDID" recordVideo --codec=h264 --force "$OUT/video/$name.mp4" >/dev/null 2>&1 &
  local vid=$!
  sleep 1
  if maestro --device "$UDID" test --test-output-dir "$OUT/shots" --debug-output "$OUT/maestro/$name" ".maestro/$name.yaml" \
      > "$OUT/maestro/$name.txt" 2>&1; then
    echo "OK $name ($(( $(date +%s) - start )) s)" | tee -a "$OUT/summary.txt"
  else
    echo "FAILED $name ($(( $(date +%s) - start )) s)" | tee -a "$OUT/summary.txt"
    tail -n 30 "$OUT/maestro/$name.txt" | tee -a "$OUT/summary.txt"
    find "$OUT/maestro/$name" -name 'maestro.log' -exec tail -n 40 {} \; 2>/dev/null | tee -a "$OUT/summary.txt"
  fi
  kill -INT "$vid" 2>/dev/null
  wait "$vid" 2>/dev/null
}

dump_notifications() {
  echo "----- $1" >> "$OUT/notifications.txt"
  find "$DEV/data/Library/UserNotifications" -type f 2>/dev/null | while read -r f; do
    echo "# ${f#$DEV/}" >> "$OUT/notifications.txt"
    plutil -p "$f" 2>/dev/null | head -n 600 >> "$OUT/notifications.txt"
  done
}

run_flow 01-first-launch
run_flow 02-server-connect
run_flow 03-first-report
dump_notifications "после первого отчёта"
run_flow 04-crash-recovery
run_flow 05-add-and-close
run_flow 05b-reparse
run_flow 06-tabs
run_flow 07-settings
run_flow 08-restart

# Напоминание с ответом одной фразой: приложение уходит в фон, симулятор получает уведомление категории evening.
run_flow 09a-to-background
cat > "$OUT/push.json" <<EOF
{
  "aps":{"alert":{"title":"Как прошёл день?","body":"Ответь одной фразой"},"category":"evening","sound":"default"},
  "body":{"reportDate":"$TODAY"}
}
EOF
xcrun simctl push "$UDID" com.itogi.app "$OUT/push.json" 2>&1 | tee -a "$OUT/summary.txt"
run_flow 09b-quick-reply

run_flow 10-delete-report
dump_notifications "в конце"

sleep 2
kill "$LOGPID" 2>/dev/null
cp ~/Library/Logs/DiagnosticReports/Itogi* "$OUT/crash/" 2>/dev/null || true
ls -la ~/Library/Logs/DiagnosticReports/ > "$OUT/crash/list.txt" 2>&1 || true
# Снимки сценариев (имена вида 01-02-...) собираются в shots/ одним списком, где бы Maestro их ни сохранила.
find "$OUT/shots" "$OUT/maestro" "$ROOT/.maestro" "$HOME/.maestro/tests" \
  -type f -name '[0-9][0-9]-[0-9][0-9]-*.png' 2>/dev/null | while read -r f; do
  [ "$(dirname "$f")" = "$OUT/shots" ] || mv -f "$f" "$OUT/shots/"
done
echo "Screenshots: $(ls "$OUT/shots" | wc -l)" | tee -a "$OUT/summary.txt"
# Снимки уменьшаются, чтобы ветка с результатами была лёгкой.
sips -Z 1100 "$OUT"/shots/*.png >/dev/null 2>&1 || true
# Видео ужимаются встроенным в macOS avconvert: так результаты скачиваются на ПК в разы быстрее.
for v in "$OUT"/video/*.mp4; do
  [ -f "$v" ] || continue
  avconvert --source "$v" --preset Preset960x540 --output "${v%.mp4}-s.mp4" --replace >/dev/null 2>>"$OUT/avconvert.txt" \
    && mv -f "${v%.mp4}-s.mp4" "$v" || rm -f "${v%.mp4}-s.mp4"
done
du -sh "$OUT/video" | tee -a "$OUT/summary.txt"
# GitHub не принимает файлы больше 100 МБ.
find "$OUT" -type f -size +90M -print -delete | tee -a "$OUT/summary.txt"
grep -c FAILED "$OUT/summary.txt" > "$OUT/failed-count.txt" || true
exit 0
