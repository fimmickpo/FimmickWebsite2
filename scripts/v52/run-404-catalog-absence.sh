#!/usr/bin/env bash
# Fresh production server, catalog file moved aside, then restored.
# Porcelain is saved raw. A tracked deletion during the move is expected.
set -u
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT"
EVIDENCE=${EVIDENCE_DIR:?set EVIDENCE_DIR}
PORT=${PORT:-3102}
CAT="$ROOT/content/v52/catalog.json"
HOLD=${HOLD_PATH:-/tmp/catalog.json.held-absence}
mkdir -p "$EVIDENCE/porcelain" "$EVIDENCE/logs" "$EVIDENCE/probes"
LOG="$EVIDENCE/logs/lifecycle.log"
exec > >(tee "$LOG") 2>&1
echo "COMMAND: bash scripts/v52/run-404-catalog-absence.sh"
echo "HEAD: $(git rev-parse HEAD)"
echo "TREE: $(git rev-parse 'HEAD^{tree}')"
echo "BUILD_ID: $(tr -d '\n' < .next/BUILD_ID)"
echo "START: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
SERVER_PID=
HASH_BEFORE=$(sha256sum "$CAT" | awk '{print $1}')
echo "HASH_BEFORE: $HASH_BEFORE"

porcelain() {
  local name=$1
  git status --porcelain=v1 > "$EVIDENCE/porcelain/${name}.txt"
  git diff --name-status > "$EVIDENCE/porcelain/${name}.name-status"
  echo "PORCELAIN ${name}"
  echo "BEGIN_PORCELAIN"
  cat "$EVIDENCE/porcelain/${name}.txt"
  echo "END_PORCELAIN"
}

stop_server() {
  if [ -n "${SERVER_PID:-}" ]; then
    echo "SERVER_STOP pid=$SERVER_PID $(date -u +%Y-%m-%dT%H:%M:%SZ)"
    kill -- "-$SERVER_PID" 2>/dev/null || kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
    SERVER_PID=
  fi
}

restore_catalog() {
  if [ ! -f "$CAT" ] && [ -f "$HOLD" ]; then
    mv "$HOLD" "$CAT"
    echo "RESTORED_CATALOG $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  fi
}

finish() {
  local status=$?
  stop_server
  restore_catalog
  if [ -f "$CAT" ]; then
    local after
    after=$(sha256sum "$CAT" | awk '{print $1}')
    echo "HASH_AFTER: $after"
    if [ "$after" != "$HASH_BEFORE" ]; then
      echo "HASH_MISMATCH"
      status=1
    else
      echo "HASH_MATCH: yes"
    fi
  else
    echo "CATALOG_STILL_ABSENT"
    status=1
  fi
  porcelain 99-final
  if [ -s "$EVIDENCE/porcelain/99-final.txt" ]; then
    echo "FAIL final porcelain was not empty"
    status=1
  fi
  echo "FINAL_EXIT:$status"
  echo "END: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  exit "$status"
}
trap finish EXIT

catalog_state() {
  if [ -f "$CAT" ]; then echo "CATALOG_ON_DISK: present"; else echo "CATALOG_ON_DISK: absent"; fi
}

start_server() {
  local phase=$1
  stop_server
  echo "SERVER_START phase=$phase $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  catalog_state
  setsid npx next start -p "$PORT" > "$EVIDENCE/logs/server-$phase.log" 2>&1 &
  SERVER_PID=$!
  echo "SERVER_PID phase=$phase pid=$SERVER_PID"
  echo "$SERVER_PID" > "$EVIDENCE/logs/server-$phase.pid"
  ps -o pid,ppid,pgid,cmd -p "$SERVER_PID" || true
  local i code
  for i in $(seq 1 50); do
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 2 "http://127.0.0.1:$PORT/en/nope" || true)
    if [ "$code" = "404" ]; then
      echo "SERVER_READY phase=$phase http=$code $(date -u +%Y-%m-%dT%H:%M:%SZ)"
      return 0
    fi
    sleep 0.3
  done
  echo "SERVER_FAIL phase=$phase"
  return 1
}

run_phase() {
  local phase=$1
  porcelain "$phase"
  if [ "$phase" = "absent" ]; then
    if ! grep -qx ' D content/v52/catalog.json' "$EVIDENCE/porcelain/absent.txt"; then
      echo "FAIL absent porcelain was not only the tracked catalog deletion"
      exit 1
    fi
  elif [ -s "$EVIDENCE/porcelain/${phase}.txt" ]; then
    echo "FAIL ${phase} porcelain was not empty"
    exit 1
  fi
  start_server "$phase" || exit 1
  echo "PROBE_START phase=$phase $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  GIT_HEAD=$(git rev-parse HEAD) BUILD_ID=$(tr -d '\n' < .next/BUILD_ID) \
    node scripts/v52/probe-404-catalog.mjs "$phase" "http://127.0.0.1:$PORT" "$EVIDENCE/probes/$phase"
  local probe=$?
  echo "PROBE_EXIT phase=$phase exit=$probe"
  stop_server
  if [ "$probe" -ne 0 ]; then
    echo "PHASE_FAIL $phase"
    exit "$probe"
  fi
}

porcelain 00-before
if [ -s "$EVIDENCE/porcelain/00-before.txt" ]; then
  echo "FAIL worktree was not clean before the catalog move"
  exit 1
fi
run_phase present
echo "MOVE_AWAY $(date -u +%Y-%m-%dT%H:%M:%SZ)"
mv "$CAT" "$HOLD"
catalog_state
sha256sum "$HOLD" | awk '{print "HASH_HELD: "$1}'
run_phase absent
echo "MOVE_BACK $(date -u +%Y-%m-%dT%H:%M:%SZ)"
mv "$HOLD" "$CAT"
catalog_state
run_phase restored
