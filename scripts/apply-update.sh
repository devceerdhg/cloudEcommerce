#!/usr/bin/env bash
set -euo pipefail

# Clean detached release updater for private GitHub Releases.
# Never exposes internal logs/paths to the UI — writes only friendly status/progress.

REPO_ROOT=""
TAG=""
VERSION=""
PM2_APP=""
PORT="5000"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --repo-root) REPO_ROOT="${2:-}"; shift 2 ;;
    --tag) TAG="${2:-}"; shift 2 ;;
    --version) VERSION="${2:-}"; shift 2 ;;
    --pm2-app) PM2_APP="${2:-}"; shift 2 ;;
    --port) PORT="${2:-5000}"; shift 2 ;;
    *) exit 2 ;;
  esac
done

if [[ -z "$REPO_ROOT" || -z "$TAG" || ! "$TAG" =~ ^[A-Za-z0-9._-]+$ ]]; then
  exit 2
fi
if [[ ! "$PORT" =~ ^[0-9]+$ ]]; then
  PORT="5000"
fi

STATE_DIR="$REPO_ROOT/.system-update"
STATE_FILE="$STATE_DIR/state.json"
LOCK_FILE="$STATE_DIR/update.lock"
VERSION_FILE="$STATE_DIR/installed-version.json"
CACHE_FILE="$STATE_DIR/release-cache.json"
DIST_BACKUP="$STATE_DIR/dist.bak"

mkdir -p "$STATE_DIR"

if [[ -f "$LOCK_FILE" ]]; then
  OLD_PID="$(cat "$LOCK_FILE" 2>/dev/null || true)"
  if [[ -n "$OLD_PID" && "$OLD_PID" =~ ^[0-9]+$ ]] && kill -0 "$OLD_PID" 2>/dev/null; then
    exit 1
  fi
fi
echo "$$" > "$LOCK_FILE"

cleanup() {
  rm -f "$LOCK_FILE" || true
}
trap cleanup EXIT

write_state() {
  local status="$1"
  local progress="$2"
  local message="$3"
  node -e '
    const fs = require("fs");
    const [file, status, progress, message, targetVersion, pid] = process.argv.slice(1);
    const data = {
      status,
      progress: Number(progress) || 0,
      message,
      targetVersion: targetVersion || null,
      pid: Number(pid) || null,
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(file + ".tmp", JSON.stringify(data, null, 2));
    fs.renameSync(file + ".tmp", file);
  ' "$STATE_FILE" "$status" "$progress" "$message" "$VERSION" "$$" || true
}

reload_pm2() {
  command -v pm2 >/dev/null 2>&1 || return 0
  local app="$PM2_APP"
  if [[ -z "$app" && -f "$REPO_ROOT/backend/ecosystem.config.cjs" ]]; then
    app="$(node -e "try{const c=require('$REPO_ROOT/backend/ecosystem.config.cjs');console.log(c?.apps?.[0]?.name||'')}catch{}" 2>/dev/null || true)"
  fi
  if [[ -n "$app" ]] && pm2 describe "$app" >/dev/null 2>&1; then
    pm2 reload "$app" --update-env >/dev/null 2>&1 || return 1
  fi
  return 0
}

wait_for_health() {
  local url="http://127.0.0.1:${PORT}/api/v1/health"
  for _ in $(seq 1 18); do
    local code
    code="$(curl -s -o /dev/null -w "%{http_code}" --max-time 4 "$url" 2>/dev/null || echo "000")"
    if [[ "$code" == "200" ]]; then
      return 0
    fi
    sleep 2
  done
  return 1
}

FROM_COMMIT=""
ROLLING_BACK="0"

rollback() {
  if [[ "$ROLLING_BACK" == "1" ]]; then
    write_state "FAILED" 0 "Update could not be completed. Please try again later."
    exit 1
  fi
  ROLLING_BACK="1"
  write_state "UPDATING" 50 "Restoring previous version..."

  if [[ -n "$FROM_COMMIT" ]]; then
    cd "$REPO_ROOT"
    git reset --hard "$FROM_COMMIT" >/dev/null 2>&1 || true
  fi
  if [[ -d "$DIST_BACKUP" ]]; then
    rm -rf "$REPO_ROOT/frontend/dist"
    mv "$DIST_BACKUP" "$REPO_ROOT/frontend/dist"
  fi
  reload_pm2 || true
  wait_for_health || true
  write_state "FAILED" 0 "Update could not be completed. Your site has been safely kept on the previous version."
  exit 1
}

cd "$REPO_ROOT"
if [[ ! -d ".git" ]]; then
  write_state "FAILED" 0 "Automatic update is not available on this installation."
  exit 1
fi

FROM_COMMIT="$(git rev-parse HEAD)"

purge_installer_files() {
  # Keep installed production servers free of setup/installer files.
  if [[ -f "$REPO_ROOT/backend/.installed.lock" ]] || grep -qE '^\s*MONGO_URI\s*=\s*[^[:space:]]+' "$REPO_ROOT/backend/.env" 2>/dev/null; then
    rm -rf "$REPO_ROOT/backend/.setup-key" \
           "$REPO_ROOT/backend/src/installer" \
           "$REPO_ROOT/frontend/src/features/install" \
           "$REPO_ROOT/scripts/bootstrap.sh" || true
    rm -f "$REPO_ROOT/frontend/dist/assets"/InstallWizardPage-*.js || true
  fi
}

# Ensure no dirty tracked files would be overwritten (ignore intentionally purged installer files)
DIRTY_NON_INSTALLER="$(git status --porcelain --untracked-files=no | grep -vE '^ ?D[[:space:]]+(backend/src/installer/|frontend/src/features/install/|scripts/bootstrap\.sh)' || true)"
if [[ -n "$DIRTY_NON_INSTALLER" ]]; then
  rollback
fi

# Backup built assets
rm -rf "$DIST_BACKUP"
if [[ -d "$REPO_ROOT/frontend/dist" ]]; then
  cp -a "$REPO_ROOT/frontend/dist" "$DIST_BACKUP"
fi

# Private GitHub auth header (never stored on disk)
GIT_ARGS=()
if [[ -n "${GITHUB_TOKEN:-}" ]]; then
  BASIC_AUTH="$(printf 'x-access-token:%s' "$GITHUB_TOKEN" | base64 | tr -d '\n')"
  GIT_ARGS=(-c "http.https://github.com/.extraheader=AUTHORIZATION: basic ${BASIC_AUTH}")
fi

write_state "UPDATING" 22 "Downloading version ${VERSION}..."
if ! git "${GIT_ARGS[@]}" fetch origin "refs/tags/${TAG}:refs/tags/${TAG}" --force --quiet >/dev/null 2>&1; then
  rollback
fi

if ! git checkout --force --detach "refs/tags/${TAG}" >/dev/null 2>&1; then
  rollback
fi

TO_COMMIT="$(git rev-parse HEAD)"
CHANGED_FILES="$(git diff --name-only "$FROM_COMMIT" "$TO_COMMIT" 2>/dev/null || true)"

write_state "UPDATING" 48 "Installing update..."
if echo "$CHANGED_FILES" | grep -qE '^backend/package(-lock)?\.json$'; then
  (cd "$REPO_ROOT/backend" && (npm ci --omit=dev >/dev/null 2>&1 || npm install --omit=dev >/dev/null 2>&1)) || rollback
fi

if echo "$CHANGED_FILES" | grep -qE '^frontend/package(-lock)?\.json$'; then
  (cd "$REPO_ROOT/frontend" && (npm ci >/dev/null 2>&1 || npm install >/dev/null 2>&1)) || rollback
fi

write_state "UPDATING" 72 "Updating interface..."
if echo "$CHANGED_FILES" | grep -qE '^frontend/' || [[ ! -f "$REPO_ROOT/frontend/dist/index.html" ]]; then
  (cd "$REPO_ROOT/frontend" && npm run build >/dev/null 2>&1) || rollback
fi

write_state "UPDATING" 88 "Finishing up..."
reload_pm2 || rollback
wait_for_health || rollback

rm -rf "$DIST_BACKUP" || true

# Re-remove installer/setup files on installed sites after pulling a new release
purge_installer_files

# Persist installed version and clear release cache
node -e '
  const fs = require("fs");
  const [file, version] = process.argv.slice(1);
  fs.writeFileSync(file + ".tmp", JSON.stringify({ version, updatedAt: new Date().toISOString() }, null, 2));
  fs.renameSync(file + ".tmp", file);
' "$VERSION_FILE" "$VERSION" || true
rm -f "$CACHE_FILE" || true

write_state "SUCCESS" 100 "Updated to version ${VERSION}!"
