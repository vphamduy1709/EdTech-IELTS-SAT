# Contract map — API v1.1.1 (reference, no changes)

Canonical: `docs/architecture/Overall Design/API contract/03-api-contract-v1.1.md` §7.3 and matching OpenAPI YAML. All success responses use `{ "data": ... }`; server enforces authentication, role and scope. No endpoint is added here.

| API | Method/path | Actor | Required behavior |
| --- | --- | --- | --- |
| 32 | GET `/api/v1/attempts/{attemptId}/writing-work` | Teacher owner | Submitted Writing essay, word count, rubric; no AI job |
| 33 | PUT `/api/v1/attempts/{attemptId}/writing-grade/draft` | Teacher owner | Full replacement of 0–4 unique scores, Origin; overall null if incomplete; no Student visibility |
| 34 | POST `/api/v1/attempts/{attemptId}/writing-grade/publish` | Teacher owner | Four valid scores, Origin and `Idempotency-Key`; atomic publish, band projection, audit; retry same key same outcome |
| 35 | GET `/api/v1/attempts/{attemptId}/result` | Student owner | Reading summary only; Writing pending status only or published rubric |
| 36 | GET `/api/v1/attempts/{attemptId}/reading-review` | Student owner | Submitted Reading, DB now strictly > Assignment deadline + 30s; only then question keys/correctness |
| 37 (SHOULD) | POST `/api/v1/attempts/{attemptId}/ai-suggestions` | Teacher owner | T-040 frontend call only, backend T-039 |
| 38 (SHOULD) | GET `/api/v1/ai-suggestions/{jobId}` | Teacher owner | T-040 polling only, backend T-039 |

API-36 early response is `409 REVIEW_NOT_AVAILABLE` (non-submitted Attempt: `409 ATTEMPT_NOT_SUBMITTED`; wrong skill: `422 WRONG_EXAM_SKILL`); it must contain no `correctAnswers`, `correct`, `isCorrect`, key or equivalent. API-35 never includes per-question correctness. API-28/31 safe exam DTO is Quang's responsibility and must never include keys; TC-026 spans both clusters.

## H0 coordination, not a new public API

- Reading scorer input must be a frozen Reading answer snapshot plus authorized key snapshot and pinned band scale for the exact question count; output must include raw score, max score, band and per-question correctness for persistence. Quang and Khánh must agree exact TypeScript signature, error behavior and transaction boundary before H2.
- Student result route must carry the `attemptId` required by API-35/36. Confirm the exact frontend URL with Vũ/Quang before routing; do not infer it from the API path.
