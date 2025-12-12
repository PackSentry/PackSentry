_Last updated: 2025-12-11_

# PackSentry – Overview

**One-line pitch**
PackSentry helps small ecommerce warehouses cut mis-ships to near-zero by adding a simple scan-to-verify step to the packing workflow.

---

## Target users

- Small ecommerce brands with their own warehouse (hundreds to a few thousand orders/day).
- Small 3PLs and fulfillment operations serving multiple brands.
- Warehouse managers/owners who already use tools like Shopify, ShipStation, etc., but still rely on paper or eyeballing for packing.

---

## Core problems solved

- Wrong items or quantities shipped to customers.
- Costly reships, refunds, and support tickets.
- Damage to reviews and brand trust due to fulfillment mistakes.
- Hard-to-train, error-prone manual packing processes.
- Clunky or outdated scan systems that packers dislike using.

---

## High-level solution

PackSentry adds a **packing QA layer** on top of existing ecommerce and shipping tools:

- Imports orders via CSV (direct integrations planned after MVP) and product catalog with barcodes.
- Guides packers through each order, requiring them to **scan each item** before sealing the box.
- Instantly validates each scan against expected items and quantities.
- Logs every pack session and scan for audit and reporting.
- Provides simple dashboards for managers (orders packed, errors caught, performance per packer).

PackSentry is **not** a full WMS or shipping system; it’s a focused scan-to-verify tool that works alongside what warehouses already use.

---

## What’s in scope (MVP)

- Single-warehouse operations.
- Single-step packing (no complex wave picking/putaway).
- CSV import/export for products and orders.
- Simple packing UI optimized for keyboard-wedge barcode scanners.
- Basic role separation: admin vs packer.
- Basic reporting on throughput and errors.

---

## What’s out of scope (for now)

- Multi-warehouse inventory management.
- Advanced WMS functions (putaway, slotting, replenishment, labor planning).
- Shipping label generation and carrier rate shopping.
- Native mobile apps (web-first; PWA may come later).
- Complex BI/analytics dashboards beyond basic operational reporting.