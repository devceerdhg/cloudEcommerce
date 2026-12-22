#!/usr/bin/env bash
set -euo pipefail

# Multi-Site / Multi-Server Fleet Updater
# Reads scripts/sites.conf and updates every listed site using scripts/apply-update.sh.
#
# Config format (one site per line):
#   target|repo_root|pm2_app|port|branch
# Where target is either "local" or an SSH host like "root@1.2.3.4"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONFIG_FILE="${1:-$SCRIPT_DIR/sites.conf}"

if [[ ! -f "$CONFIG_FILE" ]]; then
  echo "Config file not found: $CONFIG_FILE" >&2
  echo "Copy scripts/sites.conf.example to scripts/sites.conf and list your sites." >&2
  exit 1
fi

OK_COUNT=0
FAIL_COUNT=0

while IFS='|' read -r target repo_root pm2_app port branch || [[ -n "$target" ]]; do
  target="$(echo "${target:-}" | xargs)"
  [[ -z "$target" || "$target" == \#* ]] && continue

  repo_root="$(echo "${repo_root:-}" | xargs)"
  pm2_app="$(echo "${pm2_app:-}" | xargs)"
  port="$(echo "${port:-5000}" | xargs)"
  branch="$(echo "${branch:-main}" | xargs)"

  echo ""
  echo ">>> Updating [${target}] ${repo_root} (${pm2_app}, port=${port}, branch=${branch})"

  if [[ "$target" == "local" ]]; then
    if bash "$repo_root/scripts/apply-update.sh" \
      --repo-root "$repo_root" \
      --branch "$branch" \
      --pm2-app "$pm2_app" \
      --port "$port" \
      --mode update; then
      echo "[OK] ${pm2_app}"
      OK_COUNT=$((OK_COUNT + 1))
    else
      echo "[FAILED] ${pm2_app}" >&2
      FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
  else
    if ssh -o BatchMode=yes -o ConnectTimeout=10 "$target" \
      "bash '$repo_root/scripts/apply-update.sh' --repo-root '$repo_root' --branch '$branch' --pm2-app '$pm2_app' --port '$port' --mode update"; then
      echo "[OK] ${target}:${pm2_app}"
      OK_COUNT=$((OK_COUNT + 1))
    else
      echo "[FAILED] ${target}:${pm2_app}" >&2
      FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
  fi
done < "$CONFIG_FILE"

echo ""
echo "=========================================="
echo "  Fleet Update Summary: ${OK_COUNT} OK, ${FAIL_COUNT} Failed"
echo "=========================================="
[[ "$FAIL_COUNT" -eq 0 ]]
