# Tasks: Cluster C — Grading & Results

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/grading-api.md](contracts/grading-api.md), [quickstart.md](quickstart.md). The boxes below distinguish work implemented on the T-030 feature branch from pending cross-cluster decisions and delivery.

**Tests**: Explicitly required by AGENTS.md and constitution. Use Vitest, `[FR-*][TC-xxx]` or `[NFR-*][TC-xxx]`, no `.skip`/`.only`/`.fixme`; update traceability registry only with implemented tests.

## Phase 1: Setup (coordination, no production edits today)

- [ ] T001 Record H0 agreed Reading scorer TypeScript signature and student result URL in `specs/008-grading-results/contracts/grading-api.md` with Quang and Vũ; resolve open PO decisions in `specs/008-grading-results/research.md` before implementation.
- [ ] T002 Review Quang's H1 shared migration against `specs/008-grading-results/data-model.md` and `backend/prisma/schema.prisma`; report mismatches to Quang, do not create a second migration.

## Phase 2: Foundational (blocks stories)

- [ ] T003 Define scoped grading read ports for Assignment, Attempt, Exam and Class in `backend/src/modules/grading/grading.ports.ts`, using `specs/008-grading-results/data-model.md` `Attempt.id`, `Attempt.status`, `Assignment.due_at`, `Grade.attempt_id`, `Grade.question_id` as canonical fields; no cross-module internal table reads.
- [ ] T004 Define server-side grading authorization (FR-AUTH-03) and safe response projection in `backend/src/modules/grading/grading.service.ts`, citing `specs/008-grading-results/data-model.md` `Attempt.id`, `Grade.status`, `AttemptAnswer.is_correct`; owner/role checks precede data disclosure.

## Phase 3: User Story 1 — Reading grading (P1, MUST; T-030)

**Goal**: One stable score at submission. **Independent test**: known answers and band table yield expected raw/max/band, duplicate finalization stable.

- [x] T005 [US1] Write `[FR-GRD-01][TC-025]` scorer unit tests in `backend/src/modules/grading/__tests__/reading-scorer.unit.test.ts` for MCQ, TFNG/YNNG, fill, blank, exact band-scale lookup and missing table.
- [x] T006 [US1] Implement pure scorer in `backend/src/modules/grading/reading-scorer.ts` using `specs/008-grading-results/data-model.md` `AttemptAnswer.is_correct`, `AttemptAnswer.score`, `Attempt.raw_score`, `Attempt.max_score`, `Attempt.band`; consume pinned scale from existing `backend/src/modules/grading/band-scale.port.ts` and avoid fabricated short-exam bands.
- [x] T007 [US1] Add transaction-safe persistence adapter in `backend/src/modules/grading/reading-grade.service.ts` citing `specs/008-grading-results/data-model.md` `Attempt.status`, `Attempt.raw_score`, `Attempt.max_score`, `Attempt.band`, `Attempt.result_status`, `AttemptAnswer.is_correct`, `AttemptAnswer.score`; keep submit/auto-close orchestration in Cluster A.
- [ ] T008 [US1] Deliver H2 scorer export/type and contract tests in `backend/src/modules/grading/__tests__/reading-handoff.integration.test.ts`; coordinate call into Cluster A's API-30/job without editing `backend/src/modules/attempt/` on this branch. Adapter and contract tests are implemented on the feature branch; Cluster A confirmation and production wiring remain open.

## Phase 4: User Story 2 — Student results and review (P1, MUST; T-031 and T-037 security)

**Goal**: Aggregate result now, question review only strictly after deadline + 30s. **Independent test**: API-35/36 boundary and owner tests plus both wireframe states.

- [x] T009 [US2] Write `[FR-GRD-06][TC-026]` integration tests in `backend/src/modules/grading/__tests__/result-security.integration.test.ts` for pre/equal/post cutoff, foreign student, safe exam DTO and absence of key/`isCorrect` aliases; cite `specs/008-grading-results/data-model.md` `Assignment.due_at`, `AttemptAnswer.is_correct`.
- [x] T010 [US2] Implement API-35/36 handlers and safe projections in `backend/src/modules/grading/grading.routes.ts` and `backend/src/modules/grading/result.service.ts`, citing `specs/008-grading-results/data-model.md` `Attempt.id`, `Attempt.status`, `Attempt.raw_score`, `Attempt.max_score`, `Attempt.band`, `Attempt.result_status`, `Assignment.due_at`, `AttemptAnswer.is_correct`, `Grade.status`, `Grade.published_at`, `Grade.overall_band`, `GradeItem.band`, `GradeItem.comment`; strictly use DB time and contract v1.1.1.
- [x] T011 [P] [US2] Build `hs-ket-qua` result and gated review views in `frontend/src/features/grading/StudentResultPage.tsx` and `frontend/src/features/grading/grading.api.ts`; use API-35/36 (v1.2 labels + result metadata) and approved T-013 wireframe (`docs/design/design-1/app/wireframe.html`), subject to H0 URL confirmation.
- [x] T012 [US2] Write frontend state tests in `frontend/src/features/grading/__tests__/StudentResultPage.test.tsx` for Reading summary, locked/available review and pending/published Writing; never infer release from local clock.

## Phase 5: User Story 3 — Teacher Writing grading (P1, MUST; T-033/T-034)

**Goal**: Private draft and atomic publication. **Independent test**: draft remains private, valid four-score publication shows complete rubric once.

- [x] T013 [US3] Write `[FR-GRD-04][TC-028]` unit tests for all four BR-GRD-04 examples in `backend/src/modules/grading/__tests__/writing-band.unit.test.ts`.
- [x] T014 [US3] Write `[FR-GRD-05][TC-029]` integration tests in `backend/src/modules/grading/__tests__/writing-publication.integration.test.ts` for draft secrecy, missing/invalid score, idempotent publish, atomic band/audit, post-publish 409, foreign teacher; cite `specs/008-grading-results/data-model.md` `Grade.status`, `Grade.published_at`, `Attempt.result_status`.
- [x] T015 [US3] Implement exact rubric validation and band calculator in `backend/src/modules/grading/writing-band.ts` using `specs/008-grading-results/data-model.md` `GradeItem.criterion`, `GradeItem.band`, `GradeItem.comment`, `Grade.overall_band`; do not use binary-float comparison at quarter boundaries.
- [x] T016 [US3] Implement API-32/33/34 grading service and handlers in `backend/src/modules/grading/grading.service.ts` and `backend/src/modules/grading/writing.routes.ts`, citing `specs/008-grading-results/data-model.md` `Grade.attempt_id`, `Grade.question_id`, `Grade.grader_id`, `Grade.status`, `Grade.overall_band`, `Grade.published_at`, `GradeItem.grade_id`, `GradeItem.criterion`, `GradeItem.band`, `GradeItem.comment`, `Attempt.band`, `Attempt.result_status`; honor Origin, Idempotency-Key, transaction and audit; deliver H5.
- [x] T017 [P] [US3] Build FR-GRD-02/FR-GRD-03 `gv-cham` split view, full-draft save and publish confirmation in `frontend/src/features/grading/TeacherGradingPage.tsx` using `frontend/src/features/exam-room/SplitPane.tsx`, API-32..34 and approved T-013 wireframe.
- [ ] T018 [US3] Write teacher UI tests in `frontend/src/features/grading/__tests__/TeacherGradingPage.test.tsx` for four criteria, field errors, draft, publish confirmation and no post-publish edit; deliver H6 with T011.

## Phase 6: User Story 4 — AI suggestion UI (P2, SHOULD; T-040)

**Goal**: Optional UI only. **Independent test**: disabled/failed AI leaves manual draft and publication usable.

- [ ] T019 [US4] After PO activates FR-GRD-07 SHOULD, T-034 and Quang's T-039 are complete, write optional AI UI tests in `frontend/src/features/grading/__tests__/AiSuggestionPanel.test.tsx` for pending/success/failure and preservation of manual input; no real LLM in CI.
- [ ] T020 [US4] Add default-off `FEATURE_AI_SUGGEST` gated API-37/38 consumption and suggestion panel in `frontend/src/features/grading/AiSuggestionPanel.tsx` and `frontend/src/features/grading/TeacherGradingPage.tsx`; never write official band or publish from AI response.

## Phase 7: Polish and cross-cutting (MUST)

- [x] T021 Add `[NFR-SEC-01][TC-004]` scoped session/log regression test in `backend/src/modules/grading/__tests__/grading-security.integration.test.ts` and extend the existing `[NFR-SEC-02][TC-026]` response audit in `backend/src/modules/grading/__tests__/result-security.integration.test.ts`; coordinate preexisting auth checks with Vũ to avoid duplicate coverage.
- [ ] T021a Run `[NFR-PERF-01]` load scenario (50 students × 20 assignments; login, open exam, save, submit, API-35) and record p95 results; confirm gitleaks `[NFR-SEC-03]` passes in CI and no secret appears in logs/frontend bundle. Owner per research decision 7.
- [x] T022 Meet NFR-MNT-01 and update `docs/planning/traceability.json` only for TC tests actually implemented by this PR, with real test paths; run `node scripts/check-traceability.mjs` and backend/frontend lint, build and coverage commands from `specs/008-grading-results/quickstart.md`; target ≥60% business-logic coverage.
- [ ] T023 Coordinate Quân's TC-027 Playwright E2E and H6 integration, record handoff and unresolved issues in `specs/008-grading-results/research.md`; do not mark Quân's test implemented before it exists.

## Dependencies and execution order

- Setup H0/H1 → Foundational → US1 H2; US2 may use seeded submitted Reading rows before H2, but final H6 needs H2/API-30. US3 may proceed from H1/submitted Writing and delivers H5 before H6. US4 is entirely optional and after US3 plus T-039.
- T005 precedes T006–T008; T009 precedes T010; T013–T014 precede T015–T016. UI mock contract work T011/T017 may run alongside backend files, then integrate after APIs are available.
- Parallel examples: T011 alongside T009–T010; T017 alongside T013–T016. No two parallel tasks edit the same file.
- MVP increment is US1 scorer and secure US2 summary. Sprint MUST additionally requires US3 and security T021–T023. SHOULD is never a MUST dependency.
