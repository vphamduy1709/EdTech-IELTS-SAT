---
description: "Task list for F05 Attempt Engine, Server Timer & Answer Sync (Sprint 2, Stream A)"
---

# Tasks: Attempt Engine, Server Timer & Answer Sync (F05 — Sprint 2, Stream A)

**Input**: `specs/006-attempt-engine/spec.md`, `specs/006-attempt-engine/plan.md`
**Sprint Mapping**: `T-027` (Quang), `T-029` (Quang); *SHOULD* `T-039` (Quang)
**Tests**: Bắt buộc theo `AGENTS.md` và constitution §V. Tiêu đề test gắn `[FR-*][TC-xxx]`; không `.skip`/`.only`/`.fixme`; chỉ cập nhật `docs/planning/traceability.json` cho test đã thực sự viết.

**Format**: `[ID] [P?] [Story] Mô tả` — `[P]` chạy song song được (khác file, không phụ thuộc task chưa xong).

## Phase 1: Shared Schema & Module Skeleton (`T-027`, handoff `H1`) — Blocking

**Purpose**: Mở khóa Stream B, C, D càng sớm càng tốt.

- [x] T001 Thêm model `Attempt`, `AttemptAnswer`, `Grade`, `GradeItem` vào `backend/prisma/schema.prisma` theo DB Design §7, §8 (tên cột snake_case qua `@map`, quan hệ tới `Assignment`, `User`, `Organization`, `Question`)
- [x] T002 Tạo migration `backend/prisma/migrations/<ts>_attempts_and_grades/migration.sql`: 4 bảng, CHECK enum (`status`, `submit_source`, `result_status`, `grades.status`, `criterion`), CHECK band `numeric(2,1)` 0–9 bước 0,5, `UNIQUE(assignment_id, student_id)`, partial index `(ends_at) WHERE status = 'in_progress'`, index `(student_id, submitted_at)`, `UNIQUE(attempt_id, question_id)` của `grades`, `PK(grade_id, criterion)`; chạy trên DB local qua `DIRECT_URL`, kiểm `prisma migrate diff` sạch
- [ ] T003 Mời Khánh (Stream C) review T001–T002 trước khi merge; ghi kết quả review vào mô tả PR `H1`
- [x] T004 [P] Tạo khung module `backend/src/modules/attempt/` (routes, controller, schema, service, policy, mapper, ports) và mount router trong `backend/src/app.ts` (`/api/v1/assignments/:assignmentId/attempts`, `/api/v1/attempts/:attemptId/*`), endpoint trả `501` tới khi cài xong. *Ghi chú 10/12: PR `H1` chỉ tạo test schema, không mount route `501` vì contract không định nghĩa mã này; khung module và router làm cùng US1.*
- [x] T005 [P] Thêm placeholder `ANCHOR_SIGNING_SECRET`, `ANCHOR_SIGNING_SECRET_PREVIOUS`, `ATTEMPT_AUTOCLOSE_INTERVAL_MS`, `FEATURE_AI_SUGGEST` vào `backend/.env.example` (không giá trị thật) và cập nhật mục trạng thái trong `backend/README.md`

**Checkpoint `H1`**: PR merge vào `main`; báo Vũ, Khánh, Quân pull schema mới.

---

## Phase 2: Foundational — Clock, Anchor, Ports (`T-027`) — Blocking cho US1–US4

- [x] T006 [P] Viết `backend/src/modules/attempt/attempt.clock.ts`: `ServerClock` (`SELECT clock_timestamp()`) và `FixedClock` cho test; mọi service nhận clock qua tham số/DI
- [x] T007 [P] Viết unit test `backend/src/modules/attempt/__tests__/anchor.test.ts` (token hợp lệ, sửa payload, sai chữ ký, sai Attempt/user/org, `endsAt` lệch, `iat` tương lai; xoay khóa: token ký bằng khóa cũ vẫn hợp lệ khi có `ANCHOR_SIGNING_SECRET_PREVIOUS`, bị từ chối khi không còn khóa cũ) — viết trước T008
- [x] T008 Cài `backend/src/modules/attempt/anchor.ts` (HMAC-SHA256, `timingSafeEqual`, định dạng `v1.<payload>.<sig>`); ký bằng `ANCHOR_SIGNING_SECRET`, kiểm thêm `ANCHOR_SIGNING_SECRET_PREVIOUS` nếu có (spec `D-A2`); server từ chối khởi động production khi thiếu khóa hoặc khóa < 32 byte
- [x] T009 [P] Thêm `sessionExpiresAt` vào `AuthUser` trong `backend/src/middleware/authenticate.ts` và `backend/src/modules/auth/auth.types.ts` (phục vụ `REAUTH_REQUIRED`); test auth hiện có vẫn xanh
- [x] T010 [P] Viết port đề an toàn `backend/src/modules/exam/exam.student-view.ts`: `getSafeExam` (whitelist theo `SafeReadingExam`/`SafeWritingExam`, không JOIN `question_keys`) và `listQuestionMeta` (id, type, option IDs, `essayQuestionId`) cho validate
- [x] T011 Định nghĩa port tiêu thụ trong `backend/src/modules/attempt/attempt.ports.ts`: `AttemptAccessPort` (enrollment + trạng thái lớp/Assignment + mốc thời gian, qua module sở hữu), `ReadingGraderPort` (`H2`) kèm `fakeReadingGrader` cho test

---

## Phase 3: User Story 1 — Start/Resume & Status (`API-28`, `API-31`) (Priority: P1) 🎯 Handoff `H4`

**Goal**: Một Attempt duy nhất, giờ kết thúc theo DB, resume giữ nguyên thời gian.
**Independent Test**: `201` rồi `200` cùng ID/giờ; resume 20:20 còn ~40 phút; `REAUTH_REQUIRED`; ngoài cổng `409`.

- [x] T012 [P] [US1] Viết integration test `backend/src/modules/attempt/__tests__/attempt.start.test.ts`: tạo lần đầu, resume (`T-API-06`), N request song song chỉ 1 dòng, đúng tại `due_at` còn 0 giây + `anchorToken = null`, `ASSIGNMENT_NOT_OPEN`, `ATTEMPT_EXPIRED`/`ATTEMPT_CLOSED`, `REAUTH_REQUIRED` chỉ khi tạo mới, `CLASS_ARCHIVED`, học sinh không ghi danh, retry cùng `operationKey` trả snapshot mới / khác payload `409`
- [x] T013 [US1] Cài `startOrResume` trong `backend/src/modules/attempt/attempt.service.ts`: kiểm quyền qua `AttemptAccessPort`, `runIdempotent` (`API-28`), `INSERT … ON CONFLICT (assignment_id, student_id) DO NOTHING`, `ends_at = least(started_at + duration, due_at)`, dùng lại `isAssignmentStartOpen` của F04
- [x] T014 [US1] Cài `getAttemptStatus` (`API-31`): `serverNow` mới, `canEdit = now < endsAt`, anchor chỉ khi `canEdit`, `answers` chỉ khi `in_progress`, đã đóng trả kết quả tổng hợp, `answers = []`
- [x] T015 [US1] Cài `attempt.mapper.ts` (DTO `AttemptSessionDto`, `AttemptStatusView`, `AnswerSnapshot`; chuyển `response` jsonb ↔ `value`/`essay`; loại `is_correct`, `score`) và controller/routes `API-28`, `API-31` với `originCheck`, `requireRole("student")`, `Cache-Control: no-store`
- [ ] T016 [US1] Deploy staging, kiểm `API-28`/`API-31` qua `/api/*` rewrite, bàn giao `H4` cho Vũ (ghi chú tích hợp trong `plan.md`)

**Checkpoint**: Stream B bắt đầu nối `HttpSyncTransport` với API thật.

---

## Phase 4: User Story 2 — Background Sync LWW (`API-29`) (Priority: P1) (`T-029`)

**Goal**: Ghi đúng bản cập nhật sau cùng cho từng câu, theo giờ server.
**Independent Test**: Đảo thứ tự, trùng lặp, hai `clientId` → outcome và dòng cuối đúng (`T-API-08`).

- [x] T017 [P] [US2] Viết unit test `backend/src/modules/attempt/__tests__/attempt.sync.test.ts` cho phân loại `APPLIED`/`DUPLICATE`/`SUPERSEDED`/`TIMESTAMP_CONFLICT`, cutoff `clientTs = endsAt`, `FUTURE_TIMESTAMP`, `INVALID_ANSWER` (sai dạng, option không tồn tại, câu không thuộc đề), `SEQUENCE_CONFLICT` trong batch, `value = null` xóa đáp án, cờ Xem lại được lưu
- [x] T018 [US2] Cài `applyChanges` trong `backend/src/modules/attempt/attempt.sync.ts`: khóa Attempt `FOR UPDATE`, giờ DB sau khóa, kiểm anchor → `clientTs` → cutoff → câu/dạng, upsert `$executeRaw` có `WHERE excluded.client_ts > attempt_answers.client_ts`, cập nhật `last_synced_at`, outcome giữ thứ tự input
- [x] T019 [US2] Cài `syncAnswers` (`API-29`): `409 ATTEMPT_CLOSED` / `GRACE_EXPIRED` (giờ nhận `> closeAt`), `runIdempotent` lưu outcome và replay với `canonical` + anchor mới, ACK sau commit, giới hạn batch `413`/`422`. *Ghi chú 13/12: theo contract `SyncInput` không có `minItems`/`maxItems` nên batch rỗng hợp lệ (chỉ lấy anchor mới), `413` chỉ qua giới hạn body 4 MiB; client tự giới hạn 100 change (ADR `D6`).*
- [x] T020 [US2] Viết integration test `API-29` trên DB thật trong `backend/src/modules/attempt/__tests__/attempt.sync.integration.test.ts`: hai thiết bị, gói cũ đến sau bị `SUPERSEDED`, retry cùng key, chéo học sinh `404`, Origin sai `403`

---

## Phase 5: User Story 3 — Submit & Grace (`API-30`) (Priority: P1) (`T-027`)

**Goal**: Hoàn tất đúng một lần, chỉ tính thay đổi trước `endsAt`, nhận gói trễ ≤ 30 giây.
**Independent Test**: `TC-015` với đồng hồ giả lập.

- [x] T021 [P] [US3] Viết integration test `backend/src/modules/attempt/__tests__/attempt.time.test.ts` với tiêu đề `[FR-TAKE-01][TC-015]`: `ends_at = min(start + duration, deadline)` (ví dụ 21:30 + 60 phút, deadline 22:00); Attempt kết thúc 10:40, chỉnh giờ máy lùi 30 phút và nộp 10:41 → change sau 10:40 bị từ chối; gói 10:40:20 nhận change 10:39:50, từ chối change 10:40:10; gói 10:40:31 `409 GRACE_EXPIRED`
- [x] T022 [US3] Cài `finalizeAttempt` trong `backend/src/modules/attempt/attempt.finalize.ts`: chuẩn hóa `CRLF → LF` + `word_count`, `status = submitted`, `submitted_at`, `submit_source`; Reading gọi `ReadingGraderPort.gradeAttempt(tx, attemptId)`, Writing `result_status = pending`
- [x] T023 [US3] Cài `submitAttempt` (`API-30`): `runIdempotent` replay nguyên văn, khóa `FOR UPDATE`, `AUTO` trước `endsAt` → `422`, trong ân hạn → `client_timeout`, áp `changes` qua `applyChanges`, đã nộp → `409 ATTEMPT_CLOSED`, response `SubmitResult` chỉ có kết quả tổng hợp
- [x] T024 [US3] Khi Stream C merge `H2`: thay `fakeReadingGrader` bằng port thật trong `createApp`, thêm test Reading nộp bài có `raw_score`/`band` thật

---

## Phase 6: User Story 4 — Auto-Close Job (Priority: P1) (`T-027`, handoff `H5`)

**Goal**: Bài quá hạn tự đóng bằng bản lưu cuối, kể cả sau downtime.
**Independent Test**: `TC-023` với đồng hồ giả lập.

- [x] T025 [P] [US4] Viết integration test `backend/src/modules/attempt/__tests__/attempt.autoclose.test.ts` với tiêu đề `[FR-TAKE-09][TC-023]`: đồng bộ cuối 10:35, đóng trình duyệt 10:36; chạy job lúc 10:40:29 vẫn mở, ngay sau 10:40:30 đóng bằng bản 10:35 với `submit_source = server_close`; race `API-30` ↔ job chỉ finalize một lần; hai lượt job song song không đóng trùng
- [x] T026 [US4] Cài `backend/src/modules/attempt/autoclose.job.ts`: `runAutoCloseOnce(clock)` (`FOR UPDATE SKIP LOCKED`, `ends_at + 30s < now`, lô 50, lặp tới hết) và `startAutoCloseJob()` (chạy ngay lúc startup + `setInterval`, chống chồng lượt); gọi từ `backend/src/server.ts`, không gọi trong `createApp`
- [x] T027 [US4] Cung cấp adapter thật cho `AssignmentAttemptPort` và `ClassroomPorts.hasOpenAttempt` trong `backend/src/modules/attempt/attempt.ports.ts`, thay `emptyAttemptPort` trong `backend/src/app.ts`; chạy lại test F04 (`TC-012`, `TC-014`) và classroom để chắc không vỡ

**Checkpoint `H5` (phần Stream A)**: `API-29`, `API-30`, job chạy trên staging; báo Stream B/C/D.

---

## Phase 7: User Story 5 — AI Suggestion Backend (Priority: P3, SHOULD — `T-039`)

**Điều kiện bắt đầu**: PO kéo SHOULD, Phase 1–6 xong, Stream C có `T-033`. Mặc định `FEATURE_AI_SUGGEST=false`.

- [x] T028 [US5] Thêm model `AiJob` + migration `<ts>_ai_jobs` theo DB Design §9 (index `(status, queued_at)`, `(target_type, target_id)`) và FK `grades.ai_job_id`
- [x] T029 [P] [US5] Viết integration test `backend/src/modules/grading/ai/__tests__/ai.test.ts` với tiêu đề `[FR-GRD-07][TC-036]` dùng `MockAiProvider`: `202` ≤ 300 ms, reuse `200`, `409 AI_JOB_IN_PROGRESS`, chậm quá 90 giây → `FAILED AI_TIMEOUT`, sai định dạng thử lại tối đa 2 lần rồi `FAILED`, không ghi `band`/`status`/`result_status`, cờ tắt → `404 FEATURE_DISABLED`
- [x] T030 [US5] Cài `ai.provider.ts`, `ai.validate.ts`, `ai.service.ts`, `ai.routes.ts` (`API-37`, `API-38`) trong `backend/src/modules/grading/ai/`, phối hợp Khánh để không đụng file của Stream C
- [x] T031 [US5] Cài `ai.worker.ts` (claim `FOR UPDATE SKIP LOCKED`, timeout tổng 90 s, ≤ 2 retry, ghi token/chi phí), khởi động từ `server.ts` chỉ khi cờ bật; API key chỉ trên Railway

---

## Phase 8: Polish & Cross-Cutting

- [ ] T032 [P] Viết `backend/src/modules/attempt/__tests__/attempt.security.test.ts`: quét đệ quy mọi response `API-28..31` không có khóa `answer`/`key`/`isCorrect`/`score`/`explanation`/`accepted`; Teacher gọi API Student `403`; Student khác `404` (`NFR-SEC-02`, `FR-AUTH-03`)
- [x] T033 Cập nhật `docs/planning/traceability.json` (`TC-015`, `TC-023`; *opt* `TC-036`: `status: "implemented"`, `tests: [...]` đường dẫn thật) và chạy `node scripts/check-traceability.mjs`
- [x] T034 Chạy `npm --prefix backend run lint`, `npm --prefix backend run build`, `npm --prefix backend run test:coverage`; độ phủ dòng module `attempt` ≥ 60%; ghi kết quả kiểm tra vào cuối file này như các spec Sprint 1
- [x] T035 Ghi chú tích hợp backend `T-027`/`T-029` (quyết định thực tế, sai khác so với plan) vào `plan.md`; cập nhật `backend/README.md` mục trạng thái API-28..31
- [ ] T036 Đề nghị PO cập nhật owner `TC-015`, `TC-023`, `TC-036` trong `docs/planning/testing-and-quality.md` theo sprint-2-planning §2.2 (hiện ghi Vũ)
- [x] T037 Ghi quy trình xoay khóa anchor (spec `D-A2`) vào `backend/README.md` để người vận hành Railway làm theo
- [ ] T038 Xin Tech Lead + ERD owner xác nhận quyết định `D-A1` (không thêm bảng journal trong Sprint 2) trên PR spec; ghi kết quả vào `spec.md`

---

## Dependencies & Execution Order

- **Phase 1 (`H1`)** chặn mọi phase khác và chặn Stream B/C/D → làm và merge đầu tiên, PR riêng nhỏ.
- **Phase 2** chặn US1–US4. T007 trước T008. T006, T009, T010 song song.
- **US1 (Phase 3)** trước US2 (cần Attempt để sync) → bàn giao `H4` sớm.
- **US2 (Phase 4)** trước US3 (`API-30` dùng lại `applyChanges`).
- **US3 (Phase 5)** trước US4 (job dùng lại `finalizeAttempt`). T024 chờ `H2` của Stream C, không chặn Writing.
- **US5 (Phase 7)** hoàn toàn tùy chọn, không phải phụ thuộc của bất kỳ task MUST nào.
- **Phase 8** sau khi các story cần thiết xong; T032 có thể viết song song từ Phase 3.

### Parallel Opportunities

- T004 ‖ T005 sau T001–T002.
- T006 ‖ T007 ‖ T009 ‖ T010.
- Test viết trước cài đặt: T012 trước T013–T015; T017 trước T018; T021 trước T022–T023; T025 trước T026; T029 trước T030–T031.

### Đề xuất chia PR

1. `feat/T-027-attempt-schema` — Phase 1 (`H1`).
2. `feat/T-027-attempt-start` — Phase 2 + US1 (`H4`).
3. `feat/T-029-attempt-sync` — US2.
4. `feat/T-027-submit-autoclose` — US3 + US4 + adapter F04 (`H5`), kèm traceability `TC-015`, `TC-023`.
5. *(opt)* `feat/T-039-ai-suggest-backend` — US5, kèm `TC-036`.
