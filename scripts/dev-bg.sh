#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUN_DIR="$ROOT_DIR/.run"
LOG_DIR="$RUN_DIR/logs"

BACKEND_PID_FILE="$RUN_DIR/backend.pid"
WEB_PID_FILE="$RUN_DIR/web.pid"
BACKEND_LOG_FILE="$LOG_DIR/backend.log"
WEB_LOG_FILE="$LOG_DIR/web.log"

BACKEND_PORT="${BACKEND_PORT:-3001}"
WEB_PORT="${WEB_PORT:-3000}"
WEB_HOST="${WEB_HOST:-127.0.0.1}"
BACKEND_TARGET="${VITE_BACKEND_TARGET:-http://127.0.0.1:${BACKEND_PORT}}"

usage() {
  cat <<EOF
Uso:
  scripts/dev-bg.sh start
  scripts/dev-bg.sh stop
  scripts/dev-bg.sh restart
  scripts/dev-bg.sh status
  scripts/dev-bg.sh logs [backend|web]

Variaveis opcionais:
  BACKEND_PORT=3001
  WEB_PORT=3000
  WEB_HOST=127.0.0.1
  VITE_BACKEND_TARGET=http://127.0.0.1:3001
EOF
}

ensure_dirs() {
  mkdir -p "$LOG_DIR"
}

spawn_detached() {
  local log_file="$1"
  shift

  LOG_FILE="$log_file" WORK_DIR="$ROOT_DIR" node -e '
    const { spawn } = require("node:child_process");
    const fs = require("node:fs");

    const logFd = fs.openSync(process.env.LOG_FILE, "a");
    const child = spawn(process.argv[1], process.argv.slice(2), {
      cwd: process.env.WORK_DIR,
      detached: true,
      env: process.env,
      stdio: ["ignore", logFd, logFd]
    });

    child.unref();
    process.stdout.write(String(child.pid));
  ' "$@"
}

read_pid() {
  local pid_file="$1"
  if [[ -f "$pid_file" ]]; then
    tr -d '[:space:]' < "$pid_file"
  fi
}

is_running() {
  local pid="${1:-}"
  [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null
}

port_in_use() {
  local port="$1"
  lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1
}

assert_port_free() {
  local label="$1"
  local port="$2"
  local pid_file="$3"
  local pid

  cleanup_pid_file "$pid_file"
  pid="$(read_pid "$pid_file")"

  if is_running "$pid"; then
    return
  fi

  if port_in_use "$port"; then
    echo "porta $port ja esta em uso; nao foi possivel iniciar $label" >&2
    exit 1
  fi
}

cleanup_pid_file() {
  local pid_file="$1"
  local pid
  pid="$(read_pid "$pid_file")"

  if [[ -n "$pid" ]] && ! is_running "$pid"; then
    rm -f "$pid_file"
  fi
}

start_backend() {
  cleanup_pid_file "$BACKEND_PID_FILE"

  local pid
  pid="$(read_pid "$BACKEND_PID_FILE")"
  if is_running "$pid"; then
    echo "backend ja esta rodando (pid $pid)"
    return
  fi

  : > "$BACKEND_LOG_FILE"
  pid="$(PORT="$BACKEND_PORT" spawn_detached "$BACKEND_LOG_FILE" pnpm --filter backend dev)"
  echo "$pid" > "$BACKEND_PID_FILE"
  echo "backend iniciado em background (pid $pid, porta $BACKEND_PORT)"
}

start_web() {
  cleanup_pid_file "$WEB_PID_FILE"

  local pid
  pid="$(read_pid "$WEB_PID_FILE")"
  if is_running "$pid"; then
    echo "web ja esta rodando (pid $pid)"
    return
  fi

  : > "$WEB_LOG_FILE"
  pid="$(VITE_BACKEND_TARGET="$BACKEND_TARGET" spawn_detached "$WEB_LOG_FILE" pnpm --filter web exec vite --host "$WEB_HOST" --port "$WEB_PORT")"
  echo "$pid" > "$WEB_PID_FILE"
  echo "web iniciado em background (pid $pid, url http://$WEB_HOST:$WEB_PORT)"
}

stop_process() {
  local label="$1"
  local pid_file="$2"
  local pid
  pid="$(read_pid "$pid_file")"

  if ! is_running "$pid"; then
    rm -f "$pid_file"
    echo "$label nao esta rodando"
    return
  fi

  kill "$pid" 2>/dev/null || true

  for _ in 1 2 3 4 5 6 7 8 9 10; do
    if ! is_running "$pid"; then
      rm -f "$pid_file"
      echo "$label parado"
      return
    fi
    sleep 1
  done

  kill -9 "$pid" 2>/dev/null || true
  rm -f "$pid_file"
  echo "$label finalizado com kill -9"
}

show_status() {
  cleanup_pid_file "$BACKEND_PID_FILE"
  cleanup_pid_file "$WEB_PID_FILE"

  local backend_pid web_pid
  backend_pid="$(read_pid "$BACKEND_PID_FILE")"
  web_pid="$(read_pid "$WEB_PID_FILE")"

  if is_running "$backend_pid"; then
    echo "backend: rodando (pid $backend_pid) http://127.0.0.1:$BACKEND_PORT"
  else
    echo "backend: parado"
  fi

  if is_running "$web_pid"; then
    echo "web: rodando (pid $web_pid) http://$WEB_HOST:$WEB_PORT"
  else
    echo "web: parado"
  fi

  echo "logs:"
  echo "  $BACKEND_LOG_FILE"
  echo "  $WEB_LOG_FILE"
}

show_logs() {
  local target="${1:-all}"

  ensure_dirs

  case "$target" in
    backend)
      tail -f "$BACKEND_LOG_FILE"
      ;;
    web)
      tail -f "$WEB_LOG_FILE"
      ;;
    all)
      tail -f "$BACKEND_LOG_FILE" "$WEB_LOG_FILE"
      ;;
    *)
      echo "alvo de log invalido: $target" >&2
      exit 1
      ;;
  esac
}

command_name="${1:-}"

case "$command_name" in
  start)
    ensure_dirs
    assert_port_free "backend" "$BACKEND_PORT" "$BACKEND_PID_FILE"
    assert_port_free "web" "$WEB_PORT" "$WEB_PID_FILE"
    start_backend
    start_web
    show_status
    ;;
  stop)
    stop_process "web" "$WEB_PID_FILE"
    stop_process "backend" "$BACKEND_PID_FILE"
    ;;
  restart)
    "$0" stop
    "$0" start
    ;;
  status)
    ensure_dirs
    show_status
    ;;
  logs)
    show_logs "${2:-all}"
    ;;
  *)
    usage
    exit 1
    ;;
esac
