# RestaurantPro — Full-Stack Restaurant Management System

RestaurantPro is a production-oriented MERN-stack restaurant ordering, table reservation, kitchen display, and operations management platform built with JavaScript (ES6+), React, Vite, Tailwind CSS, Zustand, Express.js, MongoDB/Mongoose, JWT HTTP-only cookies, and Socket.IO.

## Core Capabilities

- **Customer Storefront**: Responsive homepage, searchable/filterable menu, dish detail pages with ingredients and verified reviews, persistent slide-over shopping cart with coupon validation, Cash on Delivery & Stripe test-mode checkout, live order tracking, and real-time table reservations.
- **Kitchen Display System (`/kitchen`)**: Dedicated high-contrast ticket board for kitchen staff (`Pending`, `Confirmed`, `Preparing`, `Ready`), rush-order prioritization, and real-time Socket.IO incoming order alerts.
- **Admin Console (`/admin`)**: Protected operations portal featuring KPI metrics, Recharts revenue & category analytics, full Menu & Category CRUD with Cloudinary/local image uploads, Order management, Reservation & Floor Table management, Customer directory, Review moderation, Coupon management, and CSV report exports.
- **Security**: Passwords hashed via `bcryptjs`, JWT stored in `HttpOnly` cookies, role-based access control (`customer`, `kitchen`, `admin`), Helmet headers, Express Validator schemas, authentication rate limiting, CSRF origin validation, and server-side calculation of all order totals, discounts, and payment verification.

## Tech Stack

- **Frontend**: React 19, Vite, JavaScript (ES6+), Tailwind CSS v4, React Router DOM, Zustand, Axios, React Hook Form, Recharts, Lucide React, Socket.IO Client
- **Backend**: Node.js, Express.js, MongoDB & Mongoose, Socket.IO, JWT, Cookie Parser, bcryptjs, Express Validator, Helmet, CORS, Express Rate Limit, Stripe SDK, Cloudinary SDK, Multer

## Local Installation & Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```
   - Leave `MONGO_URI` blank during quick local preview to use the built-in persistent JSON store (`server/data/store.json`), or paste a MongoDB Atlas URI to connect directly via Mongoose.

3. **Seed demo data**:
   ```bash
   npm run seed
   ```
   *(The server also auto-seeds on first startup when the database is empty.)*

4. **Start full-stack development server** (Port 3000):
   ```bash
   npm run dev
   ```

5. **Build & run in production**:
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## Demo Login Credentials (Local Development Only)

All seeded accounts share the default development password `RestaurantPro#2026` (customizable via `SEED_DEMO_PASSWORD`):

| Role | Email | Access |
| :--- | :--- | :--- |
| **Admin** | `admin@restaurantpro.com` | Full Admin Console, Kitchen Display & Storefront |
| **Kitchen Staff** | `chef.marco@restaurantpro.com` | Kitchen Display (`/kitchen`) |
| **Kitchen Staff** | `chef.elena@restaurantpro.com` | Kitchen Display (`/kitchen`) |
| **Customer** | `alex.mercer@example.com` | Storefront, Checkout, Order Tracking & Reservations |

Promo codes seeded for testing: `WELCOME15` (15% off $25+), `CHEF10` ($10 off $40+), `FEAST25` (25% off $85+).

## External Service Configuration

### MongoDB Atlas
1. Create a free cluster in MongoDB Atlas and add a database user.
2. Whitelist your deployment IP (or `0.0.0.0/0` for Render).
3. Copy the SRV connection string into `MONGO_URI` in `.env` (e.g., `mongodb+srv://<user>:<password>@cluster.mongodb.net/restaurantpro`).

### Cloudinary (Food Image Uploads)
1. Create a Cloudinary account and locate your Cloud Name, API Key, and API Secret.
2. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `.env`.
3. If omitted, uploads safely store to local `/uploads` with path-confinement validation.

### Stripe Test Mode
1. Retrieve your Stripe test secret key (`sk_test_...`) and publishable key (`pk_test_...`).
2. Set `STRIPE_SECRET_KEY` and `VITE_STRIPE_PUBLISHABLE_KEY` in `.env`.
3. Use test card `4242 4242 4242 4242` at checkout. If `STRIPE_SECRET_KEY` is unset, the backend runs an integrated Stripe test payment simulator that verifies amounts server-side.

## Deployment Guide

### Backend (Render)
1. Create a Web Service on Render connected to this repository.
2. Build Command: `npm install && npm run build`
3. Start Command: `npm start`
4. Add environment variables (`NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `APP_URL`, `CLIENT_URL`, `STRIPE_SECRET_KEY`, `CLOUDINARY_*`).

### Frontend (Vercel)
If deploying the frontend separately on Vercel:
1. Set Root Directory to `/` and Build Command to `npm run build` (Output Directory: `dist`).
2. Configure `vercel.json` or Vite proxy to forward `/api/*` and `/socket.io/*` to your Render backend URL.

## REST API Overview

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/users` (Admin)
- **Foods**: `GET /api/foods`, `GET /api/foods/:id`, `POST /api/foods` (Admin), `PUT /api/foods/:id` (Admin), `DELETE /api/foods/:id` (Admin)
- **Categories**: `GET /api/categories`, `POST /api/categories` (Admin), `PUT /api/categories/:id` (Admin), `DELETE /api/categories/:id` (Admin)
- **Orders**: `POST /api/orders/create-payment-intent`, `POST /api/orders`, `GET /api/orders/my-orders`, `GET /api/orders/:id`, `GET /api/orders` (Admin/Kitchen), `PATCH /api/orders/:id/status` (Admin/Kitchen), `PATCH /api/orders/:id/cancel`
- **Reservations**: `GET /api/reservations/availability`, `POST /api/reservations`, `GET /api/reservations/my-reservations`, `GET /api/reservations` (Admin), `PATCH /api/reservations/:id/status`, `GET/POST/PUT/DELETE /api/reservations/tables` (Admin)
- **Reviews**: `GET /api/reviews`, `POST /api/reviews`, `PATCH /api/reviews/:id/moderate` (Admin), `DELETE /api/reviews/:id`
- **Coupons**: `POST /api/coupons/validate`, `GET /api/coupons` (Admin), `POST /api/coupons` (Admin), `DELETE /api/coupons/:id` (Admin)
- **Dashboard**: `GET /api/dashboard/stats`, `GET /api/dashboard/sales`, `GET /api/dashboard/popular-foods` (Admin)
- **Uploads**: `POST /api/upload` (Admin)
