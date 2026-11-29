# StockHub

A full-stack Warehouse Management System with a dark-themed dashboard for managing inventory, orders, shipments, suppliers, and reports.

![Dashboard Reference](dashboard-reference.png)

## Features

- **Dashboard:** KPI cards, inventory/order trend charts, warehouse overview, and recent activity.
- **Inventory & Suppliers:** Full CRUD, search/filtering, SKU uniqueness, low-stock alerts, and automatic stock movement tracking.
- **Orders & Shipments:** Order lifecycle (`Pending` → `Processing` → `Shipped` → `Delivered` / `Cancelled`) with stock reservation, duplicate-deduction safeguards, and shipment tracking.
- **Customer Emails:** Automated Nodemailer notifications sent to `customerEmail` on each order status change (runs in console-log mode if `SMTP_HOST` is unset).
- **Reports & Auth:** Category/stock/order reports and JWT + HTTP-only cookie authentication.

## Tech Stack

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, Lucide React, Recharts
- **Backend:** Node.js, Express, TypeScript, Zod, Nodemailer
- **Database:** MongoDB, Mongoose
- **Tooling:** Docker Compose, Vitest, Supertest

## Quick Start

### 1. Environment Setup

```bash
cp .env.example .env
```

Update `.env` with your `JWT_SECRET`, `MONGODB_URI`, and optional SMTP credentials.

### 2. Run with Docker (Recommended)

```bash
docker compose up -d --build
```

- **Frontend:** [http://localhost:3000](http://localhost:3000)
- **Backend API:** [http://localhost:5000/api/v1](http://localhost:5000/api/v1)
- **Stop:** `docker compose down` (add `-v` to reset the database volume)

### 3. Run Locally (Without Docker)

Ensure MongoDB is running on `localhost:27017`, then install dependencies and start both services:

```bash
npm --prefix backend install && npm run dev:backend
npm --prefix frontend install && npm run dev:frontend
```

## Seed Data & Default Login

Populate sample suppliers, products, orders, and shipments:

```bash
npm run seed:dummy
# or with Docker:
docker compose exec backend npm run seed:dummy
```

Default admin credentials at [http://localhost:3000](http://localhost:3000):
- **Email:** `admin@stockhub.com`
- **Password:** `admin12345`

## Testing

```bash
npm test
```
