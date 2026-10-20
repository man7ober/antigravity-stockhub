# StockHub — Warehouse Management System

StockHub is a simple-to-medium full-stack Warehouse Management System designed with a clean, dark-themed dashboard. It helps warehouse teams manage inventory, orders, shipments, suppliers, and reports.

---

## Features
- **Dashboard:** KPI cards (Total Stock, Total Orders, Shipments Today, Active Suppliers), trend charts, interactive warehouse visual, and recent activity feed.
- **Inventory Management:** Full CRUD, search, filter, pagination, SKU uniqueness, and automatic stock movement history logging.
- **Order Management:** Lifecycle tracking (`Pending` -> `Processing` -> `Shipped` -> `Delivered` / `Cancelled`) with stock availability validation and safeguards against duplicate stock deductions.
- **Email Notifications:** Automated email notifications for order lifecycle events:
  - Warehouse team receives an email on new order creation with customer and line items breakdown.
  - Customers receive branded email updates when their order is **Processed**, **Shipped** (with carrier and tracking details), and **Delivered**.
- **Shipments:** Automated dispatch system linked with orders to update physical inventory on transit.
- **Suppliers:** Manage vendor details and view supplied inventory items.
- **Reports:** Visual insights into stock by category, order trends, low-stock/out-of-stock items, and shipment summaries.
- **Authentication:** Secure, JWT and HTTP-only cookie-based authentication with role management.

---

## Tech Stack
- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, Lucide React, Recharts.
- **Backend:** Node.js, Express, TypeScript, Zod, Nodemailer.
- **Database:** MongoDB, Mongoose.
- **Containerization:** Docker, Docker Compose.
- **Testing:** Vitest, Supertest.

---

## Project Structure

```text
stockhub/
├── docker-compose.yml       # Orchestrates frontend, backend, and mongodb
├── package.json             # Root monorepo scripts (dev, docker, seed)
├── frontend/
│   ├── Dockerfile           # Multi-stage production build for Next.js
│   ├── .dockerignore
│   ├── app/                 # Next.js App Router pages
│   ├── components/          # Reusable UI components & dialogs
│   ├── lib/                 # Utility functions
│   └── package.json
├── backend/
│   ├── Dockerfile           # Node.js Alpine container
│   ├── .dockerignore
│   ├── src/
│   │   ├── modules/         # Auth, Inventory, Orders, Shipments, Suppliers, Reports
│   │   ├── middleware/      # Auth & error handling middleware
│   │   ├── utils/           # Database seed scripts
│   │   └── app.ts           # Express server entry point with MongoDB retry & auto-seed
│   ├── tests/
│   └── package.json
├── GEMINI.md                # Project requirements, rules & progress tracking
└── README.md
```

---

## Container Architecture

| Service | Container Name | Host Port | Internal Port | Description |
|---|---|---|---|---|
| **frontend** | `stockhub-frontend` | `3000` | `3000` | Next.js 16 Web UI |
| **backend** | `stockhub-backend` | `5000` | `5000` | Express REST API (`/api/v1`) |
| **mongodb** | `stockhub-mongodb` | `27017` | `27017` | MongoDB 7.0 (persistent data volume) |

---

## How to Run the Application

### Option A: Using Docker (Recommended)

Ensure **Docker Desktop** is installed and running on your system.

#### 1. Start Application
From the repository root directory, run:
```bash
docker compose up -d --build
```
*(To run detached in the background, use `docker compose up -d`)*

Once running, access the services:
- **Web App:** [http://localhost:3000](http://localhost:3000)
- **API Server:** [http://localhost:5000/api/v1](http://localhost:5000/api/v1)
- **MongoDB:** `localhost:27017`

> **Note:** The backend automatically verifies and creates the default admin user on initial startup.

#### 2. Seed Mock Data (Optional)
To populate 10 suppliers, 100 products, 50 orders, and 30 shipments:
```bash
docker compose exec backend npm run seed:dummy
```

#### 3. View Logs
```bash
docker compose logs -f
```

#### 4. Stop Application
To stop all containers and release ports:
```bash
docker compose down
```
*(To stop and also delete the database volume: `docker compose down -v`)*

---

### Option B: Running Locally without Docker

Run the backend and frontend in two separate terminal windows.

#### 1. Prerequisites
Ensure you have **MongoDB** installed and running locally on port `27017` (or provide a remote connection string in `backend/.env`).

#### 2. Start Backend
```bash
cd backend
npm install
npm run dev
```

#### 3. Start Frontend
In a new terminal:
```bash
cd frontend
npm install
npm run dev
```

---

## Root NPM Scripts

For convenience, you can run these commands directly from the root repository directory:

| Command | Action |
|---|---|
| `npm run docker:up` | Runs `docker compose up` to start all containers |
| `npm run docker:down` | Runs `docker compose down` to stop all containers |
| `npm run dev:backend` | Starts the backend locally in dev mode |
| `npm run dev:frontend` | Starts the frontend locally in dev mode |
| `npm run seed:dummy` | Populates the database with realistic mock data |

---

## Email Notification System

StockHub features automated transactional email notifications powered by **Nodemailer**:

### Notification Rules:
1. **Warehouse Team Alerts (Order Creation):**
   - Whenever an order is created, the system sends an HTML email alert to the warehouse team (`WAREHOUSE_EMAIL`).
   - The email includes order number, customer name, contact details (email/phone), itemized product table (SKU, quantity, price, line totals), and fulfillment action prompts.
2. **Customer Order Lifecycle Updates:**
   - **Order Processing:** Sent to the customer (`customerEmail`) when warehouse staff advances status to `Processing`, confirming items are being picked and packed.
   - **Order Shipped:** Sent to the customer when the order is marked `Shipped` or shipment status updates to `In Transit`. Includes carrier name, tracking number, and dispatch date.
   - **Order Delivered:** Sent to the customer upon delivery confirmation with an order completion summary.

### Email Configuration & Environment Variables

| Variable | Default Value | Description |
|---|---|---|
| `WAREHOUSE_EMAIL` | `warehouse@stockhub.com` | Warehouse team inbox receiving new order alerts |
| `EMAIL_FROM` | `"StockHub Warehouse" <notifications@stockhub.com>` | Sender address on all dispatched emails |
| `SMTP_HOST` | *(empty)* | SMTP server hostname (e.g., `smtp.mailgun.org`, `smtp.gmail.com`) |
| `SMTP_PORT` | `587` | SMTP port (e.g., `587`, `465`, `25`) |
| `SMTP_SECURE` | `false` | Set to `true` for SSL (port 465), `false` for STARTTLS |
| `SMTP_USER` | *(empty)* | SMTP authentication username |
| `SMTP_PASS` | *(empty)* | SMTP authentication password |

> **Development / Testing Mode:** If `SMTP_HOST` is left empty (or during automated tests), the system automatically operates in stream/simulated mode. It records and logs all email dispatches in the console without requiring live SMTP credentials or internet access.

---

## Testing & Verification

To run backend integration tests covering authentication, inventory, orders, shipments, and the email notification lifecycle:

```bash
cd backend
npm test
```

---

## Access & Login Credentials

Navigate to: **[http://localhost:3000](http://localhost:3000)**

- **Email:** `admin@stockhub.com`
- **Password:** `admin12345`

