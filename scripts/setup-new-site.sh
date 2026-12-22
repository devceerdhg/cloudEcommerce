#!/usr/bin/env bash
set -euo pipefail

# Turnkey Multi-Site Installer & Migration Script
# Provisions a new storefront on either a fresh VPS or alongside existing sites on the same VPS.
#
# Example:
#   bash scripts/setup-new-site.sh \
#     --domain shop.example.com \
#     --app-name "My Store" \
#     --port 5001 \
#     --dir /home/myuser/shop.example.com \
#     --pm2-name ecommerce-shop \
#     --mongo-uri "mongodb://127.0.0.1:27017/shop_example" \
#     --repo "https://github.com/devceerdhg/cloudEcommerce.git" \
#     --branch main \
#     --with-nginx \
#     --with-ssl

DOMAIN=""
APP_NAME="My Store"
PORT="5000"
INSTALL_DIR=""
PM2_NAME=""
MONGO_URI=""
REDIS_URL=""
REPO_URL="https://github.com/devceerdhg/cloudEcommerce.git"
BRANCH="main"
WITH_NGINX="0"
WITH_SSL="0"
SEED_DB="0"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --domain) DOMAIN="${2:-}"; shift 2 ;;
    --app-name) APP_NAME="${2:-}"; shift 2 ;;
    --port) PORT="${2:-5000}"; shift 2 ;;
    --dir) INSTALL_DIR="${2:-}"; shift 2 ;;
    --pm2-name) PM2_NAME="${2:-}"; shift 2 ;;
    --mongo-uri) MONGO_URI="${2:-}"; shift 2 ;;
    --redis-url) REDIS_URL="${2:-}"; shift 2 ;;
    --repo) REPO_URL="${2:-}"; shift 2 ;;
    --branch) BRANCH="${2:-main}"; shift 2 ;;
    --with-nginx) WITH_NGINX="1"; shift ;;
    --with-ssl) WITH_SSL="1"; shift ;;
    --seed) SEED_DB="1"; shift ;;
    *) echo "Unknown option: $1" >&2; exit 2 ;;
  esac
done

if [[ -z "$DOMAIN" ]]; then
  read -rp "Domain (e.g. shop.example.com): " DOMAIN
fi
DOMAIN="${DOMAIN#http://}"
DOMAIN="${DOMAIN#https://}"
DOMAIN="${DOMAIN%/}"

if [[ -z "$DOMAIN" ]]; then
  echo "Domain is required." >&2
  exit 1
fi

SAFE_SLUG="$(echo "$DOMAIN" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9]/-/g' | sed 's/-\+/-/g' | sed 's/^-//;s/-$//')"
if [[ -z "$INSTALL_DIR" ]]; then
  INSTALL_DIR="/var/www/${DOMAIN}"
fi
if [[ -z "$PM2_NAME" ]]; then
  PM2_NAME="ecommerce-${SAFE_SLUG}"
fi
if [[ -z "$MONGO_URI" ]]; then
  DB_NAME="$(echo "$SAFE_SLUG" | tr '-' '_' | cut -c1-40)"
  MONGO_URI="mongodb://127.0.0.1:27017/${DB_NAME}"
fi

echo "=========================================="
echo "  New Site Setup"
echo "  Domain   : https://${DOMAIN}"
echo "  App Name : ${APP_NAME}"
echo "  Port     : ${PORT}"
echo "  Dir      : ${INSTALL_DIR}"
echo "  PM2 Name : ${PM2_NAME}"
echo "  MongoDB  : ${MONGO_URI}"
echo "  Branch   : ${BRANCH}"
echo "=========================================="

# Check prerequisites
for bin in git node npm; do
  if ! command -v "$bin" >/dev/null 2>&1; then
    echo "Missing prerequisite: $bin. Install Node.js 22+, npm, and git first." >&2
    exit 1
  fi
done

if ! command -v pm2 >/dev/null 2>&1; then
  echo "Installing PM2 globally..."
  npm install -g pm2
fi

# Clone or update repo
if [[ -d "$INSTALL_DIR/.git" ]]; then
  echo "Repository already exists at $INSTALL_DIR — pulling latest $BRANCH..."
  (cd "$INSTALL_DIR" && git fetch origin "$BRANCH" && git pull --ff-only origin "$BRANCH")
else
  echo "Cloning repository into $INSTALL_DIR..."
  mkdir -p "$(dirname "$INSTALL_DIR")"
  git clone -b "$BRANCH" "$REPO_URL" "$INSTALL_DIR"
fi

# Generate backend/.env if missing
ENV_FILE="$INSTALL_DIR/backend/.env"
if [[ ! -f "$ENV_FILE" ]]; then
  echo "Generating secure backend/.env..."
  JWT_ACCESS="$(node -e "console.log(require('crypto').randomBytes(36).toString('hex'))")"
  JWT_REFRESH="$(node -e "console.log(require('crypto').randomBytes(36).toString('hex'))")"
  TFA_KEY="$(node -e "console.log(require('crypto').randomBytes(24).toString('hex'))")"

  cat > "$ENV_FILE" <<EOF
PORT=${PORT}
NODE_ENV=production
APP_NAME=${APP_NAME}
LOG_LEVEL=info

MONGO_URI=${MONGO_URI}
REDIS_URL=${REDIS_URL}
CLIENT_URL=https://${DOMAIN}
CORS_ORIGINS=https://${DOMAIN},https://www.${DOMAIN}
SERVER_URL=https://${DOMAIN}
TRUST_PROXY=2

JWT_ACCESS_SECRET=${JWT_ACCESS}
JWT_REFRESH_SECRET=${JWT_REFRESH}
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
TWO_FACTOR_ENC_KEY=${TFA_KEY}

STORAGE_DRIVER=local

UPDATE_BRANCH=${BRANCH}
PM2_APP_NAME=${PM2_NAME}
EOF
  chmod 600 "$ENV_FILE"
  echo "Created $ENV_FILE (chmod 600)."
else
  echo "Keeping existing $ENV_FILE."
fi

# Install dependencies & build frontend
echo "Installing backend dependencies..."
(cd "$INSTALL_DIR/backend" && (npm ci --omit=dev || npm install --omit=dev))

echo "Installing frontend dependencies & building..."
(cd "$INSTALL_DIR/frontend" && (npm ci || npm install) && npm run build)

# Optional seed
if [[ "$SEED_DB" == "1" ]]; then
  echo "Seeding initial database..."
  (cd "$INSTALL_DIR/backend" && npm run seed)
fi

# Generate site-specific PM2 config so multiple sites coexist cleanly
PM2_CFG="$INSTALL_DIR/backend/ecosystem.site.local.cjs"
cat > "$PM2_CFG" <<EOF
module.exports = {
  apps: [
    {
      name: '${PM2_NAME}',
      script: './src/server.js',
      instances: 2,
      exec_mode: 'cluster',
      max_memory_restart: '500M',
      kill_timeout: 5000,
      listen_timeout: 10000,
      env: {
        NODE_ENV: 'production',
        PORT: ${PORT},
      },
    },
  ],
};
EOF

echo "Starting PM2 app: ${PM2_NAME}..."
if pm2 describe "$PM2_NAME" >/dev/null 2>&1; then
  pm2 reload "$PM2_NAME" --update-env
else
  (cd "$INSTALL_DIR/backend" && pm2 start "$PM2_CFG")
fi
pm2 save

# Optional Nginx virtual host
if [[ "$WITH_NGINX" == "1" ]]; then
  if command -v nginx >/dev/null 2>&1; then
    NGINX_SITE="/etc/nginx/sites-available/${DOMAIN}"
    cat > "$NGINX_SITE" <<EOF
server {
    listen 80;
    server_name ${DOMAIN} www.${DOMAIN};

    client_max_body_size 100M;
    root ${INSTALL_DIR}/frontend/dist;
    index index.html;

    gzip on;
    gzip_comp_level 5;
    gzip_min_length 1024;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml font/ttf;

    location /uploads/ {
        alias ${INSTALL_DIR}/backend/uploads/;
        expires 30d;
        add_header Cache-Control "public";
    }

    location /api/v1/orders/admin/stream {
        proxy_pass http://127.0.0.1:${PORT};
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 86400s;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:${PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 120s;
    }

    location = /index.html {
        add_header Cache-Control "no-cache";
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files \$uri =404;
    }

    location / {
        try_files \$uri \$uri/ /index.html;
    }
}
EOF
    ln -sf "$NGINX_SITE" "/etc/nginx/sites-enabled/${DOMAIN}"
    nginx -t && systemctl reload nginx
    echo "Nginx configured for ${DOMAIN}."

    if [[ "$WITH_SSL" == "1" ]] && command -v certbot >/dev/null 2>&1; then
      certbot --nginx -d "${DOMAIN}" --non-interactive --agree-tos --register-unsafely-without-email || true
    fi
  else
    echo "Nginx not installed — skipping vhost creation."
  fi
fi

# Verify health
echo "Waiting for API health check..."
sleep 2
HTTP_CODE="$(curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:${PORT}/api/v1/health" || echo "000")"
echo "Health HTTP status: ${HTTP_CODE}"
echo ""
echo "Setup complete! Next steps:"
echo "  1. Open https://${DOMAIN}/admin/system to restore a site backup (.json.gz) or uploads (.tar.gz)."
echo "  2. Add this line to scripts/sites.conf for one-command multi-site updates:"
echo "     local|${INSTALL_DIR}|${PM2_NAME}|${PORT}|${BRANCH}"
