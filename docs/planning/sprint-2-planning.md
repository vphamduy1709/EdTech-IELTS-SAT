# Sprint 2 Specification — Exam Room, Auto-Grading & Results

> **Sprint:** `S2` (`07/12/2026 – 13/12/2026`) · **Tracking Task:** `T-026` · **Source of Truth:** [`docs/README.md`](../README.md), [`specs/README.md`](../../specs/README.md)

## 1. Sprint Goal & Scope

Hoàn thiện luồng thi trực tuyến mô phỏng **IELTS on Computer** nối API thật (đồng hồ theo server, tự lưu cục bộ, chịu mất mạng và khôi phục khi tải lại trang), chấm điểm Reading tự động, chấm Writing Task 2 theo rubric 4 tiêu chí và trang chủ học sinh.

- **Core Scope (`MUST`):**
  - **Attempt & Timer Engine (`F05`):** Tạo/tiếp tục bài làm, đồng hồ authoritatively tính từ server, đồng bộ bài làm (LWW), ân hạn 30 giây và job tự đóng bài hết hạn (`T-027`, `T-029`).
  - **Live Exam Room Client (`F05`):** Thay dữ liệu giả bằng API thật, IndexedDB autosave + background sync, khôi phục phiên khi reload/đổi máy, xử lý mất mạng và hết phiên (`T-028`).
  - **Grading & Results (`F06`):** Chấm Reading tự động theo bảng quy đổi band, ẩn đáp án trước `deadline + 30s`, chấm Writing 4 tiêu chí (làm tròn band chuẩn IELTS, lưu nháp/công bố) (`T-030`, `T-031`, `T-033`, `T-034`).
  - **Student Home, Demo Seed & QA (`F07`, `F09`, `F11`):** Trang chủ học sinh (`T-032`), script dữ liệu demo trên staging (`T-038`), kiểm thử tự động/E2E/bảo mật/hồi quy (`T-035`, `T-036`, `T-037`, `T-043`).
- **Optional Scope (`SHOULD`, feature-flagged, default `off`):**
  - AI gợi ý chấm Writing chạy nền (`T-039`, `T-040`) — gated by `FEATURE_AI_SUGGEST`.
  - Dashboard thống kê lớp & xuất CSV (`T-041`, `T-042`) — gated by `FEATURE_CLASS_DASHBOARD`.

---

## 2. Workstreams & Ownership

Công việc được tách thành 4 cụm độc lập theo biên giới module để hạn chế xung đột merge và cho phép phát triển song song.

### 2.1. Module, API, Schema & UI Boundaries

| Stream | Owner | Spec Kit | Tasks | APIs | Database / Storage | UI Screens |
| --- | --- | --- | --- | --- | --- | --- |
| **A — Attempt Engine & Sync (BE)** | Quang | `specs/006-attempt-engine` | `T-027`, `T-029` *(opt: `T-039`)* | `API-28`, `29`, `30`, `31` *(opt: `API-37`, `38`)* | `attempts`, `attempt_answers` *(owner migration)*; `ai_jobs` | — |
| **B — Live Exam Room (FE)** | Vũ | `specs/007-exam-room-live` | `T-028` *(+ merge `T-023`)*, `T-035`, `T-026`, `T-044` | Consume `API-28..31` | IndexedDB `edtech-exam-room` | `hs-bat-dau`, phòng thi Reading & Writing thật |
| **C — Grading & Results (BE + FE)** | Khánh | `specs/008-grading-results` | `T-030`, `T-031`, `T-033`, `T-034`, `T-037` *(opt: `T-040`)* | `API-32`, `33`, `34`, `35`, `36`; consume `API-37`, `38` | `grades`, `grade_items`; ghi `raw_score`, `band`, `result_status` trên `attempts` | `gv-cham` *(có nút Gợi ý AI)*, `hs-ket-qua` |
| **D — Student Home, Seed & E2E** | Quân | `specs/009-student-home-demo-e2e` | `T-038`, `T-032`, `T-036`, `T-043` *(opt: `T-041`, `T-042`)* | `API-39`, `40`, `42` *(module `dashboard`)* | Seed demo: `users`, `classes`, `enrollments`, `exams`, `assignments` | `hs-trang-chu`, dashboard lớp |

### 2.2. Technical References & Test Scope per Stream

| Stream | Sequence Diagrams | Target Test Cases | Required Reading | Out of Scope (No need to read) |
| --- | --- | --- | --- | --- |
| **A (Quang)** | `SEQ-11..14`, `SEQ-20` (server); `SEQ-17` (AI) | `TC-015`, `TC-023`, `TC-036` | API Contract `API-28..31` & §7.2; DB Design §7; `BR-TAKE-02..06`, `BR-ASG-05`; `NFR-TIME`; ADR `T-023` §3 (`D4`, `D6`, `D7`) & `mockSyncTransport.ts`. *(Opt: `API-37`, `38`; DB Design §9 `ai_jobs`; `BR-GRD-06`; `NFR-PERF-02`, `NFR-SEC-04`)* | Writing rubric, band rounding, IndexedDB |
| **B (Vũ)** | `SEQ-11..13`, `SEQ-20` (client) | `TC-019..021` (unit), `TC-024`, `TC-033` | ADR `T-023`; response schemas `API-28..31`; `FR-TAKE-04`, `06`, `07`; `NFR-REL`; exam room wireframes | Band calculation, rubric, background jobs |
| **C (Khánh)** | `SEQ-15`, `SEQ-16`, `SEQ-17` (UI) | `TC-025`, `TC-026`, `TC-028`, `TC-029`, `TC-004` | `BR-GRD-01..05`; `FR-GRD-01..06`; API Contract `API-32..36` & §7.3; DB Design §8; `grading/band-scale.port.ts`; wireframes `gv-cham`, `hs-ket-qua`. *(Opt: response `API-37`, `38`)* | IndexedDB, `anchorToken`, AI worker |
| **D (Quân)** | `SEQ-18` | `TC-017`, `019`, `020`, `021`, `022`, `027`, `030` (E2E), `TC-035`, `TC-037` | API Contract `API-39`, `40`, `42` *(+ `API-15`, `25`)*; `FR-DSH-01`, `02`, `04`; `NFR-PERF-04`; Sprint 2 E2E test list; `e2e/README.md`; `NFR-DEP-01` | Internals of Streams A, B, C |

---

## 3. Integration Contracts & Handoff Dependencies

Các điểm giao cắt bắt buộc giữa 4 cụm việc (để mở khóa nhánh phụ thuộc):

| Handoff | Producer | Consumer | Deliverable |
| --- | --- | --- | --- |
| **`H0`** | Stream C | Stream B | URL route convention của trang kết quả `hs-ket-qua` (để phòng thi redirect sau khi nộp bài) |
| **`H1`** | Stream A | Streams B, C, D | Prisma schema & migration chung cho 4 bảng (`attempts`, `attempt_answers`, `grades`, `grade_items`) + khung module `attempt` |
| **`H2`** | Stream C | Stream A | Hàm thuần chấm điểm Reading (`raw_score` → `band`) và hàm làm tròn band Writing (pass đủ 4 case `BR-GRD-04`) để `API-30` gọi khi nộp/đóng bài |
| **`H3`** | Stream D | All streams | Prisma seed script idempotent (chặn chạy nhầm trên production) tạo dữ liệu demo chuẩn `NFR-DEP-01` trên staging |
| **`H4`** | Stream A | Stream B | `API-28` (start/resume, `endsAt`, `REAUTH_REQUIRED`, `operationKey`, ký `anchorToken`) và `API-31` (lấy đề + trạng thái attempt) hoạt động trên staging |
| **`H5`** | Streams A, C | Streams B, C, D | Full backend core: `API-29` (sync LWW), `API-30` (submit `FOR UPDATE` + auto-close job), `API-32..36` (grading & results) |
| **`H6`** | Streams B, C | Stream D | Full frontend core (`T-028` live exam room, `T-031` results/review, `T-034` writing grading) sẵn sàng chạy bộ E2E trên staging |

---

## 4. Technical Constraints & Implementation Notes

> [!WARNING]
> **Offline Reload Limitation:** Nếu trình duyệt reload khi đang mất mạng hoàn toàn mà chưa có Service Worker cache app shell, trình duyệt sẽ không tải được ứng dụng (đã xác nhận qua Spike `T-023`). Service Worker chỉ là hạng mục cộng thêm nếu còn quỹ thời gian (`D-10`); kịch bản khôi phục chính (`FR-TAKE-07`) hoạt động khi trang tải lại có kết nối hoặc đồng bộ ngay khi có mạng trở lại.

1. **Conditional Upsert cho Sync (Stream A):** `prisma.upsert` không hỗ trợ điều kiện `WHERE` khi `UPDATE`. Bắt buộc dùng `$executeRaw` với:
   ```sql
   ON CONFLICT (attempt_id, question_id)
   DO UPDATE SET ...
   WHERE excluded.client_ts > attempt_answers.client_ts
   ```
   để gói tin đến muộn không ghi đè bản trả lời mới hơn.
2. **Auto-Close Background Job (Stream A):** Railway chạy single-process nên `setInterval` (15–30s) trong process là đủ, nhưng vẫn phải khóa dòng bằng `FOR UPDATE SKIP LOCKED` để an toàn khi scale ngang. Bắt buộc chạy 1 lượt ngay lúc server startup để đóng các attempt quá hạn trong thời gian downtime (`SEQ-14`).
3. **Supabase Connection Pooler — Port `6543` (Streams A, C):** Không dùng prepared statements qua pooler. Giữ `?pgbouncer=true` trong `DATABASE_URL`; mọi Prisma migration phải chạy qua `DIRECT_URL`.
4. **Answer-Key & `isCorrect` Isolation (Streams A, C):** Payload đề thi trả về ở `API-28`, `API-31` bắt buộc đi qua serializer whitelist các trường được phép gửi cho học sinh. Trường `isCorrect` từng câu cũng được coi là lộ đáp án và **chỉ** được trả về sau `deadline + 30s` (`NFR-SEC-02`, kiểm tra bởi `TC-026`).
5. **Deterministic IELTS Band Rounding (Stream C):** Không làm tròn bằng phép chia floating-point trực tiếp. Cộng 4 điểm tiêu chí rồi nhân `2` thành số nguyên trước khi làm tròn. Unit test bắt buộc phủ đủ 4 case của `BR-GRD-04`: `6.125 → 6.0`, `6.25 → 6.5`, `6.625 → 6.5`, `6.75 → 7.0`.
6. **`fetch(..., { keepalive: true })` Limit (Stream B):** Payload tối đa `64 KB` khi gửi lúc rời trang. Với bài Writing dài vượt ngưỡng, để lượt sync kế tiếp xử lý; chỉ đánh dấu đã đồng bộ khi nhận được `ACK` từ server (ADR `T-023` `D8`).
7. **Server-Authoritative Timer (Streams A, B):** Client không gửi system clock. Server tính `clientTs = anchorToken + elapsedMs` (`performance.now()` phía client). Trong cửa sổ ân hạn 30 giây, server chỉ chấp nhận thay đổi có `clientTs < endsAt`. Client khóa editor ngay tại `endsAt`.
8. **Session Cookie & Same-Origin Rewrite (Streams B, D):** Frontend luôn gọi API qua đường dẫn tương đối `/api/*` (Vercel rewrite sang Railway để giữ cùng origin). Tuyệt đối không gọi thẳng domain Railway từ browser vì cookie `SameSite=Lax` sẽ không được gửi.
9. **Async AI Grading Pipeline — Optional (Streams A, C):**
   - `API-37` chỉ tạo bản ghi `ai_jobs` và trả `202 Accepted` trong `≤ 300 ms`; lời gọi LLM chạy bất đồng bộ trong worker (timeout `90s`, retry tối đa `2` lần).
   - API key của LLM chỉ cấu hình qua biến môi trường Railway, không commit vào repo.
   - Cache/deduplicate bằng `input_hash` để tránh gọi lặp tốn chi phí (ngân sách dưới $10).
   - AI chỉ được ghi `ai_jobs.result` (chốt ở `T-039`, thay cho `ai_band`/`ai_comment`), tuyệt đối không ghi đè điểm chính thức (`band`) hay trạng thái công bố (`result_status`).
   - CI và test tự động chỉ dùng mock AI service, không gọi LLM thật.
10. **Dashboard Query Performance — Optional (Stream D):** Thống kê tỷ lệ nộp và band trung bình (`API-40`) phải tính bằng một câu query `GROUP BY` trên `attempts.band`, không lặp N+1 theo từng học sinh (`NFR-PERF-04`, `< 1s`).
11. **Submit & Publish Atomicity (Streams A, C):**
    - `API-30` (nộp bài) dùng `SELECT ... FOR UPDATE`, gọi hàm chấm `H2` trong cùng transaction, và phải idempotent (nộp lại trả về kết quả cũ).
    - `API-34` (công bố điểm Writing) kiểm tra đủ 4 tiêu chí, cập nhật trạng thái và ghi audit log trong một transaction duy nhất.

---

## 5. Engineering Standards & Verification

Mỗi PR trong Sprint 2 cần tuân thủ đầy đủ quy chuẩn tại [`AGENTS.md`](../../AGENTS.md):

- **Spec-Driven Workflow:** Mỗi cụm tạo đủ `spec.md`, `plan.md`, `tasks.md` trong thư mục `specs/006`..`009` tương ứng trước khi implement.
- **Test Traceability:** Mọi test phủ `TC-xxx` bắt buộc gắn tag `[FR-*][TC-xxx]` trong tiêu đề `describe`/`test`, cập nhật [`docs/planning/traceability.json`](traceability.json) trong cùng PR, không dùng `.skip`/`.only`/`.fixme`, và pass:
  ```sh
  node scripts/check-traceability.mjs
  ```
- **Feature Flags:** Code của `T-039..T-042` đặt sau biến môi trường `FEATURE_AI_SUGGEST` và `FEATURE_CLASS_DASHBOARD` (mặc định `false`) để merge an toàn mà không ảnh hưởng luồng cốt lõi.

---

## 6. Definition of Done (Exit Criteria)

Sprint 2 được coi là hoàn thành khi đạt toàn bộ các điều kiện sau trên môi trường staging:

- [ ] **Reliability (`NFR-REL-01..03`):** Tự lưu cục bộ `≤ 1s`, đồng bộ nền `≤ 10s`; không mất câu trả lời khi mất mạng hoặc tải lại trang / mở lại phiên còn hạn.
- [ ] **Timer Integrity (`NFR-TIME-01..02`):** Đổi giờ thiết bị không ảnh hưởng thời gian còn lại; attempt tự đóng bằng bản lưu cuối sau 30 giây ân hạn.
- [ ] **Security (`NFR-SEC-01..03`):** Đáp án và `isCorrect` không bao giờ xuất hiện trong response gửi học sinh trước `deadline + 30s`; secret scan (`gitleaks`) xanh.
- [ ] **Grading Accuracy (`BR-GRD-04`):** Chấm Reading khớp bảng band; làm tròn band Writing đúng chuẩn IELTS qua toàn bộ test case biên `.25` / `.75`.
- [ ] **Quality Gate (`M2`):** `35/35` FR `MUST` đạt DoD; `4/4` kịch bản E2E nghiệm thu `UC-04` & `UC-06` pass; business-logic coverage `≥ 60%`; `0` bug mức Critical/High.
