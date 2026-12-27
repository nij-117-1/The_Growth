#!/usr/bin/env bash
# Share the local Growth app with testers through a public HTTPS tunnel.
#
#   scripts/share.sh            start app + login gate + tunnel (builds if needed)
#   scripts/share.sh --build    rebuild the production bundle first
#   scripts/share.sh --stop     stop what this script started
#
# Testers are listed in .share-testers, one per line:
#   username:password      (no ':' inside passwords)
# This login only opens the tunnel. Each tester then signs in to the app with their own account.
#
# Tunnel: uses cloudflared if installed, otherwise ssh to localhost.run (no install).
# Traffic passes through the tunnel provider. Keep this terminal open while testing.
set -euo pipefail

cd "$(dirname "$0")/.."

APP_PORT="${APP_PORT:-3994}"
SHARE_PORT="${SHARE_PORT:-8787}"
TESTERS_FILE="${TESTERS_FILE:-.share-testers}"
STATE_DIR=".share"
LOG_DIR="$STATE_DIR/logs"
APP_PID="$STATE_DIR/app.pid"
GATE_PID="$STATE_DIR/gate.pid"
TUNNEL_PID="$STATE_DIR/tunnel.pid"
mkdir -p "$LOG_DIR"

port_busy() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }

# Kill each process group we started (setsid makes each one its own group).
cleanup() {
  trap - EXIT INT TERM
  local f pid
  for f in "$TUNNEL_PID" "$GATE_PID" "$APP_PID"; do
    [[ -f "$f" ]] || continue
    pid="$(cat "$f")"
    kill -- -"$pid" 2>/dev/null || kill "$pid" 2>/dev/null || true
    rm -f "$f"
  done
}

if [[ "${1:-}" == "--stop" ]]; then
  cleanup
  echo "Stopped."
  exit 0
fi

FORCE_BUILD=0
[[ "${1:-}" == "--build" ]] && FORCE_BUILD=1

# 1. Tester list. Created with one login on first run.
if [[ ! -f "$TESTERS_FILE" ]]; then
  pw="$(head -c 64 /dev/urandom | tr -dc 'A-Za-z0-9' | head -c 14)"
  printf '# username:password   (no colons inside passwords)\ntester:%s\n' "$pw" > "$TESTERS_FILE"
  chmod 600 "$TESTERS_FILE"
  echo "Created $TESTERS_FILE with one login: tester / $pw"
  echo "Add more testers to that file (one per line). Changes apply to new requests immediately."
fi

# 2. Ports must be free, so we know the app binds only to 127.0.0.1.
for p in "$APP_PORT" "$SHARE_PORT"; do
  if port_busy "$p"; then
    echo "Port $p is already in use. Stop that process first (fuser -k $p/tcp)." >&2
    echo "A process already on $APP_PORT may listen on all interfaces and skip the login gate." >&2
    exit 1
  fi
done

# 3. Production build (the app must run with next start).
if [[ $FORCE_BUILD -eq 1 || ! -f .next/BUILD_ID ]]; then
  echo "Building production bundle..."
  npx next build
fi

# 4. App, bound to localhost only.
echo "Starting app on 127.0.0.1:$APP_PORT..."
NODE_ENV=production setsid npx next start -H 127.0.0.1 -p "$APP_PORT" > "$LOG_DIR/app.log" 2>&1 &
echo $! > "$APP_PID"
for _ in $(seq 1 90); do
  port_busy "$APP_PORT" && break
  sleep 1
done
port_busy "$APP_PORT" || { echo "App did not start. See $LOG_DIR/app.log" >&2; cleanup; exit 1; }

# 5. Login gate in front of the app.
APP_PORT="$APP_PORT" SHARE_PORT="$SHARE_PORT" TESTERS_FILE="$TESTERS_FILE" \
  setsid node scripts/share-gate.mjs > "$LOG_DIR/gate.log" 2>&1 &
echo $! > "$GATE_PID"
for _ in $(seq 1 20); do
  port_busy "$SHARE_PORT" && break
  sleep 0.5
done

trap cleanup EXIT INT TERM

# 6. Tunnel to the gate.
TUNNEL_LOG="$LOG_DIR/tunnel.log"
: > "$TUNNEL_LOG"
if command -v cloudflared >/dev/null 2>&1; then
  setsid cloudflared tunnel --no-autoupdate --url "http://127.0.0.1:$SHARE_PORT" > "$TUNNEL_LOG" 2>&1 &
  URL_RE='https://[a-z0-9-]+\.trycloudflare\.com'
else
  command -v ssh >/dev/null 2>&1 || { echo "Need cloudflared or ssh for a tunnel." >&2; exit 1; }
  setsid ssh -T -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 \
    -o ExitOnForwardFailure=yes -R "80:127.0.0.1:$SHARE_PORT" nokey@localhost.run \
    > "$TUNNEL_LOG" 2>&1 &
  # Only the tunnel host (*.lhr.life). Not the localhost.run promo links in the banner.
  URL_RE='https://[a-zA-Z0-9-]+\.[a-zA-Z0-9.-]*lhr\.life'
fi
echo $! > "$TUNNEL_PID"

echo "Waiting for the public address..."
url=""
for _ in $(seq 1 60); do
  url="$(grep -Eo "$URL_RE" "$TUNNEL_LOG" 2>/dev/null | head -1 || true)"
  [[ -n "$url" ]] && break
  sleep 1
done
if [[ -z "$url" ]]; then
  echo "No public address yet. Check $TUNNEL_LOG" >&2
  exit 1
fi

echo
echo "================================================================"
echo "  Share link:  $url"
echo "  Testers:     $(grep -v '^#' "$TESTERS_FILE" | grep . | cut -d: -f1 | paste -sd, -)"
echo "  Open with a login from $TESTERS_FILE, then sign in with an app account."
echo "  Ctrl-C stops the tunnel, the gate and the app."
echo "================================================================"
echo

# Keep running until the tunnel exits or Ctrl-C.
wait "$(cat "$TUNNEL_PID")" || true
echo "Tunnel closed."
