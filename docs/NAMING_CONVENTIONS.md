# Naming & casing conventions

To keep the codebase consistent (and help AI tools behave), PackSentry follows these rules:

## TypeScript / JavaScript
    - Variables & functions: camelCase (e.g. scanBarcode, loadOrdersFromCsv).
    - React components, classes, types, interfaces: PascalCase (e.g. PackingScreen, ScanResult).
    - Custom hooks: camelCase with a use prefix (e.g. usePackingSession).
    -Constants: SCREAMING_SNAKE_CASE (e.g. MAX_SCANS_PER_SESSION).

## Files & folders
    -React component files: PascalCase (e.g. PackingScreen.tsx).
    -Hooks & utility modules: kebab-case (e.g. scan-validator.ts, use-packing-session.ts).
    -Next.js pages: route-style names, mostly kebab-case (e.g. packing.tsx, orders/[orderId].tsx).
    -Directories: kebab-case (e.g. components/packing, lib/packing-logic).

## Database (Postgres)
    - Table names: plural snake_case (e.g. pack_sessions, pack_scans).
    - Column names: snake_case (e.g. created_at, order_id, product_id).

## API JSON
    - Request/response fields: camelCase (e.g. orderId, quantityExpected).
    - Map DB snake_case to JSON camelCase at the API boundary.

## Environment variables
    - Env names: SCREAMING_SNAKE_CASE (e.g. DATABASE_URL, STRIPE_SECRET_KEY).