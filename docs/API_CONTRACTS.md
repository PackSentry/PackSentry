_Last updated: 2025-12-11_

# PackSentry – API Contracts

> Source of truth for REST/JSON endpoints and payload shapes (MVP scope).

## Conventions

- Base URL (dev): `/api/...` (Next.js API routes).
- Auth: bearer token or session cookie (exact format depends on chosen auth provider).
- Request/response bodies: JSON with camelCase keys.

---

## Auth

**Provider decision:** To be chosen during implementation (NextAuth.js/Auth.js, Clerk, or Supabase Auth).

Expected routes (exact implementation depends on provider):

### POST /api/auth/register

Registers a new organization and admin user.

**Request**

```json
{
  "email": "owner@example.com",
  "password": "string",
  "organizationName": "My Warehouse"
}
```

**Response (201)**

```json
{
  "organizationId": "org_123",
  "userId": "user_123"
}
```

### POST /api/auth/login

Authenticates a user and returns a session/token.

*(Exact shape depends on auth provider; fill in once chosen.)*

---

## Products

### GET /api/products

List products for the current organization.

**Response (200)**

```json
[
  {
    "id": "prod_123",
    "sku": "SKU-123",
    "name": "Example Product",
    "barcodePrimary": "0123456789012",
    "barcodeAliases": ["ABC123"]
  }
]
```

### POST /api/products

Create a new product.

**Request**

```json
{
  "sku": "SKU-123",
  "name": "Example Product",
  "barcodePrimary": "0123456789012",
  "barcodeAliases": ["ABC123"]
}
```

**Response (201)**

```json
{
  "id": "prod_123"
}
```

### POST /api/products/import

Import products via CSV upload.

- Accepts multipart/form-data with a file field `file`.
- Server parses and creates/updates products.
- See `docs/CSV_FORMATS.md` for complete format specification.

---

## Orders

### GET /api/orders

List orders for the current organization (with optional filters).

**Query parameters**

- `status` (optional): `pending`, `picking`, `packing`, `packed`. 
   - Note: `picking` is used when order integrations support picking workflows
- `limit`, `offset` (optional) for pagination.

**Response (200)**

```json
[
  {
    "id": "ord_123",
    "externalId": "1000456",
    "status": "pending",
    "createdAt": "2025-12-11T10:00:00Z",
    "readyBy": "2025-12-12T17:00:00Z",
    "lines": [
      {
        "productId": "prod_123",
        "sku": "SKU-123",
        "name": "Example Product",
        "quantityExpected": 2
      }
    ]
  }
]
```

Note: `readyBy` is optional (may be `null` or omitted) and represents the ship-by date for prioritization when available.

### POST /api/orders

Create a new order (used for manual entry or CSV-driven creation).

**Request**

```json
{
  "externalId": "1000456",
  "readyBy": "2025-12-12T17:00:00Z",
  "lines": [
    {
      "productId": "prod_123",
      "quantityExpected": 2
    }
  ]
}
```

Note: `readyBy` is optional (ISO date string or `null`) and represents the ship-by date for prioritization.

**Response (201)**

```json
{
  "id": "ord_123"
}
```

### POST /api/orders/import

Import orders via CSV upload.

- Accepts multipart/form-data with a file field `file`.
- Server parses and creates/updates orders.
- See `docs/CSV_FORMATS.md` for complete format specification.

---

## Packing sessions

### POST /api/pack-sessions

Start a new pack session for a given order.

**Request**

```json
{
  "orderId": "ord_123"
}
```

**Response (201)**

```json
{
  "sessionId": "sess_123",
  "order": {
    "id": "ord_123",
    "externalId": "1000456",
    "readyBy": "2025-12-12T17:00:00Z",
    "lines": [
      {
        "productId": "prod_123",
        "sku": "SKU-123",
        "name": "Example Product",
        "quantityExpected": 2,
        "quantityScanned": 0
      }
    ]
  }
}
```

Note: `readyBy` is optional (may be `null` or omitted) in the order object.

### POST /api/pack-sessions/{sessionId}/scan

Submit a barcode scan for an active pack session.

**Request**

```json
{
  "barcode": "0123456789012",
  "quantity": 1
}
```

**Request fields:**
- `barcode` (required): The scanned barcode string.
- `quantity` (optional, default: 1): Quantity for this scan. Used when quantity entry mode is enabled (per SKU or per order) for shared barcodes. Must be positive integer >= 1. If quantity entry is not enabled, this field is ignored and each scan counts as quantity 1.

**Response (200)**

The `result` field can be one of:
- `match`: Barcode matches an expected item and quantity still needed. Scan accepted.
- `duplicate`: Barcode matches an item that's already fully scanned (quantity already met). Warning shown, packer can continue.
- `wrong`: Barcode is invalid or doesn't exist in the product catalog. Scan rejected, packer must correct.
- `extra`: Barcode matches a valid product in the catalog but that product isn't in this order. Scan rejected, packer blocked from advancing.

**Validation rules:**
- Over-scanning: If packer attempts to scan more than expected quantity, result is `extra` and progression is blocked.
- Under-scanning: By default, all expected quantities must be scanned. If organization has partial orders enabled, packer can complete with fewer items (with confirmation).
- Duplicate scans: Logged but don't prevent completion if all other items are correct.

Example response for a successful match:

```json
{
  "result": "match", 
  "line": {
    "productId": "prod_123",
    "sku": "SKU-123",
    "name": "Example Product",
    "quantityExpected": 2,
    "quantityScanned": 1
  },
  "orderComplete": false
}
```

Example response for a duplicate scan:

```json
{
  "result": "duplicate",
  "line": {
    "productId": "prod_123",
    "sku": "SKU-123",
    "name": "Example Product",
    "quantityExpected": 2,
    "quantityScanned": 2
  },
  "orderComplete": false,
  "message": "This item has already been fully scanned"
}
```

Example response for an invalid/unknown barcode:

```json
{
  "result": "wrong",
  "message": "Barcode not found in product catalog"
}
```

Example response for a valid product not in this order:

```json
{
  "result": "extra",
  "product": {
    "id": "prod_456",
    "sku": "SKU-456",
    "name": "Other Product"
  },
  "message": "This product is not in this order"
}
```

### POST /api/pack-sessions/{sessionId}/complete

Mark the session (and order) as complete once all items are scanned.

**Response (200)**

```json
{
  "sessionId": "sess_123",
  "orderId": "ord_123",
  "status": "completed"
}
```

---

## Reporting (MVP)

### GET /api/reports/summary

Returns basic metrics for a date range.

**Query parameters**

- `from` (ISO date)
- `to` (ISO date)

**Response (200)**

```json
{
  "ordersPacked": 1250,
  "errorsCaught": 32,
  "errorsAttempted": 45,
  "packers": [
    {
      "userId": "user_123",
      "name": "Alice",
      "ordersPacked": 400,
      "errorsCaught": 10
    }
  ]
}
```

**Metric definitions:**

- **ordersPacked**: Total number of orders marked as `packed` in the date range.
- **errorsCaught**: Total number of scans with `result: "wrong"` or `result: "extra"` (errors that were caught and prevented from shipping).
- **errorsAttempted**: Total number of scans with `result: "wrong"`, `result: "extra"`, or `result: "duplicate"` (all error attempts, including duplicates which are warnings).

**Note on per-packer metrics:**
- Per-packer breakdown is provided for throughput (ordersPacked) only.
- Error metrics are aggregated at organization level to avoid creating a blame culture.
- Individual packer error rates are available to admins on request but not displayed in default dashboard.

**Historical data retention:**
- All pack sessions and scans are retained indefinitely (no automatic deletion).
- Reports can query any date range.
- Future: May add data archival policy for very old data (e.g., >2 years) if storage costs become a concern.

---

## Billing / Subscriptions (Future)

Subscription management is planned for post-MVP. For the initial release, subscription management will be handled via the Stripe customer portal.

**Note:** The `subscriptions` table exists in the database schema (see `DESIGN_OVERVIEW.md`) to support future Stripe integration. API endpoints for subscription management will be added when Stripe Billing integration is implemented.

---

These contracts are a starting point and should be updated as the implementation solidifies.
