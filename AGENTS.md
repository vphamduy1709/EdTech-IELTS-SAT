# Agent Guide — EdTech IELTS & SAT (MVP)

This file is the entry point for AI coding agents working on this repository. Read the confirmed tech stack, repository map, and non-negotiable rules before writing or modifying code.

## Confirmed Tech Stack

| Layer | Technology |
| --- | --- |
| **Backend** | Node.js, Express, TypeScript, deployed on **Railway** |
| **Frontend** | Vite, React, TypeScript, deployed on **Vercel** |
| **Database** | PostgreSQL (local via Docker Compose; cloud via **Supabase**) + **Prisma** ORM |
| **Testing** | **Vitest** (unit & integration), **Playwright** (E2E) |
| **DevOps & CI/CD** | Docker, Docker Compose, GitHub Actions |

## Repository Map (Single Source of Truth)

| Need | Read |
| --- | --- |
| Project constitution & non-negotiable rules | [`.specify/memory/constitution.md`](.specify/memory/constitution.md) |
| Spec Kit feature specs (`spec.md`, `plan.md`, `tasks.md`) | [`specs/README.md`](specs/README.md) (`specs/<NNN-feature>/`) |
| Documentation index | [`docs/README.md`](docs/README.md) |
| Functional requirements (`FR-*`) | [`docs/requirements/functional-requirements.md`](docs/requirements/functional-requirements.md) |
| Non-functional requirements (`NFR-*`) | [`docs/requirements/non-functional-requirements.md`](docs/requirements/non-functional-requirements.md) |
| Business rules (`BR-*`) | [`docs/requirements/business-rules.md`](docs/requirements/business-rules.md) |
| Use cases (`UC-01`..`UC-08`; UC-09 mới là đề xuất) | [`docs/requirements/use-case-specification.md`](docs/requirements/use-case-specification.md) |
| UI design (T-013 locked wireframes, design tokens; landing + auth screens per CR-12) | [`docs/design/README.md`](docs/design/README.md) (`design-1/app/wireframe.html`, `design-1/exam-room/wireframe.html`, `design-2/landing/index.html`) |
| Overall architecture & sequences | [`docs/architecture/overall-design.md`](docs/architecture/overall-design.md) |
| API contract of the deployed API (v1.1.1, 44 endpoints, OpenAPI) | [`03-api-contract-v1.1.md`](<docs/architecture/Overall Design/API contract/03-api-contract-v1.1.md>), [`03-api-contract-v1.1.openapi.yaml`](<docs/architecture/Overall Design/API contract/03-api-contract-v1.1.openapi.yaml>) |
| Target API contract for Sprint 3 (new) (v1.2, 52 endpoints, OpenAPI; CR-10) | [`03-api-contract-v1.2.md`](<docs/architecture/Overall Design/API contract/03-api-contract-v1.2.md>), [`03-api-contract-v1.2.openapi.yaml`](<docs/architecture/Overall Design/API contract/03-api-contract-v1.2.openapi.yaml>) |
| System architecture v1.3 (components, ADRs, flows) | [`01-system-architecture-v1.3.md`](<docs/architecture/Overall Design/system architecture/01-system-architecture-v1.3.md>) |
| Database design (ERD v1: 24 tables + `idempotency_keys` added 2026-12-01; §12 is the Sprint 3 (new) extension, 26 tables) | [`docs/architecture/database-design.md`](docs/architecture/database-design.md) |
| Sprint plan & task list (`T-001`..`T-083`) | [`docs/planning/sprint-plan.md`](docs/planning/sprint-plan.md) |
| Development process & testing guide | [`docs/planning/development-process.md`](docs/planning/development-process.md), [`docs/planning/testing-guide.md`](docs/planning/testing-guide.md) |
| QA test cases & traceability | [`docs/planning/testing-and-quality.md`](docs/planning/testing-and-quality.md), [`docs/planning/traceability-matrix.md`](docs/planning/traceability-matrix.md), [`docs/planning/traceability.json`](docs/planning/traceability.json) |
| Old → new acceptance criteria codes (CR-13) | [`docs/planning/ac-code-mapping.md`](docs/planning/ac-code-mapping.md) |
| Backend modules | [`backend/README.md`](backend/README.md) |
| Frontend features | [`frontend/README.md`](frontend/README.md) |
| E2E tests | [`e2e/README.md`](e2e/README.md) |

## Non-Negotiable Engineering & Security Rules

1. **Follow the stack:** Use TypeScript across `backend/` and `frontend/`. Backend uses Express + Prisma; Frontend uses Vite + React; unit/integration tests use Vitest; E2E tests use Playwright.
2. **Never commit secrets:** Never commit `.env`, `.env.local`, Supabase/Railway keys, or credentials. Keep `.env.example` placeholder-only. CI runs `gitleaks` on every PR.
3. **Server-side authority:** Never trust client-side role checks, exam timers, or answer keys. Enforce RBAC + ownership checks in backend middleware/services (`BR-AUTH`), keep server clock (`now()`) authoritative with 30s grace period (`NFR-TIME`), never expose answer keys in safe exam payloads or while an attempt is `in_progress`, and only return Reading answer keys/per-question correctness to the attempt owner after submission and grading (`NFR-SEC-02`, `FR-GRD-06`, `CR-11`; Listening remains gated until deadline + 30s grace per `BR-GRD-08`).
4. **Prisma & Supabase:** Put `schema.prisma` and migrations in `backend/prisma/`. Support `DATABASE_URL` (Supabase pooler) and `DIRECT_URL` (direct Postgres for migrations). Local dev runs PostgreSQL via Docker Compose.
5. **Exam room UI:** Desktop-only (`>= 1280 x 720`), split-screen layout with independent scrolling, local auto-save (`<= 1s`, IndexedDB) and background sync (`<= 10s`).
6. **Git workflow:** Never commit directly to `main`. Work on feature branches (`feat/...`, `fix/...`, `chore/...`), include tests (business logic coverage target `>= 60%`), and open a PR referencing the task/FR ID.
7. **Test traceability (MANDATORY):** Follow `docs/planning/testing-guide.md` section 2. In short:
   - Acceptance criteria are coded `AC<n>-<US>` (e.g. `AC2-US-CLS-01`) and issued only in `docs/requirements/user-stories.md`; specs and tests reuse the same code. Old `AC-NNN-XX` codes are listed in `docs/planning/ac-code-mapping.md`; never use them in new work.
   - Backend/frontend story tests live at `__tests__/UC-<nn>-<desc>/US-<MODULE>-<nn>-<desc>.test.ts(x)`; technical tests stay directly in `__tests__/`, named after the code; E2E files are `e2e/tests/UC-<nn>-<desc>.spec.ts`.
   - One AC can have many TCs; one TC belongs to at most one AC (`CR-13`). A different failure cause or a different result is a different TC; different inputs of the same cause share one TC (`it.each`).
   - `describe` titles carry `[UC-xx][US-*][FR-*]`; every unit/integration `it` title carries exactly one `[TC-xxx]` and that TC's `[AC<n>-<US>]`, e.g. `[TC-092][AC3-US-CLS-01] ...` (no AC for non-functional TCs). Only E2E tests may carry several TCs: all TCs first, then exactly the ACs of those TCs. Never put TC or AC tags on `describe`.
   - Technical or UI-auxiliary tests inside a US file or an E2E file start with `[TECH]`. Technical tests in technical files need no tag.
   - In product code, mark the main function/component/hook of each AC with a line comment right above it: `// AC: AC2-US-CLS-01` (testing guide section 2.6). Move the comment when the logic moves.
   - Update `docs/planning/traceability.json` (`status: "implemented"`, `tests: [...]`, `ac: "AC<n>-<US>"` or `null`) and the `Related AC` column of `docs/planning/testing-and-quality.md` in the same PR. When a BR is added or remapped, update both UC ↔ BR tables in `docs/planning/traceability-matrix.md` and its entry in `businessRules` of `traceability.json` (test cases that really check it, plus `gap` for any untested part). Then regenerate the US → AC → TC and BR → AC → TC sections of `docs/planning/traceability-matrix.md` (never edit it by hand) and verify before opening the PR:
   ```sh
   node scripts/generate-ac-tc-table.mjs
   node scripts/check-traceability.mjs
   ```
   Never use `.skip`, `.only`, or `.fixme` on traced tests.
8. **Dual-layer spec & requirement history (MANDATORY):** Whenever editing `docs/requirements/business-rules.md` (BR), `docs/requirements/use-case-specification.md` (UC), `docs/requirements/user-stories.md` (US), or `specs/*/spec.md`, ALWAYS update history in **two places**:
   - Directly underneath the edited BR / UC / US / User Story (for BR table cells, keep it on the same Markdown row using `<br>` so the table never breaks).
   - In the summary `## History` table at the bottom of the file, citing the relevant `CR-xx` / `D-xx` or PR/task ID.
