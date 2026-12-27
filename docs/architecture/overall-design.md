# **1. System Architecture — v1.3**

> **Sprint 3 (mới), CR-10, 27/12/2026:** bản tóm lược này đã thêm phần Listening, Speaking và Writing hai task ở mức component, dữ liệu và API. Các hình vẫn là bản v1.2. Phần mới chưa được triển khai.

**Architecture Pattern & Overall Design**

Modular Monolith + Layered Architecture: một backend triển khai chung, chia module theo nghiệp vụ; các module giao tiếp qua service/port và dùng chung PostgreSQL. Phù hợp nhóm nhỏ, hạ tầng miễn phí, không cần message broker riêng.

Stack: Vite + React + TypeScript (Vercel); Node.js + Express + TypeScript (Railway); Supabase + PostgreSQL + Prisma; Vitest + Playwright; Docker + Docker Compose + GitHub Actions; HTTPS REST/JSON, OpenAPI 3.1. Phòng thi dùng IndexedDB và Service Worker; worker chạy nền với trạng thái bền vững trong DB.

![Hình 1. Kiến trúc logic rút gọn (SA-01 v1.2, §4.0).](../assets/overall-design-21-kix-5wvdwulhyanw.png)

**Hình 1. Kiến trúc logic rút gọn (SA-01 v1.2, §4.0).**

Phạm vi: 9 module nghiệp vụ, 12 component chính, 12 frontend subcomponent và 9 API group. NTF là SHOULD; AI là mở rộng của GRD, không cản luồng MUST. Các actor: Guest, Teacher, Student và AIService (ngoài hệ thống).

### **1.1. Component responsibilities & data architecture**

| **Component** | **Trách nhiệm** |
| --- | --- |
| WebFrontend | Giao diện, timer, local draft, autosave, recovery; phát audio một lần và thu âm (Sprint 3 (mới)). |
| WebApi | Routing, session/Origin, validation, DTO, error mapping, audit. |
| AuthManagement | User, membership, đăng ký/đăng nhập/đăng xuất. |
| ClassManagement | Lớp, mã tham gia, enrollment, lịch, nhận xét. |
| ExamManagement | Soạn đề cho 4 kỹ năng, publish, khóa nội dung, safe exam DTO. |
| AssignmentManagement | Giao bài, eligibility, danh sách và trạng thái. |
| AttemptManagement | Start/resume, sync, cutoff, submit, lưu điểm Reading và Listening, vị trí nghe, đăng ký bản ghi. |
| GradingManagement | Reading và Listening scoring, rubric Writing (từng task) và Speaking, publish, AI jobs. |
| MediaManagement | Cấp link có hạn, kiểm tra file, quản lý audio, hình và bản ghi trong kho riêng tư (Sprint 3 (mới)). |
| DashboardManagement | Tổng hợp qua read ports; không đọc DB trực tiếp. |
| NotificationManagement | Thông báo, dedupe và nhắc hạn (SHOULD). |
| BackgroundJobs | Lập lịch, claim job, finalize, retry/recovery, dọn file. |

#### **ERD v1 — mapping quyền sở hữu**

| **Domain (số bảng)** | **Owner / phạm vi** |
| --- | --- |
| Identity & Tenancy (4) | AuthManagement: organizations, users, org\_members, auth\_sessions. |
| Classroom (4) | ClassManagement: classes, enrollments, class\_sessions, session\_notes. |
| Content (6) | ExamManagement: exams, exam\_sections, question\_groups, questions, question\_keys; GradingManagement: band\_scales. |
| Assignment & Attempt (4) | AssignmentManagement: assignments; AttemptManagement: attempts, attempt\_answers, attempt\_playbacks (Sprint 3 (mới)). |
| Grading (3) | GradingManagement: grades, grade\_items, grade\_annotations. |
| Platform (5) | GradingManagement: ai\_jobs; NotificationManagement: notifications; WebApi: audit\_logs, idempotency\_keys; MediaManagement: media\_files (Sprint 3 (mới)). |

Một organization mặc định; role lấy từ org\_members. UTC/timestamptz, hiển thị theo organizations.timezone; DB now() quyết định thời gian. Unique (assignment\_id, student\_id) và (attempt\_id, question\_id). Mỗi bảng có một owner ghi chính; đọc liên module qua port. ERD chi tiết đã có trong tài liệu chung.

### **1.2. Attempt recovery, security & deployment**

![Hình 2. Recovery architecture (SA §7.2–7.4; FR-TAKE-07, NFR-](../assets/overall-design-32-kix-rgy0djr8h6v9.png)

**Hình 2. Recovery architecture (SA §7.2–7.4; FR-TAKE-07, NFR-REL-03).**

Reliability & time. Lưu local ≤1s, sync online ≤10s; flush best effort trước reload/rời trang. endsAt = min(startedAt + duration, deadline); closeAt = endsAt + 30s. Không cho edit từ endsAt; chỉ nhận pending hợp lệ trước cutoff trong grace. Worker đóng bài bằng transaction chung, Reading chấm ngay, Writing chờ công bố.

Security. Argon2id + salt; opaque session cookie HttpOnly/Secure/SameSite=Lax, hạn 24h, revoke logout. Check Origin cho mutation, role/org/owner/enrollment ở server. Không gửi answer keys trước deadline + 30 giây ân hạn hoặc điểm Writing nháp; không cache key/token.

Media (Sprint 3 (mới)). Audio, hình và bản ghi nằm trong kho riêng tư; trình duyệt tải trực tiếp bằng link tối đa 10 phút, cấp sau khi kiểm tra quyền. Transcript được bảo vệ như đáp án. Bản ghi đăng ký trước endsAt + 30 giây, file được chờ tới endsAt + 15 phút.

Deployment & quality. Public HTTPS URL, PostgreSQL connection pool, worker không phụ thuộc request; CI test/review/secret scan, coverage nghiệp vụ ≥60%, seed demo. Mục tiêu p95 <500 ms với 50 Student × 20 Assignment; AI ACK ≤300 ms, timeout 90s, tối đa 2 retry sai format (SHOULD).

#### **Các blocker trước triển khai**

Offline cold reload mất monotonic anchor chưa chứng minh được ±2s; dữ liệu chưa sync không chuyển máy được. ERD chưa đủ durable admission/idempotency journal; cần test race tại cutoff/restart, chốt band scale theo số câu, kiểm chứng worker hosting miễn phí. Tránh dùng lại đề có deadline chồng nhau. Class Diagram bên ngoài chưa đối chiếu. Các chính sách archive/remove, sửa đề/điểm và gia hạn giữ theo assumptions đã duyệt.

Nguồn chi tiết: [01-system-architecture-v1.3.md](<Overall Design/system architecture/01-system-architecture-v1.3.md>) (§2, 4–14); ERD v1 và SRS/BR trong Project Description cuối cùng.

## **2. Sequence Diagram — v1.1**

Các sơ đồ nghiệp vụ chọn lọc từ 21 sequence đã duyệt; lược bỏ middleware, repository và các nhánh lỗi chi tiết. Lifeline gộp là component logic, không phải class mới.

### **2.1. Authentication (UC-01)**

SEQ-01 · API-01–03 · FR-AUTH-01..03, NFR-SEC-01

![Hình 3. Sequence rút gọn theo SEQ-01.](../assets/overall-design-22-kix-cf1qfarlrz2a.png)

**Hình 3. Sequence rút gọn theo SEQ-01.**

Registration auto-login; duplicate email 409, invalid input 422. Invalid login 401; error chung. Logout thu hồi session và xóa private cache sau cảnh báo/flush; session hết hạn giữ draft cô lập cho cùng tài khoản đăng nhập lại.

### **2.2. Exam creation & publication (UC-04)**

SEQ-07/08 · API-18/21/22 · FR-EXM-01..05; FR-EXM-06 SHOULD

![Hình 4. Sequence rút gọn theo SEQ-07/08.](../assets/overall-design-37-kix-4wbrr9rkb0q4.png)

**Hình 4. Sequence rút gọn theo SEQ-07/08.**

Reading 1–3 passage, MCQ 2–6 options, TFNG/YNNG, gap fill; Matching Headings SHOULD. Writing Task 2 có prompt, minWords 250 mặc định. Draft cho phép thiếu dữ liệu; publish chỉ khi hợp lệ. Đề đã giao khóa nội dung/đáp án; title có thể sửa theo API-23.

### **2.3. Assignment creation (UC-05)**

SEQ-09 · API-05/19/24 · FR-ASG-01, FR-CLS-01, FR-EXM-04

![Hình 5. Sequence rút gọn theo SEQ-09.](../assets/overall-design-14-kix-4r6i8440awd2.png)

**Hình 5. Sequence rút gọn theo SEQ-09.**

Nếu validation lỗi hoặc đề còn nháp thì không tạo Assignment; thiếu band scale phù hợp trả 503. Khi bật NTF, tạo thông báo qua port trong transaction, dedupe theo người nhận. Student tham gia muộn vẫn làm nếu còn hạn theo assumption baseline.

### **2.4. Start, autosave & recovery (UC-06)**

SEQ-11/12/20 · API-28/29/31 (+ API-02 khi reauth) · FR-TAKE-01/06/07/10, NFR-REL-01..03, NFR-TIME-01

![Hình 6. Sequence rút gọn theo SEQ-11/12/20.](../assets/overall-design-28-kix-h72g3cd3rl6k.png)

**Hình 6. Sequence rút gọn theo SEQ-11/12/20.**

Offline đang mở: lưu local, banner; khi reconnect lấy status rồi sync. Reload offline cần cache; khóa edit nếu không có giờ tin cậy. Reauth cùng tài khoản qua API-02 không cấp thêm giờ. Pending chỉ ở máy cũ không thể khôi phục ở máy mới. Timestamp ngang nhau giữ bản server; không so sánh sequence giữa thiết bị.

### **2.5. Submission, auto-finalize & Reading scoring (UC-06/08)**

SEQ-13/14/16 · API-30/35/36 · FR-TAKE-08/09, FR-GRD-01/06, NFR-TIME-02, NFR-SEC-02

![Hình 7. Sequence rút gọn theo SEQ-13/14/16.](../assets/overall-design-19-kix-kxkogy4457xu.png)

**Hình 7. Sequence rút gọn theo SEQ-13/14/16.**

Ở endsAt khóa sửa; nhận pending clientTs < endsAt và DB admission ≤ closeAt. Worker quét lại khi restart; không cấp thêm giờ. API-35 lấy điểm; API-36 chỉ mở đáp án sau deadline Assignment + 30 giây ân hạn (FR-GRD-06, NFR-SEC-02). Durable receipt và race cutoff còn là blocker.

### **2.6. Writing grading & AI suggestion (UC-07)**

SEQ-15/17 · API-32–34/37–38 · FR-GRD-02..05/07, NFR-PERF-02, NFR-SEC-04

![Hình 8. Sequence rút gọn theo SEQ-15/17.](../assets/overall-design-20-kix-m4y08t6umih0.png)

**Hình 8. Sequence rút gọn theo SEQ-15/17.**

TR/CC/LR/GRA: 0–9 bước 0,5; trung bình làm tròn nửa band, .25/.75 làm tròn lên. AI ≤300ms ACK, timeout 90s, tối đa 2 retry kết quả sai format; chấm tay vẫn chạy, AI không tự công bố. Writing draft ẩn; publish cập nhật resultStatus=GRADED cùng audit trong transaction.

Các luồng còn lại (lớp, ghi danh, lịch, dashboard, notification, review chi tiết) nằm trong 04-sequence-diagram-v1.1.md; coverage đầy đủ 44/44 thuộc bản kỹ thuật, không phải sáu hình trên. SEQ-21 đến 24 của Sprint 3 (mới) sẽ được vẽ trong task backend của từng kỹ năng.

## **3. API Contract — v1.1**

REST/JSON · OpenAPI 3.1 · Base path /api/v1 · 44 endpoint (35 MUST, 9 SHOULD). Giữ nguyên method, path, API-ID và operationId của AC-03 v1.1.

Code AUTH/CLS (T-014..T-017) đã được sửa theo API contract v1.1.1 ngày 01/12/2026 (nhánh `fix/sprint1-contract-alignment`).

### **3.1. Common conventions**

| **Chủ đề** | **Quy ước** |
| --- | --- |
| Authentication | Session opaque 24h, cookie HttpOnly/Secure/SameSite=Lax; Guest chỉ register/login; logout revoke. |
| Authorization | Role từ active org\_members, org mặc định; server kiểm tra role, owner và enrollment. 403 role sai, 404 resource ngoài scope. Bắt đầu Attempt mới khi phiên còn ít hơn thời lượng + 30s → 401 REAUTH_REQUIRED (NFR-SEC-01). |
| Request | JSON; UUID; UTC ISO-8601; mutation cần exact trusted Origin; reject unknown fields. Body tối đa 4 MiB. |
| Success | { "data": … }; list có pagination {page,pageSize,total}, mặc định 1/50, max 100; 204 không body; CSV UTF-8 attachment. |
| Error | { "error": { "code": "…", "message": "…", "details": \[\] } }; details theo JSON Pointer. |
| Idempotency | Body operationKey: API-28/29/30/37. Header Idempotency-Key: API-04/09/14/18/24/34. Cùng key khác payload → 409; recheck quyền. Key lưu ở bảng idempotency\_keys (v1.1.1). |
| Data privacy | Cache-Control: no-store; safe exam DTO không key; điểm Writing chỉ sau publish; local draft riêng org/user/attempt. |

#### **HTTP status codes (tóm tắt)**

| **Code** | **Ý nghĩa** |
| --- | --- |
| 200 / 201 / 202 / 204 | Thành công / tạo mới / tiếp nhận job / không nội dung. |
| 400 / 401 / 403 / 404 | Request lỗi / chưa auth / cấm hoặc Origin sai / resource không có trong scope. |
| 409 / 413 / 422 / 429 | Xung đột trạng thái / payload quá lớn / validation / rate limit. |
| 500 / 503 | Lỗi hệ thống / dịch vụ hoặc cấu hình cần thiết không khả dụng. |

Lỗi từng change trong SyncAck có thể nằm trong HTTP 200; lỗi toàn request không xử lý change. Các error code theo endpoint và JSON Schema đầy đủ xem OpenAPI YAML. Không tạo endpoint refresh/me, worker hoặc tenant admin. Bản đầy đủ v1.1.1 (01/12/2026: REAUTH_REQUIRED, SessionView.className, API-06 trả sessions cho Teacher, API-15 endsAt > now, idempotency\_keys): [03-api-contract-v1.1.md](<Overall Design/API contract/03-api-contract-v1.1.md>).

### **3.2. Endpoint registry — AUTH, CLS, EXM**

Path tương đối so với /api/v1. G = Guest; T = Teacher; S = Student; \* = SHOULD (các dòng khác MUST). SEQ tham chiếu bản kỹ thuật, không phải số hình trong báo cáo.

| **API-ID** | **Method / path** | **operationId** | **Role** | **SEQ** |
| --- | --- | --- | --- | --- |
| API-01 | POST /auth/register | register | G | 01 |
| API-02 | POST /auth/login | login | G | 01, 20 |
| API-03 | POST /auth/logout | logout | T/S | 01 |
| API-04 | POST /classes | createClass | T | 02 |
| API-05 | GET /classes | listClasses | T/S | 02, 09 |
| API-06 | GET /classes/{classId} | getClass | T/S | 02 |
| API-07 | PATCH /classes/{classId} | updateClass | T | 02 |
| API-08 | POST /classes/{classId}/archive | archiveClass | T | 03 |
| API-09 | POST /classes/{classId}/join-code | regenerateJoinCode | T | 03 |
| API-10 | POST /classes/join-preview | previewJoin | S | 04 |
| API-11 | POST /classes/join | joinClass | S | 04 |
| API-12 | GET /classes/{classId}/students | listStudents | T | 03 |
| API-13 | DELETE /classes/{classId}/students/{studentId} | removeStudent | T | 03 |
| API-14 | POST /classes/{classId}/sessions | createSession | T | 05 |
| API-15 | GET /class-sessions/upcoming | listUpcomingSessions | S | 05 |
| API-16\* | PUT /class-sessions/{sessionId}/students/{studentId}/note | saveSessionNote | T | 06 |
| API-17\* | GET /class-sessions/{sessionId}/note | getSessionNote | S | 06 |
| API-18 | POST /exams | createExam | T | 07 |
| API-19 | GET /exams | listExams | T | 07, 09 |
| API-20 | GET /exams/{examId} | getExam | T | 07 |
| API-21 | PUT /exams/{examId}/draft | saveDraft | T | 08 |
| API-22 | POST /exams/{examId}/publish | publishExam | T | 08 |
| API-23 | PATCH /exams/{examId}/title | updateTitle | T | 08 |

Nguồn: 03-endpoint-registry-v1.1.csv và 04-endpoint-sequence-coverage-v1.1.csv.

### **3.2. Endpoint registry — ASG, TAKE, GRD, DSH, NTF**

Path tương đối so với /api/v1. G = Guest; T = Teacher; S = Student; \* = SHOULD (các dòng khác MUST). SEQ tham chiếu bản kỹ thuật, không phải số hình trong báo cáo.

| **API-ID** | **Method / path** | **operationId** | **Role** | **SEQ** |
| --- | --- | --- | --- | --- |
| API-24 | POST /assignments | createAssignment | T | 09 |
| API-25 | GET /assignments | listAssignments | T/S | 10 |
| API-26 | GET /assignments/{assignmentId} | getAssignment | T/S | 10 |
| API-27 | GET /assignments/{assignmentId}/submissions | listSubmissions | T | 10 |
| API-28 | POST /assignments/{assignmentId}/attempts | startOrResume | S | 11, 20 |
| API-29 | POST /attempts/{attemptId}/sync | syncAnswers | S | 12, 20 |
| API-30 | POST /attempts/{attemptId}/submit | submitAttempt | S | 13 |
| API-31 | GET /attempts/{attemptId}/status | getAttemptStatus | S | 12, 20 |
| API-32 | GET /attempts/{attemptId}/writing-work | getWritingWork | T | 15 |
| API-33 | PUT /attempts/{attemptId}/writing-grade/draft | saveWritingDraft | T | 15 |
| API-34 | POST /attempts/{attemptId}/writing-grade/publish | publishWritingGrade | T | 15 |
| API-35 | GET /attempts/{attemptId}/result | getStudentResult | S | 16 |
| API-36 | GET /attempts/{attemptId}/reading-review | getReadingReview | S | 16 |
| API-37\* | POST /attempts/{attemptId}/ai-suggestions | requestSuggestion | T | 17 |
| API-38\* | GET /ai-suggestions/{jobId} | getSuggestionStatus | T | 17 |
| API-39 | GET /dashboard/student-home | getStudentHome | S | 18 |
| API-40\* | GET /classes/{classId}/dashboard | getClassDashboard | T | 18 |
| API-41\* | GET /dashboard/students/{studentId}/progress | getStudentProgress | T/S | 18 |
| API-42\* | GET /classes/{classId}/scores.csv | exportClassScores | T | 18 |
| API-43\* | GET /notifications | listNotifications | S | 19 |
| API-44\* | POST /notifications/{notificationId}/read | markRead | S | 19 |

Nguồn: 03-endpoint-registry-v1.1.csv và 04-endpoint-sequence-coverage-v1.1.csv.

### **3.2A. API mới của Sprint 3 (mới) — contract v1.2**

Tất cả là MUST, chưa triển khai. Chi tiết và phần thay đổi của API cũ: [03-api-contract-v1.2.md](<Overall Design/API contract/03-api-contract-v1.2.md>).

| **API-ID** | **Method / path** | **operationId** | **Role** | **SEQ** |
| --- | --- | --- | --- | --- |
| API-45 | POST /media/uploads | createUpload | T | 21 |
| API-46 | POST /media/{mediaId}/complete | completeUpload | T/S | 21, 23 |
| API-47 | GET /media/{mediaId}/url | getMediaUrl | T/S | 21–24 |
| API-48 | PUT /attempts/{attemptId}/playback | savePlayback | S | 22 |
| API-49 | POST /attempts/{attemptId}/recordings | registerRecording | S | 23 |
| API-50 | GET /attempts/{attemptId}/speaking-submission | getSpeakingSubmission | T | 24 |
| API-51 | PUT /attempts/{attemptId}/speaking-grade | saveSpeakingDraft | T | 24 |
| API-52 | POST /attempts/{attemptId}/speaking-grade/publish | publishSpeakingGrade | T | 24 |

### **3.3. Attempt API — contract trọng tâm**

**API-28 startOrResume: POST /assignments/{assignmentId}/attempts**

StartInput: operationKey. 201 tạo lần đầu; 200 khôi phục cùng Attempt ID, startedAt, endsAt và canonical answers; 409 nếu Attempt hết hạn/đã đóng. AttemptSessionDto chứa safe exam, candidateName, serverNow, closeAt, anchorToken, answers và resumed.

**API-29 syncAnswers: POST /attempts/{attemptId}/sync**

SyncInput: operationKey + changes\[\]. Mỗi change là một row đầy đủ: clientId, clientSeq, anchorToken, elapsedMs, questionId, value hoặc essay, markedForReview. Server tính clientTs từ anchor; upsert nếu mới hơn và hợp lệ. SyncAck trả outcomes\[\]: APPLIED, DUPLICATE, SUPERSEDED, REJECTED; canonical row và code tương ứng; ACK sau commit.

**API-30 submitAttempt: POST /attempts/{attemptId}/submit**

SubmitInput: operationKey, changes\[\], submissionType (MANUAL/AUTO). Merge pending hợp lệ và finalize một lần; 200 SubmitResult gồm submittedAt, submitSource, result, outcomes. Grace không cho sửa mới; worker dùng chung finalize nội bộ.

**API-31 getAttemptStatus: GET /attempts/{attemptId}/status**

200 AttemptStatusView: mốc giờ gốc, canEdit, trạng thái, canonical answers khi in progress và anchor mới khi còn edit; đã đóng trả result, answers rỗng. Dùng cho reconnect và xác nhận outcome sau retry.

#### **Ví dụ payload rút gọn từ contract**

| **Request** | **Response (trích field, không phải payload đầy đủ)** |
| --- | --- |
| API-28
{"operationKey":"example-operation-001"} | 200: resumed=true; startedAt=13:00Z; endsAt=14:00Z; serverNow=13:20Z; closeAt=14:00:30Z; answers (canonical). |
| API-30
{"operationKey":"submit-001",
"changes":\[\],"submissionType":"MANUAL"} | 200: submissionType=MANUAL; submitSource=MANUAL; result.skill=WRITING; result.status=SUBMITTED; outcomes=\[\]. |

Tham chiếu kỹ thuật: 03-api-contract-v1.1.md, 03-api-contract-v1.1.openapi.yaml (101 schemas, v1.1.1), 03-endpoint-registry-v1.1.csv; 04-sequence-diagram-v1.1.md và ZIP PlantUML; 05-cross-document-consistency-checklist-v1.1.md. Nguồn yêu cầu: EdTech Ielts & SAT final cuoi cung .docx (97 trang).

Trạng thái: bản tóm lược của baseline đã duyệt; 43 FR, 18 NFR và 44 endpoint của MVP được truy vết trong bản đầy đủ; Sprint 3 (mới) thêm 22 FR, 8 NFR và 8 endpoint. Chưa render bằng PlantUML chính thức, chưa kiểm thử triển khai, chưa đối chiếu Class Diagram bên ngoài; blocker ghi tại §1.2 và checklist.
