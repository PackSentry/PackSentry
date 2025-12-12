# PackSentry – Contributing Guide

Thanks for your interest in PackSentry!

This project is currently in **early MVP** development. Expect breaking changes until `v1.0.0` is tagged. Before you start, please read:

- `README.md` – what PackSentry is and current status  
- `docs/OVERVIEW.md` – product scope and target users  
- `docs/DESIGN_OVERVIEW.md` – architecture and domain model  

If you’re an AI assistant, you **must also** follow `AI_COLLAB.md`. This file is primarily for human contributors.

---

## 1. How we work

- **main** is the **production** branch.
- **dev** is the **integration** branch where normal work lands first.
- Feature work happens on short-lived branches off `dev`.
- Changes are merged via Pull Requests; `main` and `dev` are protected and should not receive direct commits.

PackSentry’s goals and constraints are documented in:

- `docs/OVERVIEW.md`
- `docs/BUSINESS_PLAN.md`
- `docs/DESIGN_OVERVIEW.md`
- `docs/API_CONTRACTS.md`

If code and docs disagree, treat that as a bug and call it out in your PR.

---

## 2. Getting started (local development)

These steps assume a standard Next.js + TypeScript + Postgres stack. Adjust as the implementation solidifies.

1. **Clone the repo**

   ```bash
   git clone <repo-url>
   cd PackSentry
   ```

2. **Use the `dev` branch**

   ```bash
   git checkout dev
   git pull
   ```

3. **Install dependencies**

   ```bash
   npm install
   # or: pnpm install / yarn install
   ```

4. **Environment variables**

    > Create `.env.local` in the project root (never commit this file). At minimum you’ll eventually need things like:

   ```bash
   DATABASE_URL=postgres://...
   STRIPE_SECRET_KEY=...
   AUTH_SECRET=...
   ```
    
    > Check the README or deployment docs for the up-to-date list once they exist.

5. **Database**
   > Apply the schema/migrations according to whatever tooling the project uses (e.g. Prisma, SQL migrations). Until that’s set up, this step is a TODO.

6. **Run the dev server**

   ```bash
   npm run dev
   ```
   > Then open `http://localhost:3000` in your browser.

## 3. Branching & git worflow

PackSentry uses a simple branching model:

- `main` – **production**
    - Always deployable
    - Only updated via PR from `dev` or hotfix branches.

- `dev` –  **development / integration**
    - All normal work is merged here first.

- `feature/<short-name>` – feature or fix branches from `dev`
- `hotfix/<short-name>` – urgent fixes branched from `main`

### 3.1 Normal feature work

1. Start from up-to-date `dev`:
      
      ```bash
      git checkout dev
      git pull
      ```

2. Create feature branch:

    ```bash
    git checkout -b feature/<short-name>
    ```
    Examples:
    - `feature/packing-screen-mvp`
    - `feature/csv-import-products`
    - `fix/orders-status-bug`

3. Commit your work locally.

4. Open a PR **into** `dev`

5. Once reviewed, the PR is meged into `dev`. Later, `dev` will be merged into `main` as part of a release.

### 3.2 Hotfixes

If theres a critical production bug:

1. Branch from `main`:
   
   ```bash
   git checkout main
   git pull
   git checkout -b hotfix/<short-name>
   ```

2. Fix the issue, add tests where reasonable. 

3. Open a PR into `main`.

4. After merging, **merge** `main` **back into** `dev` to keep branches in sync:

   ```bash
   git checkout dev
   git pull
   git merge main
   ```

### 3.3 Commit messages

Use a clear, human-readable style. **Conventional commits are required** for automatic version bumping:

- `feat: add basic packing screen` → triggers minor version bump (0.1.0 → 0.2.0)
- `fix: handle duplicate barcode scans` → triggers patch version bump (0.1.0 → 0.1.1)
- `chore: update dependencies` → no version bump
- `docs: expand overview page` → no version bump
- `feat!: breaking change description` or `BREAKING CHANGE:` in body → triggers major version bump (0.x.x → 1.0.0)

**Commit message format:**
```
<type>: <subject>

[optional body]

[optional footer with BREAKING CHANGE: description]
```

**Types that affect versioning:**
- `feat:` - New feature (minor bump)
- `fix:` - Bug fix (patch bump)
- `feat!:` or `fix!:` - Breaking change (major bump)
- `BREAKING CHANGE:` in footer - Breaking change (major bump)

**Types that don't affect versioning:**
- `docs:` - Documentation changes
- `chore:` - Maintenance tasks
- `refactor:` - Code refactoring
- `test:` - Test additions/changes
- `style:` - Code style changes

Keep the first line under ~72 characters and use the body for more detail if needed.

For more details on versioning, see `docs/VERSIONING.md`.

## 4. Code style & Conventions

PackSentry has a separate naming & casing guide:

- See `docs/NAMING_CONVENTIONS.md` for details on variables, components, files, DB tables, and JSON fields.

Key points:

- **Language**: TypeScript wherever possible.

- **React**:
   - Functional components only.
   - Components in `src/components/`.
   - **Routing:** Next.js App Router (`src/app/`).

- **Structure**:
   - Shared logic in `src/lib/`.
   - Shared types in `src/types/`.

- Naming:

   - camelCase for variables and functions.
   - PascalCase for React components, types, and classes.
   - SCREAMING_SNAKE_CASE for constants and env vars.
   - snake_case for Postgres tables/columns; map to camelCase JSON at the API boundary.

Prefer simple, explicit code over clever abstractions. Avoid introducing major new libraries or frameworks without discussion.

## 5. Testing

Tests live under `tests/`:

   - `tests/unit/` – unit tests for functions and modules.
   - `tests/e2e/` – end-to-end tests for critical flows (e.g. packing an order, CSV imports).

Guidelines:

   - Add unit tests when you introduce non-trivial logic (especially around packing and scan validation).
   - If you’re touching critical flows (packing, CSV imports, billing, auth), consider adding or updating e2e tests.
   - If you can’t reasonably add tests right now, add a short TODO and mention it in your PR description so it’s not forgotten.

## 6. Documentation & changelog

When you change certain parts of the system, please update the relevant docs:

- **Product scope / behavior**
   - `docs/OVERVIEW.md`

- **Architecture, data model, flows**
   - `docs/DESIGN_OVERVIEW.md`

- **API request/response shapes**
   - `docs/API_CONTRACTS.md`

- **Business / pricing / GTM assumptions**
   - `docs/BUSINESS_PLAN.md` (for material changes only)

- **High-level roadmap / tasks**
   - `docs/TODO.md` (for new major work items)

- **Change history**
   - `docs/CHANGELOG.md` – add a brief entry under `[Unreleased]` describing your change.

If you’re not sure whether to update docs, err on the side of adding a short note. It’s better to have slightly stale docs that mention the change than no docs at all.

## 7. Pull request checklist

Before opening a PR:

```
[ ] The branch is based on dev (or main for hotfixes).
[ ] Code compiles and the dev server runs.
[ ] Relevant tests are added or updated.
[ ] Documentation is updated (or TODOs + notes are added where appropriate).
[ ] No secrets or .env files are committed.
[ ] You’ve run format/lint commands if they exist (e.g. npm run lint, npm run format).
```

In the PR description, briefly include:
- What changed
- Why it changed
- How to test it
- Docs updated (or “none, but here’s what should be updated later”)

## 8. Security & secrets

- Never commit real API keys, database URLs, or other secrets.
- `.env` , `.env.local` , and similar files must stay out of version control.
- Use environmental variables for configuration.

If you see anything that looks like a secret in the repo, ****call it out**** so it can be rotated and removed.

## 9. Questions & Ideas

If you’re unsure about:
- Changing the stack (frameworks, DB, infra).
- Introducing a complex dependency.
- Making a behavior change that impacts product scope.

…treat it as a design discussion first. Open an issue or start a design note under docs/ rather than jumping straight into implementation.

>PackSentry’s goal is to stay simple, focused, and maintainable. When in doubt, choose the option that keeps things boring and easy to reason about.