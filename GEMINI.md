# AGENTS.md — StockHub Warehouse Management System

## 1. Project Overview

Build **StockHub**, a simple-to-medium full-stack Warehouse Management System inspired by the provided dark dashboard design.

The application helps warehouse teams manage inventory, orders, shipments, suppliers, and reports.

Prioritize a clean, responsive UI and reliable CRUD functionality over enterprise-level complexity.

## 2. Technology Stack

- **Frontend:** Next.js App Router with TypeScript
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Charts:** Recharts
- **Backend:** Node.js with Express
- **Database:** MongoDB with Mongoose
- **Authentication:** JWT-based authentication
- **Validation:** Zod for frontend validation and backend request validation
- **Testing:** Vitest, React Testing Library, Supertest, and Playwright
- **Code Quality:** ESLint and Prettier
- **Containerization:** Docker and Docker Compose

## 3. Main Navigation

Use this sidebar order:

1. Dashboard
2. Inventory
3. Orders
4. Shipments
5. Suppliers
6. Reports
7. Settings

Rules:
- Do not add separate Products or Transactions sidebar items.
- Manage product details and stock levels together under Inventory.
- Record stock movements automatically in the backend.
- Show recent stock activity on the Dashboard.
- Keep the interface simple and uncluttered.

## 4. Application Features

### Dashboard
- KPI cards: Total Stock, Total Orders, Shipments Today, Active Suppliers.
- Inventory and order trend charts.
- Warehouse map or simplified warehouse illustration.
- Recent activity feed.
- Recent orders table.
- Low-stock items table.
- Search and date filters where useful.
- Load dashboard metrics from the backend instead of hard-coding them.

### Inventory
- List, search, filter, and paginate inventory items.
- Add, view, edit, and archive items.
- Store name, SKU, category, description, quantity, reserved quantity, reorder threshold, unit cost, and supplier.
- Display available stock as quantity minus reserved quantity.
- Show low-stock and out-of-stock badges.
- Enforce unique SKUs.
- Record stock movements whenever quantities change.
- Prevent negative stock values.

### Orders
- Create, view, edit, and cancel orders.
- Store order number, customer name, customer email, phone, line items, quantities, status, dates, and notes.
- Use statuses: Pending/Created, Processing, Shipped, Delivered, Cancelled.
- Validate stock availability before reserving or dispatching items.
- Prevent duplicate stock deductions when order statuses change.
- Calculate order totals on the backend.
- **Email Notifications**:
  - Emails are dispatched exclusively to users / customers (`customerEmail`). No emails are sent to the warehouse team.
  - Automatically dispatch branded status update emails to the customer (`customerEmail`):
    - **Created & In Process** (Order confirmation & item breakdown upon placement, notifying the customer that fulfillment is in process; no separate processing email)
    - **Shipped** (Carrier and tracking number details)
    - **Delayed** (Notification of transit / fulfillment delay)
    - **Delivered** (Delivery arrival confirmation and receipt)
    - **Cancelled** (Cancellation confirmation and restock notice)


### Shipments
- Create shipments for eligible orders.
- Store shipment number, linked order, carrier, tracking number, dispatch date, estimated delivery date, and status.
- Use statuses: Preparing, In Transit, Delivered, Delayed.
- Do not deduct stock again when shipment status changes.
- Display shipment progress clearly.

### Suppliers
- List, search, create, view, edit, and archive suppliers.
- Store supplier name, contact person, email, phone, address, and notes.
- Validate email addresses.
- Display associated inventory items when useful.

### Reports
- Stock summary by category.
- Low-stock and out-of-stock reports.
- Order counts and trends by date range.
- Shipment status summary.
- Use simple charts and tables.
- Add CSV export only if straightforward.

### Settings
- Basic user profile.
- Password change.
- Application preferences.
- Keep settings limited to the first version's requirements.

## 5. UI and Design Guidelines

- Use a dark navy and charcoal theme
- Use bright blue for primary actions.
- Use green, orange, red, and purple for status indicators.
- Follow the supplied StockHub reference image.
- Keep the left sidebar compact and consistent.
- Use KPI cards, warehouse visuals, activity feeds, and data tables.
- Maintain consistent spacing, typography, borders, and rounded corners.
- Support desktop, tablet, and mobile layouts.
- Collapse the sidebar into a mobile navigation drawer on smaller screens.
- Include loading, empty, error, and success states.
- Use confirmation dialogs for destructive actions.
- Add toast notifications for important operations.
- Ensure keyboard navigation, visible focus indicators, and readable contrast.
- Avoid excessive animations and decorative effects.

## 6. Project Structure

Use a simple monorepo structure:

```text
stockhub/
├── docker-compose.yml
├── package.json
├── frontend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── app/
│   ├── components/
│   ├── features/
│   ├── lib/
│   └── types/
├── backend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── inventory/
│   │   │   ├── orders/
│   │   │   ├── shipments/
│   │   │   ├── suppliers/
│   │   │   └── reports/
│   │   ├── utils/
│   │   └── app.ts
│   └── tests/
├── GEMINI.md
└── README.md
```

Keep route handlers simple. Put business rules in service functions and database operations in model or repository functions when appropriate.

Avoid unnecessary abstractions.

## 7. Backend API Conventions

Prefix all API endpoints with `/api/v1`.

Use REST conventions and consistent JSON responses.

Suggested endpoints:

- `/api/v1/auth`
- `/api/v1/dashboard`
- `/api/v1/inventory`
- `/api/v1/orders`
- `/api/v1/shipments`
- `/api/v1/suppliers`
- `/api/v1/reports`

Requirements:
- Use appropriate HTTP status codes.
- Validate request bodies, query parameters, and route parameters.
- Support pagination, search, and filtering.
- Never expose password hashes or secrets.
- Do not return internal stack traces to clients.
- Protect private endpoints with authentication middleware.

## 8. MongoDB Data Models

Create Mongoose models for the following entities.

### User
- name
- email
- passwordHash
- role
- createdAt
- updatedAt

### InventoryItem
- name
- SKU
- category
- description
- quantity
- reservedQuantity
- reorderThreshold
- unitCost
- supplierId
- archivedAt
- timestamps

### Order
- orderNumber
- customerName
- customerEmail (optional)
- phoneNumber / phone (optional)
- items
- status
- totalAmount
- notes
- createdBy
- timestamps

### Shipment
- shipmentNumber
- orderId
- carrier
- trackingNumber
- status
- dispatchDate
- estimatedDeliveryDate
- deliveredAt
- timestamps

### Supplier
- name
- contactPerson
- email
- phone
- address
- notes
- archivedAt
- timestamps

### StockMovement
- inventoryItemId
- type
- quantity
- previousQuantity
- newQuantity
- referenceType
- referenceId
- note
- createdBy
- createdAt

Use references between related documents.

Add indexes for unique SKUs, order numbers, shipment numbers, user emails, and commonly searched fields.

## 9. Stock and Order Business Rules

- Perform stock changes in backend services, never only in frontend code.
- Validate stock availability before reserving or dispatching items.
- Prevent negative stock.
- Record receipts, dispatches, and manual adjustments in StockMovement.
- Make order status transitions explicit.
- Prevent duplicate stock deductions.
- Do not trust client-provided stock values or order totals.
- Use atomic updates or MongoDB transactions where appropriate.
- MongoDB multi-document transactions require a replica set or a supported sharded deployment.
- Use consistent quantity units and validate quantities as positive integers unless fractional quantities are intentionally supported.

## 10. Authentication and Security

- Hash passwords using a suitable password-hashing library.
- Never store plain-text passwords.
- Protect private pages and API routes.
- Use secure HTTP-only cookies or a properly managed session strategy.
- Configure appropriate SameSite and Secure cookie settings.
- Apply rate limiting to login endpoints.
- Configure CORS to allow only the frontend origin.
- Validate and sanitize user input.
- Keep secrets in environment variables.
- Never commit real credentials.
- Use least-privilege database credentials.
- Do not trust client-provided roles, ownership IDs, or totals.

## 11. Environment Variables

Provide a `.env.example` file containing placeholders for:

```env
MONGODB_URI=
JWT_SECRET=
PORT=5000
FRONTEND_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1

# Email Notifications
WAREHOUSE_EMAIL=warehouse@stockhub.com
EMAIL_FROM="StockHub Warehouse" <notifications@stockhub.com>
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
```

Use a session secret instead of `JWT_SECRET` if the chosen authentication approach requires it.

Never include real credentials in source control.

## 12. Testing Requirements

- Unit-test stock calculations and validation.
- Test order status transitions and stock reservation logic.
- API-test authentication and CRUD operations.
- Test inventory search and filtering.
- Test user-only lifecycle notifications (Created & In Process, Shipped, Delayed, Delivered, Cancelled; verify Processing does not send duplicate email and verify zero emails are dispatched to the warehouse team).
- Use Playwright for essential end-to-end workflows.
- Cover error cases, not only successful requests.
- Use isolated test data and clean it up after tests.

## 13. Development Workflow

1. Inspect the existing project before making changes.
2. Build one feature end-to-end at a time.
3. Implement the database model, service, API, UI, and tests for each feature.
4. Build the dashboard UI with sample data first, then integrate the API.
5. Keep frontend types aligned with backend responses.
6. Reuse components for cards, tables, forms, dialogs, and status badges.
7. Run linting, type checks, and relevant tests after changes.
8. Update README setup instructions when adding dependencies or environment variables.
9. Do not rewrite unrelated files or replace libraries without a clear reason.
10. Do not claim a feature is complete unless its core workflow works.

## 14. Out of Scope for Version 1

Do not implement these features initially:

- Complex multi-warehouse synchronization.
- Real carrier integrations or live tracking.
- Barcode hardware integrations.
- Purchase-order approval workflows.
- Payments, billing, and accounting.
- AI-based forecasting.
- Complex role hierarchies.

Build a polished, reliable first version before adding advanced features.

## 15. Implementation Plan and Progress Tracking

Follow these steps in order. Complete and verify each phase before moving to the next.

- [x] **Step 1 — Project Setup:** Create the Next.js frontend and Express backend, configure TypeScript, install dependencies, and add environment examples.
- [x] **Step 2 — Database:** Connect MongoDB, create Mongoose models, add indexes, and prepare development seed data.
- [x] **Step 3 — Dashboard UI:** Build the responsive StockHub layout, sidebar, KPI cards, warehouse visual, activity feed, charts, and tables using sample data.
- [x] **Step 4 — Authentication:** Implement login, logout, password hashing, session handling, and protected routes.
- [x] **Step 5 — Inventory:** Implement inventory listing, search, filters, pagination, CRUD operations, stock validation, and stock movement records.
- [x] **Step 6 — Orders:** Implement order CRUD, order status changes, stock reservation, and safeguards against duplicate stock deductions.
- [x] **Step 7 — Shipments:** Implement shipment creation, tracking details, and shipment status updates.
- [x] **Step 8 — Suppliers:** Implement supplier CRUD, search, and inventory associations.
- [x] **Step 9 — Reports and Settings:** Add summary charts, report filters, profile settings, and basic preferences.
- [x] **Step 10 — Quality Checks:** Run linting, type checks, unit tests, API tests, and essential Playwright flows. Fix failures before calling the project complete.

### Progress Reporting Rules

- Keep this checklist updated as work is completed.
- Mark a step complete only after its implementation works and relevant checks pass.
- Do not mark a partially implemented or untested step as complete.
- At the end of each work session, report:
  - **Current step**
  - **Completed steps** (for example, 4 of 10)
  - **Overall progress percentage** (completed steps divided by 10, rounded to the nearest whole percent)
  - **What was completed**
  - **What remains**
  - **Tests/checks run and their results**
  - **Known issues or blockers**
  - **The next recommended step**
- If a step is only partially done, describe the partial work and keep its checkbox unchecked.
- Calculate progress from the checklist; never guess or inflate the percentage.
- Distinguish implemented features from tested and verified features.

## 16. Containerization & Deployment Architecture

StockHub provides full-stack containerization via Docker and Docker Compose.

### Container Services:
1. **Frontend (`stockhub-frontend`)**:
   - Multi-stage Docker build producing an optimized Next.js production bundle.
   - Host Port: `3000`, Container Port: `3000`.
   - Listens on `0.0.0.0:3000`.
   - Depends on backend service health.

2. **Backend (`stockhub-backend`)**:
   - Lightweight Node.js 20 Alpine container.
   - Host Port: `5000`, Container Port: `5000`.
   - Connects to MongoDB via `mongodb://mongodb:27017/stockhub`.
   - Startup with MongoDB retry loop and automatic creation of default admin user (`admin@stockhub.com` / `admin123`) if not present.
   - Health check endpoint: `http://localhost:5000/api/v1/health`.

3. **Database (`stockhub-mongodb`)**:
   - Official `mongo:7.0` container.
   - Host Port: `27017`, Container Port: `27017`.
   - Persistent volume `stockhub_mongodb_data` preserving database state across restarts.
   - Healthcheck using `mongosh --eval "db.adminCommand('ping')"`.

### Management Commands:
- `docker compose up` — Starts frontend, backend, and MongoDB containers.
- `docker compose down` — Stops and tears down containers while preserving volume data.
- `docker compose down -v` — Stops containers and removes persistent database volume.
- `docker compose exec backend npm run seed:dummy` — Seeds realistic mock data.