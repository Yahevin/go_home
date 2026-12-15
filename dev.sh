#!/usr/bin/env bash
# поднимает бекенд (uvicorn) и фронт (CRA) одной командой; запускается как `yarn dev`
# или `./dev.sh`. Ctrl+C гасит оба процесса; падение одного гасит второй.
# Прокси /api → localhost:8000 настроен в src/setupProxy.js
set -uo pipefail
cd "$(dirname "$0")"

back_pid=''
front_pid=''

cleanup() {
  trap - EXIT INT TERM
  [ -n "$front_pid" ] && kill "$front_pid" 2>/dev/null
  [ -n "$back_pid" ] && kill "$back_pid" 2>/dev/null
  wait 2>/dev/null
}
trap cleanup EXIT INT TERM

# exec в сабшелле: pid сабшелла становится pid самого uvicorn/react-scripts,
# чтобы kill в cleanup убивал процесс, а не обертку
(cd backend && exec uv run uvicorn app.main:app --port 8000 --reload) &
back_pid=$!

(exec node_modules/.bin/react-scripts start) &
front_pid=$!

echo 'бекенд: http://localhost:8000 (uvicorn, reload)'
echo 'фронт:   http://localhost:3000 (CRA, проксирует /api на 8000)'

# macOS bash 3.2 не умеет wait -n: опрашиваем оба процесса раз в секунду
while kill -0 "$back_pid" 2>/dev/null && kill -0 "$front_pid" 2>/dev/null; do
  sleep 1
done

echo
echo 'один из процессов упал - гасим второй'
exit 1
