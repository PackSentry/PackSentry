_Last updated: 2025-12-11_

# PackSentry – Integration Strategy

This document describes how PackSentry integrates with external systems (e.g., Shopify, ShipStation) and how integrations coexist with CSV imports.

---

## Integration Philosophy

PackSentry is designed to work **alongside** existing ecommerce and shipping tools, not replace them. Integrations are optional enhancements; CSV import remains the fallback for reliability.

---

## CSV and Integration Coexistence

### Simultaneous Sources

- **Both sources can provide orders simultaneously.**
- Orders from integrations and CSV imports are treated identically once in the system.
- No distinction in the packing workflow based on source.

### Duplicate External ID Handling

**Rule:** `external_id` must be unique within an organization.

**Behavior:**
- If an integration sync creates an order with `external_id` that already exists (from CSV or previous sync):
  - System updates the existing order (replaces all line items).
  - Order status is preserved if order is already in progress.
  - Timestamp `updated_at` is updated.

**Rationale:** This allows:
- CSV import to seed orders, then integration to keep them updated.
- Integration to create orders, then CSV to make corrections.
- Safe re-syncing from integrations without creating duplicates.

### Migration Path: CSV to Integration

**Recommended workflow:**

1. **Initial setup:** Use CSV import to establish product catalog and initial orders.
2. **Enable integration:** Connect integration (e.g., Shopify) for ongoing order sync.
3. **Transition period:** 
   - Integration syncs new orders automatically.
   - CSV can still be used for manual corrections or one-off imports.
   - Existing CSV-imported orders remain unchanged.
4. **Ongoing:** Integration becomes primary source, CSV used only for edge cases.

**No data migration required:** Since both sources use the same `external_id` format, orders naturally merge when integration syncs them.

---

## Planned Integrations (Post-MVP)

### Shopify

- **Sync method:** Webhook-based (real-time) or scheduled polling.
- **Data synced:**
  - Orders (external_id = Shopify order number)
  - Line items (SKU mapping to PackSentry products)
  - Ship-by dates (if available in Shopify)
- **Authentication:** OAuth 2.0 with Shopify app installation.

### ShipStation

- **Sync method:** API polling (scheduled).
- **Data synced:**
  - Orders (external_id = ShipStation order number)
  - Line items
  - Ship-by dates
- **Authentication:** API key authentication.

### Future Considerations

- **WooCommerce:** Similar to Shopify (webhook or polling).
- **Amazon FBA:** If demand exists.
- **Custom integrations:** API-first design allows custom integrations via webhooks or scheduled jobs.

---

## Integration Architecture

### Order Sync Flow

1. **Integration receives order** (webhook or polling).
2. **Transform to PackSentry format:**
   - Map external order ID.
   - Map line items to PackSentry products (by SKU).
   - Extract ship-by date if available.
3. **Upsert order** (create or update by `external_id`).
4. **Log sync activity** for audit.

### Error Handling

- **Missing products:** If order line item references SKU not in PackSentry catalog:
  - Order is created but line item is marked as "unknown SKU".
  - Admin receives notification.
  - Admin can either add product to catalog or manually correct order.

- **API failures:** If integration API is unavailable:
  - Sync job fails gracefully.
  - Orders continue to work via CSV import.
  - Admin receives notification of sync failure.
  - System retries with exponential backoff.

---

## CSV Import as Fallback

CSV import remains available even when integrations are active:

- **Use cases:**
  - Manual corrections to orders.
  - One-off bulk imports.
  - Testing and development.
  - Backup when integration is down.

- **No conflicts:** CSV and integration can both create/update orders safely due to `external_id` uniqueness and upsert behavior.

---

## Implementation Notes

- Integration code will live in `src/server/integrations/` (or similar).
- Each integration is a separate module with standardized interface.
- Integration status and sync history stored in database for monitoring.
- Admin UI shows integration status and last sync time.

