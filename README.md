# Maison Rose — Full-Stack MERN eCommerce Platform

A production-ready D2C / B2C eCommerce platform built with **MongoDB, Express.js, React 19 (Vite + Tailwind v4), and Node.js**.

## Key Features

- **Storefront (`rose-editorial-theme`):** 3-color dusty-rose, ivory, and espresso-charcoal design, mobile-first layout with sticky bottom navigation, live search, category/price/brand filters, multi-variant product selector, wishlist, slide-over shopping bag, coupon engine, and product reviews.
- **Checkout & Payments:** Atomic stock deduction & rollback on failure, Cash on Delivery (COD), and SSLCommerz integration (with built-in sandbox simulator for local development).
- **Admin Control Center (`/admin/*`):** Code-split SaaS workspace featuring Executive Overview, Smooth SVG Revenue Charts, Order Pipeline Donut, Bulk Order Actions, Product Studio with image upload & variant builder, Media Library, Analytics & Profitability, Multi-Warehouse Restock Suggestions, RMA & Fraud Shield, Flash Sales & Loyalty, Finance Settlements, Shipping Zones, Payment Gateways, Appearance/CMS Customizer, RBAC & Audit Logs.

## Quick Start (Local Development)

### 1. Backend (`e:\eCommerce\backend`)
```bash
cd backend
npm install
cp .env.example .env
# Optional: set MONGO_URI in .env for MongoDB Atlas (falls back to in-memory MongoDB in development)
npm run dev
```
Run automated backend API tests:
```bash
npm test
```

### 2. Frontend (`e:\eCommerce\frontend`)
```bash
cd frontend
npm install
npm run dev
```

## Default Demo Accounts (Seeded)
- **Admin:** `admin@shopbd.com` / `admin1234`
- **Customer:** `nadia@example.com` / `customer123`
- **Sample Coupons:** `ROSE10` (10% off up to ৳1,500), `WELCOME500` (৳500 off min ৳3,000)

## Production Deployment Checklist

1. **Backend (`backend/.env`):**
   - Set `NODE_ENV=production`
   - Set `MONGO_URI` to your MongoDB Atlas connection string
   - Set strong 32+ character `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`
   - Set `CLIENT_URL` to your production frontend domain (e.g. `https://shop.yourdomain.com`)
   - Set `SERVER_URL`, `SSLCZ_STORE_ID`, `SSLCZ_STORE_PASSWD`, and `SSLCZ_IS_LIVE=true` for live SSLCommerz
2. **Frontend (`frontend/.env`):**
   - Set `VITE_API_URL=https://api.yourdomain.com/api/v1`
   - Run `npm run build` and deploy `dist/` to Vercel, Netlify, or Nginx (`frontend/Dockerfile`)
3. **Backend Seed (First-time Production DB):**
   ```bash
   cd backend && npm run seed
   ```
