# PackSentry

> **Scan-to-verify packing for small ecommerce warehouses.**

PackSentry helps small ecommerce warehouses cut mis-ships to near-zero by adding a simple **scan-to-verify** step to the packing workflow. Packers must scan item barcodes before closing a box, and PackSentry instantly confirms whether the order is correct.

---

## High-level overview

- **Who it’s for:**  
  Small ecommerce brands and 3PLs with their own warehouse, shipping hundreds to a few thousand orders per day.

- **What it does:**  
  Adds a fast, simple packing QA layer on top of existing tools (Shopify, ShipStation, etc.) so packers scan items before sealing a box.

- **Why it exists:**  
  Mis-ships are expensive (reships, refunds, support tickets, bad reviews). Most small warehouses either:
  - use paper / eyeballing and accept errors, or  
  - use clunky, outdated scan systems that staff hate using.

PackSentry aims to be **the easiest way** to add barcode verification to a warehouse that already has a shipping tool.

---

## Project status

- **Stage:** Early development / MVP
- **Owner:** Ryan (solo dev, AI-assisted)
- **This repo:** Core web app (Next.js, TypeScript, Postgres, Stripe)
- **Version:** See `VERSION` file or `package.json`. Automatic versioning via conventional commits (see `docs/VERSIONING.md`)

Expect breaking changes until v1.0.0 is tagged.

---

## Core goals

1. **Prevent wrong items from leaving the building.**
2. **Be fast and simple for packers** – learnable in minutes.
3. **Be easy to adopt** alongside existing shipping tools (no “rip and replace”).
4. **Keep platform risk low** – must work with CSV imports even if integrations go down.
5. **Stay solo-dev friendly** – straightforward architecture, minimal infra.

---

## MVP feature set

### Products & barcodes

- Store products with:
  - SKU
  - Name
  - Primary barcode
  - Optional alias barcodes  
- CSV import/export for product catalog.

### Orders

- Store orders with:
  - External ID (e.g. Shopify/ShipStation order ID)
  - Line items (SKU + quantity)
  - Optional ready-by date (for ship-by date prioritization when available)
- CSV import/export for orders.
- Order statuses: `pending` → `picking` → `packing` → `packed`. 
   - picking status used when integrations support it

### Packing screen

- **MVP:** Packer manually enters or scans order ID to start packing (no auto-assignment).
- Displays:
  - Order ID
  - Items and required quantities
  - Progress of what’s been scanned
- Barcode input field listens to scanner input.
- **Quantity entry option:** If multiple of the same item share the same barcode, clients can enable quantity entry mode (per SKU or per order) where packer scans once and enters the quantity manually.
- On each scan:
  - ✅ **match**: Barcode matches an expected item and quantity still needed.
  - ⚠️ **duplicate**: Barcode matches an item that's already fully scanned.
  - ❌ **wrong**: Barcode is invalid or doesn't exist in the product catalog.
  - ⚠️ **extra**: Barcode matches a valid product but that product isn't in this order.
- When all items are scanned, packer manually confirms to mark order as **packed** (allows final review before completion).

### Audit & reporting

- **Pack sessions:**
  - Who packed each order.
  - Start/end times.
- **Scan logs:** every scan, result, and timestamp.
- **Basic dashboards:**
  - Orders packed by day.
  - Errors caught/attempted (aggregated, not per-packer to avoid blame culture).
  - Per-packer volume? (throughput only).

---

## Non-goals (for now)

To keep the scope sane:

- Not a full WMS (no complex putaway/slotting, multi-warehouse logic, etc.).
- Not a label generator or full shipping platform.
- No native mobile apps yet (web-first; PWA later).
- No heavy analytics/BI dashboard beyond basic operational reporting.

---

## Tech stack

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS
- **Backend:** Next.js API routes / Node.js
- **Database:** Postgres (managed, e.g. Supabase/Neon)
- **Auth:** Managed auth provider (decision criteria: NextAuth.js/Auth.js, Clerk, or Supabase Auth - to be chosen during implementation based on integration complexity and cost)
- **Billing:** Stripe Billing
- **Infra:** Vercel (or similar) for app hosting

The guiding principle: **boring, well-understood tools** that a solo dev can operate.

---

## Repository layout (intended)

This is the target structure as the project grows:

```text
packsentry/
├─ README.md              # You are here
├─ AI_COLLAB.md           # Rules for AI agents working on this repo
├─ CONTRIBUTING.md        # Conventions for branches, commits, PRs
├─ docs/
│  ├─ OVERVIEW.md         # Product overview + scope
│  ├─ BUSINESS_PLAN.md    # Problem, target users, pricing, GTM
│  ├─ DESIGN_OVERVIEW.md  # Architecture, data model, main flows
│  ├─ API_CONTRACTS.md    # REST/JSON contracts for internal/external APIs
│  ├─ TODO.md             # High-level roadmap / tasks
│  └─ CHANGELOG.md        # Human-readable change history
├─ src/
│  ├─ app/                # Next.js App Router routes
│  ├─ components/         # Reusable UI components
│  ├─ lib/                # Shared utilities (e.g., scan validation)
│  ├─ server/             # Backend logic / services (if separated)
│  ├─ styles/             # Global styles / Tailwind config
│  └─ types/              # Shared TypeScript types
├─ tests/
│  ├─ unit/               # Unit tests
│  └─ e2e/                # End-to-end tests (critical flows)
├─ package.json
├─ tsconfig.json
└─ next.config.js
