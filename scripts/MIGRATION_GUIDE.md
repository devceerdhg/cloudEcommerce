# Multi-Site Migration & GitHub Auto-Update Guide

## 1. GitHub Auto-Update (Inside Admin Panel)
Whenever a new commit is pushed to your configured branch (`main` by default):
1. Super Admins see an **Update Available** pill in the Admin Header & sidebar (`Settings → System & Updates`).
2. Click **Update Now** in `/admin/system`.
3. The detached updater (`scripts/apply-update.sh`) automatically:
   - Takes a backup of `frontend/dist`
   - Verifies tracked files are clean (never touches `.env` or `uploads/`)
   - Pulls latest commits (`git pull --ff-only`)
   - Installs backend/frontend dependencies only if `package*.json` changed
   - Builds the frontend if changed
   - Reloads PM2 workers zero-downtime
   - Runs a health check loop against `/api/v1/health`
   - **Auto-rolls back** to the previous commit & dist backup if build or health check fails!

### Optional: Instant Update Notification Webhook
In your GitHub repository → **Settings → Webhooks → Add webhook**:
- **Payload URL**: `https://yourdomain.com/api/v1/system/webhook/github`
- **Content type**: `application/json`
- **Secret**: Set the same value as `UPDATE_WEBHOOK_SECRET` in `backend/.env`
- **Events**: Just the `push` event

## 2. Migrate to a New Website / New VPS (Fast!)
### Step A — Export from Old Site
Open **`/admin/system` → Migration & Backup**:
- Download **Site Data Backup (`.json.gz`)** — choose **Full Backup** (all orders/customers/settings) or **Store Blueprint** (products, categories, CMS pages, funnels & theme only, clean for launching a brand-new store).
- Download **Uploads Archive (`.tar.gz`)** if using local storage.

### Step B — Provision New Site in One Command
Run on the target VPS (works for both a fresh VPS and a second site on the same VPS with a different `--port`):
```bash
bash scripts/setup-new-site.sh \
  --domain newsite.com \
  --app-name "New Site" \
  --port 5001 \
  --dir /var/www/newsite.com \
  --mongo-uri "mongodb://127.0.0.1:27017/newsite_db" \
  --with-nginx \
  --with-ssl
```
(Or generate the exact command + random-secret `.env` + Nginx config visually from **`/admin/system` → New Site Setup**!)

### Step C — Restore Data & Rewrite Domain URLs
Open **`https://newsite.com/admin/system` → Migration & Backup**:
- Upload the `.json.gz` backup, enter **Old Domain** (`https://oldsite.com`) and **New Domain** (`https://newsite.com`) to auto-rewrite image/page links!
- Upload the `.tar.gz` uploads archive.

## 3. Update Multiple Websites & Servers in One Command
Copy `scripts/sites.conf.example` to `scripts/sites.conf`, list all local & SSH sites, then run:
```bash
bash scripts/deploy-all-sites.sh
```
