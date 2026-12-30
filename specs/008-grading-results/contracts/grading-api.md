# Contract map — API v1.1.1 (reference, no changes)

Canonical: `docs/architecture/Overall Design/API contract/03-api-contract-v1.1.md` §7.3 and matching OpenAPI YAML. All success responses use `{ "data": ... }`; server enforces authentication, role and scope. No endpoint is added here.

| API | Method/path | Actor | Required behavior |
| --- | --- | --- | --- |
| 32 | GET `/api/v1/attempts/{attemptId}/writing-work` | Teacher owner | Submitted Writing essay, word count, rubric; no AI job |
| 33 | PUT `/api/v1/attempts/{attemptId}/writing-grade/draft` | Teacher owner | Full replacement of 0–4 unique scores, Origin; overall null if incomplete; no Student visibility |
| 34 | POST `/api/v1/attempts/{attemptId}/writing-grade/publish` | Teacher owner | Four valid scores, Origin and `Idempotency-Key`; atomic publish, band projection, audit; retry same key same outcome |
| 35 | GET `/api/v1/attempts/{attemptId}/result` | Student owner | Reading summary (plus `hs-ket-qua` display metadata: `examTitle`, `className`, `targetBand`, `submittedAt`, `elapsedMinutes`, `reviewAvailableAt`); Writing pending status only or published rubric (with display metadata) |
| 36 | GET `/api/v1/attempts/{attemptId}/reading-review` | Student owner | Submitted & graded Reading (`CR-11` — immediately available after submit/grade, no deadline + 30s gate); returns question keys/correctness plus v1.2 `studentAnswerLabel` / `correctAnswerLabels` so UI displays option labels and text instead of internal UUIDs |
| 37 (SHOULD) | POST `/api/v1/attempts/{attemptId}/ai-suggestions` | Teacher owner | T-040 frontend call only, backend T-039 |
| 38 (SHOULD) | GET `/api/v1/ai-suggestions/{jobId}` | Teacher owner | T-040 polling only, backend T-039 |

API-36 for a non-submitted (`in_progress`) Attempt returns `409 ATTEMPT_NOT_SUBMITTED` (wrong skill: `422 WRONG_EXAM_SKILL`; `409 REVIEW_NOT_AVAILABLE` is deprecated for Reading per `CR-11` and reserved for Listening per `BR-GRD-08`); error responses must contain no `correctAnswers`, `correct`, `isCorrect`, key or equivalent. API-35 never includes per-question correctness. API-28/31 safe exam DTO is Quang's responsibility and must never include keys; TC-026 spans both clusters.

## H0 coordination, not a new public API

- Reading scorer input must be a frozen Reading answer snapshot plus authorized key snapshot and pinned band scale for the exact question count; output must include raw score, max score, band and per-question correctness for persistence. Quang and Khánh must agree exact TypeScript signature, error behavior and transaction boundary before H2.
- H0 student result URL confirmed on the team Trello card (communicated 2026-12-16): `/student/attempts/:attemptId/result`. The route carries the `attemptId` required by API-35/36; it does not change their API paths.

### H0 Reading handoff proposal (T-030 / H2; pending confirmation)

Adapt the provisional T-027 port in [attempt.ports.ts](../../../backend/src/modules/attempt/attempt.ports.ts). Khánh selected this signature for the T-030 feature-branch implementation. Cluster A confirmation and production wiring are still pending; this is not a public API v1.1.1 change. T001 stays open.

```ts
gradeSubmittedReading(
  input: { attemptId: string; orgId: string; examId: string },
  tx: Prisma.TransactionClient,
): Promise<{ rawCorrect: number; totalQuestions: number; band: number }>;
```

- **Cluster A owns finalization.** Manual submit and auto-close call the same port after freezing answers and setting the attempt to submitted, using the caller's transaction and attempt lock. The H2 adapter neither opens a second transaction nor commits independently.
- **Cluster C owns scoring and persistence.** The adapter uses scoped server-side reads of the frozen answers, authorized keys and the exam's pinned band scale for the exact question count. It persists `AttemptAnswer.is_correct/score` and `Attempt.raw_score/max_score/band/result_status` atomically and returns only the aggregate above. Missing answer rows count as incorrect without fabricating response or client timing records. No answer keys or per-question correctness are added to submit/status responses.
- **Feature-branch failure behavior.** If the pinned scale is missing, mismatched or invalid, use the internal reason `READING_CONFIG_UNAVAILABLE`, fail closed and roll back the caller's transaction. The branch maps grading configuration or malformed snapshot failures to the existing API-30 `503 SERVICE_UNAVAILABLE` without scoring internals. Confirm the mapping with Cluster A before production wiring. Do not fall back to another table, scale linearly or save a partial grade.
- **Handoff validation.** Before wiring it in, test stable repeat finalization, atomic rollback on a missing scale and aggregate-only output. T007–T008 stay in `grading`; Cluster A owns API-30 and auto-close wiring.
