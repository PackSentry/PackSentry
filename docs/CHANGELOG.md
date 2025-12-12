_Last updated: 2025-12-11_

# PackSentry – Changelog

All notable changes to this project should be documented here.

Format (loosely based on Keep a Changelog):

- Sections per version: `[x.y.z] - YYYY-MM-DD`
- Unreleased changes under `[Unreleased]`.

---

## [Unreleased]

- Initial documentation skeleton created (OVERVIEW, BUSINESS_PLAN, DESIGN_OVERVIEW, API_CONTRACTS, TODO, CHANGELOG).
- **Documentation improvements:** Resolved contradictions and filled blind spots across all documentation files.
  - Fixed scan result values contradiction: standardized on four result types (match/duplicate/wrong/extra) across README, DESIGN_OVERVIEW, and API_CONTRACTS.
  - Clarified Next.js routing approach (App Router preferred, Pages Router acceptable for MVP).
  - Documented complete scan validation logic: over-scanning blocks progression, partial orders configurable, duplicate handling.
  - Documented packer assignment workflow: MVP requires manual order ID entry, auto-assignment planned for post-MVP.
  - Documented auth provider decision criteria (NextAuth.js/Auth.js, Clerk, or Supabase Auth).
  - Documented order prioritization algorithm (readyBy first, then FIFO).
  - Created CSV_FORMATS.md with complete specifications for products and orders import/export.
  - Clarified order completion workflow (automatic detection, manual confirmation).
  - Documented subscription and limit enforcement (concurrent packers, order volume limits).
  - Documented barcode validation rules (uniqueness, conflict resolution, max aliases).
  - Created INTEGRATIONS.md documenting CSV and integration coexistence strategy.
  - Documented timezone handling (UTC storage, local time display, org timezone for readyBy).
  - Documented error handling and offline scenarios (network failures, session interruption).
  - Clarified reporting metrics definitions (errors caught vs attempted, per-packer aggregation policy).
  - Documented pack session status enum values and lifecycle.
  - Documented multi-tenancy details (single-org users, data isolation, no super-admin in MVP).
  - Added documentation for optional quantity entry mode when multiple items share the same barcode.

---

## [1.0.0] - YYYY-MM-DD

- First MVP release (production-ready).
- Details to be filled when v1.0.0 ships.
