# **Class Diagram — Nền tảng luyện thi IELTS (MVP)**

> **Sprint 3 (mới), CR-10, 27/12/2026:** các trang dưới đây là bản v1 theo SA-01 v1.2 và chưa vẽ lại. Lớp mới cần thêm: `MediaFile` (không còn là Phase 2) và `MediaService`, `StoragePort` thuộc `MediaManagement` (CMP-12); `AttemptPlayback`; `SpeakingResponse` (lớp con của Question); bộ xử lý theo kỹ năng; `ListeningPlayer`, `SpeakingRecorder` ở frontend. Các trang CD0, CD1, CD3, CD4, CD5, CD6c, CD6d, CD6e được cập nhật trong task backend của từng kỹ năng. Căn cứ hiện hành là [System Architecture v1.3](<Overall Design/system architecture/01-system-architecture-v1.3.md>).

## **1. Phạm vi và quy ước**

- **Bố cục 12 trang:** CD0 (kiến trúc tổng thể theo SA-01 v1.2), CD1–CD5 (lớp miền theo 6 domain của ERD v1), CD6a–CD6f (lớp thiết kế theo module: frontend, controller, service, repository/port, job nền).
- **Quyền sở hữu (Ownership):** Mỗi lớp có đúng một ownerComponent. Lớp HTTP dùng chung thuộc WebApi; job dùng chung thuộc BackgroundJobs; BandScale thuộc GradingManagement. Giao tiếp liên module dùng read port nội bộ, không gọi HTTP nội bộ.
- **Ánh xạ tên miền ↔ bảng:** Tên lớp giữ theo khái niệm SRS; tên bảng snake\_case ghi ở phụ đề từng trang (vd: Membership ↔ org\_members, AnswerKey ↔ question\_keys, Question + 5 lớp con ↔ questions qua cột type; trong code đặt ClassRoom nếu trùng từ khóa Class).
- **Ký hiệu trên drawio:** Hộp tím «enumeration», hộp cam «dataType» (DTO / value object), hộp xanh «interface», hộp xám tham chiếu sang trang khác, viền nét đứt là SHOULD hoặc Phase 2.

## **2. Danh sách 12 trang sơ đồ**

| **Trang** | **Nội dung** | **Lớp / Thành phần trọng tâm** |
| --- | --- | --- |
| CD0 | Kiến trúc tổng thể (SA-01 v1.2) | CMP-01..11 (WebFrontend, WebApi, 8 module, BackgroundJobs, PostgreSQL) |
| CD1 | Tổng quan miền (24 lớp ↔ 24 bảng) | Entity, TenantEntity và quan hệ 6 domain |
| CD2 | Identity & Classroom | Organization, User, Membership, AuthSession, Class, Enrollment, ClassSession, SessionNote |
| CD3 | Content (ngân hàng đề) | Exam, ExamSection, QuestionGroup, Question (5 lớp con), AnswerKey, PublishIssue |
| CD4 | Assignment & Attempt | Assignment, Attempt, AttemptAnswer, AnswerChange, SyncAck |
| CD5 | Grading & Platform | BandScale, BandRange, Band, Grade, GradeItem, GradeAnnotation, AIJob, Notification, AuditLog, MediaFile |
| CD6a | AUTH & phân quyền (API-01..03) | AuthController, AuthService, AuthGuard, AccessPolicy, Argon2PasswordHasher, TokenService |
| CD6b | Lớp học & giao bài (CLS, ASG · API-04..17, 24..27) | ClassController, ClassService, EnrollmentService, AssignmentController, AssignmentService, StudentStateResolver |
| CD6c | Soạn đề (EXM · API-18..23) | ExamEditorPage, ExamController, ExamService, PublishValidator, QuestionTypeRegistry, QuestionTypeHandler |
| CD6d | Phòng thi, tự lưu & recovery (TAKE · API-28..31) | ExamRoomPage, AttemptSession, ServerClock, SyncWorker, IndexedDbAnswerStore, AttemptController, AttemptService, CloseExpiredAttemptsJob |
| CD6e | Chấm Writing, AI & kết quả (GRD · API-32..38) | GradingController, GradingService, ReadingScorer, ResultController, ResultService, BandCalculator, AiGradingWorker, LlmClient |
| CD6f | Dashboard, thông báo & lịch job (DSH, NTF · API-39..44) | DashboardController, StudentHomeQuery, ClassDashboardQuery, NotificationController, NotificationService, JobScheduler |

## **3. Đặc tả theo nhóm sơ đồ**

### **CD0–CD1 — Kiến trúc tổng thể & Tổng quan miền**

- **Modular Monolith (SA-01 v1.2):** CMP-01 WebFrontend (SPA React+TS, phòng thi ≥ 1280×720, IndexedDB lưu nháp); CMP-02 WebApi (8 nhóm REST /api/v1, session/Origin guard, ErrorMapper, AuditWriter); CMP-03..10 là 8 module nghiệp vụ dùng chung 1 PostgreSQL; CMP-11 BackgroundJobs chạy cùng backend (không dùng Redis).
- **Lớp gốc miền:** Mọi entity kế thừa Entity(id, createdAt, updatedAt). Các bảng gốc mang org\_id kế thừa TenantEntity (MVP chạy 1 Organization mặc định).

### **CD2–CD5 — Mô hình lớp miền (Domain Model)**

- **Identity & Classroom (CD2):** Membership gắn Role (ADMIN/TEACHER/STUDENT) theo Organization. AuthSession chỉ lưu SHA-256 của token, hạn 24h, thu hồi ngay khi logout. Class dùng archive() thay cho xóa (BR-CLS-02: chặn nếu còn Attempt mở hoặc Assignment chưa quá hạn; ẩn khỏi danh sách lớp đang học nhưng Student vẫn xem lại bài cũ ở chế độ chỉ đọc). Enrollment có UQ(class\_id, student\_id) và xóa mềm qua removedAt (BR-CLS-06: chặn khi còn Attempt mở; nhập lại mã thì kích hoạt lại dòng cũ). SessionNote (SHOULD) chỉ viết sau khi ClassSession.hasEnded().

![Content (CD3): Cây 4 tầng Exam → ExamSection → QuestionGroup](../assets/class-diagram-06-kix-ps5xjpx2oqct.png)

- **Content (CD3):** Cây 4 tầng Exam → ExamSection → QuestionGroup → Question. Question là lớp trừu tượng gồm 5 lớp con (MultipleChoice, TrueFalseNotGiven, GapFill, MatchingHeading SHOULD, Essay) lưu chung bảng questions qua cột type (mcq\_single, tfng, gap\_fill, matching\_heading, essay) và content jsonb. AnswerKey tách riêng ở question\_keys; lock() khóa nội dung và đáp án khi giao bài lần đầu (chỉ còn sửa được title).

![Assignment & Attempt (CD4): Mỗi Assignment (opensAt, dueAt, ](../assets/class-diagram-12-kix-bqew8q9eg5yr.png)

- **Assignment & Attempt (CD4):** Mỗi Assignment (opensAt, dueAt, durationMinutes) cho tối đa 1 Attempt mỗi học sinh — UQ(assignment\_id, student\_id). Attempt cố định startedAt và endsAt = min(startedAt + duration, dueAt), đóng sau closeAt = endsAt + 30s. AttemptAnswer lưu clientTs (suy ra từ anchorToken + elapsedMs, không tin giờ máy) và clientSeq; theo BR-TAKE-04, tải lại/đổi máy sẽ khôi phục Attempt đang mở và giữ bản server nếu timestamp ngang nhau. StudentState (NOT\_OPEN, OPEN, SUBMITTED, GRADED, OVERDUE) được tính động.

![Grading & Platform (CD5): Grade gồm 4 GradeItem (TR, CC, LR,](../assets/class-diagram-02-kix-98x8envxqs0p.png)

- **Grading & Platform (CD5):** Grade gồm 4 GradeItem (TR, CC, LR, GRA); Band 0–9 bước 0,5 làm tròn .25 → .5, .75 → +1.0. BandScale thuộc GRD để quy đổi điểm Reading theo totalQuestions. AIJob (SHOULD) chỉ ghi aiBand/aiComment (tối đa 2 retry trong 90s). Notification (SHOULD) dùng UQ(user\_id, dedupe\_key); AuditLog chỉ INSERT; MediaFile dùng từ Sprint 3 (mới).

![CD6a–CD6f — Lớp thiết kế theo module & API Contract (AC-03 v](../assets/class-diagram-23-kix-rhh6p668gsfs.png)

### **CD6a–CD6f — Lớp thiết kế theo module & API Contract (AC-03 v1.1)**

- **CD6a — AUTH (API-01..03):** AuthController chỉ gồm register, login, logout (AC-03 §3.1 không tạo /auth/me hay /auth/refresh). AuthService dùng Argon2PasswordHasher, TokenService (cookie HttpOnly; Secure; SameSite=Lax, Cache-Control: no-store), AuthGuard (kèm kiểm tra Origin cho mutation) và AccessPolicy kiểm tra quyền ở mọi use case.

![CD6b — CLS & ASG (API-04..17, 24..27): ClassController (crea](../assets/class-diagram-07-kix-7koyof4rxcki.png)

- **CD6b — CLS & ASG (API-04..17, 24..27):** ClassController (createClass, listClasses, getClass, updateClass, archiveClass, regenerateJoinCode, listStudents, removeStudent, createSession, listUpcomingSessions, saveSessionNote, getSessionNote), EnrollmentController (previewJoin: POST /classes/join-preview, joinClass: POST /classes/join với INSERT ON CONFLICT) và JoinCodeGenerator. AssignmentController (createAssignment: POST /assignments, listAssignments, getAssignment, listSubmissions), AssignmentService (kiểm tra đề published và có BandScale phù hợp, thiếu trả 503; khóa đề trong cùng transaction) và StudentStateResolver.

![CD6c — EXM (API-18..23): ExamEditorPage (QuestionFormRegistr](../assets/class-diagram-24-kix-71ao3ggykd2e.png)

- **CD6c — EXM (API-18..23):** ExamEditorPage (QuestionFormRegistry) gọi ExamController (createExam, listExams, getExam, saveDraft: PUT /exams/{examId}/draft, publishExam, updateTitle: PATCH /exams/{examId}/title). ExamService phối hợp PublishValidator, QuestionNumberer và QuestionTypeRegistry (Strategy pattern qua QuestionTypeHandler giúp thêm dạng câu mới không sửa code cũ); QuestionKeyRepository chặn sửa đáp án với 409 khi đề đã khóa.

![CD6d — TAKE (API-28..31): Client có ExamRoomPage, WordCounte](../assets/class-diagram-33-kix-lebl00q1h38j.png)

- **CD6d — TAKE (API-28..31):** Client có ExamRoomPage, WordCounter, AttemptSession, ServerClock, SyncWorker (đồng bộ ≤ 10s), IndexedDbAnswerStore (lưu ≤ 1s). Server có AttemptController (startOrResume, syncAnswers: POST /attempts/{attemptId}/sync, submitAttempt, getAttemptStatus: GET /attempts/{attemptId}/status), AttemptService, StudentExamView (không đọc question\_keys), DbClock, PgAttemptRepository và CloseExpiredAttemptsJob (quét endsAt + 30s mỗi 15s bằng SKIP LOCKED, gọi ReadingScorer).

![CD6e — GRD (API-32..38): GradingController (getWritingWork, ](../assets/class-diagram-31-kix-33fy77cisw0v.png)

- **CD6e — GRD (API-32..38):** GradingController (getWritingWork, saveWritingDraft, publishWritingGrade, requestSuggestion, getSuggestionStatus) và ResultController (getStudentResult, getReadingReview). ReadingScorer là hàm thuần; GradingService dùng BandCalculator, AuditWriter và JobQueue/PgJobQueue để AiGradingWorker gọi LlmClient và SuggestionValidator. ResultService chỉ trả đáp án Reading sau dueAt + 30s và điểm Writing khi đã published.

![CD6f — DSH, NTF & BackgroundJobs (API-39..44): DashboardCont](../assets/class-diagram-01-kix-68cvrbjf04n3.png)

- **CD6f — DSH, NTF & BackgroundJobs (API-39..44):** DashboardController (getStudentHome: GET /dashboard/student-home, getClassDashboard, getStudentProgress, exportClassScores: GET /classes/{classId}/scores.csv chống CSV injection), NotificationController (listNotifications, markRead), các query đọc qua read port (StudentHomeQuery, ClassDashboardQuery, ProgressQuery, GradebookCsvExporter), NotificationService và JobScheduler (CloseExpiredAttemptsJob, DueReminderJob, AiGradingWorker).

![4. Quyết định thiết kế trọng tâm](../assets/class-diagram-05-kix-gi3vi2zft45t.png)

## **4. Quyết định thiết kế trọng tâm**

- **Tách đáp án & bảo mật:** AnswerKey nằm ở question\_keys, tách khỏi questions; mọi DTO gửi về trình duyệt của Student (ExamPaper, ResultView trước dueAt + 30s) không bao giờ chứa đáp án.
- **Idempotency & đồng bộ:** Dùng operationKey cho API-28/29/30/37 và header Idempotency-Key cho API-04/09/14/18/24/34; đồng bộ trả SyncAck với outcomes\[\] (APPLIED, DUPLICATE, SUPERSEDED, REJECTED).
- **Thời gian & projection điểm:** DB now() là nguồn giờ duy nhất cho API và worker; Grade là nguồn chân lý điểm Writing (attempts.band chỉ là projection phục vụ hiển thị/dashboard).
- **Mở rộng & vận hành:** Strategy pattern (QuestionTypeHandler) cho câu hỏi jsonb; hàng đợi AI chạy trực tiếp trên ai\_jobs + FOR UPDATE SKIP LOCKED (không Redis); toàn bộ luồng MUST chạy bình thường khi tắt dịch vụ AI.
