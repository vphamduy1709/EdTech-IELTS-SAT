# Implementation Plan: Attempt Engine, Server Timer & Answer Sync (F05 — Sprint 2, Stream A)

**Branch**: `006-attempt-engine` | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

**Input**: `specs/006-attempt-engine/spec.md`, [`sprint-2-planning.md`](../../docs/planning/sprint-2-planning.md) (Stream A, §3, §4), API contract v1.1.1 (`API-28..31`, §7.2, §7.4, §9; *opt* `API-37`, `38`), `docs/architecture/database-design.md` (§7, §8, §9, §11), `docs/architecture/overall-design.md` (`SEQ-11..14`, `SEQ-20`; *opt* `SEQ-17`), ADR [`spike-autosave-adr.md`](../005-exam-room-ui/spike-autosave-adr.md) (`D4`, `D6`, `D7`) và `frontend/src/features/exam-room/storage/mockSyncTransport.ts` (server giả cần thay bằng API thật)

## Summary

Triển khai module `attempt` (AttemptManagement) cho `T-027` và `T-029`: migration chung `H1` (`attempts`, `attempt_answers`, `grades`, `grade_items`), bốn endpoint `API-28..31`, đồng hồ theo giờ DB với `anchorToken` ký HMAC, đồng bộ LWW từng câu bằng upsert có điều kiện, nộp bài với ân hạn 30 giây trong một transaction, và job nền tự đóng bài quá hạn. Thay `emptyAttemptPort` của F04 bằng adapter thật để API-25/27 và các guard của lớp học dùng dữ liệu Attempt. *SHOULD* (`T-039`): bảng `ai_jobs`, `API-37/38` và worker AI sau cờ `FEATURE_AI_SUGGEST`.

## Technical Context

- **Language/Version**: TypeScript 5.8+, Node.js 22
- **Primary Dependencies**: Express 4, Prisma 6, `zod`; `node:crypto` (HMAC-SHA256, `timingSafeEqual`) cho anchor — không thêm dependency mới
- **Storage**: PostgreSQL qua Prisma (`attempts`, `attempt_answers`, `grades`, `grade_items`; *opt* `ai_jobs`); dùng lại `idempotency_keys` cho `operationKey`
- **Testing**: Vitest unit (anchor, LWW, mốc biên thời gian) + integration trên DB thật (`TC-015`, `TC-023`, race submit/job; *opt* `TC-036` với AI giả lập)
- **Target Platform**: Railway (single process), Supabase Postgres qua pooler `6543` (`?pgbouncer=true`), migration qua `DIRECT_URL`
- **Performance Goals**: `API-28/29/30` p95 < 500 ms với 50 học sinh × 20 bài (`NFR-PERF-01`); *opt* `API-37` ack ≤ 300 ms (`NFR-PERF-02`)
- **Constraints**: Giờ DB là nguồn giờ duy nhất (`NFR-TIME-01`); cutoff `clientTs < endsAt`, nhận gói tới `closeAt = endsAt + 30s` (`NFR-TIME-02`); không trả đáp án/`isCorrect` (`NFR-SEC-02`); không dùng prepared statement thủ công qua pooler, chỉ `$executeRaw`/`$queryRaw` dạng tagged template (có tham số, không nối chuỗi)

## Constitution Check

- [x] **I. Spec-Driven SSOT**: Chỉ dùng `FR-*`/`NFR-*`/`BR-*`/`API-*` có trong `docs/`; không thêm endpoint ngoài 44 API, không thêm bảng ngoài ERD v1 + `idempotency_keys`.
- [x] **II. Modular Monolith**: Code trong `backend/src/modules/attempt/`; đọc Assignment/Class/Exam qua port của module sở hữu; chấm Reading gọi qua port của GradingManagement (`H2`), không đọc `question_keys` trực tiếp.
- [x] **III. Server-Side Authority**: Kiểm tra vai trò + quyền sở hữu Attempt ở server; giờ DB quyết định mọi mốc; serializer whitelist cho đề an toàn; `401 REAUTH_REQUIRED` cho phiên ngắn.
- [x] **IV. Offline Resilience**: Server hỗ trợ anchor cũ hợp lệ tới `closeAt`, ACK theo từng change, retry idempotent — đúng giao thức mà ADR `T-023` đã kiểm chứng phía client.
- [x] **V. Testing & Traceability**: Test gắn `[FR-TAKE-01][TC-015]`, `[FR-TAKE-09][TC-023]` (*opt* `[FR-GRD-07][TC-036]`), cập nhật `docs/planning/traceability.json` cùng PR, không `.skip`/`.only`/`.fixme`.

## Project Structure

```text
specs/006-attempt-engine/
├── spec.md
├── plan.md
└── tasks.md

backend/
├── prisma/
│   ├── schema.prisma                         # + Attempt, AttemptAnswer, Grade, GradeItem (H1); opt AiJob
│   └── migrations/
│       ├── <ts>_attempts_and_grades/         # H1: 4 bảng + CHECK + index (DB Design §7, §8)
│       └── <ts>_ai_jobs/                     # opt T-039 (DB Design §9)
├── .env.example                              # + ANCHOR_SIGNING_SECRET(_PREVIOUS), ATTEMPT_AUTOCLOSE_INTERVAL_MS, FEATURE_AI_SUGGEST (placeholder)
└── src/
    ├── server.ts                             # Khởi động job tự đóng (+ opt worker AI) sau app.listen; không chạy trong test
    ├── app.ts                                # Nối attempt router + adapter AssignmentAttemptPort/ClassroomPorts thật
    ├── middleware/authenticate.ts            # + sessionExpiresAt vào AuthUser (cho REAUTH_REQUIRED)
    ├── modules/exam/exam.student-view.ts      # Port ExamManagement: đề an toàn (whitelist) + metadata câu để validate
    └── modules/attempt/
        ├── attempt.routes.ts                 # API-28..31 (Origin check cho 28/29/30)
        ├── attempt.controller.ts
        ├── attempt.schema.ts                 # Zod: StartInput, SyncInput (ReadingChange | WritingChange), SubmitInput
        ├── attempt.clock.ts                  # ServerClock: SELECT clock_timestamp(); FixedClock cho test
        ├── anchor.ts                         # Ký/kiểm anchorToken (HMAC-SHA256)
        ├── attempt.policy.ts                 # loadOwnedAttempt, lockOwnedAttempt (FOR UPDATE), quyền bắt đầu
        ├── attempt.service.ts                # startOrResume (API-28), getAttemptStatus (API-31)
        ├── attempt.sync.ts                   # applyChanges: validate + LWW + outcomes (API-29, API-30)
        ├── attempt.finalize.ts               # finalizeAttempt dùng chung cho API-30 và job
        ├── attempt.mapper.ts                 # DTO whitelist + chuyển response jsonb <-> wire value
        ├── attempt.ports.ts                  # Port tiêu thụ (Exam, Enrollment/Assignment, ReadingGrader) + adapter cung cấp
        ├── autoclose.job.ts                  # setInterval 15–30s + chạy 1 lượt lúc startup
        └── __tests__/
            ├── anchor.test.ts
            ├── attempt.sync.test.ts          # LWW, cutoff, outcome (unit, không DB)
            ├── attempt.sync.integration.test.ts # API-29 trên DB thật, hai thiết bị
            ├── attempt.start.test.ts         # API-28/31 integration
            ├── attempt.time.test.ts          # [FR-TAKE-01][TC-015] đồng hồ giả lập
            ├── attempt.autoclose.test.ts     # [FR-TAKE-09][TC-023] + race submit/job
            └── attempt.security.test.ts      # không lộ đáp án, chéo học sinh, Origin
# opt T-039
backend/src/modules/grading/ai/
├── ai.routes.ts                              # API-37/38 sau FEATURE_AI_SUGGEST
├── ai.service.ts                             # Tạo/tái sử dụng job theo input_hash + prompt_version
├── ai.provider.ts                            # Interface AiProvider + MockAiProvider (CI)
├── ai.validate.ts                            # Band 0–9 bước 0,5, kiểm trích dẫn
├── ai.worker.ts                              # Claim FOR UPDATE SKIP LOCKED, timeout 90s, ≤ 2 retry
└── __tests__/ai.test.ts                      # [FR-GRD-07][TC-036]
```

## API Contract Mapping (v1.1.1)

| API | Method / Path | Service | Ghi chú chính |
| --- | --- | --- | --- |
| `API-28` | `POST /api/v1/assignments/{assignmentId}/attempts` | `startOrResume` | `operationKey` body; `201` tạo mới / `200` resume; lỗi `401 REAUTH_REQUIRED`, `409 ASSIGNMENT_NOT_OPEN` / `ATTEMPT_CLOSED` / `ATTEMPT_EXPIRED` / `CLASS_ARCHIVED` / `IDEMPOTENCY_CONFLICT` |
| `API-29` | `POST /api/v1/attempts/{attemptId}/sync` | `syncAnswers` | `SyncAck` với `outcomes[]` theo thứ tự input; `409 ATTEMPT_CLOSED` / `GRACE_EXPIRED` |
| `API-30` | `POST /api/v1/attempts/{attemptId}/submit` | `submitAttempt` | `SubmitResult` (`submissionType` + `submitSource` + `result` + `outcomes`); `422` khi `AUTO` trước `endsAt` |
| `API-31` | `GET /api/v1/attempts/{attemptId}/status` | `getAttemptStatus` | Chỉ đọc; `answers` chỉ khi `in_progress`; `anchorToken` chỉ khi `canEdit` |
| *`API-37`* | `POST /api/v1/attempts/{attemptId}/ai-suggestions` | `requestSuggestion` | *SHOULD*; `202` / `200` reuse / `409 AI_JOB_IN_PROGRESS` / `404 FEATURE_DISABLED` |
| *`API-38`* | `GET /api/v1/ai-suggestions/{jobId}` | `getSuggestionStatus` | *SHOULD*; `PENDING` / `RUNNING` / `SUCCEEDED` / `FAILED` (`AI_TIMEOUT`) |

Mọi response đặt `Cache-Control: no-store`. Ánh xạ trạng thái (contract §7.2): `in_progress/submitted → IN_PROGRESS/SUBMITTED`; `pending/graded → PENDING/GRADED`; `manual/client_timeout/server_close → MANUAL/CLIENT_TIMEOUT/SERVER_CLOSE`; `submissionType = MANUAL` khi `submit_source = manual`, ngược lại `AUTO`.

## Thiết kế kỹ thuật

### 1. Giờ server (`attempt.clock.ts`)

- `ServerClock.now(tx)` chạy `SELECT clock_timestamp()` **sau khi** đã khóa dòng Attempt, để thời gian chờ khóa không làm gói trễ được nhận. Mọi cột thời gian (`started_at`, `ends_at`, `submitted_at`, `server_updated_at`, `last_synced_at`) ghi giá trị lấy từ clock, không dựa vào `DEFAULT now()` trong SQL, để test thay được đồng hồ.
- Test integration dùng `FixedClock` (giờ đặt tay, vẫn ghi vào DB thật) để tái hiện các mốc 10:35 / 10:39:50 / 10:40:10 / 10:40:30 / 10:40:31 của `NFR-TIME-02`.
- Độ chính xác mili giây cho `client_ts`; `serverNow` trong response bằng giờ phát anchor khi có anchor.

### 2. `anchorToken` (`anchor.ts`, contract §7.2 ASM-API-09)

- Định dạng `v1.<base64url(payload)>.<base64url(HMAC-SHA256(secret, payload))>`, payload `{ o: orgId, u: userId, a: attemptId, iat: giờ phát (ms), end: endsAt (ms) }`. Ký bằng `ANCHOR_SIGNING_SECRET`; kiểm bằng khóa này rồi tới `ANCHOR_SIGNING_SECRET_PREVIOUS` nếu có (xoay khóa không làm hỏng bài đang thi, quy trình ở spec `D-A2`). Production thiếu khóa hoặc khóa < 32 byte: server vẫn chạy, API phòng thi trả `503` (sửa 10/12 sau sự cố deploy Railway). Không đưa bí mật vào JSON.
- Kiểm tra: chữ ký (`timingSafeEqual`), `a` = Attempt trên path, `u`/`o` = người dùng hiện tại, `end` = `attempts.ends_at`, `iat <= giờ nhận`. Sai bất kỳ → `REJECTED INVALID_ANCHOR` cho change đó.
- `clientTs = iat + elapsedMs`; `elapsedMs < 0` → schema `422`; `clientTs > giờ nhận` → `FUTURE_TIMESTAMP`; `clientTs >= endsAt` → `CHANGE_AFTER_CUTOFF`.
- Phát anchor mới ở `API-28`, `API-31`, `API-29` khi `giờ DB < endsAt`; ngược lại `anchorToken = null`.

### 3. Start/Resume (`API-28`, `SEQ-11`, `SEQ-20`)

1. Kiểm `Origin`, vai trò Student, đọc Assignment + Class + enrollment qua port (Student đang ghi danh, lớp `active`, Assignment `active`). Không có quyền → `404`/`403`; lớp lưu trữ → `409 CLASS_ARCHIVED`.
2. `runIdempotent` (operation `API-28`, resource `assignmentId`) chỉ để chặn cùng key khác payload; response luôn là **snapshot hiện tại** với giờ/anchor mới (không replay body cũ — contract §2).
3. Transaction: tìm Attempt của `(assignment_id, student_id)`.
   - Có và `in_progress`, giờ DB `< ends_at` → `200 resumed=true`.
   - Có nhưng hết giờ / đã nộp → `409 ATTEMPT_EXPIRED` / `ATTEMPT_CLOSED`.
   - Chưa có: kiểm `isAssignmentStartOpen(opensAt, dueAt, now)` (dùng lại từ F04) → nếu không `409 ASSIGNMENT_NOT_OPEN`; kiểm phiên `sessionExpiresAt < now + duration + 30s` → `401 REAUTH_REQUIRED`; `INSERT … ON CONFLICT (assignment_id, student_id) DO NOTHING RETURNING` để hai request song song chỉ tạo một dòng, request thua đọc lại và trả `200`.
4. Đề an toàn lấy qua `exam.student-view.ts` (whitelist field theo `SafeReadingExam`/`SafeWritingExam`, `essayQuestionId` ổn định); không JOIN `question_keys`. `candidateName` từ hồ sơ Student.

### 4. Sync LWW (`API-29`, `attempt.sync.ts`, `SEQ-12`)

1. Validate schema `SyncInput` (strict; contract không đặt `minItems`/`maxItems` nên `changes` được rỗng, kích thước chặn bằng body 4 MiB → `413`; xem Ghi chú T-029). `runIdempotent` (operation `API-29`, resource `attemptId`): lần đầu lưu `outcomes`; replay trả lại `outcomes` đã lưu nhưng `canonical`, `serverNow`, `anchorToken` lấy mới.
2. Transaction: `SELECT … FROM attempts WHERE id = $1 FOR UPDATE`; kiểm chủ sở hữu; `status = submitted` → `409 ATTEMPT_CLOSED`; lấy giờ DB; `> closeAt` → `409 GRACE_EXPIRED`.
3. Với từng change theo thứ tự: kiểm anchor → tính `clientTs` → kiểm cutoff → kiểm câu thuộc đề của Attempt và đúng dạng (`ReadingChange` cho câu Reading, `WritingChange` cho câu `essay`; MCQ phải là option ID hợp lệ, TFNG thuộc tập giá trị, `value = null` để xóa) → trùng `(clientId, clientSeq)` khác payload trong batch → `SEQUENCE_CONFLICT`.
4. Ghi bằng upsert có điều kiện (sprint-2-planning §4.1):

   ```sql
   INSERT INTO attempt_answers (attempt_id, question_id, response, flagged, client_ts, client_seq, server_updated_at)
   VALUES (${attemptId}, ${questionId}, ${response}::jsonb, ${flagged}, ${clientTs}, ${clientSeq}, ${now})
   ON CONFLICT (attempt_id, question_id) DO UPDATE
   SET response = excluded.response, flagged = excluded.flagged, client_ts = excluded.client_ts,
       client_seq = excluded.client_seq, server_updated_at = excluded.server_updated_at
   WHERE excluded.client_ts > attempt_answers.client_ts
   ```

   Do đã giữ khóa dòng Attempt, service đọc dòng hiện tại trước để phân loại `APPLIED` / `DUPLICATE` / `SUPERSEDED (+TIMESTAMP_CONFLICT)`; điều kiện `WHERE` vẫn là lưới an toàn. Cập nhật `attempts.last_synced_at`.
5. Sau commit mới trả `SyncAck`. `canonical` là dòng cuối của câu đó (null nếu câu không hợp lệ). Mapper loại `is_correct`/`score` khỏi mọi snapshot.

`response` jsonb theo DB Design §7: MCQ/TFNG/Matching `{"choice": "<id|TRUE|FALSE|NOT_GIVEN|YES|NO>"}`, Gap fill `{"text": "…"}`, Writing `{"text": "…", "word_count": n}` (đếm từ theo quy tắc chung FE/BE, contract §7.3).

### 5. Submit & finalize (`API-30`, `attempt.finalize.ts`, `SEQ-13`)

1. `runIdempotent` (operation `API-30`, resource `attemptId`): replay trả **nguyên văn** kết quả đã commit nếu người gọi còn quyền.
2. Transaction khóa Attempt `FOR UPDATE`, lấy giờ DB:
   - Đã `submitted` (bởi job hoặc key khác) → `409 ATTEMPT_CLOSED` (client đọc `API-31`).
   - `now > closeAt` → `409 GRACE_EXPIRED`.
   - `submissionType = AUTO` và `now < endsAt` → `422 VALIDATION_ERROR`.
   - Áp `changes` cuối bằng `applyChanges` (cùng luật mục 4).
   - `submit_source = manual` nếu `now < endsAt`, ngược lại `client_timeout`.
3. `finalizeAttempt(tx, attempt, source, now)`: chuẩn hóa bài luận `CRLF → LF` + tính lại `word_count`; đặt `status = submitted`, `submitted_at = now`; Reading gọi `ReadingGraderPort.gradeAttempt(tx, attemptId)` (`H2` của Stream C: ghi `is_correct`, `score`, `raw_score`, `max_score`, `band`, `result_status = graded`); Writing giữ `result_status = pending`.
4. Response `SubmitResult.result` chỉ là tổng hợp (Reading: số câu đúng + band; Writing: `SUBMITTED`) — không có đúng/sai từng câu.

### 6. Job tự đóng (`autoclose.job.ts`, `SEQ-14`)

- `startAutoCloseJob()` gọi từ `server.ts` (không gọi trong `createApp`, nên test không tự chạy job): chạy **một lượt ngay khi khởi động**, sau đó `setInterval` mỗi `ATTEMPT_AUTOCLOSE_INTERVAL_MS` (mặc định `15000`, cho phép 15–30 s); có cờ `running` để không chồng lượt.
- Mỗi lượt: trong transaction, `SELECT id FROM attempts WHERE status = 'in_progress' AND ends_at + interval '30 seconds' < ${now} ORDER BY ends_at LIMIT 50 FOR UPDATE SKIP LOCKED` (dùng partial index `ends_at WHERE status = 'in_progress'`), rồi `finalizeAttempt(…, 'server_close', now)` cho từng dòng. Lặp tới khi hết dòng.
- Lỗi một Attempt không chặn các Attempt khác; log không chứa nội dung bài làm.
- `runAutoCloseOnce(clock)` export riêng để test gọi trực tiếp với `FixedClock`.

### 7. Port & adapter

| Port | Module cung cấp | Dùng cho |
| --- | --- | --- |
| `StudentExamView.getSafeExam(orgId, examId)`, `listQuestionMeta(examId)` | ExamManagement (`exam.student-view.ts`, Stream A viết) | Đề an toàn API-28; validate câu/dạng/option ở API-29/30 |
| `AttemptAccessPort.loadStartContext(user, assignmentId)` | AssignmentManagement + ClassManagement | Kiểm enrollment, trạng thái lớp/Assignment, `opensAt`/`dueAt`/`durationMinutes` |
| `ReadingGraderPort.gradeAttempt(tx, attemptId)` | GradingManagement (`H2`, Stream C) | Chấm Reading khi finalize; test dùng port giả cho tới khi merge `H2` |
| `AssignmentAttemptPort` (đã có ở `assignment/ports.ts`) | **AttemptManagement cung cấp** | Thay `emptyAttemptPort` trong `createApp`: `listStudentAttempts`, `listSubmittedAssignmentIds`, `listSubmissionAttempts` (`gradeStatus` lấy qua port Grading, `null` tới khi Stream C có), `hasOpenAttempt` |
| `ClassroomPorts.hasOpenAttempt` | AttemptManagement cung cấp | Guard xóa học sinh / lưu trữ lớp (`BR-CLS-06`) |

### 8. Migration `H1` (một migration chung, Stream C review)

- `attempts`, `attempt_answers` đúng DB Design §7 (enum = `text + CHECK`; `band numeric(2,1)` CHECK `0–9` bước `0,5`; `UNIQUE(assignment_id, student_id)`; partial index `(ends_at) WHERE status = 'in_progress'`; index `(student_id, submitted_at)`; FK `attempt_answers.question_id → questions.id`).
- `grades`, `grade_items` đúng DB Design §8 (`UNIQUE(attempt_id, question_id)`, `PK(grade_id, criterion)`, CHECK band; `grade_items.band`, `grades.overall_band`, `grades.published_at` cho phép null vì nháp có thể thiếu điểm (khớp `specs/008-grading-results/data-model.md`); `grades.ai_job_id` là cột uuid, FK tới `ai_jobs` thêm ở migration `T-039` nếu làm). `grade_annotations` (SHOULD) không nằm trong `H1`.
- CHECK/partial index viết bằng SQL trong file migration (Prisma không sinh được); kiểm `prisma migrate diff` sạch sau khi áp.
- Stream C (Khánh) review migration trước khi merge (008 `T002`); không stream nào tạo migration trùng cho 4 bảng này.

### 9. *SHOULD* — AI suggestion backend (`T-039`, `SEQ-17`)

- Cờ `FEATURE_AI_SUGGEST` (mặc định `false`): tắt thì router trả `404 FEATURE_DISABLED` và worker không khởi động.
- `API-37`: kiểm Teacher sở hữu lớp, Attempt Writing đã nộp; `input_hash = sha256(prompt_version + bài luận)`; tái dùng job `succeeded` (200) hoặc job đang chạy cùng input (202); khác input đang chạy → `409 AI_JOB_IN_PROGRESS`; còn lại `INSERT ai_jobs (queued)` → `202`. Không gọi LLM trong request.
- Worker: claim `queued` bằng `FOR UPDATE SKIP LOCKED`, gọi `AiProvider` (timeout tổng 90 s tính từ `queued_at`), validate JSON + band `0–9` bước `0,5`, sai thì thử lại tối đa 2 lần; ghi `result`, `tokens_in/out`, `cost_usd`, `status`. Chỉ ghi `ai_jobs` (và `grade_items.ai_band/ai_comment` qua port của Stream C nếu hai bên chốt); không bao giờ ghi `band`/`status`/`result_status` (`BR-AUTH-08`).
- API key LLM chỉ ở biến môi trường Railway; CI dùng `MockAiProvider`; nhà cung cấp chưa chọn.

## Handoffs (sprint-2-planning §3)

| Handoff | Stream A giao / nhận | Nội dung | Điều kiện xong |
| --- | --- | --- | --- |
| `H1` | Giao → B, C, D | Migration 4 bảng + khung module `attempt` + model Prisma | Merge vào `main`, `prisma migrate deploy` chạy được trên staging |
| `H2` | Nhận ← C | `ReadingGraderPort` (chấm Reading trong transaction) | Test `API-30` Reading chuyển từ port giả sang hàm thật |
| `H4` | Giao → B | `API-28` (start/resume, `endsAt`, `REAUTH_REQUIRED`, `operationKey`, `anchorToken`) + `API-31` | Chạy trên staging qua `/api/*` rewrite |
| `H5` | Giao → B, C, D | `API-29` (LWW) + `API-30` (`FOR UPDATE`) + job tự đóng | Test `TC-015`, `TC-023` xanh trong CI |

## Testing Strategy

- **Unit (không DB)**: `anchor.ts` (ký/kiểm, giả mạo, sai Attempt, `elapsedMs` âm), phân loại LWW và mốc cutoff (`clientTs = endsAt`, giờ nhận `= closeAt` / `+1 ms`), mapper không lộ `is_correct`/`score`.
- **Integration (DB thật, `FixedClock`)**: `[FR-TAKE-01][TC-015]` (ends_at = min, đổi giờ máy không ảnh hưởng, change sau 10:40 bị từ chối); `[FR-TAKE-09][TC-023]` (job đóng bằng bản 10:35); `T-API-06` resume 20:00/20:20; `T-API-08` hai thiết bị; race `API-30` ↔ job chỉ finalize một lần; `API-28` song song tạo 1 dòng; `REAUTH_REQUIRED`; chéo học sinh `404`; Origin `403`; quét response đệ quy không có khóa `answer`/`key`/`isCorrect`/`score`/`explanation`.
- Phối hợp: Vũ (`T-035`) tổng hợp coverage/traceability; Stream B dùng API thật cho `TC-019..021`, `TC-024`; Stream D chạy E2E `UC-06` trên staging.
- Lệnh kiểm tra trước PR: `npm --prefix backend run lint`, `npm --prefix backend run build`, `npm --prefix backend run test:coverage`, `node scripts/check-traceability.mjs`.

## Environment Variables (placeholder trong `backend/.env.example`)

| Biến | Mặc định | Ghi chú |
| --- | --- | --- |
| `ANCHOR_SIGNING_SECRET` | — (bắt buộc ở production) | Khóa ký hiện tại, chuỗi ngẫu nhiên ≥ 32 byte; chỉ cấu hình trên Railway / `.env` local |
| `ANCHOR_SIGNING_SECRET_PREVIOUS` | — (tùy chọn) | Khóa cũ chỉ để kiểm trong lúc xoay khóa (spec `D-A2`); xóa khi hết Attempt cũ |
| `ATTEMPT_AUTOCLOSE_INTERVAL_MS` | `15000` | Chu kỳ job tự đóng, 15 000–30 000 |
| `FEATURE_AI_SUGGEST` | `false` | *SHOULD* `T-039` |
| `AI_PROVIDER`, `GEMINI_API_KEY`, `AI_MODEL`, `AI_PRICE_*_PER_MTOK` | — | *SHOULD* `T-039`; xem `backend/README.md`; không commit |

## Risks

- **Không có journal bền vững cho `(clientId, clientSeq)`** (contract §9 blocker 1, quyết định spec `D-A1`): dữ liệu vẫn đúng nhờ transaction đồng bộ + LWW + `idempotency_keys`; còn rủi ro hẹp là change gửi sát `closeAt` đúng lúc server sập sẽ bị `GRACE_EXPIRED` khi gửi lại. Không tuyên bố crash-safe tuyệt đối.
- **`H2` trễ** chặn kết quả Reading thật của `API-30`: dùng port giả trong test, ưu tiên merge Writing trước.
- **Railway ngủ/khởi động lại**: lượt quét lúc startup đóng bài quá hạn trong lúc downtime; độ trễ đóng tối đa bằng chu kỳ job.
- **Đề dùng lại với deadline chồng nhau** có thể lộ đáp án qua Assignment hết hạn sớm (contract §9 blocker 5) — ghi nhận, chờ PO.

## Ghi chú tích hợp T-027 (10/12/2026)

Sai khác so với thiết kế ở trên, đã chốt khi làm PR `feat/T-027-attempt-engine`:

- **Chấm Reading (`H2`)**: chưa có trên `main`. `ReadingGraderPort` mặc định là `null`, nên `API-30` với đề Reading trả `503 SERVICE_UNAVAILABLE` (không nộp, không ghi đáp án) và job tự đóng bỏ qua bài Reading. Lý do: `ReadingResult` của contract bắt buộc `GRADED` + `band`, không có trạng thái chờ. Khi Khánh merge `H2`, truyền adapter thật vào `defaultAttemptDeps.readingGrader` (T024). Chữ ký port tạm ở `attempt.ports.ts`, cần chốt ở `H0`.
- **`API-28` không lưu `idempotency_keys`**: `UNIQUE(assignment_id, student_id)` + `INSERT … ON CONFLICT DO NOTHING` đã bảo đảm không tạo lần hai, và contract yêu cầu gửi lại trả snapshot mới (200, `resumed = true`) chứ không phát lại response cũ.
- **Upsert dùng Prisma `upsert`** thay cho `$executeRaw … WHERE excluded.client_ts > …`: Attempt đã bị khóa `FOR UPDATE` trước khi đọc giờ và so `clientTs`, nên các batch chạy tuần tự và kết quả giống upsert có điều kiện.
- **Định dạng `response`**: MCQ lưu khóa `A/B/...` (đổi từ option UUID trên wire), TFNG/YNNG lưu `{"choice"}`, điền từ `{"text"}`, xóa đáp án lưu `{"choice": null}` / `{"text": null}`, Writing `{"text", "word_count"}` với xuống dòng chuẩn hóa về LF.
- **Đồng hồ**: `AttemptClock` (`clock_timestamp()` sau khi khóa); test truyền đồng hồ giả qua `createApp(port, { clock })`. Job đọc giờ từ cùng clock.
- **Job tự đóng**: mỗi Attempt một transaction (`FOR UPDATE SKIP LOCKED`), lô 200, `submitted_at` = giờ DB lúc đóng; chu kỳ kẹp trong 15–30 s.
- **Port liên module**: `assignment/assignment.attempt-port.ts`, `classroom.policy.lockStudentClass` (khóa lớp `FOR SHARE` để bắt đầu làm bài không vượt qua lưu trữ lớp), `exam/exam.student-view.ts`, `grading/grade-status.port.ts`, `auth.service.findUserFullName`.
- **Chưa làm trong T-027**: `API-29` + test hai thiết bị (T-029), `WritingPublishedResult` trong `API-31` (cần `API-34/35` của Stream C; hiện Writing luôn trả `SUBMITTED`), quét bảo mật đệ quy riêng (T032; hiện kiểm trong `attempt.start.test.ts`).
- **T024 (11/12/2026)**: Khánh merge `H2` (PR #37, `grading/reading-grade.service.ts`). `defaultAttemptDeps.readingGrader` dùng hàm thật, nên `API-30` và job chấm Reading trong cùng transaction. Đề chưa khóa/chưa gắn bảng band → `503`, rollback toàn bộ; job ghi log và thử lại ở lượt sau.

## Ghi chú tích hợp T-029 (13/12/2026)

Đã chốt với PO khi làm PR `feat/T-029-attempt-sync`:

- **`API-29` dùng lại `applyChanges`** (đã có từ T-027 cho `API-30`), trong transaction của `runIdempotent` (operation `API-29`, resource `attemptId`). Thứ tự kiểm sau khi khóa Attempt: đã nộp → `409 ATTEMPT_CLOSED` (trước), giờ nhận `> closeAt` → `409 GRACE_EXPIRED`. Anchor mới chỉ khi `now < endsAt` và lớp còn hoạt động, giống `API-31`.
- **Replay cùng `operationKey`**: `runIdempotent` trả thêm cờ `replayed` (chỉ bổ sung, các endpoint khác không đổi). `API-29` khi replay giữ nguyên `status`/`code` đã ghi, nhưng lấy mới `canonical` (dòng hiện tại của câu, `null` cho câu không thuộc đề), `serverNow` và `anchorToken` (contract §2, §7.2). Replay không phải lần nhận mới nên không kiểm `closeAt`; Attempt đã đóng → `409 ATTEMPT_CLOSED`.
- **Batch rỗng hợp lệ**, không giới hạn số change phía server (contract `SyncInput` không có `minItems`/`maxItems`); client giới hạn 100 change/batch (ADR `D6`), keepalive ≤ 64 KB.
- **Truy vết**: TC-019, TC-020, TC-021 là E2E (UI + mạng) phụ thuộc T-028 và do T-036 đóng; test backend của T-029 chỉ gắn tag `[FR-*]`/`[NFR-*]`, không đổi `traceability.json`.
- **Sửa race xóa học sinh ↔ bắt đầu làm bài (BR-CLS-06)**: `lockStudentClass` khóa `FOR SHARE OF c, e` (thêm dòng ghi danh); `removeStudent` khóa dòng ghi danh `FOR UPDATE`, hỏi `hasOpenAttempt` và cập nhật `removed_at` (giờ DB) trong cùng transaction. Bên nào giữ khóa trước thì bên kia chờ: xóa sau thấy Attempt mới → `409 ACTIVE_ATTEMPT_EXISTS`; bắt đầu sau thấy đã bị xóa → `404`. `ClassroomPorts.hasOpenAttempt` nhận thêm `db`.
- **Test**: `attempt.sync.test.ts` (unit LWW, T017), `attempt.sync.integration.test.ts` (API-29 trên DB thật, T020), `attempt.enrollment-race.test.ts` (race hai chiều).

## Ghi chú tích hợp T-039 (18/12/2026)

Quyết định khi cài đặt T-039 (Gemini được chọn khi duyệt kế hoạch; các mục còn lại reviewer xác nhận trong PR):

- **Nhà cung cấp**: Gemini gói miễn phí (`gemini-4-hydrogen`, SDK `@google/genai`) cho demo, `mock` làm dự phòng; CI không gọi LLM thật. Chỉ gửi đề và bài luận, `store: false`.
- **Nơi lưu**: chỉ ghi `ai_jobs.result`, **không** ghi `grade_items.ai_band`/`ai_comment`. Lý do: API-33 xóa rồi tạo lại `grade_items` nên gợi ý sẽ mất, và ghi sớm sẽ tạo bản nháp mà Teacher chưa lưu. `grades.ai_job_id` có FK nhưng để `null` vì API-33/34 không nhận `jobId`.
- **Quá hạn theo giờ DB**: API-38 báo `AI_TIMEOUT` khi đủ 90 giây kể cả lúc worker dừng; API-37 đóng job quá hạn rồi cho tạo job mới.
- **Dùng lại kết quả**: ngoài khóa của contract còn so `model`, để kết quả giả lập không bị dùng như gợi ý thật.
- **Trích dẫn** không có trong bài làm cho cả kết quả không hợp lệ và được thử lại (bỏ qua khác biệt khoảng trắng, kiểu dấu nháy).
- **Bài trống, quá 2.000 từ hoặc quá 20.000 ký tự** → `422 VALIDATION_ERROR`.
- **Ngân sách**: cảnh báo log ở 5 USD, `AI_BUDGET_EXCEEDED` ở 10 USD, tính theo `AI_PRICE_*`. Lần gọi bị cắt vì quá hạn không có số token nên không được tính.
