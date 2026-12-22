# অন্য সার্ভারে ডিপ্লয়মেন্ট গাইড (Server Deployment Guide)

এই ডকুমেন্টে দেখানো হয়েছে কীভাবে এই অ্যাপ্লিকেশনটি যেকোনো নতুন সার্ভারে (cPanel / নিজস্ব সার্ভার প্যানেল অথবা ফ্রেশ Ubuntu/Debian VPS) নিরাপদভাবে ডিপ্লয় এবং চালু করবেন।

---

## ⚡ দ্রুত ইনস্টল (cPanel / Panel সার্ভারের জন্য — Browser Setup Wizard)

আপনার সার্ভারে আগে থেকেই Node.js, Git, PM2, ওয়েব সার্ভার ও SSL থাকলে কোনো কিছু বার বার ইনস্টল করতে হবে না:

1. **সার্ভারে শুধু বুটস্ট্র্যাপ কমান্ডটি রান করুন:**
   ```bash
   bash scripts/bootstrap.sh \
     --dir /home/user/newsite.com \
     --port 5001 \
     --pm2-name ecommerce-newsite
   ```
   *(নতুন ফোল্ডারে সরাসরি গিটহাব থেকে নামাতে চাইলে `--repo` এবং প্রাইভেট রিপো হলে `--token <READ_ONLY_TOKEN>` যোগ করুন।)*
2. টার্মিনালে একটি **One-Time Setup Key** প্রিন্ট হবে — সেটি কপি করুন।
3. ব্রাউজারে আপনার ডোমেইন (`https://newsite.com`) ওপেন করুন → অটোমেটিক **`/install` Setup Wizard** খুলবে।
4. ধাপে ধাপে Setup Key, স্টোরের নাম/ডোমেইন, MongoDB URI (**Test** বাটনসহ), অ্যাডমিন ইমেইল/পাসওয়ার্ড এবং প্রাইভেট আপডেটের জন্য GitHub Token (ঐচ্ছিক) দিয়ে **Install & Launch** ক্লিক করুন।
5. অ্যাপ নিজেই নিরাপদ র‍্যান্ডম `JWT`/`2FA` সিক্রেটসহ `backend/.env` লিখে ফেলবে, অ্যাডমিন অ্যাকাউন্ট তৈরি করবে, **সকল ইনস্টল/সেটআপ ফাইল স্বয়ংক্রিয়ভাবে ডিলিট করে** (`.setup-key`, `backend/src/installer/`, `frontend/src/features/install/`, `scripts/bootstrap.sh`, এবং `dist`-এর Setup চাঙ্ক) `/install` স্থায়ীভাবে লক করবে এবং **লাইভ মোডে** চালু হয়ে যাবে! (ভবিষ্যতের অটো-আপডেটের পরও এই ফাইলগুলো আর সার্ভারে ফিরে আসবে না।)

---

## ১. সার্ভারের প্রয়োজনীয়তা (Prerequisites — ফ্রেশ VPS হলে)

নতুন সার্ভারে নিচের সফটওয়্যারগুলো ইনস্টল থাকতে হবে:

- **OS:** Ubuntu 22.04 LTS বা 24.04 LTS (বা যেকোনো Debian-ভিত্তিক Linux)
- **Node.js:** `v22.x` LTS (এবং `npm`)
- **Database:** MongoDB (`v6+` / `v7+` অথবা MongoDB Atlas ক্লাউড URI)
- **Process Manager:** `pm2` (`npm install -g pm2`)
- **Web Server / Reverse Proxy:** `nginx`
- **SSL:** `certbot` (`python3-certbot-nginx`) — ফ্রি Let's Encrypt HTTPS-এর জন্য
- **Optional (রিকমেন্ডেড):** Redis (ক্যাশিং ও রেট লিমিটের জন্য)
- **Git & curl & bash** (কোড আনা ও অটো-আপডেটের জন্য)

### এক কমান্ডে বেসিক টুল ইনস্টল (Ubuntu)
```bash
sudo apt update && sudo apt install -y git curl nginx certbot python3-certbot-nginx
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

> **নোট:** MongoDB লোকাল সার্ভারে চালাতে চাইলে MongoDB অফিশিয়াল ইনস্টল করুন, অথবা আরও সহজে **MongoDB Atlas** থেকে একটি `mongodb+srv://...` কানেকশন স্ট্রিং ব্যবহার করুন।

---

## ২. প্রাইভেট GitHub রিপোজিটরি ক্লোন করা

যেহেতু এটি একটি প্রাইভেট প্রজেক্ট, তাই নতুন সার্ভারে কোড আনতে **Personal Access Token (Read-only `Contents` পারমিশন)** অথবা **SSH Deploy Key** ব্যবহার করুন।

```bash
sudo mkdir -p /var/www
cd /var/www

# HTTPS + Fine-grained Token দিয়ে ক্লোন (রেকমেন্ডেড)
git clone https://x-access-token:<YOUR_GITHUB_TOKEN>@github.com/devceerdhg/cloudEcommerce.git myshop.com
cd myshop.com
```

> **নিরাপত্তা টিপস:** সম্ভব হলে গিটহাব **Fine-grained Personal Access Token** তৈরি করুন যাতে শুধু এই রিপোজিটরির **`Contents: Read-only`** পারমিশন থাকে।

---

## ৩. এনভায়রনমেন্ট ফাইল (`backend/.env`) তৈরি করা

`backend/.env.example` কপি করে `backend/.env` তৈরি করুন:

```bash
cd /var/www/myshop.com/backend
cp .env.example .env
nano .env
```

নিচের গুরুত্বপূর্ণ মানগুলো নতুন সাইটের জন্য পরিবর্তন করুন:

| Key | বিবরণ |
| --- | --- |
| `PORT` | ব্যাকএন্ড পোর্ট (প্রথম সাইটে `5000`; একই সার্ভারে দ্বিতীয় সাইটে `5001`, তৃতীয়টিতে `5002` দিন) |
| `NODE_ENV` | অবশ্যই `production` |
| `APP_NAME` | আপনার স্টোরের নাম |
| `MONGO_URI` | এই সাইটের নিজস্ব আলাদা MongoDB ডাটাবেস URI |
| `REDIS_URL` | Redis থাকলে `redis://127.0.0.1:6379` (না থাকলে ফাঁকা রাখুন) |
| `CLIENT_URL` | `https://myshop.com` |
| `CORS_ORIGINS` | `https://myshop.com,https://www.myshop.com` |
| `SERVER_URL` | `https://myshop.com` |
| `TRUST_PROXY` | Nginx/Cloudflare-এর পেছনে সাধারণত `2` (শুধু Nginx হলে `1`) |
| `JWT_ACCESS_SECRET` | **কমপক্ষে ৩২ অক্ষরের ইউনিক র‍্যান্ডম সিক্রেট** |
| `JWT_REFRESH_SECRET` | **কমপক্ষে ৩২ অক্ষরের ইউনিক র‍্যান্ডম সিক্রেট** |
| `TWO_FACTOR_ENC_KEY` | ৩২+ অক্ষরের ইউনিক এনক্রিপশন কি |
| `STORAGE_DRIVER` | লোকাল ডিস্কে রাখতে `local`, আর Cloudflare R2 / AWS S3-এর জন্য `s3` |
| `GITHUB_REPO` | `devceerdhg/cloudEcommerce` (অ্যাডমিন অটো-আপডেটের জন্য) |
| `GITHUB_TOKEN` | Read-only GitHub Token (প্রাইভেট রিপো থেকে রিলিজ চেক ও আপডেটের জন্য) |
| `PM2_APP_NAME` | এই সাইটের PM2 অ্যাপ নাম (যেমন `ecommerce-myshop`) |

### ইউনিক র‍্যান্ডম সিক্রেট তৈরি করার কমান্ড
```bash
node -e "console.log(require('crypto').randomBytes(36).toString('hex'))"
```

ফাইলের পারমিশন লক করুন:
```bash
chmod 600 /var/www/myshop.com/backend/.env
```

---

## ৪. ডিপেন্ডেন্সি ইনস্টল ও ফ্রন্টএন্ড বিল্ড

```bash
# ব্যাকএন্ড ডিপেন্ডেন্সি
cd /var/www/myshop.com/backend
npm ci --omit=dev

# ফ্রন্টএন্ড ডিপেন্ডেন্সি ও প্রোডাকশন বিল্ড
cd /var/www/myshop.com/frontend
npm ci
npm run build
```

*(ঐচ্ছিক)* একদম নতুন/ফাঁকা ডাটাবেসে ডিফল্ট অ্যাডমিন ও ডেমো ডাটা দিতে চাইলে:
```bash
cd /var/www/myshop.com/backend
npm run seed
```
> **সতর্কতা:** সিড করলে ডিফল্ট অ্যাডমিন অ্যাকাউন্ট তৈরি হয় — লগইন করেই সাথে সাথে পাসওয়ার্ড পরিবর্তন করে নিন।

---

## ৫. PM2 দিয়ে ব্যাকএন্ড চালু করা

একই সার্ভারে একাধিক সাইট চালাতে চাইলে `backend/ecosystem.config.cjs`-এর `name` প্রতিটি সাইটের জন্য আলাদা রাখুন (এবং `.env`-এ `PM2_APP_NAME`-ও একই নাম দিন)।

```bash
cd /var/www/myshop.com/backend
pm2 start ecosystem.config.cjs --name ecommerce-myshop
pm2 save
pm2 startup   # সার্ভার রিবুট হলেও যেন অটো-স্টার্ট হয় (আউটপুটের কমান্ডটি রান করুন)
```

চেক করুন:
```bash
pm2 status
curl -i http://127.0.0.1:5000/api/v1/health
```
`200 OK` এবং `"status": "ok"` এলে ব্যাকএন্ড ঠিকমতো চলছে।

---

## ৬. Nginx কনফিগার ও SSL (HTTPS) সেটআপ

`/etc/nginx/sites-available/myshop.com` ফাইল তৈরি করুন:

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

    # আপলোড করা ছবি/মিডিয়া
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

    # ব্যাকএন্ড API প্রক্সি
    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }

    # SPA index.html কখনো ক্যাশ করবেন না (নতুন আপডেট সাথে সাথে পাওয়ার জন্য)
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

সাইট চালু করে Nginx রিলোড করুন:
```bash
sudo ln -s /etc/nginx/sites-available/myshop.com /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

DNS `A` রেকর্ড সার্ভারে পয়েন্ট করা থাকলে ফ্রি SSL চালু করুন:
```bash
sudo certbot --nginx -d myshop.com -d www.myshop.com
```

---

## ৭. একই সার্ভারে দ্বিতীয়/তৃতীয় সাইট যোগ করার নিয়ম

একই VPS-এ একাধিক আলাদা ওয়েবসাইট চালাতে নিচের ৪টি জিনিস অবশ্যই **আলাদা** রাখবেন:

1. **ফোল্ডার:** যেমন `/var/www/site2.com`
2. **Backend `PORT`:** যেমন `5001` (আগেরটি `5000` হলে)
3. **MongoDB Database:** আলাদা DB নাম (যেমন `.../site2_db`)
4. **PM2 App Name:** আলাদা নাম (যেমন `ecommerce-site2`) এবং `.env`-এর `PM2_APP_NAME` একই রাখবেন

---

## ৮. পুরনো সাইট থেকে ডাটা ও ছবি স্থানান্তর (সার্ভার লেভেলে)

- **MongoDB ডাটাবেস:** পুরনো সার্ভারে `mongodump` নিয়ে নতুন সার্ভারে `mongorestore` করুন (অথবা MongoDB Atlas ব্যবহার করলে শুধু URI দিলেই হবে)।
- **আপলোড করা মিডিয়া:** `STORAGE_DRIVER=local` হলে পুরনো সার্ভারের `backend/uploads/` ফোল্ডারটি `rsync` বা `scp` দিয়ে নতুন সার্ভারের `backend/uploads/`-এ কপি করুন।
  - *(টিপস: `STORAGE_DRIVER=s3` দিয়ে Cloudflare R2 বা S3 ব্যবহার করলে ছবি স্থানান্তরের কোনো ঝামেলা থাকে না।)*
- **পেমেন্ট / কুরিয়ার / AI কী:** এগুলো ডাটাবেসে থাকে, তাই DB রিস্টোর হলেই চলে আসে — শুধু পেমেন্ট গেটওয়ে ড্যাশবোর্ডে নতুন ডোমেইনের callback URL আপডেট করে নেবেন।

---

## ৯. নতুন ভার্সন রিলিজ ও অটো-আপডেট চালানোর নিয়ম

প্রতিটি সাইটের অ্যাডমিন প্যানেল থেকে **Settings → Updates** (`/admin/updates`) ব্যবহার করে এক-ক্লিকে আপডেট করা যাবে।

1. সব সার্ভারে `backend/.env`-এ `GITHUB_REPO` ও `GITHUB_TOKEN` (read-only) সেট করে রাখুন।
2. যখনই নতুন আপডেট সব সাইটে দিতে চান, GitHub রিপোজিটরিতে যান:
   **Releases → Draft a new release → Choose a tag (যেমন `v1.0.1`) → Publish release**।
3. সাথে সাথেই (সর্বোচ্চ ৫–১০ মিনিটের মধ্যে) প্রতিটি সাইটের অ্যাডমিন প্যানেলে **`Update v1.0.1`** ব্যাজ দেখাবে।
4. অ্যাডমিন **`Update Now`** বাটনে ক্লিক করলেই ব্যাকগ্রাউন্ডে নতুন ভার্সন ডাউনলোড, বিল্ড ও রিলোড হয়ে যাবে। কোনো সমস্যা হলে স্বয়ংক্রিয়ভাবে আগের ভার্সনে ফিরে থাকবে।

---

## ১০. দ্রুত ট্রাবলশুটিং চেকলিস্ট

- **API `502 Bad Gateway`:** `pm2 status` ও `pm2 logs <app-name>` চেক করুন এবং Nginx-এর `proxy_pass` পোর্ট `.env`-এর `PORT`-এর সাথে মিলছে কি না দেখুন।
- **লগইন কাজ করছে না / CORS এরর:** `.env`-এ `CLIENT_URL`, `SERVER_URL`, এবং `CORS_ORIGINS`-এ `https://` সহ সঠিক ডোমেইন আছে কি না যাচাই করুন।
- **ছবি লোড হচ্ছে না:** `backend/uploads/` ফোল্ডারটি Nginx ইউজারের (`www-data`) জন্য readable কি না দেখুন এবং Nginx-এর `/uploads/` `alias` পাথ সঠিক আছে কি না যাচাই করুন।
- **অ্যাডমিন প্যানেলে আপডেট দেখাচ্ছে না:** `backend/.env`-এ `GITHUB_TOKEN` সঠিক ও মেয়াদোত্তীর্ণ নয় কি না চেক করুন এবং GitHub-এ **Release** (শুধু commit নয়, Draft/Pre-release নয়) পাবলিশ করা হয়েছে কি না দেখুন।
- **নতুন ডিপ্লয়ের পর পুরনো UI দেখাচ্ছে:** ব্রাউজারে `Ctrl + Shift + R` দিন এবং নিশ্চিত করুন Nginx-এ `location = /index.html`-এ `Cache-Control "no-cache"` দেওয়া আছে।
