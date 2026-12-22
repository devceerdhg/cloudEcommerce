#!/usr/bin/env bash
set -euo pipefail

# Safe detached GitHub updater with dist backup, conditional npm install,
# PM2 reload, health check verification, and automatic rollback on failure.
#
# Usage:
#   bash scripts/apply-update.sh \
#     --repo-root /path/to/repo \
#     --branch main \
#     --target-commit <optional-sha> \
#     --pm2-app ecommerce-app \
#     --port 5000 \
#     --mode update|rollback

REPO_ROOT=""
BRANCH="main"
TARGET_COMMIT=""
PM2_APP=""
PORT="5000"
MODE="update"
FORCE_BUILD="0"
STATE_DIR=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --repo-root) REPO_ROOT="${2:-}"; shift 2 ;;
    --branch) BRANCH="${2:-main}"; shift 2 ;;
    --target-commit) TARGET_COMMIT="${2:-}"; shift 2 ;;
    --pm2-app) PM2_APP="${2:-}"; shift 2 ;;
    --port) PORT="${2:-5000}"; shift 2 ;;
    --mode) MODE="${2:-update}"; shift 2 ;;
    --force-build) FORCE_BUILD="1"; shift ;;
    *) echo "Unknown arg: $1" >&2; exit 2 ;;
  esac
done

if [[ -z "$REPO_ROOT" ]]; then
  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
fi

STATE_DIR="$REPO_ROOT/.system-update"
STATE_FILE="$STATE_DIR/state.json"
LOG_FILE="$STATE_DIR/update.log"
LOCK_FILE="$STATE_DIR/update.lock"
HISTORY_FILE="$STATE_DIR/history.json"
DIST_BACKUP="$STATE_DIR/dist.bak"

mkdir -p "$STATE_DIR"

# Sanitize inputs
if [[ ! "$BRANCH" =~ ^[A-Za-z0-9._/-]+$ ]]; then
  echo "Invalid branch name: $BRANCH" >&2
  exit 2
fi
if [[ -n "$TARGET_COMMIT" && ! "$TARGET_COMMIT" =~ ^[0-9a-fA-F]{7,40}$ ]]; then
  echo "Invalid commit hash: $TARGET_COMMIT" >&2
  exit 2
fi
if [[ ! "$PORT" =~ ^[0-9]+$ ]]; then
  PORT="5000"
fi

# Atomic lock (avoid concurrent updates)
if [[ -f "$LOCK_FILE" ]]; then
  OLD_PID="$(cat "$LOCK_FILE" 2>/dev/null || true)"
  if [[ -n "$OLD_PID" && "$OLD_PID" =~ ^[0-9]+$ ]] && kill -0 "$OLD_PID" 2>/dev/null; then
    echo "Another update is already running (PID $OLD_PID)." >&2
    exit 1
  fi
fi
echo "$$" > "$LOCK_FILE"

STARTED_AT="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
FROM_COMMIT=""
TO_COMMIT=""
ROLLING_BACK="0"

log() {
  local ts
  ts="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
  echo "[$ts] $*" | tee -a "$LOG_FILE"
}

write_state() {
  local status="$1"
  local step="$2"
  local err="${3:-}"
  local rolled_back="${4:-false}"
  local finished_at="${5:-}"
  node -e '
    const fs = require("fs");
    const [file, status, step, err, rolledBack, mode, branch, fromCommit, toCommit, startedAt, finishedAt, pid] = process.argv.slice(1);
    const data = {
      status,
      step,
      error: err || null,
      rolledBack: rolledBack === "true",
      mode,
      branch,
      fromCommit: fromCommit || null,
      toCommit: toCommit || null,
      startedAt,
      finishedAt: finishedAt || null,
      pid: Number(pid) || null,
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(file + ".tmp", JSON.stringify(data, null, 2));
    fs.renameSync(file + ".tmp", file);
  ' "$STATE_FILE" "$status" "$step" "$err" "$rolled_back" "$MODE" "$BRANCH" "$FROM_COMMIT" "$TO_COMMIT" "$STARTED_AT" "$finished_at" "$$" || true
}

append_history() {
  local status="$1"
  local msg="${2:-}"
  local finished_at="$3"
  node -e '
    const fs = require("fs");
    const [file, status, mode, branch, fromCommit, toCommit, msg, startedAt, finishedAt] = process.argv.slice(1);
    let items = [];
    try { items = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
    if (!Array.isArray(items)) items = [];
    items.unshift({
      id: Date.now().toString(36),
      status,
      mode,
      branch,
      fromCommit: fromCommit || null,
      toCommit: toCommit || null,
      message: msg || "",
      startedAt,
      finishedAt,
    });
    items = items.slice(0, 20);
    fs.writeFileSync(file + ".tmp", JSON.stringify(items, null, 2));
    fs.renameSync(file + ".tmp", file);
  ' "$HISTORY_FILE" "$status" "$MODE" "$BRANCH" "$FROM_COMMIT" "$TO_COMMIT" "$msg" "$STARTED_AT" "$finished_at" || true
}

cleanup() {
  rm -f "$LOCK_FILE" || true
}
trap cleanup EXIT

reload_pm2() {
  if ! command -v pm2 >/dev/null 2>&1; then
    log "PM2 not found in PATH — skipping PM2 reload."
    return 0
  fi

  local app="$PM2_APP"
  if [[ -z "$app" && -f "$REPO_ROOT/backend/ecosystem.config.cjs" ]]; then
    app="$(node -e "try{const c=require('$REPO_ROOT/backend/ecosystem.config.cjs');console.log(c?.apps?.[0]?.name||'')}catch{}" 2>/dev/null || true)"
  fi

  if [[ -n "$app" ]]; then
    log "Reloading PM2 process: $app"
    if pm2 describe "$app" >/dev/null 2>&1; then
      pm2 reload "$app" --update-env >> "$LOG_FILE" 2>&1
    else
      log "PM2 process '$app' not found, skipping reload."
    fi
  else
    log "No PM2 app name specified — skipping reload."
  fi
}

wait_for_health() {
  local url="http://127.0.0.1:${PORT}/api/v1/health"
  log "Checking health endpoint: $url"
  for i in $(seq 1 18); do
    local code
    code="$(curl -s -o /dev/null -w "%{http_code}" --max-time 4 "$url" 2>/dev/null || echo "000")"
    if [[ "$code" == "200" ]]; then
      log "Health check passed (HTTP 200 on attempt $i)."
      return 0
    fi
    log "Health check attempt $i/18 returned HTTP $code — waiting 2s..."
    sleep 2
  done
  return 1
}

rollback() {
  local reason="$1"
  if [[ "$ROLLING_BACK" == "1" || -z "$FROM_COMMIT" ]]; then
    local now
    now="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
    write_state "FAILED" "Update failed" "$reason" "false" "$now"
    append_history "FAILED" "$reason" "$now"
    exit 1
  fi

  ROLLING_BACK="1"
  log "ERROR: $reason — starting automatic rollback to $FROM_COMMIT..."
  write_state "UPDATING" "Rolling back to ${FROM_COMMIT:0:7}..." "$reason" "true" ""

  cd "$REPO_ROOT"
  git reset --hard "$FROM_COMMIT" >> "$LOG_FILE" 2>&1 || true

  if [[ -d "$DIST_BACKUP" ]]; then
    rm -rf "$REPO_ROOT/frontend/dist"
    mv "$DIST_BACKUP" "$REPO_ROOT/frontend/dist"
    log "Restored frontend/dist from backup."
  fi

  reload_pm2 || true
  wait_for_health || true

  local now
  now="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
  log "Rollback completed to ${FROM_COMMIT:0:7}. Reason: $reason"
  write_state "ROLLED_BACK" "Rolled back to ${FROM_COMMIT:0:7}" "$reason" "true" "$now"
  append_history "ROLLED_BACK" "$reason" "$now"
  exit 1
}

: > "$LOG_FILE"
cd "$REPO_ROOT"

if [[ ! -d ".git" ]]; then
  echo "Repository .git directory not found at $REPO_ROOT" | tee -a "$LOG_FILE"
  write_state "FAILED" "Not a git repository" ".git directory missing" "false" "$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
  exit 1
fi

FROM_COMMIT="$(git rev-parse HEAD)"
log "=== System $MODE started (branch=$BRANCH, from=${FROM_COMMIT:0:7}, port=$PORT) ==="
write_state "UPDATING" "Running preflight checks..." "" "false" ""

# Check for dirty tracked files (untracked uploads/.env are ignored safely)
DIRTY="$(git status --porcelain --untracked-files=no)"
if [[ -n "$DIRTY" ]]; then
  log "Dirty tracked files detected:"
  echo "$DIRTY" >> "$LOG_FILE"
  rollback "Local tracked files have uncommitted edits. Clean or commit them before updating."
fi

# Backup current frontend dist for fast atomic rollback
rm -rf "$DIST_BACKUP"
if [[ -d "$REPO_ROOT/frontend/dist" ]]; then
  cp -a "$REPO_ROOT/frontend/dist" "$DIST_BACKUP"
  log "Backed up frontend/dist."
fi

# Optional GitHub token support for private repos via temporary askpass/header
GIT_ARGS=()
if [[ -n "${GITHUB_TOKEN:-}" ]]; then
  BASIC_AUTH="$(printf 'x-access-token:%s' "$GITHUB_TOKEN" | base64 | tr -d '\n')"
  GIT_ARGS=(-c "http.https://github.com/.extraheader=AUTHORIZATION: basic ${BASIC_AUTH}")
fi

if [[ "$MODE" == "rollback" ]]; then
  if [[ -z "$TARGET_COMMIT" ]]; then
    rollback "Target commit hash is required for rollback."
  fi
  write_state "UPDATING" "Rolling back code to ${TARGET_COMMIT:0:7}..." "" "false" ""
  log "Resetting HEAD to $TARGET_COMMIT..."
  if ! git reset --hard "$TARGET_COMMIT" >> "$LOG_FILE" 2>&1; then
    rollback "Could not checkout commit $TARGET_COMMIT."
  fi
else
  write_state "UPDATING" "Fetching latest updates from GitHub..." "" "false" ""
  log "Fetching origin/$BRANCH..."
  if ! git "${GIT_ARGS[@]}" fetch origin "$BRANCH" --quiet >> "$LOG_FILE" 2>&1; then
    rollback "git fetch origin $BRANCH failed."
  fi

  if [[ -n "$TARGET_COMMIT" ]]; then
    log "Updating to commit $TARGET_COMMIT..."
    if ! git merge --ff-only "$TARGET_COMMIT" >> "$LOG_FILE" 2>&1; then
      rollback "Cannot fast-forward to $TARGET_COMMIT (branch may have diverged)."
    fi
  else
    log "Pulling origin/$BRANCH (fast-forward only)..."
    if ! git "${GIT_ARGS[@]}" pull --ff-only origin "$BRANCH" >> "$LOG_FILE" 2>&1; then
      rollback "git pull --ff-only origin $BRANCH failed (local branch may have diverged)."
    fi
  fi
fi

TO_COMMIT="$(git rev-parse HEAD)"
log "Code now at ${TO_COMMIT:0:7} (was ${FROM_COMMIT:0:7})."

CHANGED_FILES="$(git diff --name-only "$FROM_COMMIT" "$TO_COMMIT" 2>/dev/null || true)"
BACKEND_DEPS_CHANGED="0"
FRONTEND_DEPS_CHANGED="0"
FRONTEND_CHANGED="0"
BACKEND_CHANGED="0"

if echo "$CHANGED_FILES" | grep -qE '^backend/package(-lock)?\.json$'; then
  BACKEND_DEPS_CHANGED="1"
fi
if echo "$CHANGED_FILES" | grep -qE '^frontend/package(-lock)?\.json$'; then
  FRONTEND_DEPS_CHANGED="1"
fi
if echo "$CHANGED_FILES" | grep -qE '^frontend/'; then
  FRONTEND_CHANGED="1"
fi
if echo "$CHANGED_FILES" | grep -qE '^backend/'; then
  BACKEND_CHANGED="1"
fi

# Install backend dependencies if changed
if [[ "$BACKEND_DEPS_CHANGED" == "1" || ! -d "$REPO_ROOT/backend/node_modules" ]]; then
  write_state "UPDATING" "Installing backend dependencies..." "" "false" ""
  log "Installing backend dependencies..."
  if ! (cd "$REPO_ROOT/backend" && (npm ci --omit=dev >> "$LOG_FILE" 2>&1 || npm install --omit=dev >> "$LOG_FILE" 2>&1)); then
    rollback "Backend dependency install failed."
  fi
fi

# Install frontend dependencies if changed
if [[ "$FRONTEND_DEPS_CHANGED" == "1" || ! -d "$REPO_ROOT/frontend/node_modules" ]]; then
  write_state "UPDATING" "Installing frontend dependencies..." "" "false" ""
  log "Installing frontend dependencies..."
  if ! (cd "$REPO_ROOT/frontend" && (npm ci >> "$LOG_FILE" 2>&1 || npm install >> "$LOG_FILE" 2>&1)); then
    rollback "Frontend dependency install failed."
  fi
fi

# Build frontend when changed, dist missing, or forced
if [[ "$FRONTEND_CHANGED" == "1" || "$FRONTEND_DEPS_CHANGED" == "1" || "$FORCE_BUILD" == "1" || "$MODE" == "rollback" || ! -f "$REPO_ROOT/frontend/dist/index.html" ]]; then
  write_state "UPDATING" "Building frontend bundle..." "" "false" ""
  log "Running frontend production build..."
  if ! (cd "$REPO_ROOT/frontend" && npm run build >> "$LOG_FILE" 2>&1); then
    rollback "Frontend build failed."
  fi
else
  log "No frontend changes detected — skipping frontend rebuild."
fi

# Reload PM2
write_state "UPDATING" "Reloading server workers (PM2)..." "" "false" ""
if [[ "$BACKEND_CHANGED" == "1" || "$BACKEND_DEPS_CHANGED" == "1" || "$MODE" == "rollback" || "$FORCE_BUILD" == "1" ]]; then
  reload_pm2 || rollback "PM2 reload failed."
else
  log "Refreshing PM2 workers..."
  reload_pm2 || true
fi

# Verify health
write_state "UPDATING" "Verifying server health..." "" "false" ""
if ! wait_for_health; then
  rollback "Server failed health check after update."
fi

# Clean backup on success
rm -rf "$DIST_BACKUP" || true

FINISHED_AT="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
COMMIT_MSG="$(git log -1 --pretty=%s 2>/dev/null || echo "")"
log "=== System $MODE completed successfully at ${TO_COMMIT:0:7}: $COMMIT_MSG ==="
write_state "SUCCESS" "Updated to ${TO_COMMIT:0:7}" "" "false" "$FINISHED_AT"
append_history "SUCCESS" "$COMMIT_MSG" "$FINISHED_AT"
