# Implementation Plan: Cluster C — Grading & Results

**Branch**: `feat/008-grading-results` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

## Summary

Plan the MUST Reading scorer/results and Writing rubric/publication for T-030/031/033/034/037. T-040 is a separate optional frontend increment. This package is for PO/Tech Lead review; no code or migration is authorized by it.

## Technical Context

**Language/Version**: TypeScript on Node.js and Vite React, repository versions
**Primary Dependencies**: Express, Prisma, React; existing `grading/band-scale.port.ts`, `SplitPane.tsx`
**Storage**: PostgreSQL/Supabase via Prisma; Quang owns shared migration H1
**Testing**: Vitest unit/integration, Playwright E2E by Quân, `scripts/check-traceability.mjs`
**Target Platform**: Railway backend, Vercel frontend, desktop 1280×720
**Project Type**: Web application
**Performance Goals**: Core operations align with `NFR-PERF-01`; AI frontend optional (`NFR-PERF-02`)
**Constraints**: Contract v1.1.1 unchanged; server RBAC/ownership and clock authority; business logic coverage target ≥60%
**Scale/Scope**: One Reading or Writing Task 2 attempt; T-040 SHOULD independent

## Constitution Check

| Principle | Pre-design | Post-design |
| --- | --- | --- |
| I. Spec-driven | Pass: exact FR/BR/NFR/UC IDs | Pass: [contracts/grading-api.md](contracts/grading-api.md) cites approved API v1.1.1 |
| II. Modular monolith | Pass: grading service ports for attempt/exam/class data | Pass: no cross-module table reads |
| III. Server authority/security | Pass: server-only cutoff, RBAC, draft isolation | Pass: API-35/36 projections and boundary tests |
| IV. Offline resilience | Pass: no change to exam-room sync | Pass: scorer consumes frozen submitted snapshot |
| V. Testing/traceability | Pass: TC-025/026/028/029/004 mapped | Pass: test-first tasks, implementation PR updates registry |
| Governance | Pass: dedicated branch, no secrets, one migration owner | Pass: no contract changes or code in this package |

**Approval gate**: PO reviews `spec.md`; Tech Lead reviews `plan.md` before implementation. T-026 planning remains a proposal and does not replace current repo baseline.

## Phase 0: Research

See [research.md](research.md). Approved decisions are separated from T-026 proposals. Open PO decisions are held as gates; no missing contract is invented.

## Phase 1: Design and Contracts

- [data-model.md](data-model.md) maps canonical fields from ERD §7–8; no migration created here.
- [contracts/grading-api.md](contracts/grading-api.md) maps API-32..36; API-37/38 are optional frontend dependencies.
- [quickstart.md](quickstart.md) defines runnable implementation validation scenarios.

## Project Structure

```text
specs/008-grading-results/{spec.md,plan.md,research.md,data-model.md,quickstart.md,tasks.md,contracts/grading-api.md,checklists/requirements.md}
backend/src/modules/grading/             # scorer, rubric, results, tests (future)
backend/src/modules/attempt/             # H2 consumer owned by Quang
backend/prisma/                          # H1 shared migration owned by Quang
frontend/src/features/grading/           # gv-cham, hs-ket-qua, optional AI UI (future)
frontend/src/features/exam-room/SplitPane.tsx # existing T-022 primitive
```

## Delivery and dependencies

| Handoff | Owner → receiver | Deliverable |
| --- | --- | --- |
| H0 | Khánh + Quang/Vũ → A/B | Confirm scorer signature and student result URL (planned 07/12, not yet recorded as of 10/12); no new endpoint |
| H1 | Quang → C | One shared Prisma migration with attempt and grading tables; C reviews (commit `27a12b1` on `feat/T-027-attempt-schema`, not yet on `main` as of 10/12) |
| H2 | Khánh → Quang/A | Reading scorer and fixed types for manual submit and auto-close |
| H5 | Khánh → C frontend/A | API-32..34 staged after review, dependent on H1 and submitted Writing |
| H6 | Khánh → B/D | `hs-ket-qua` and `gv-cham` integrated with API-35/36 and API-32..34 |

H2 precedes API-30 integration. API-35/36 require submitted Reading; API-32..34 require submitted Writing and H1. T-040 requires T-034 and Quang's T-039, and may be cut without blocking H6.

## Test ownership

**Baseline** (`testing-and-quality.md`, `sprint-plan.md`): TC-025/028/029 owner Vũ (T-035), TC-004/026 owner Khánh (T-037), TC-027 E2E owner Quân; T-031/T-034/T-040 frontend owner Quân. **Proposal (T-026 draft, pending PO)**: Khánh's implementation PR also carries scorer/rubric unit tests (TC-025, TC-028) and publication integration test (TC-029). Until PO approves, the baseline owners apply. All titles use `[FR-*][TC-xxx]` or `[NFR-*][TC-xxx]`. Only implementation PR changes `traceability.json` status to `implemented`.
