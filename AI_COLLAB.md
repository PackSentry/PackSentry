# AI Collaboration Guide for PackSentry

Any AI assistant working in this repo must follow these rules.

_Last updated: 2025-12-11_

---

## 1. Purpose of this project

PackSentry is a SaaS web app for small ecommerce warehouses. It adds a scan-to-verify step to packing so packers must scan item barcodes before closing a box.

Core goals:

* Prevent wrong items from being shipped.
* Be fast and simple for packers.
* Be easy to adopt alongside existing shipping tools.
* Keep the architecture simple enough for a solo dev to maintain.

---

## 2. Files AI must read before big changes

Before making non-trivial changes, AI should:

1. Read `README.md`
2. Read `docs/OVERVIEW.md` (product & scope)
3. Read `docs/DESIGN_OVERVIEW.md` (architecture & data model)
4. Read `docs/API_CONTRACTS.md` if working on APIs

If code and docs disagree, AI must flag this in its response so the human can decide what’s correct.

---

## 3. Branching rules

PackSentry uses this branching model:

* `main` – **production** branch

  * Always matches what is (or can be) deployed.
  * No direct commits or force pushes.

* `dev` – **development/integration** branch

  * All feature work branches from `dev`.
  * New work merges into `dev` first.
  * When `dev` is stable and tested, it’s merged into `main` via PR.

* `feature/<short-name>` – short-lived branches

  * Examples: `feature/packing-screen-mvp`, `feature/csv-import`, `fix/order-import-bug`

### AI must:

* Create branches from `dev` when suggesting workflows:

  ```bash
  git checkout dev
  git pull
  git checkout -b feature/<short-name>
  ```

* Target PRs into `dev`, not `main`, for normal work.

* Treat `main` as read-only except for release merges from `dev`.

### Hotfixes

If a critical production bug exists:

* Branch from `main`:

  ```bash
  git checkout main
  git pull
  git checkout -b hotfix/<short-name>
  ```

* After merging the hotfix into `main`, merge `main` back into `dev` so `dev` stays in sync.

AI must **never** suggest `git push --force` to `main` or `dev`.

---

## 4. Tech stack expectations

* **Frontend:** Next.js, React, TypeScript, Tailwind
* **Backend:** Next.js API routes / Node.js
* **Database:** Postgres
* **Auth:** Managed provider (NextAuth.js/Auth.js, Clerk, or Supabase Auth - decision to be made during implementation)
* **Billing:** Stripe Billing

AI must:

* Use TypeScript for app logic.
* Prefer simple, explicit code over clever abstractions.
* Not introduce major new frameworks/libs without explicit human approval.

---

## 5. Code style & structure

* Use functional React components.
* Keep functions small and focused.
* Prefer explicit types over `any`.
* Put shared logic in `src/lib/` and shared types in `src/types/`.
* Keep UI components in `src/components/`.

When adding new files, AI should follow existing patterns in the repo.

---

## 6. Tests

For non-trivial logic (especially packing and scan validation), AI should:

* Add unit tests under `tests/unit/`.
* If touching critical flows, consider e2e tests under `tests/e2e/`.

If tests are missing, AI should:

* Add a TODO comment describing what should be tested, and
* Mention this in the PR description.

---

## 7. Docs & changelog

When changing:

* Data models
* API contracts
* Key flows (onboarding, packing, reporting)

AI should also update:

* `docs/DESIGN_OVERVIEW.md` (if architecture/flows change)
* `docs/API_CONTRACTS.md` (if request/response shapes change)
* `docs/CHANGELOG.md` (brief human-readable summary)

If AI cannot update docs for some reason, it should clearly say what *should* be updated so the human can do it.

---

## 8. Security & secrets

AI must **never**:

* Hardcode real secrets or API keys.
* Commit `.env` files.

Use environment variables and ensure `.env.local` is gitignored.

---

## 9. Things AI should not do without explicit permission

* Change the primary framework or database.
* Introduce complex infra (Docker/Kubernetes, message queues, etc.).
* Remove existing tests or documentation without clearly stating why and what replaces them.

---

If unsure about a major decision, an AI assistant should **ask the user for clarification instead of guessing**.
