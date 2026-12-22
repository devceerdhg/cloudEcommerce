#!/usr/bin/env bash
set -euo pipefail

# Lightweight Bootstrap Script for servers that ALREADY have cPanel / Panel / Node / Nginx / SSL.
# It does NOT install system packages, Nginx, MongoDB, or SSL.
# It only fetches the app code, builds the frontend, generates a one-time Setup Key,
# and starts the app in Setup Mode so you can finish everything in the browser (/install).
#
# Usage:
#   bash scripts/bootstrap.sh --dir /home/user/site.com --pm2-name ecommerce-site2
#   (Optional: --port 5001|auto --start-port 5000 --repo <url> --branch main --token <github-readonly-token>)

DIR=""
PORT="auto"
START_PORT="5000"
PM2_NAME=""
REPO="https://github.com/devceerdhg/cloudEcommerce.git"
BRANCH="main"
TOKEN=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dir) DIR="${2:-}"; shift 2 ;;
    --port) PORT="${2:-auto}"; shift 2 ;;
    --start-port) START_PORT="${2:-5000}"; shift 2 ;;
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

# 3. Auto-select next free port if PORT=auto (or requested port is busy)
find_free_port() {
  local start="${1:-5000}"
  node -e '
    const net = require("net");
    const start = Number(process.argv[1]) || 5000;
    const max = Math.min(65535, start + 500);
    function check(p) {
      if (p > max) { process.exit(1); }
      const srv = net.createServer();
      srv.once("error", () => check(p + 1));
      srv.once("listening", () => {
        srv.close(() => { console.log(p); process.exit(0); });
      });
      srv.listen(p, "0.0.0.0");
    }
    check(start);
  ' "$start"
}

if [[ "$PORT" == "auto" || -z "$PORT" ]]; then
  PORT="$(find_free_port "$START_PORT")"
  echo "Auto-selected free port: ${PORT}"
else
  NEXT_FREE="$(find_free_port "$PORT")"
  if [[ "$NEXT_FREE" != "$PORT" ]]; then
    echo "Port ${PORT} is already in use — auto-selected next free port: ${NEXT_FREE}"
    PORT="$NEXT_FREE"
  fi
fi

# 4. Generate one-time Setup Key if not installed yet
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
    PORT="$PORT" NODE_ENV=production pm2 reload "$PM2_NAME" --update-env
  else
    (cd backend && PORT="$PORT" NODE_ENV=production pm2 start ./src/server.js --name "$PM2_NAME" --max-memory-restart 500M --update-env)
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
