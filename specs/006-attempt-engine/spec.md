# Feature Specification: Attempt Engine, Server Timer & Answer Sync (F05 — Sprint 2, Stream A)

**Feature Branch**: `006-attempt-engine`
**Created**: 2026-12-09
**Status**: Draft for PO review (Sprint 2)
**Sprint Tasks**: `T-027` (Attempt, đồng hồ server, ân hạn, tự đóng — Quang), `T-029` (đồng bộ phía server & khôi phục — Quang); *SHOULD*: `T-039` (AI gợi ý chấm Writing, backend — Quang)
**Sources**: [`sprint-2-planning.md`](../../docs/planning/sprint-2-planning.md) (Stream A, §3 `H1`/`H4`/`H5`, §4), `docs/requirements/functional-requirements.md` (`FR-TAKE-01`, `04`, `06..10`, `FR-ASG-02`, `FR-GRD-07`), `docs/requirements/non-functional-requirements.md` (`NFR-TIME-01..02`, `NFR-REL-01..03`, `NFR-SEC-01..02`, `NFR-PERF-01..02`, `NFR-SEC-04`), `docs/requirements/business-rules.md` (`BR-TAKE-02..07`, `BR-ASG-03..05`, `BR-AUTH-05`, `BR-AUTH-08`, `BR-GRD-06`), `docs/requirements/use-case-specification.md` (`UC-06`, `UC-07`), API contract v1.1.1 (`API-28..31`, §7.2; *opt* `API-37`, `38`), `docs/architecture/database-design.md` (§7, §9), ADR [`spike-autosave-adr.md`](../005-exam-room-ui/spike-autosave-adr.md) (`D4`, `D6`, `D7`)

## Phạm vi

Stream A xây **phía server** của phòng thi: tạo/tiếp tục Attempt, đồng hồ do server quyết định, nhận đồng bộ câu trả lời theo luật "bản cập nhật sau cùng thắng" (LWW), nộp bài, ân hạn 30 giây và job tự đóng bài. Stream A cũng sở hữu migration chung (`H1`) cho `attempts`, `attempt_answers`, `grades`, `grade_items`.

**Ngoài phạm vi** (thuộc stream khác): IndexedDB, hàng đợi đồng bộ, banner offline và giao diện phòng thi (Stream B — `specs/007-exam-room-live`); hàm chấm Reading, làm tròn band Writing, API-32..36 (Stream C — `specs/008-grading-results`); seed demo và E2E (Stream D — `specs/009-student-home-demo-e2e`).

## User Scenarios & Testing *(mandatory)*

### User Story 1 (US-ASG-02, US-TAKE-01, US-TAKE-06) - Student Starts or Resumes One Attempt with a Server-Authoritative Timer (Priority: P1)

Là một Student, khi bấm Bắt đầu tôi muốn hệ thống tạo đúng **một** lượt làm bài với thời điểm kết thúc do server tính; khi tải lại trang hoặc mở máy khác trong lúc còn hạn, tôi vào lại đúng lượt đó với toàn bộ câu trả lời đã đồng bộ và thời gian còn lại không bị đặt lại.

**Why this priority**: Không có Attempt thì Stream B, C, D không chạy được (handoff `H4`). Đây cũng là chỗ chặn gian lận thời gian (`BR-TAKE-02`).

**Independent Test**: Gọi `API-28` hai lần cho cùng Assignment → lần đầu `201`, lần sau `200` cùng `attemptId`/`startedAt`/`endsAt`; gọi `API-31` thấy `serverNow` mới và câu trả lời đã lưu. Ví dụ chuẩn trong contract §7.2: bắt đầu 20:00, thời lượng 60 phút, deadline 22:00; tải lại lúc 20:20 → cùng 5 câu trả lời, `endsAt = 21:00`, còn ~40 phút (`T-API-06`).

**Acceptance Scenarios**:

1. **[AC1-US-TAKE-01]** **Given** Student đang ghi danh (`removed_at IS NULL`) vào lớp đang hoạt động, Assignment `active` và giờ DB trong `[opens_at, due_at]`, **When** gọi `API-28` lần đầu, **Then** server tạo `attempts` với `started_at = giờ DB`, `ends_at = least(started_at + duration, due_at)` (`BR-ASG-05`, `FR-TAKE-01`), trả `201` kèm `closeAt = endsAt + 30s`, `serverNow`, `anchorToken` đã ký và đề **an toàn** (không có đáp án, `BR-TAKE-07`).
2. **[AC2-US-TAKE-06]** **Given** đã có Attempt `in_progress` và giờ DB `< endsAt`, **When** gọi lại `API-28` (bấm 2 lần, mở 2 tab, máy khác, hoặc retry cùng `operationKey`), **Then** trả `200 resumed=true` với cùng `attemptId`, `startedAt`, `endsAt`, toàn bộ câu trả lời đã commit và cờ Xem lại, `serverNow` và `anchorToken` mới; không tạo Attempt thứ hai (`BR-ASG-03`, `FR-TAKE-07`, `BR-TAKE-04`).
3. **[AC1-US-ASG-02]** **Given** giờ DB ngoài `[opens_at, due_at]` và chưa có Attempt, **When** gọi `API-28`, **Then** trả `409 ASSIGNMENT_NOT_OPEN` (`FR-ASG-02`, `BR-ASG-04`). Đúng tại `due_at` vẫn tạo được Attempt nhưng còn 0 giây, `anchorToken = null`, không sửa được.
4. **[AC4-US-TAKE-01]** **Given** Attempt đã hết giờ hoặc đã đóng, **When** gọi `API-28`, **Then** trả `409 ATTEMPT_EXPIRED` / `ATTEMPT_CLOSED`; client đọc kết quả qua `API-31`.
5. **[AC5-US-TAKE-01]** **Given** tạo Attempt **mới** mà phiên đăng nhập còn ít hơn `durationMinutes + 30s`, **When** gọi `API-28`, **Then** trả `401 REAUTH_REQUIRED` và không tạo Attempt (`BR-AUTH-05`, `NFR-SEC-01`). Quy tắc này không áp dụng khi tiếp tục Attempt đang mở.
6. **[AC1-US-TAKE-06]** **Given** Student gọi `API-31` cho Attempt của mình, **When** Attempt còn `in_progress` (kể cả trong ân hạn), **Then** trả câu trả lời canonical, `canEdit = serverNow < endsAt`, `anchorToken` chỉ khi còn sửa được; **When** Attempt đã đóng, **Then** trả trạng thái và kết quả tổng hợp, `answers = []`, không lộ bản chấm nháp Writing.

**History (US1):**
- v1 (2026-12-09, Quang): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### User Story 2 (US-TAKE-01, US-TAKE-05, US-TAKE-06, US-TAKE-08) - Server Accepts Background Sync with Per-Question Last-Writer-Wins (Priority: P1)

Là một Student đang làm bài (kể cả khi mạng chập chờn hoặc làm trên 2 máy), tôi muốn mọi thay đổi gửi lên server được ghi đúng bản cập nhật sau cùng cho từng câu, gói đến muộn không ghi đè bản mới hơn, và thời điểm cập nhật được tính theo giờ server chứ không theo giờ máy.

**Why this priority**: Là nửa server của `NFR-REL-01..03`; Stream B (`T-028`) thay `MockSyncTransport` bằng API này.

**Independent Test**: Gửi các batch `API-29` với `elapsedMs` khác nhau, đảo thứ tự, trùng lặp và từ 2 `clientId` → kiểm tra `outcomes` (`APPLIED`/`DUPLICATE`/`SUPERSEDED`/`REJECTED`) và dòng `attempt_answers` cuối cùng (`T-API-08`).

**Acceptance Scenarios**:

1. **[AC2-US-TAKE-01]** **Given** change hợp lệ với `anchorToken` đúng chữ ký, đúng Attempt và `elapsedMs >= 0`, **When** server nhận, **Then** server tự tính `clientTs = giờ phát anchor + elapsedMs`; client không gửi giờ máy (`BR-TAKE-02`, `NFR-TIME-01`).
2. **[AC3-US-TAKE-06]** **Given** dòng đã lưu có `client_ts` nhỏ hơn, **When** change mới tới, **Then** ghi đè bằng upsert có điều kiện `WHERE excluded.client_ts > attempt_answers.client_ts` và trả `APPLIED`. **Given** `client_ts` mới nhỏ hơn, **Then** `SUPERSEDED`, giữ dòng cũ. **Given** bằng nhau và cùng nội dung, **Then** `DUPLICATE`. **Given** bằng nhau nhưng khác nội dung, **Then** `SUPERSEDED` + `TIMESTAMP_CONFLICT` (contract §7.2, `NFR-REL-03`).
3. **[AC3-US-TAKE-05]** **Given** change có `clientTs >= endsAt`, **When** server nhận, **Then** `REJECTED CHANGE_AFTER_CUTOFF`; **Given** `clientTs` lớn hơn giờ DB lúc nhận, **Then** `REJECTED FUTURE_TIMESTAMP`; anchor sai chữ ký/khác Attempt → `INVALID_ANCHOR`; sai câu/dạng/giá trị → `INVALID_ANSWER`. Mỗi change bị từ chối riêng, các change hợp lệ cùng batch vẫn được ghi.
4. **[AC3-US-TAKE-08]** **Given** giờ DB lúc nhận `> closeAt` (`endsAt + 30s`), **When** gọi `API-29`, **Then** từ chối cả batch `409 GRACE_EXPIRED`; Attempt đã đóng → `409 ATTEMPT_CLOSED` (`NFR-TIME-02`).
5. **[AC4-US-TAKE-05]** **Given** mọi outcome, **When** trả ACK, **Then** ACK chỉ gửi sau khi transaction commit, giữ đúng thứ tự input, `canonical` là dòng cuối đã commit của câu đó, kèm `serverNow` và `anchorToken` mới khi còn sửa được; ACK **không** chứa đáp án hay `isCorrect` (`NFR-SEC-02`).
6. **[AC5-US-TAKE-05]** **Given** retry cùng `operationKey` và cùng payload, **When** gọi lại, **Then** không ghi lại, trả lại outcome đã ghi với `canonical` mới nhất; cùng key khác payload → `409 IDEMPOTENCY_CONFLICT`.

**History (US2):**
- v1 (2026-12-09, Quang): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### User Story 3 (US-TAKE-07, US-TAKE-08) - Submit with 30-Second Grace and Atomic Finalization (Priority: P1)

Là một Student, tôi muốn bấm Nộp bài (hoặc để máy tự nộp khi hết giờ) và được ghi nhận đúng một lần, kể cả khi gói nộp đến trễ vài giây do mạng; chỉ những thay đổi trước thời điểm kết thúc được tính.

**Why this priority**: Chốt kết quả bài làm, là đầu vào của chấm Reading (`H2`) và chấm Writing (Stream C).

**Independent Test**: Đồng hồ giả lập theo `NFR-TIME-01`/`NFR-TIME-02`: Attempt kết thúc 10:40; chỉnh giờ máy lùi 30 phút và nộp lúc 10:41 → thay đổi sau 10:40 bị từ chối (`TC-015`). Gói đến 10:40:20 thì change 10:39:50 được tính, change 10:40:10 bị từ chối; gói đến 10:40:31 bị từ chối toàn bộ.

**Acceptance Scenarios**:

1. **[AC2-US-TAKE-07]** **Given** Attempt `in_progress`, **When** gọi `API-30` với `submissionType = MANUAL` trước `endsAt`, **Then** server khóa dòng Attempt (`SELECT … FOR UPDATE`), áp các change cuối bằng cùng luật LWW/cutoff của US2, đặt `status = submitted`, `submit_source = manual`, `submitted_at = giờ DB` trong **một transaction**; Reading gọi hàm chấm của Stream C (`H2`) trong cùng transaction, Writing để `result_status = pending` (`FR-TAKE-08`, `FR-GRD-01`).
2. **[AC2-US-TAKE-08]** **Given** `submissionType = AUTO` khi giờ DB `< endsAt`, **When** gọi `API-30`, **Then** `422 VALIDATION_ERROR`. **Given** giờ DB trong `[endsAt, closeAt]`, **Then** chấp nhận (MANUAL hoặc AUTO), `submit_source = client_timeout`, chỉ ghi các change có `clientTs < endsAt` (`BR-TAKE-06`). **Given** giờ DB `> closeAt`, **Then** `409 GRACE_EXPIRED`.
3. **[AC3-US-TAKE-07]** **Given** Attempt đã được nộp, **When** gọi lại `API-30` cùng `operationKey`, **Then** trả đúng kết quả đã commit (idempotent); khác key → `409 ATTEMPT_CLOSED`.
4. **[AC4-US-TAKE-07]** **Given** bài Writing chưa đủ số từ tối thiểu hoặc Reading còn câu trống, **When** nộp, **Then** server vẫn nhận (cảnh báo là việc của UI, `BR-TAKE-05`); bài luận được chuẩn hóa xuống dòng `CRLF → LF` và server tính lại `word_count`.

**History (US3):**
- v1 (2026-12-09, Quang): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### User Story 4 (US-TAKE-08) - Background Job Auto-Closes Expired Attempts (Priority: P1)

Là một Student mất mạng hoặc đã đóng trình duyệt khi hết giờ, tôi muốn hệ thống tự đóng bài của tôi bằng bản đã đồng bộ cuối cùng có trước thời điểm kết thúc, để bài vẫn được chấm.

**Why this priority**: `FR-TAKE-09` là MUST và là điều kiện Done của Sprint 2 (`NFR-TIME-02`).

**Independent Test**: Đồng hồ giả lập: bản đồng bộ cuối lúc 10:35, đóng trình duyệt 10:36, `endsAt = 10:40` → chạy job lúc 10:40:29 thì Attempt vẫn mở; chạy ngay sau mốc 10:40:30 (`closeAt`) thì Attempt được đóng bằng bản 10:35, `submit_source = server_close` (`TC-023`). Đúng tại `closeAt` server vẫn nhận gói đến (receipt inclusive), nên job dùng điều kiện nghiêm ngặt `ends_at + 30s < giờ DB`.

**Acceptance Scenarios**:

1. **[AC1-US-TAKE-08]** **Given** Attempt `in_progress` có `ends_at + 30s < giờ DB`, **When** job chạy (mỗi 15–30 giây và **một lượt ngay khi server khởi động** để đóng các bài quá hạn trong lúc downtime, `SEQ-14`), **Then** job khóa dòng bằng `FOR UPDATE SKIP LOCKED`, đóng với `submit_source = server_close` và gọi cùng hàm hoàn tất với `API-30` (Reading chấm ngay, Writing chờ chấm).
2. **[AC4-US-TAKE-08]** **Given** Student và job cùng nộp một Attempt, **When** hai transaction chạy đồng thời, **Then** chỉ một lần hoàn tất thắng; lần còn lại kiểm tra lại trạng thái sau khi lấy khóa và không chấm lần hai.
3. **[AC5-US-TAKE-08]** **Given** chạy nhiều instance backend, **When** các job cùng quét, **Then** `SKIP LOCKED` bảo đảm không đóng trùng.

**History (US4):**
- v1 (2026-12-09, Quang): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### User Story 5 (US-GRD-05) - Teacher Requests a Background AI Writing Suggestion (Priority: P3, SHOULD — `T-039`)

Là một Teacher, tôi muốn bấm "Gợi ý AI" cho bài Writing đã nộp và nhận gợi ý band từng tiêu chí chạy nền, không chặn việc chấm tay; AI không bao giờ tự ghi điểm chính thức.

**Why this priority**: SHOULD, đặt sau cờ `FEATURE_AI_SUGGEST` (mặc định `false`). Chỉ bắt đầu khi US1–US4 xong, `T-033` của Stream C sẵn sàng và PO kéo SHOULD.

**Independent Test**: Với dịch vụ AI giả lập: `API-37` trả `202` trong `≤ 300 ms`; giả lập phản hồi chậm quá 90 giây → `FAILED AI_TIMEOUT`; giả lập kết quả sai định dạng → thử lại tối đa 2 lần rồi `FAILED` (`TC-036`).

**Acceptance Scenarios**:

1. **[AC1-US-GRD-05]** **Given** cờ bật, Teacher sở hữu lớp và bài Writing đã nộp, **When** gọi `API-37`, **Then** chỉ `INSERT ai_jobs (queued)` và trả `202 PENDING` trong `≤ 300 ms`; cùng `input_hash` + `prompt_version` đã thành công → `200 SUCCEEDED` (tái sử dụng, không gọi LLM lại); job khác input đang chạy → `409 AI_JOB_IN_PROGRESS` (`NFR-PERF-02`, `BR-GRD-06`).
2. **[AC2-US-GRD-05]** **Given** worker xử lý job, **When** kết quả sai định dạng hoặc band ngoài `0–9` bước `0,5`, **Then** thử lại tối đa 2 lần (tổng 3 lần gọi); quá 90 giây tính từ `queued_at` → `timeout` (`NFR-SEC-04`).
3. **[AC3-US-GRD-05]** **Given** bất kỳ kết quả AI nào, **When** lưu, **Then** chỉ ghi `ai_jobs.result` (và `ai_band`/`ai_comment` nếu Stream C cung cấp port), **không bao giờ** ghi `grade_items.band`, `grades.status`, `attempts.band` hay `result_status` (`BR-AUTH-08`).
4. **[AC4-US-GRD-05]** **Given** cờ tắt, **When** gọi `API-37`/`API-38`, **Then** `404 FEATURE_DISABLED`; mọi luồng MUST vẫn chạy bình thường.

**History (US5):**
- v1 (2026-12-09, Quang): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### Edge Cases

- **Đúng mốc biên**: `clientTs = endsAt` bị từ chối (cutoff nghiêm ngặt); giờ nhận `= closeAt` vẫn được nhận, `> closeAt` bị từ chối; job chỉ đóng khi `ends_at + 30s < giờ DB` (contract §7.2, ASM-09).
- **Đổi giờ máy**: client không gửi giờ máy; mọi so sánh dùng giờ DB và `clientTs` suy từ anchor (`NFR-TIME-01`).
- **Anchor cũ**: change đang chờ vẫn dùng anchor gốc + `elapsedMs` gốc và hợp lệ tới `closeAt`, kể cả sau khi đăng nhập lại. Anchor không phải phiên: mỗi request vẫn cần cookie hợp lệ và quyền sở hữu.
- **Học sinh bị xóa khỏi lớp / lớp lưu trữ** khi đang thi: `API-28` từ chối tạo mới (`403`/`409 CLASS_ARCHIVED`); Attempt đang mở vẫn được job đóng.
- **Học sinh khác / Teacher** gọi `API-28..31` cho Attempt không phải của mình: `404 NOT_FOUND` (không lộ sự tồn tại), sai vai trò `403`.
- **Header `Origin`** thiếu/sai trên `API-28/29/30/37` → `403 CSRF_REJECTED`.
- **Batch tái dùng `(clientId, clientSeq)`** với payload khác trong cùng request → `REJECTED SEQUENCE_CONFLICT`. Tái dùng giữa các request không bị phát hiện (không có bảng journal, xem Decisions); luật LWW theo `client_ts` vẫn quyết định dòng cuối nên dữ liệu không sai.
- **Payload quá lớn** → `413 PAYLOAD_TOO_LARGE` (giới hạn số change mỗi batch theo contract; ADR `D6` gửi tối đa 100 change).
- **Đề dùng lại cho nhiều Assignment có deadline chồng nhau**: có rủi ro lộ đáp án qua Assignment hết hạn sớm hơn (contract §9 blocker 5) — Stream A không giải quyết, giữ quy tắc theo từng Assignment.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-TAKE-01**: Bấm Bắt đầu tạo một Attempt, ghi `started_at` và `ends_at = min(started_at + thời lượng, deadline)` theo giờ DB (`API-28`, `BR-ASG-05`).
- **FR-TAKE-04** *(phần server)*: Trả `endsAt`, `serverNow`, `closeAt` để client đếm ngược theo giờ server (`API-28`, `API-31`).
- **FR-TAKE-06** *(phần server)*: Nhận đồng bộ câu trả lời nền (`API-29`), ACK sau commit.
- **FR-TAKE-07** *(phần server)*: Tải lại/đổi máy trong lúc còn hạn vào lại đúng Attempt, trả câu trả lời canonical và thời gian còn lại theo giờ server (`API-28`, `API-31`, `BR-TAKE-04`).
- **FR-TAKE-08** *(phần server)*: Nộp bài chủ động qua `API-30` (hộp thoại xác nhận là phần UI).
- **FR-TAKE-09**: Hết giờ tự nộp; thiết bị mất kết nối/đã đóng thì job tự đóng sau 30 giây ân hạn bằng bản lưu cuối trước `ends_at` (`API-30`, worker).
- **FR-TAKE-10** *(phần server)*: Lưu và khôi phục cờ "Xem lại" (`attempt_answers.flagged`).
- **FR-ASG-02** *(phần server)*: Ngoài `[opens_at, due_at]` không tạo được Attempt (`API-28`).
- **FR-GRD-07** *(SHOULD, backend)*: Gợi ý AI chạy nền qua `API-37`/`API-38` và worker `ai_jobs`.
- **NFR-TIME-01**: Giờ DB là nguồn giờ duy nhất; `clientTs = anchor + elapsedMs`; không tin giờ máy hay `remainingTime` từ client.
- **NFR-TIME-02**: Nhận gói trễ tối đa 30 giây sau `ends_at`, chỉ tính thay đổi `clientTs < ends_at`; sau `ends_at + 30s` từ chối và tự đóng.
- **NFR-REL-01..03** *(phần server)*: Đồng bộ ≤ 10 giây khả thi (p95 `API-29` < 500 ms, `NFR-PERF-01`); LWW từng câu; khôi phục đúng.
- **NFR-SEC-01**: `401 REAUTH_REQUIRED` khi tạo Attempt mới mà phiên còn < thời lượng + 30 giây.
- **NFR-SEC-02**: `API-28`, `API-29`, `API-30`, `API-31` không bao giờ trả đáp án, `isCorrect`, `score` từng câu hay bản chấm nháp.
- **FR-AUTH-03**: Mọi endpoint kiểm tra phiên, vai trò Student/Teacher, quyền sở hữu Attempt hoặc lớp ở server.

### Key Entities

- **Attempt (`attempts`)** *(owner: AttemptManagement)*: `id`, `org_id`, `assignment_id`, `student_id`, `status` (`in_progress` | `submitted`), `submit_source` (`manual` | `client_timeout` | `server_close`), `started_at`, `ends_at`, `submitted_at`, `last_synced_at`, `raw_score`, `max_score`, `band`, `result_status` (`pending` | `graded`). `UNIQUE(assignment_id, student_id)`; index `(ends_at) WHERE status = 'in_progress'`; index `(student_id, submitted_at)`. `raw_score`/`max_score`/`band`/`result_status` do Stream C ghi qua port.
- **AttemptAnswer (`attempt_answers`)**: `PK(attempt_id, question_id)`, `response jsonb` (`{"choice": …}` / `{"text": …}` / `{"text": …, "word_count": …}`), `flagged`, `client_ts`, `client_seq`, `server_updated_at`, `is_correct`, `score` (hai cột cuối do Stream C ghi khi chấm, không bao giờ trả cho Student trước `deadline + 30s`).
- **Grade / GradeItem (`grades`, `grade_items`)**: Stream A chỉ tạo migration theo `H1` (cột và ràng buộc theo DB Design §8); logic thuộc Stream C.
- **AnchorToken** *(không lưu DB)*: token mờ do server ký HMAC, chứa `orgId`, `userId`, `attemptId`, giờ phát (giờ DB, ms) và `endsAt`.
- **IdempotencyKey (`idempotency_keys`)** *(đã có)*: lưu `operationKey` của `API-28/29/30/37`.
- **AiJob (`ai_jobs`)** *(SHOULD)*: theo DB Design §9; worker lấy job bằng `FOR UPDATE SKIP LOCKED`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `TC-015` (`FR-TAKE-01`, `NFR-TIME-01`) và `TC-023` (`FR-TAKE-09`, `NFR-TIME-02`) có test Vitest integration gắn tag, chạy trên DB thật và đạt `Pass`; *(SHOULD)* `TC-036` đạt khi `T-039` được kéo vào.
- **SC-002**: Gọi `API-28` song song N lần cho cùng Student/Assignment chỉ tạo đúng 1 dòng `attempts`; resume giữ nguyên `startedAt`/`endsAt` (lệch đồng hồ hiển thị ≤ 2 giây theo `BR-TAKE-04`).
- **SC-003**: 0 trường đáp án/`isCorrect`/`score`/`explanation` trong mọi response `API-28..31` (test quét response đệ quy).
- **SC-004**: 100% kịch bản biên của `NFR-TIME-02` (10:39:50 nhận, 10:40:10 từ chối, gói 10:40:31 từ chối, job đóng bằng bản 10:35) pass với đồng hồ giả lập.
- **SC-005**: Hoàn tất đồng thời giữa `API-30` và job chỉ tạo đúng 1 lần chấm (test race).
- **SC-006**: Độ phủ dòng module `attempt` ≥ 60% (`NFR-MNT-01`); `node scripts/check-traceability.mjs` xanh.
- **SC-007**: Handoff `H1` (migration + khung module) và `H4` (`API-28`, `API-31` trên staging) bàn giao đúng mốc §3 của sprint-2-planning; `H5` phần `API-29`, `API-30` + job.

## Decisions (đề xuất, chờ Tech Lead + ERD owner xác nhận trên PR)

### D-A1. Không thêm bảng journal `(clientId, clientSeq)` trong Sprint 2 (contract §9 blocker 1, ASM-24)

Bảng journal/receipt (một dòng cho mỗi change server đã nhận) phục vụ ba việc: phát hiện tái dùng `clientSeq` giữa các request, trả lại đúng ACK từng change khi client gom batch khác, và biên nhận bền vững khi xử lý bất đồng bộ. Sprint 2 **không** thêm bảng này vì:

- Nhận và ghi change nằm trong **một transaction đồng bộ** (không hàng đợi): server sập trước commit thì rollback, client không có ACK và tự gửi lại; journal ghi cùng transaction cũng bị rollback nên không giúp thêm.
- Dữ liệu vẫn đúng nhờ LWW theo `client_ts` do server tính: gửi lại change đã ghi → `DUPLICATE`, bản cũ → `SUPERSEDED`; client coi cả hai là đã ACK (ADR `D7`).
- Retry cùng batch đã được `idempotency_keys` xử lý; client cấp `clientSeq` trong transaction IndexedDB nên tái dùng chỉ xảy ra khi có bug (ADR `D3`).

**Bảo đảm của Sprint 2**: không mất hoặc ghi đè sai câu trả lời đã ACK; `SEQUENCE_CONFLICT` chỉ phát hiện trong cùng batch; không tuyên bố crash-safe tuyệt đối — change gửi sát `closeAt` đúng lúc server sập và gửi lại sau `closeAt` sẽ bị `GRACE_EXPIRED`.
**Phase 2 (nếu cần)**: bảng `attempt_change_receipts(attempt_id, client_id, client_seq, payload_hash, client_ts, outcome, received_at)`, `PK(attempt_id, client_id, client_seq)`, kèm chính sách dọn dẹp; phải qua ERD owner duyệt.

### D-A2. Khóa ký `anchorToken` và xoay khóa

- `ANCHOR_SIGNING_SECRET`: khóa hiện tại (≥ 32 byte ngẫu nhiên), luôn dùng để **ký**. Production không khởi động nếu thiếu hoặc quá ngắn.
- `ANCHOR_SIGNING_SECRET_PREVIOUS` *(tùy chọn)*: khóa cũ, chỉ dùng để **kiểm**. Server kiểm bằng khóa hiện tại trước, sai thì thử khóa cũ. Không đổi định dạng token hay contract.
- Chỉ cấu hình trên Railway / `.env` local; `.env.example` để placeholder; test dùng khóa cố định trong setup.
- **Xoay định kỳ**: (1) sinh khóa mới; (2) đặt `PREVIOUS = khóa cũ`, `SECRET = khóa mới`, redeploy; (3) chờ tới khi không còn Attempt `in_progress` bắt đầu trước lúc đổi khóa (anchor chỉ có hiệu lực tới `closeAt`); (4) xóa `PREVIOUS`, redeploy. Không học sinh nào bị ảnh hưởng.
- **Khẩn cấp khi lộ khóa**: đổi ngay, không giữ `PREVIOUS`. Client lấy anchor mới qua `API-31` khi kết nối lại; change đang chờ mang anchor cũ bị `REJECTED INVALID_ANCHOR` — chấp nhận được khi khóa đã lộ.

## Assumptions & Open Questions
- **Hàm chấm Reading (`H2`)** do Stream C cung cấp; tới khi có, test `API-30` Reading dùng port giả. Writing không phụ thuộc `H2`.
- **Owner test case**: `testing-and-quality.md` ghi Vũ là owner `TC-015`, `TC-023`, `TC-036`; sprint-2-planning §2.2 giao các TC này cho Stream A. Spec này theo sprint-2-planning: Quang viết test integration, Vũ (`T-035`) tổng hợp coverage/traceability. Cần cập nhật cột owner trong `testing-and-quality.md` sau khi PO duyệt.
- **`T-039`** chỉ làm khi PO kéo SHOULD; nhà cung cấp LLM chưa chọn, CI chỉ dùng mock (ngân sách < 10 USD).
- **Tải lại khi offline hoàn toàn** không mở được ứng dụng nếu chưa có Service Worker (ADR `T-023`) — giới hạn phía client, không thuộc Stream A.

## History

| Version | Date | Author | Summary |
| --- | --- | --- | --- |
| 1.0 | 2026-12-09 | Quang | Khởi tạo đặc tả `006-attempt-engine` cho Sprint 2 Stream A (`T-027`, `T-029`, `T-039`). |
| 1.1 | 2026-12-29 | Vũ | Bổ sung mã truy vết `AC-006-01..23` cho 23 kịch bản nghiệm thu và thêm mục History. |
| 1.2 | 2026-12-31 | Quang | Áp dụng `CR-13` / `D-20`: dùng mã AC của `user-stories.md` (`AC<n>-<US>`) thay mã riêng `AC-006-xx`; ghi mã US ở tiêu đề User Story. Bảng mã cũ – mới: `docs/planning/ac-code-mapping.md`. Hành vi không đổi. |
