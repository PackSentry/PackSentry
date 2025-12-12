_Last updated: 2025-12-11_

# PackSentry – CSV Import/Export Formats

This document specifies the CSV formats for importing and exporting products and orders in PackSentry.

---

## Products CSV

### Import Format

**Required fields:**
- `sku` (string): Product SKU, must be unique within organization
- `name` (string): Product name
- `barcode_primary` (string): Primary barcode (EAN-13, UPC, or custom format)

**Optional fields:**
- `barcode_alias_1`, `barcode_alias_2`, ... `barcode_alias_N` (string): Additional barcodes that map to this product (up to 10 aliases per product)

**Example:**

```csv
sku,name,barcode_primary,barcode_alias_1,barcode_alias_2
SKU-123,Example Product,0123456789012,ABC123,XYZ789
SKU-456,Another Product,0987654321098,,
```

### Validation Rules

- **SKU uniqueness**: Each SKU must be unique within the organization. Duplicate SKUs in import will update existing product.
- **Barcode uniqueness**: Primary barcode and all aliases must be unique across all products in the organization. Conflicts will cause import to fail with error report.
- **Barcode format**: Barcodes can be any string (EAN-13, UPC, Code 128, or custom). No format validation enforced.
- **Empty values**: Empty `barcode_primary` is not allowed. Empty alias fields are ignored.

### Error Handling

- Import returns a summary with:
  - Number of products created
  - Number of products updated (by SKU match)
  - Number of errors
  - Error details: row number, field, error message

**Example error response:**

```json
{
  "created": 45,
  "updated": 3,
  "errors": 2,
  "errorDetails": [
    {
      "row": 5,
      "field": "barcode_primary",
      "message": "Barcode already exists for product SKU-999"
    },
    {
      "row": 12,
      "field": "sku",
      "message": "SKU cannot be empty"
    }
  ]
}
```

### Export Format

Export uses the same format as import, allowing round-trip editing.

---

## Orders CSV

### Import Format

**Required fields:**
- `external_id` (string): External order ID (e.g., Shopify order number, ShipStation order ID)
- `sku` (string): Product SKU (must exist in product catalog)
- `quantity` (integer): Quantity of this SKU in the order

**Optional fields:**
- `ready_by` (ISO 8601 date string, e.g., `2025-12-15T17:00:00Z`): Ship-by date for prioritization
- `line_notes` (string): Optional notes for this line item

**Multi-line format:** Each order can span multiple rows. Orders with the same `external_id` are grouped together.

**Example:**

```csv
external_id,sku,quantity,ready_by,line_notes
ORD-1001,SKU-123,2,2025-12-15T17:00:00Z,
ORD-1001,SKU-456,1,2025-12-15T17:00:00Z,
ORD-1002,SKU-123,3,,
ORD-1002,SKU-789,1,,
```

### Validation Rules

- **External ID**: Must be unique within organization. Duplicate `external_id` in import will update existing order (replace all line items).
- **SKU validation**: All SKUs must exist in the product catalog. Unknown SKUs cause import to fail.
- **Quantity**: Must be positive integer (>= 1).
- **Date format**: `ready_by` must be valid ISO 8601 date string or empty. Invalid dates cause row to be skipped with error.

### Error Handling

- Import returns a summary with:
  - Number of orders created
  - Number of orders updated (by external_id match)
  - Number of errors
  - Error details: row number, field, error message

**Example error response:**

```json
{
  "created": 25,
  "updated": 2,
  "errors": 3,
  "errorDetails": [
    {
      "row": 8,
      "field": "sku",
      "message": "SKU 'SKU-UNKNOWN' not found in product catalog"
    },
    {
      "row": 15,
      "field": "quantity",
      "message": "Quantity must be a positive integer"
    },
    {
      "row": 22,
      "field": "ready_by",
      "message": "Invalid date format"
    }
  ]
}
```

### Export Format

Export includes all order fields plus current status:

```csv
external_id,order_id,status,ready_by,sku,quantity,line_notes
ORD-1001,ord_123,pending,2025-12-15T17:00:00Z,SKU-123,2,
ORD-1001,ord_123,pending,2025-12-15T17:00:00Z,SKU-456,1,
```

**Note:** Multi-line format preserved (one row per line item).

---

## API Endpoints

### POST /api/products/import

Accepts multipart/form-data with file field `file`.

**Response (200):**

```json
{
  "created": 45,
  "updated": 3,
  "errors": 2,
  "errorDetails": [...]
}
```

### POST /api/orders/import

Accepts multipart/form-data with file field `file`.

**Response (200):**

```json
{
  "created": 25,
  "updated": 2,
  "errors": 3,
  "errorDetails": [...]
}
```

### GET /api/products/export

Returns CSV file download.

### GET /api/orders/export

Returns CSV file download with optional query parameters:
- `status` (optional): Filter by order status
- `from`, `to` (optional): Date range filter

