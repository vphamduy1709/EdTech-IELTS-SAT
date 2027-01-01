# EdTech IELTS & SAT (MVP) Constitution

## Core Principles

### I. Spec-Driven Single Source of Truth
All features MUST derive from the approved specifications under `docs/` (`srs.md`, `functional-requirements.md`, `non-functional-requirements.md`, `business-rules.md`, `database-design.md`, `overall-design.md`). Every Spec Kit feature directory under `specs/<NNN-feature>/` MUST reference the exact `FR-*`, `NFR-*`, `BR-*`, and `UC-*` IDs from `docs/` and MUST NOT invent conflicting schemas or endpoints.

### II. Modular Monolith & Feature Boundaries
Backend (`backend/src/modules/`) MUST be organized by business domain (`auth`, `classroom`, `exam`, `assignment`, `attempt`, `grading`, `dashboard`) with cross-module reads going through explicit service ports rather than reaching into another module's internal tables. Frontend (`frontend/src/features/`) MUST mirror feature boundaries with shared UI primitives in `frontend/src/components/`.

### III. Server-Side Authority & Data Security (NON-NEGOTIABLE)
- Passwords MUST be hashed with salt (Argon2id or bcrypt); raw passwords and auth payloads MUST NEVER be logged (`BR-AUTH-04`, `NFR-SEC-01`).
- Sessions expire after 24 hours (`NFR-SEC-01`) using `HttpOnly`, `Secure` (in production), `SameSite=Lax` cookies (or explicit cross-origin cookie config) with immediate server-side revocation on logout.
- Every endpoint MUST enforce authentication, role checks (`Teacher` / `Student`), and ownership/enrollment checks on the server (`FR-AUTH-03`).
- Exam answer keys MUST NEVER be returned to students while an attempt is `in_progress` or via any safe exam payload (`NFR-SEC-02`); Reading answer keys and per-question correctness are returned only to the attempt owner after the attempt is `submitted` and `graded` (`CR-11`, `D-18`), while Listening answer keys/transcripts remain gated until `due_at + 30s` (`BR-GRD-08`). Draft Writing grades MUST NEVER be visible to students until published.
- Exam timing MUST be controlled by server/DB `now()` with a 30-second late-submission grace period (`NFR-TIME-01`, `NFR-TIME-02`).

### IV. Offline Resilience in the Exam Room
The desktop-only exam room (`>= 1280 x 720`, `NFR-USA-01`) MUST persist answers locally within 1 second (IndexedDB/local storage) and synchronize to the server within 10 seconds (`NFR-REL-01`, `NFR-REL-02`), gracefully supporting offline work and state restoration across reloads.

### V. Automated Testing & Traceability Gate
- Backend and frontend business logic MUST have unit and integration tests using **Vitest** with a minimum business-logic coverage target of **60%** (`NFR-MNT-01`, `T-024`).
- Critical user flows (auth, authoring/publishing guard, offline exam taking & recovery, grading) MUST be covered by **Playwright** E2E tests in `e2e/`.
- Acceptance criteria MUST use the code `AC<n>-<US>` (e.g. `AC2-US-CLS-01`), issued only in `docs/requirements/user-stories.md` and reused unchanged in `specs/*/spec.md` and tests.
- Tests MUST be organized by use case and user story (`UC-<nn>-*/US-*-<nn>-*`), and every traced `it`/`test` title MUST carry its `[TC-xxx]` and `[AC<n>-<US>]` tags. A test case belongs to at most one acceptance criterion; only E2E tests may carry several test cases; technical tests inside a user story file are tagged `[TECH]` (`CR-14`). Test cases MUST be registered in `docs/planning/traceability.json`, and pass `node scripts/check-traceability.mjs` in CI without `.skip`/`.only`.
- No PR may weaken CI gates or bypass secret scanning (`gitleaks`).

## Confirmed Tech Stack & Constraints

- **Backend:** Node.js + Express + TypeScript, deployed on **Railway**
- **Frontend:** Vite + React + TypeScript, deployed on **Vercel**
- **Database:** PostgreSQL (local via **Docker Compose**; cloud via **Supabase**) + **Prisma** ORM (`DATABASE_URL` + `DIRECT_URL`)
- **Testing:** **Vitest** (unit & integration) + **Playwright** (E2E)
- **DevOps & CI/CD:** Docker, Docker Compose, GitHub Actions

## Development Workflow & Governance

- Never commit directly to `main`; all changes go through feature branches and Pull Requests with at least 1 peer review and green CI (`secret-scan`, backend tests/build, frontend tests/build, E2E).
- Never commit `.env`, `.env.*` (except `.env.example`), API keys, or credentials.
- All database schema changes MUST go through Prisma migrations under `backend/prisma/migrations/`.
- When `docs/` or code changes affect requirements, update `docs/planning/traceability-matrix.md` and `specs/<NNN-feature>/` accordingly.
- Whenever `docs/requirements/business-rules.md` (BR), `docs/requirements/use-case-specification.md` (UC), `docs/requirements/user-stories.md` (US), or any `specs/<NNN-feature>/spec.md` is modified, record the change in **two places**: (1) an inline `History` note directly underneath the modified item/section (using `<br>` inside Markdown tables so rows stay valid), and (2) a summary `## History` table at the end of the file, referencing the `CR-xx` / `D-xx` ID for business-rule changes.

**Version**: 1.3.0 | **Ratified**: 2026-11-29 | **Last Amended**: 2026-12-31

## History

- **1.0.0** (2026-11-29): Initial constitution ratified.
- **1.1.0** (2026-12-30, PO Vũ): Amended Principle III per `CR-11` / `D-18` — Reading answer keys and per-question correctness are available to the attempt owner immediately after submission and grading (`submitted` + `graded`); safe exam payloads and `in_progress` attempts remain strictly key-free, and Listening stays gated until `due_at + 30s`.
- **1.2.0** (2026-12-31, PO Vũ): Added dual-layer History rule (inline under modified item + summary table at end of file) for BR, UC, US, and feature specs.
- **1.3.0** (2026-12-31, Quang): Amended Principle V per `CR-13` / `D-20` — acceptance criteria share one code across user stories, specs, and tests; tests are organized by use case and user story. Pending PO confirmation in the PR.
