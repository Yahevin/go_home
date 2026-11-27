#!/usr/bin/env bash
# Деплой go_home на VPS: ревизия -> перенос -> сборка и запуск -> проверка.
# Запуск из корня репозитория:   bash deploy/vps.sh
# Порт снаружи (если 8080 занят): EXTERNAL_PORT=8081 bash deploy/vps.sh
# Пароль спросит интерактивно, либо передай в GO_SSH_PASS=...
set -euo pipefail

VPS=root@77.111.118.92
VPS_HOST=77.111.118.92
REMOTE_DIR=/opt/go_home
PORT="${EXTERNAL_PORT:-8080}"
DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(dirname "$DIR")"

if [[ -z "${GO_SSH_PASS:-}" ]]; then
  read -rsp "Пароль root@${VPS#*@}: " GO_SSH_PASS
  echo >&2
fi
export GO_SSH_PASS

wrap() { /usr/bin/expect -f "$DIR/pass.exp" "$@"; }

echo '== 0. Ревизия сервера'
wrap ssh -o StrictHostKeyChecking=accept-new "$VPS" '
  echo "-- занятые порты:"; ss -tlnp | grep LISTEN || echo "(пусто)";
  echo "-- docker:"; docker -v 2>/dev/null || echo "НЕТ - поставь: curl -fsSL https://get.docker.com | sh";
  docker compose version 2>/dev/null || true;
  echo "-- память:"; free -h | head -2;
  echo "-- диск:"; df -h / | tail -1'

echo "== 1. Перенос файлов в $REMOTE_DIR"
wrap ssh -o StrictHostKeyChecking=accept-new "$VPS" "mkdir -p $REMOTE_DIR"
wrap rsync -az --delete \
  --exclude node_modules --exclude .venv --exclude build --exclude .git \
  --exclude .idea --exclude .claude --exclude .pytest_cache --exclude __pycache__ \
  "$ROOT_DIR/" "$VPS:$REMOTE_DIR/"

echo '== 2. Сборка и запуск контейнеров (первый раз ~5-10 минут)'
wrap ssh "$VPS" "cd $REMOTE_DIR && EXTERNAL_PORT=$PORT docker compose up -d --build"

echo '== 3. Проверка'
sleep 5
curl -s "http://$VPS_HOST:$PORT/healthz" && echo
echo "Готово. Открой в браузере: http://$VPS_HOST:$PORT"
