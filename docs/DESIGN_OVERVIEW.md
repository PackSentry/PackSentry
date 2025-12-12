_Last updated: 2025-12-11_

# PackSentry – Design & Architecture Overview

## 1. Goals & non-goals

**Goals (MVP)**

- Reduce mis-ships through scan-to-verify packing.
- Be usable with common barcode scanners and a browser.
- Support single-warehouse, single-step packing.
- Work even if integrations fail (via CSV import).
- Keep architecture simple and maintainable by a solo dev.

**Non-goals (MVP)**

- Full WMS functionality (putaway, replenishment, slotting).
- Shipping label generation and carrier rate shopping.
- Complex multi-tenant enterprise features.
- Highly customized workflows per customer.

---

## 2. High-level architecture

- **Frontend:**
  - Next.js (React) with TypeScript.
  - Tailwind CSS for styling.
  - Focus on fast, keyboard-friendly UI for packers.

- **Backend:**
  - Next.js API routes (or a small Node/Express layer) for REST-style JSON endpoints.
  - Business logic modules under `src/server/` or `src/lib/`.

- **Database:**
  - Postgres as the primary data store (managed service).

- **Auth:**
  - Managed auth provider to avoid rolling custom auth.
  - Decision criteria: Evaluate NextAuth.js/Auth.js, Clerk, or Supabase Auth during implementation.
  - Factors: integration complexity, cost, multi-tenant support, session management.
  - **Multi-tenant model:**
    - All data scoped to organizations.
    - Users belong to exactly one organization (no multi-org users in MVP).
    - All API requests enforce organization isolation (users can only access their organization's data).
    - Database queries always include `org_id` filter.
    - No super-admin capabilities in MVP (each organization is isolated).

- **Payments:**
  - Stripe Billing for subscriptions.

- **Hosting:**
  - Vercel (or similar) for the web app.
  - Managed Postgres for the DB.

Principle: use boring, widely supported tools with minimal custom infra.

---

## 3. Domain model (MVP)

Core entities:

- **Organization**
  - Represents a customer account (a warehouse or company).
  - All data (products, orders, sessions) belongs to exactly one organization.
  - Complete data isolation between organizations.

- **User**
  - Belongs to exactly one organization (no multi-org users in MVP).
  - Has a role (admin, packer).
  - Users cannot access data from other organizations.

- **Product**
  - SKU, name, barcodes.
  - Belongs to an organization.

- **Order**
  - External ID (from Shopify/ShipStation/etc.).
  - Belongs to an organization.
  - Has many order lines.

- **OrderLine**
  - Links an order to a product.
  - Includes expected quantity and snapshots of SKU/name.

- **PackSession**
  - Represents a single attempt to pack an order.
  - Links an order to a packer and start/end times.

- **PackScan**
  - Represents a single barcode scan during a pack session.
  - Stores raw barcode, resolved product, and result.
  - **Scan result values:**
    - `match`: Barcode matches an expected item and quantity still needed.
    - `duplicate`: Barcode matches an item that's already fully scanned (quantity already met).
    - `wrong`: Barcode doesn't belong to the order (wrong product).
    - `extra`: Barcode matches a product not in this order (over-scanning).

- **Subscription**
  - Links an organization to a Stripe subscription.

---

## 4. Main flows

### 4.1 Onboarding (admin)

1. Admin signs up, creating an organization.
2. Admin configures initial settings (time zone, partial orders setting, etc.).
3. Admin imports products via CSV template.
4. Admin imports orders via CSV or connects an integration (post-MVP).
5. Admin invites packers by email.

**Note:** See `docs/INTEGRATIONS.md` for integration strategy and CSV coexistence details.

### 4.2 Daily packing (packer)

**MVP workflow (manual order selection):**

1. Packer logs in and navigates to packing screen.
2. Packer manually enters or scans the order ID (external ID or organization barcode) to start packing.
   - No auto-assignment in MVP.
   - Packer can work on any available order by entering its identifier.
3. Application displays the selected order with:
   - Order ID and external ID.
   - Items and required quantities.
   - Progress of what's been scanned.
4. Packer scans each item's barcode:
   - System resolves barcode to product.
   - **Quantity entry mode (optional):** If quantity entry is enabled (per SKU or per order), packer can scan once and manually enter quantity when multiple items share the same barcode.
   - Validates against order lines and remaining quantities.
   - Provides immediate feedback (match/duplicate/wrong/extra).
5. Order completion:
   - **Automatic detection**: When all required quantities are scanned, system automatically enables the "Mark as Packed" button.
   - **Manual confirmation**: Packer must click "Mark as Packed" to complete the order (not fully automatic to allow final review).
   - **Partial orders**: If partial orders are enabled and order is incomplete, packer sees confirmation prompt: "This order is incomplete. Continue anyway?"
6. PackSession and PackScans are saved for audit.

**Future enhancement (post-MVP):**
- Optional auto-assignment feature where system automatically assigns next available order to packer.
- Can be enabled per organization if client needs it.

### 4.3 Reporting (admin)

1. Admin opens dashboard.
2. Chooses date range.
3. Views:
   - Orders packed per day.
   - Errors detected.
   - Per-packer throughput and error attempts.
4. Optionally exports report data as CSV.

---

## 5. Data model sketch

Database tables (Postgres, snake_case):

- `organizations` (id, name, created_at, timezone, allow_partial_orders, ...)
- `users` (id, org_id, email, password_hash or external_auth_id, role, created_at)
- `products` (id, org_id, sku, name, barcode_primary, barcode_aliases, allow_quantity_entry, created_at)
- `orders` (id, org_id, external_id, status, created_at, ready_by, allow_quantity_entry)
- `order_lines` (id, order_id, product_id, sku_snapshot, name_snapshot, quantity_expected)
- `pack_sessions` (id, order_id, packer_id, started_at, completed_at, status)
  - **Status values:**
    - `in_progress`: Session is active (packer is currently packing).
    - `completed`: Session finished successfully (order marked as packed).
    - `abandoned`: Session was started but not completed (timeout or packer left).
- `pack_scans` (id, session_id, product_id, raw_barcode, result, timestamp)
- `subscriptions` (id, org_id, stripe_customer_id, stripe_subscription_id, plan, status, current_period_end) — *Planned for post-MVP Stripe Billing integration*

### 5.1 Barcode validation rules

**Primary barcode (`barcode_primary`):**
- Must be unique within the organization (enforced at database level with unique constraint on `(org_id, barcode_primary)`).
- Cannot be empty or null.
- Can be any string format (EAN-13, UPC, Code 128, or custom).

**Barcode aliases (`barcode_aliases`):**
- Stored as array in Postgres (JSONB or array type).
- Maximum 10 aliases per product.
- Each alias must be unique across all products in the organization (enforced at application level).
- Aliases cannot duplicate the primary barcode.
- Empty/null aliases are ignored.

**Conflict resolution:**
- On product import/update, if barcode (primary or alias) conflicts with existing product:
  - Import fails with error: "Barcode [barcode] already exists for product [SKU]".
  - Manual product creation shows validation error.
- Barcode conflicts are checked before database write to provide clear error messages.

**Barcode lookup:**
- When scanning, system searches both `barcode_primary` and all `barcode_aliases` to resolve product.
- First match wins (primary checked before aliases for performance).

JSON exposed via APIs should use camelCase field names, mapping from snake_case internally.

---

## 6. Scan validation rules

### 6.1 Scan result types

Each barcode scan during a pack session results in one of four outcomes:

- **match**: Barcode matches an expected item and quantity still needed. Scan is accepted and quantity counter increments.
- **duplicate**: Barcode matches an item that's already fully scanned (quantity already met). Scan is logged but does not increment quantity. Packer is warned but can continue.
- **wrong**: Barcode is invalid or doesn't exist in the product catalog. Scan is rejected. Packer must correct before proceeding.
- **extra**: Barcode matches a valid product in the catalog but that product isn't in this order. Scan is rejected. Packer is blocked from advancing and asked to double-check quantity.

### 6.1.1 Quantity entry for shared barcodes

**Optional feature:** Quantity entry mode can be enabled for cases where multiple items share the same barcode.

**Configuration options:**
- **Per SKU:** Enable quantity entry for specific products (via `products.allow_quantity_entry` boolean field).
- **Per order:** Enable quantity entry for specific orders (via `orders.allow_quantity_entry` boolean field).

**Behavior:**
- When enabled (either per SKU or per order), packer scans the barcode once, then manually enters the quantity.
- Useful for cases where items are bundled or have identical barcodes (e.g., same SKU in a case).
- Quantity entry is validated against expected quantity (same rules as multiple scans).
- **Per-SKU setting takes precedence:** If a product has quantity entry enabled, it applies to that SKU regardless of order-level settings. This allows mixed modes within a single order (some items with quantity entry, others without).

### 6.2 Over-scanning behavior

If a packer attempts to scan more items than expected (over-scanning):
- System blocks progression and shows error message: "Quantity exceeded. Please double-check the order."
- Packer must resolve the discrepancy before the order can be marked complete.
- All over-scan attempts are logged with `result: "extra"` for audit purposes.

### 6.3 Under-scanning and partial orders

- **Default behavior**: Orders require all expected quantities to be scanned before completion.
- **Partial orders (optional)**: If enabled by organization configuration, packers can complete orders with fewer items scanned than expected.
  - When partial orders are enabled, packer receives a confirmation prompt before completing: "This order is incomplete. Continue anyway?"
  - Partial completions are logged in pack session metadata.
  - Useful for backorders, out-of-stock scenarios, or split shipments.

### 6.4 Duplicate scan handling

- When a packer scans an item that has already reached its expected quantity:
  - System shows warning: "This item has already been fully scanned."
  - Scan is logged with `result: "duplicate"`.
  - Packer can continue scanning other items.
  - Duplicate scans do not prevent order completion if all other items are correctly scanned.

### 6.5 Exact quantity matching

- By default, orders must have exact quantity matches (no over, no under unless partial orders enabled).
- Quantity validation happens in real-time as each scan is processed.
- The packing screen displays remaining quantities for each line item.

---

## 7. Order prioritization

When packers manually select orders (MVP), the system provides a suggested order list sorted by priority:

**Priority algorithm:**
1. Orders with `readyBy` dates are prioritized by earliest date first.
2. Orders without `readyBy` dates follow FIFO (first in, first out) based on `created_at`.
3. Tie-breaking: If multiple orders have the same `readyBy` date, use `created_at` (oldest first).
4. Orders already in `packing` status are excluded from suggestions (already being worked on).

**Future enhancement:** When auto-assignment is implemented, the same priority algorithm will be used to automatically assign orders to packers.

---

## 8. Subscription and limit enforcement

### 8.1 Concurrent packer limits

**Definition:** "Concurrent packers" refers to the number of packers who have an active pack session at the same time.

**Enforcement:**
- Limit checked when packer attempts to start a new pack session (POST /api/pack-sessions).
- If limit reached, API returns 403 Forbidden with message: "Concurrent packer limit reached. Please wait for another packer to finish."
- Packer cannot start new session until another packer completes or abandons their session.

**Technical implementation:**
- Count active pack sessions (status = 'in_progress') for the organization.
- Compare against subscription plan limit (Starter: 2, Growth: 10).
- Enforcement at application level (not database constraint) to allow graceful error messages.

### 8.2 Order volume limits

**Definition:** Monthly order limit based on subscription plan (Starter: 3,000/month, Growth: 15,000/month).

**Month definition:** Calendar month (e.g., December 1-31).

**Enforcement:**
- Count orders created in current calendar month for the organization.
- **Soft limit**: System allows orders to be created but shows warning when approaching limit (e.g., 90% of limit).
- **Hard limit**: When limit exceeded, new orders can still be created but admin receives notification.
- **Overage handling**: For MVP, overage is allowed with admin notification. Future: can implement hard blocking or overage billing.

---

## 9. Timezone handling

### 9.1 Storage

- **All timestamps stored in UTC:**
  - Database columns: `created_at`, `updated_at`, `started_at`, `completed_at`, `timestamp` (in pack_scans), etc.
  - API responses: ISO 8601 format with 'Z' suffix (e.g., `2025-12-11T10:00:00Z`).
  - Logs: All log timestamps in UTC.

### 9.2 Display

- **UI defaults to user's local timezone:**
  - Browser detects user's timezone automatically.
  - All displayed dates/times converted from UTC to local time for display.
  - Date pickers and inputs accept local time, converted to UTC before storage.

### 9.3 Organization timezone

- **Organization timezone setting:**
  - Stored in `organizations.timezone` (e.g., "America/New_York", "Europe/London").
  - Used for interpreting `readyBy` dates and generating reports.
  - `readyBy` dates are stored as UTC but interpreted in organization's timezone for prioritization.

**Example:**
- Organization timezone: "America/New_York" (EST, UTC-5)
- `readyBy` in CSV: "2025-12-15 17:00" (interpreted as 5 PM EST)
- Stored in DB: "2025-12-15T22:00:00Z" (converted to UTC)
- Displayed to packer: "Dec 15, 2025 5:00 PM" (converted back to local time)

---

## 10. Error handling and offline scenarios

### 10.1 Network failures during scan

**Behavior:**
- If network fails when packer submits a scan:
  - UI shows error message: "Scan failed to save. Please try again."
  - Scan is **not** counted toward order completion.
  - Packer must re-scan the item once connection is restored.

**Rationale:** Prevents lost scans and ensures data integrity. Packer can see which scans succeeded via the progress display.

### 10.2 Offline scanning (future enhancement)

**MVP:** No offline support. Packer must have active internet connection.

**Post-MVP consideration:**
- Local queue for scans when offline.
- Automatic sync when connection restored.
- Conflict resolution if order was completed by another packer while offline.

### 10.3 Session interruption

**Abandoned sessions:**
- If packer closes browser or navigates away during packing:
  - Pack session remains in `in_progress` status initially.
  - Session can be resumed by packer entering the same order ID.
  - System shows: "You have an active session for this order. Resume?"
  - Resuming loads previous scan progress.

**Session timeout:**
- Active sessions expire after 2 hours of inactivity.
- Expired sessions are automatically marked as `abandoned` in status.
- Packer can start fresh session for the same order (creates new pack_session record).

**Session status lifecycle:**
- `in_progress` → `completed`: When packer successfully marks order as packed.
- `in_progress` → `abandoned`: When session times out or packer explicitly abandons.
- `in_progress` → `in_progress`: When packer resumes an existing session (no status change).

### 10.4 Error recovery

- **Database errors:** If scan cannot be saved to database:
  - Show clear error: "Unable to save scan. Please contact support if this persists."
  - Log error for admin review.
  - Packer can retry scan.

- **Validation errors:** If scan validation fails (e.g., invalid barcode format):
  - Show immediate feedback with error message.
  - Scan is not logged.
  - Packer can correct and retry.

---

## 11. Non-functional requirements

- **Performance**: packing screen must respond to scans in under ~100ms under normal load.
- **Reliability**: scan events must be persisted reliably; show clear errors if the system cannot confirm a scan.
- **Security**: enforce org isolation; all requests must be authenticated; use HTTPS only.
- **Observability**: basic logging and monitoring for errors and slow operations.
