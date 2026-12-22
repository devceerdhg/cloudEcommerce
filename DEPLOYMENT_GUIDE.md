# সার্ভার ডিপ্লয়মেন্ট গাইড (Deployment Guide)

এই গাইডে দুটি পদ্ধতিতে এই অ্যাপ্লিকেশনটি যেকোনো সার্ভারে ডিপ্লয় করার নিয়ম দেওয়া আছে:

1. **পদ্ধতি ১ (রেকমেন্ডেড — cPanel / নিজস্ব সার্ভার প্যানেল):** হালকা বুটস্ট্র্যাপ কমান্ড + ব্রাউজার `/install` Setup Wizard
2. **পদ্ধতি ২ (ফ্রেশ Ubuntu/Debian VPS):** সম্পূর্ণ ম্যানুয়াল সেটআপ

---

## পদ্ধতি ১: cPanel / সার্ভার ম্যানেজমেন্ট প্যানেলে দ্রুত ইনস্টল (Setup Wizard)

আপনার সার্ভারে আগে থেকেই **Node.js `v22+`, npm, Git, PM2, Nginx/Apache এবং অটো SSL** চালু থাকলে বার বার কোনো সিস্টেম সফটওয়্যার ইনস্টল করতে হবে না।

### ধাপ ১ — সার্ভারে কোড নামিয়ে বুটস্ট্র্যাপ রান করুন

সার্ভারের SSH টার্মিনালে গিয়ে এই কমান্ডটি দিন:

```bash
# প্রাইভেট রিপোজিটরি ক্লোন (Read-only GitHub Token ব্যবহার করুন)
git clone https://x-access-token:<YOUR_GITHUB_TOKEN>@github.com/devceerdhg/cloudEcommerce.git /home/user/newsite.com
cd /home/user/newsite.com

# হালকা বুটস্ট্র্যাপ স্ক্রিপ্ট রান (পোর্ট ও pm2-name না দিলেও অটো নেবে)
bash scripts/bootstrap.sh --dir /home/user/newsite.com
```

> **টিপস:**
> - `--port` না দিলে `5000` থেকে পরবর্তী **ফাঁকা পোর্টটি** অটোমেটিক বেছে নিয়ে টার্মিনালে দেখাবে।
> - `--pm2-name` না দিলে ফোল্ডারের নাম থেকে অটো ইউনিক নাম বানাবে (যেমন `ecommerce-newsite-com`)। এটি PM2-তে ওই সাইটটিকে আলাদা করে চেনার নাম — `pm2 status`-এ দেখা যাবে এবং `backend/ecosystem.site.local.cjs` ও `backend/.env` (`PM2_APP_NAME`)-এ সংরক্ষিত থাকবে, যাতে ভবিষ্যতের অটো-আপডেট শুধু ওই নির্দিষ্ট সাইটটিই রিলোড করে।
> - চাইলে কাস্টম নাম/পোর্ট দিতে `--pm2-name ecommerce-custom --port 5002` যোগ করতে পারেন।

`bootstrap.sh` স্বয়ংক্রিয়ভাবে ডিপেন্ডেন্সি ইনস্টল করবে, ফ্রন্টএন্ড বিল্ড করবে, **Setup Mode**-এ অ্যাপ চালু করবে এবং টার্মিনালে একটি **One-Time Setup Key** প্রিন্ট করবে। সেটি কপি করে রাখুন।

### ধাপ ২ — cPanel / প্যানেল থেকে ডোমেইন প্রক্সি চেক করুন

আপনার প্যানেলে `newsite.com`-এর জন্য:
- HTTP/HTTPS প্রক্সি যেন `http://127.0.0.1:5001` (আপনার দেওয়া `--port`)-এ পয়েন্ট করা থাকে।
- SSL অটো-অ্যাক্টিভ থাকলে ব্রাউজারে সরাসরি `https://newsite.com` ওপেন করুন।

### ধাপ ৩ — ব্রাউজার Setup Wizard (`/install`) পূরণ করুন

ডোমেইন ওপেন করলেই স্বয়ংক্রিয়ভাবে ৪-ধাপের ক্লিন **Installation Wizard** খুলবে:

1. **Security Key:** টার্মিনালে দেখানো One-Time Setup Key দিন।
2. **Store:** স্টোরের নাম, ডোমেইন URL (`https://newsite.com`), অ্যাপ পোর্ট ও সাপোর্ট ফোন।
3. **Database & Storage:** MongoDB URI দিয়ে **Test** বাটনে ক্লিক করে যাচাই করুন। প্রয়োজনে Redis URL এবং স্টোরেজ (`Local Disk` বা `S3 / Cloudflare R2`) নির্বাচন করুন।
4. **Admin & Updates:** প্রথম Super Admin নাম, ইমেইল, শক্তিশালী পাসওয়ার্ড এবং (ঐচ্ছিক) প্রাইভেট GitHub Releases অটো-আপডেটের জন্য `GITHUB_REPO` ও read-only `GITHUB_TOKEN` দিন।

### ধাপ ৪ — `Install & Launch` ক্লিক করুন

সফলভাবে শেষ হলে সিস্টেম নিজে থেকেই:
- শক্তিশালী র‍্যান্ডম `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` ও `TWO_FACTOR_ENC_KEY` তৈরি করে **`backend/.env`** লিখবে (`chmod 600`)
- ডাটাবেসে প্রথম **Super Admin** অ্যাকাউন্ট ও প্রাথমিক স্টোর কনফিগ তৈরি করবে
- স্থায়ী **`backend/.installed.lock`** ফাইল তৈরি করবে
- **সকল ইনস্টল/সেটআপ ফাইল স্বয়ংক্রিয়ভাবে ডিলিট করে দেবে:**
  - `backend/.setup-key`
  - `backend/src/installer/`
  - `frontend/src/features/install/`
  - `scripts/bootstrap.sh`
  - `frontend/dist/assets/InstallWizardPage-*.js`
- সার্ভার স্বয়ংক্রিয়ভাবে **Production Mode**-এ রিস্টার্ট হয়ে আপনাকে `/login` পেজে নিয়ে যাবে।

> **নিরাপত্তা নোট:** একবার ইনস্টল হয়ে গেলে `/install` স্থায়ীভাবে বন্ধ হয়ে যায় এবং ভবিষ্যতের অটো-আপডেটের পরও ইনস্টলার ফাইলগুলো আর সার্ভারে ফিরে আসে না।

---

## পদ্ধতি ২: ফ্রেশ Ubuntu/Debian VPS-এ ম্যানুয়াল সেটআপ

### ১. প্রয়োজনীয় সফটওয়্যার ইনস্টল
```bash
sudo apt update && sudo apt install -y git curl nginx certbot python3-certbot-nginx
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```
MongoDB লোকাল সার্ভারে ইনস্টল করুন অথবা **MongoDB Atlas** থেকে একটি `mongodb+srv://...` URI ব্যবহার করুন।

### ২. প্রাইভেট রিপোজিটরি ক্লোন
```bash
sudo mkdir -p /var/www
cd /var/www
git clone https://x-access-token:<YOUR_GITHUB_TOKEN>@github.com/devceerdhg/cloudEcommerce.git myshop.com
cd myshop.com
```
*(Fine-grained GitHub Token ব্যবহার করুন — শুধুমাত্র এই রিপোজিটরির `Contents: Read-only` পারমিশনসহ।)*

### ৩. `backend/.env` ফাইল তৈরি (ম্যানুয়াল করতে চাইলে)
```bash
cd /var/www/myshop.com/backend
cp .env.example .env
nano .env
chmod 600 .env
```

গুরুত্বপূর্ণ এনভায়রনমেন্ট ভেরিয়েবলসমূহ:

| Key | বিবরণ |
| --- | --- |
| `PORT` | ব্যাকএন্ড পোর্ট (যেমন `5000`, দ্বিতীয় সাইটে `5001`) |
| `NODE_ENV` | অবশ্যই `production` |
| `APP_NAME` | স্টোরের নাম |
| `MONGO_URI` | এই সাইটের নিজস্ব MongoDB URI |
| `REDIS_URL` | Redis থাকলে `redis://127.0.0.1:6379` (না থাকলে ফাঁকা রাখুন) |
| `CLIENT_URL` | `https://myshop.com` |
| `CORS_ORIGINS` | `https://myshop.com,https://www.myshop.com` |
| `SERVER_URL` | `https://myshop.com` |
| `TRUST_PROXY` | Nginx/Cloudflare-এর পেছনে সাধারণত `2` (শুধু Nginx হলে `1`) |
| `JWT_ACCESS_SECRET` | কমপক্ষে ৩২ অক্ষরের ইউনিক র‍্যান্ডম সিক্রেট |
| `JWT_REFRESH_SECRET` | কমপক্ষে ৩২ অক্ষরের ইউনিক র‍্যান্ডম সিক্রেট |
| `TWO_FACTOR_ENC_KEY` | ৩২+ অক্ষরের ইউনিক এনক্রিপশন কি |
| `STORAGE_DRIVER` | লোকাল ডিস্ক: `local` · Cloudflare R2 / AWS S3: `s3` |
| `GITHUB_REPO` | `devceerdhg/cloudEcommerce` (অ্যাডমিন অটো-আপডেটের জন্য) |
| `GITHUB_TOKEN` | Read-only GitHub Token (প্রাইভেট রিলিজ চেক ও আপডেটের জন্য) |
| `PM2_APP_NAME` | এই সাইটের PM2 প্রসেস নাম (যেমন `ecommerce-myshop`) |

র‍্যান্ডম সিক্রেট তৈরির কমান্ড:
```bash
node -e "console.log(require('crypto').randomBytes(36).toString('hex'))"
```

### ৪. ডিপেন্ডেন্সি ইনস্টল ও ফ্রন্টএন্ড বিল্ড
```bash
cd /var/www/myshop.com/backend
npm ci --omit=dev

cd /var/www/myshop.com/frontend
npm ci
npm run build
```
*(ঐচ্ছিক: ফাঁকা ডাটাবেসে ডেমো ডাটা ও ডিফল্ট অ্যাডমিন দিতে `cd backend && npm run seed` — লগইন করেই পাসওয়ার্ড পরিবর্তন করুন।)*

### ৫. PM2 দিয়ে চালু করা
```bash
cd /var/www/myshop.com/backend
pm2 start ecosystem.config.cjs --name ecommerce-myshop
pm2 save
pm2 startup
```
হেলথ চেক:
```bash
curl -i http://127.0.0.1:5000/api/v1/health
```

### ৬. Nginx কনফিগার ও SSL
`/etc/nginx/sites-available/myshop.com`:

```nginx
server {
    listen 80;
    server_name myshop.com www.myshop.com;

    client_max_body_size 100M;
    root /var/www/myshop.com/frontend/dist;
    index index.html;

    gzip on;
    gzip_comp_level 5;
    gzip_min_length 1024;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml font/ttf;

    location /uploads/ {
        alias /var/www/myshop.com/backend/uploads/;
        expires 30d;
        add_header Cache-Control "public";
    }

    # লাইভ অর্ডার স্ট্রিম (SSE — buffering বন্ধ রাখা জরুরি)
    location /api/v1/orders/admin/stream {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 86400s;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }

    location = /index.html {
        add_header Cache-Control "no-cache";
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

চালু ও SSL:
```bash
sudo ln -s /etc/nginx/sites-available/myshop.com /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d myshop.com -d www.myshop.com
```

---

## একই সার্ভারে একাধিক ওয়েবসাইট (Multi-Site Rules)

| শেয়ার্ড (একবারই সেটআপ) | প্রতিটি সাইটের জন্য আলাদা |
| --- | --- |
| Node.js `v22+`, npm, Git, PM2 | অ্যাপ ফোল্ডার (`--dir`) |
| Nginx / Apache / cPanel এবং SSL | ব্যাকএন্ড পোর্ট (`PORT`, যেমন `5000`, `5001`, `5002`) |
| MongoDB সার্ভার ও Redis (লোকাল হলে) | MongoDB ডাটাবেস নাম (`MONGO_URI`) |
| | PM2 প্রসেস নাম (`PM2_APP_NAME`) |
| | `backend/.env` ও Super Admin অ্যাকাউন্ট |

---

## পুরনো সাইট থেকে ডাটা ও মিডিয়া স্থানান্তর (সার্ভার লেভেলে)

- **MongoDB:** `mongodump` দিয়ে এক্সপোর্ট ও নতুন সাইটের DB-তে `mongorestore` করুন (অথবা Atlas URI ব্যবহার করুন)।
- **মিডিয়া (`uploads/`):** `STORAGE_DRIVER=local` হলে `rsync` বা `scp` দিয়ে `backend/uploads/` কপি করুন। `STORAGE_DRIVER=s3` (R2/S3) হলে কপি করার দরকার নেই।
- **পেমেন্ট / কুরিয়ার / AI কী:** ডাটাবেসে সংরক্ষিত থাকে — শুধু পেমেন্ট গেটওয়ে প্যানেলে নতুন ডোমেইনের callback URL আপডেট করে নিন।

---

## প্রাইভেট GitHub Releases দিয়ে ওয়ান-ক্লিক অটো-আপডেট

প্রতিটি ইনস্টল করা সাইটের অ্যাডমিন প্যানেলে **Settings → Updates** (`/admin/updates`) থেকে এক ক্লিকে আপডেট করা যাবে (শুধুমাত্র `ADMIN` রোল):

1. প্রতিটি সাইটের `backend/.env`-এ `GITHUB_REPO` ও read-only `GITHUB_TOKEN` সেট রাখুন।
2. নতুন ভার্সন সব সাইটে পাঠাতে GitHub রিপোজিটরিতে যান:
   **Releases → Draft a new release → New tag (যেমন `v1.0.1`) → Publish release**।
3. অ্যাডমিন প্যানেলের হেডারে ও সাইডবারে **`Update v1.0.1`** ব্যাজ দেখা যাবে (সার্ভার বা কোড-রিলেটেড কোনো তথ্য প্যানেলে দেখানো হয় না)।
4. **`Update Now`** ক্লিক করলেই ব্যাকগ্রাউন্ডে আপডেট ইনস্টল, বিল্ড ও PM2 রিলোড সম্পন্ন হবে:
   - `.env` ও `uploads/` কখনো পরিবর্তন হয় না।
   - কোনো সমস্যা হলে স্বয়ংক্রিয়ভাবে আগের ভার্সনে রোলব্যাক হয়।
   - আপডেট শেষে ইনস্টলার/সেটআপ ফাইলগুলো পুনরায় স্বয়ংক্রিয়ভাবে ডিলিট হয়ে যায়।

---

## দ্রুত ট্রাবলশুটিং চেকলিস্ট

- **Setup Wizard না খুলে এরর আসছে:** `backend/.env` বা `backend/.installed.lock` আগে থেকেই আছে কি না দেখুন, এবং PM2 লগ চেক করুন।
- **Setup Key Invalid:** `cat backend/.setup-key` দিয়ে সঠিক কী কপি করুন (স্পেস বাদ দিয়ে)।
- **`502 Bad Gateway`:** `pm2 status` চেক করুন এবং প্যানেলের/Nginx-এর প্রক্সি পোর্ট `backend/.env`-এর `PORT`-এর সাথে মিলছে কি না যাচাই করুন।
- **লগইন হচ্ছে না / CORS এরর:** `.env`-এ `CLIENT_URL`, `SERVER_URL` ও `CORS_ORIGINS`-এ `https://` সহ সঠিক ডোমেইন দিন।
- **অ্যাডমিন প্যানেলে আপডেট দেখাচ্ছে না:** `GITHUB_TOKEN` বৈধ ও মেয়াদোত্তীর্ণ নয় কি না দেখুন এবং GitHub-এ **Release** (Draft/Pre-release নয়) পাবলিশ হয়েছে কি না যাচাই করুন।
- **আপডেটের পর পুরনো UI দেখাচ্ছে:** ব্রাউজারে `Ctrl + Shift + R` দিন এবং `index.html`-এ `Cache-Control: no-cache` আছে কি না নিশ্চিত করুন।
