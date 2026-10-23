# Summary of Changes

- **Renamed `image.png` to `dashboard-reference.png`**:
  - Replaced generic screenshot filename with a descriptive name representing the StockHub dashboard UI reference mockup.

- **Renamed `backend/src/modules/shipments/shipment.util.ts` to `shipment.utils.ts`**:
  - Aligned file naming to the project-wide plural `utils` convention (`backend/src/utils/`, `frontend/lib/utils.ts`).
  - Updated import paths in `shipment.controller.ts`, `order.controller.ts`, `backfill-missing-shipments.ts`, and `backfill-tracking.ts`.

- **Added `backend/.gitignore`**:
  - Excluded `dist/`, `node_modules/`, and `.env` files to prevent build artifacts and local configs from being tracked.

- **Audited and Verified `frontend/proxy.ts`**:
  - Verified `proxy.ts` conforms to the official Next.js 16 convention (which replaces `middleware.ts` for request gating). Tested production build and type-checking successfully.

- **Audited Repository Structure**:
  - Verified PascalCase naming for all React components in `frontend/components/`.
  - Verified Next.js App Router conventions across `frontend/app/`.
  - Verified module structure consistency across `backend/src/modules/`.
