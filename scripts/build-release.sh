#!/usr/bin/env bash
set -euo pipefail

# Packages a pre-built Cloud E Store release tarball (+ SHA-256 checksum)
# so Cloud E Hub can deploy to low-RAM VPS / cPanel hosts in ~30 seconds.
#
# Usage:
#   bash scripts/build-release.sh 2.5.0

VERSION="${1:-}"
if [[ -z "$VERSION" ]]; then
  VERSION="$(git rev-parse --short HEAD 2>/dev/null || date +%Y%m%d%H%M)"
fi

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
OUT_DIR="${ROOT_DIR}/releases"
STAGE_DIR="$(mktemp -d)"
ARCHIVE_NAME="cloud-e-store-v${VERSION}.tar.gz"

cleanup() {
  rm -rf "$STAGE_DIR"
}
trap cleanup EXIT

echo "Building Cloud E Store frontend bundle..."
(cd "${ROOT_DIR}/frontend" && npm run build)

mkdir -p "$OUT_DIR" "${STAGE_DIR}/cloud-e-store"

echo "Staging release files..."
tar -C "$ROOT_DIR" \
  --exclude='.git' \
  --exclude='releases' \
  --exclude='node_modules' \
  --exclude='backend/node_modules' \
  --exclude='frontend/node_modules' \
  --exclude='.env' \
  --exclude='.env.*' \
  --exclude='backend/.env' \
  --exclude='backend/.env.*' \
  --exclude='frontend/.env' \
  --exclude='frontend/.env.*' \
  --exclude='backend/.installed.lock' \
  --exclude='backend/.setup-key' \
  --exclude='backend/uploads/*' \
  --exclude='theme-marketplace/packages' \
  -cf - \
  backend frontend/dist frontend/package.json theme-marketplace scripts \
  | tar -C "${STAGE_DIR}/cloud-e-store" -xf -

echo "Creating archive ${OUT_DIR}/${ARCHIVE_NAME}..."
tar -C "$STAGE_DIR" -czf "${OUT_DIR}/${ARCHIVE_NAME}" cloud-e-store

# Mandatory post-archive security check: ensure zero secrets or node_modules leaked
echo "Verifying release archive contains no secrets or forbidden files..."
FORBIDDEN="$(tar -tzf "${OUT_DIR}/${ARCHIVE_NAME}" \
  | grep -E '(^|/)\.env($|\.)|(^|/)node_modules/|(^|/)\.setup-key$|(^|/)\.installed\.lock$' \
  | grep -vE '\.env\.example$' || true)"

if [[ -n "$FORBIDDEN" ]]; then
  rm -f "${OUT_DIR}/${ARCHIVE_NAME}"
  echo "FATAL: Secret or forbidden file detected in release archive! Aborting:" >&2
  echo "$FORBIDDEN" >&2
  exit 1
fi

if command -v sha256sum >/dev/null 2>&1; then
  sha256sum "${OUT_DIR}/${ARCHIVE_NAME}" > "${OUT_DIR}/${ARCHIVE_NAME}.sha256"
elif command -v shasum >/dev/null 2>&1; then
  shasum -a 256 "${OUT_DIR}/${ARCHIVE_NAME}" > "${OUT_DIR}/${ARCHIVE_NAME}.sha256"
fi

echo "Release created & verified: ${OUT_DIR}/${ARCHIVE_NAME}"
