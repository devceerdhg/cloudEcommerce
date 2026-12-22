#!/usr/bin/env bash
set -euo pipefail

# Lightweight Bootstrap Script for servers that ALREADY have cPanel / Panel / Node / Nginx / SSL.
# It does NOT install system packages, Nginx, MongoDB, or SSL.
# It only fetches the app code, builds the frontend, generates a one-time Setup Key,
# and starts the app in Setup Mode so you can finish everything in the browser (/install).
#
# Usage:
#   bash scripts/bootstrap.sh --dir /home/user/site.com --port 5001 --pm2-name ecommerce-site2
#   (Optional: --repo <url> --branch main --token <github-readonly-token>)

DIR=""
PORT="5000"
PM2_NAME=""
REPO="https://github.com/devceerdhg/cloudEcommerce.git"
BRANCH="main"
TOKEN=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dir) DIR="${2:-}"; shift 2 ;;
    --port) PORT="${2:-5000}"; shift 2 ;;
    --pm2-name) PM2_NAME="${2:-}"; shift 2 ;;
    --repo) REPO="${2:-}"; shift 2 ;;
    --branch) BRANCH="${2:-main}"; shift 2 ;;
    --token) TOKEN="${2:-}"; shift 2 ;;
    *) echo "Unknown flag: $1" >&2; exit 2 ;;
  esac
done

if [[ -z "$DIR" ]]; then
  DIR="$(pwd)"
fi

for cmd in git node npm; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Missing required tool: $cmd (please enable it in your server panel)." >&2
    exit 1
  fi
done

# 1. Clone repo if directory does not have it yet
if [[ ! -d "$DIR/.git" ]]; then
  CLONE_URL="$REPO"
  if [[ -n "$TOKEN" && "$REPO" =~ ^https://github\.com/ ]]; then
    CLONE_URL="https://x-access-token:${TOKEN}@${REPO#https://}"
  fi
  mkdir -p "$(dirname "$DIR")"
  git clone -b "$BRANCH" "$CLONE_URL" "$DIR"
fi

cd "$DIR"

# 2. Install dependencies & build frontend
echo "Installing backend dependencies..."
(cd backend && (npm ci --omit=dev || npm install --omit=dev))

echo "Installing frontend dependencies & building..."
(cd frontend && (npm ci || npm install) && npm run build)

# 3. Generate one-time Setup Key if not installed yet
SETUP_KEY=""
if [[ ! -f "backend/.installed.lock" ]]; then
  if [[ -f "backend/.setup-key" ]]; then
    SETUP_KEY="$(cat backend/.setup-key | tr -d '[:space:]')"
  else
    SETUP_KEY="$(node -e "console.log(require('crypto').randomBytes(16).toString('hex'))")"
    printf '%s\n' "$SETUP_KEY" > backend/.setup-key
    chmod 600 backend/.setup-key
  fi
fi

# 4. Start or reload via PM2 (if available)
if command -v pm2 >/dev/null 2>&1; then
  if [[ -z "$PM2_NAME" ]]; then
    SLUG="$(basename "$DIR" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9]/-/g' | sed 's/-\+/-/g')"
    PM2_NAME="ecommerce-${SLUG}"
  fi

  cat > backend/ecosystem.site.local.cjs <<EOF
module.exports = {
  apps: [
    {
      name: '${PM2_NAME}',
      script: './src/server.js',
      instances: 1,
      exec_mode: 'fork',
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
        PORT: ${PORT},
      },
    },
  ],
};
EOF

  if pm2 describe "$PM2_NAME" >/dev/null 2>&1; then
    pm2 reload "$PM2_NAME" --update-env
  else
    (cd backend && pm2 start ecosystem.site.local.cjs)
  fi
  pm2 save || true
fi

echo ""
echo "===================================================="
echo "  Ready! Open your site URL in a browser to finish"
echo "  the Installation Wizard (/install)."
echo "  Port      : ${PORT}"
if [[ -n "$SETUP_KEY" ]]; then
  echo "  Setup Key : ${SETUP_KEY}"
else
  echo "  Status    : Already installed (.installed.lock found)"
fi
echo "===================================================="
