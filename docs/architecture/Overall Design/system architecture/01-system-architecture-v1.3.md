# System Architecture — Nền tảng luyện thi IELTS (MVP)

| Thuộc tính | Giá trị |
|---|---|
| Document ID | SA-01 |
| Version | 1.3 |
| Trạng thái | Phần Sprint 3 (mới) đã được PO duyệt ngày 27/12/2026 (CR-10), chưa triển khai. Phần MVP giữ như v1.2 |
| Ngày | 26/11/2026 |
| Nguồn yêu cầu duy nhất | `EdTech Ielts & SAT final cuoi cung .docx` (97 trang) |
| Tài liệu kế tiếp | API Contract → Sequence Diagram (sau khi duyệt từng tài liệu); Class Diagram do thành viên khác phụ trách |
| Revision 1.1 | Làm rõ diagram tổng: frontend subcomponents, API groups và mapping đến backend; không đổi 11 component chính hoặc quy tắc nghiệp vụ. |
| Revision 1.2 | Thay đổi theo FR-TAKE-07, NFR-REL-03 và ERD v1; giữ 11 component và tên nhóm giao tiếp. Baseline v1.1 được giữ riêng; chưa sửa API/Sequence/Class Diagram. |
| Cập nhật 02/12/2026 | Đồng bộ stack và hosting đã chốt (AGENTS.md, constitution): Vite + React + TypeScript trên Vercel; Node.js + Express + TypeScript trên Railway; PostgreSQL qua Supabase (local: Docker Compose) + Prisma. Sửa ADR-02, diagram §4, §9, ASM-19, RSK-03 và review gate; không đổi component, quy tắc nghiệp vụ hay luồng. |
| Revision 1.3 (27/12/2026) | Theo CR-10: thêm Listening, Speaking và Writing Task 1. Thêm ADR-11 đến ADR-16, component `MediaManagement` (CMP-12), nhóm `MediaApi`, hai frontend subcomponent, kho file riêng tư và ba luồng ở §7.8. Không đổi luồng Reading và Writing Task 2 đang có. Nội dung của v1.2 xem trong lịch sử Git. |

## 1. Mục đích, phạm vi và căn cứ

Tài liệu xác định kiến trúc logic và triển khai, ranh giới component, quyền sở hữu dữ liệu, giao tiếp, các quyết định kỹ thuật và cách đáp ứng yêu cầu. Đây là thiết kế đề xuất, không phải mô tả hệ thống đã được xây dựng. Chi tiết class, method signature, endpoint và sequence sẽ được xác lập ở các tài liệu sau; không tạo hợp đồng API hoàn chỉnh ở bước này.

**Nguồn tham chiếu nội bộ:** tất cả số trang sau đây thuộc cùng một file đính kèm, không phải tài liệu riêng hay phiên bản cũ.

| Ký hiệu | Phần trong description | Vị trí |
|---|---|---|
| PD | Product Description | Trang 1–3 |
| SRS | Software Requirements Specification | Trang 7–18 |
| WF | Working with the specs | Trang 19–21 |
| SH | Stakeholder Analysis | Trang 23–27 |
| BR | Business Rules | Trang 28–39 |
| FS | Feasibility Report | Trang 40–43 |
| UC | Use Case Specification | Trang 44–56 |
| FRD / NFR | Functional / Non-Functional Requirements | Hai phần sau Use Case Specification |
| ERD | Database Design – ERD v1 | Phần cuối, sơ đồ domain trang 94–97; §1–12 |

Khi xác định yêu cầu bắt buộc, ưu tiên mã và nội dung SRS/FRD/NFR trong chính file; dùng UC/BR để cụ thể hóa luồng và ngoại lệ, PD để xác định ưu tiên, ERD v1 làm căn cứ lưu trữ vật lý. Các đề xuất/câu hỏi mở trong BR/ERD không tự động thành MUST. Baseline SA-01 v1.1 chỉ dùng để giữ quyết định thiết kế còn phù hợp, không là nguồn requirement. Nếu các phần khác nhau, ghi cách diễn giải tại §12, không sửa nguồn. Các ký hiệu `CMP-*`, `ADR-*`, `ASM-*`, `RSK-*` là định danh thiết kế mới, không phải requirement ID gốc.

### 1.1. Phạm vi thiết kế

Ứng dụng web cho giáo viên IELTS độc lập/lớp nhỏ: quản lý lớp, soạn đề Reading và Writing Task 2, giao bài, làm bài mô phỏng IELTS on Computer, tự chấm Reading, chấm Writing theo rubric. Baseline MVP bao phủ 35 FR MUST + 8 FR SHOULD và 13 NFR MUST + 5 NFR SHOULD. SHOULD được thiết kế dưới dạng mở rộng có điều kiện, ưu tiên GRD-07 và DSH-02; không cam kết triển khai cả tám SHOULD. Khi tắt các phần SHOULD, các chức năng MUST vẫn hoạt động.

**Sprint 3 (mới), CR-10:** thêm soạn, giao, làm, chấm và xem lại Listening và Speaking; thêm Writing Task 1 có hình và đề Writing hai task. Phần này có 18 FR MUST, 4 FR SHOULD, 6 NFR MUST và 2 NFR SHOULD, đưa tổng số lên 65 FR (53 MUST, 12 SHOULD) và 26 NFR (19 MUST, 7 SHOULD). Matching Information, Matching Features, chọn nhiều đáp án và gắn nhãn hình là SHOULD.

Ngoài phạm vi: SAT, AI chấm Speaking, đề thi thử gộp 4 kỹ năng, nói trực tiếp với giám khảo, AI Smart Parser, highlight/ghi chú passage, flashcard/quiz từ vựng, sửa hồ sơ/đổi mật khẩu, nhận xét inline, phụ huynh, thanh toán, thông báo email/Zalo, ứng dụng di động, multi-tenant đầy đủ. Matching Headings vẫn thuộc SHOULD (FR-EXM-06).

### 1.2. Drivers kiến trúc

| Driver | Hệ quả thiết kế | Nguồn |
|---|---|---|
| Nhóm 4–5 sinh viên, hạ tầng miễn phí | Một backend dạng modular monolith, một DB; không đòi hỏi message broker riêng | SRS §2.4 |
| Server là thẩm quyền về thời gian và quyền truy cập | Server kiểm tra role, owner, enrollment, cutoff; không dựa vào giờ tường của client | FR-AUTH-03, NFR-TIME-01..02 |
| Phòng thi không mất dữ liệu khi mất mạng giữa phiên | Lưu IndexedDB, cache phòng thi an toàn, flush trước rời trang, khôi phục cùng Attempt và hợp nhất bản mới nhất khi reload/đổi máy | FR-TAKE-06..07, NFR-REL-01..03 |
| Tự đóng bài dù trình duyệt đã đóng | BackgroundJobs với lịch bền vững trong DB, phục hồi sau restart | FR-TAKE-09, NFR-TIME-02 |
| Đáp án/điểm nháp không được lộ | Projection theo actor, deadline và trạng thái công bố ở server | FR-GRD-05..06, NFR-SEC-02 |
| AI không chặn nghiệp vụ chính | Xử lý bất đồng bộ, timeout, validate, retry hữu hạn, manual fallback | FR-GRD-07, NFR-PERF-02, NFR-SEC-04 |
| p95 < 500 ms ở dữ liệu 50 học sinh × 20 bài | Truy vấn có chỉ mục, transaction ngắn, không gọi AI trong request chính | NFR-PERF-01 |
| API có tài liệu, dễ kiểm thử/triển khai | REST, contract versioning, CI, seed demo | NFR-MNT-01..02, NFR-DEP-01 |
| Audio, hình và bản ghi giọng nói phải riêng tư, lớn hơn giới hạn yêu cầu của backend | Kho file riêng tư; trình duyệt tải lên và mở trực tiếp bằng link có hạn, server kiểm tra quyền và file thật | FR-EXM-08, NFR-SEC-05..06 |
| Không mất bài nghe, bài nói khi mạng yếu | Tải xong audio trước khi phát; ghi âm theo khúc xuống máy rồi mới gửi; đăng ký bản ghi trước, file đến sau | FR-TAKE-11..15, NFR-REL-04..05, NFR-TIME-03 |

## 2. Architecture decisions

Các quyết định sau là đề xuất kỹ thuật, không phải công nghệ được description bắt buộc. Chọn phương án đơn giản, có thể thay đổi qua quy trình duyệt. Riêng stack (ADR-02) và hosting (§9) đã được nhóm chốt theo AGENTS.md và constitution.

| ID | Quyết định | Lý do / trade-off |
|---|---|---|
| ADR-01 | Modular Monolith + Layered Architecture | Một codebase backend, module nghiệp vụ tách rõ, transaction nội bộ; triển khai đơn giản hơn microservices. Đổi lại các module cùng vòng đời phát hành. |
| ADR-02 | Vite + React + TypeScript (Vercel); Node.js + Express + TypeScript (Railway); PostgreSQL (Supabase trên cloud, Docker Compose khi chạy local) + Prisma | Dùng chung ngôn ngữ, DB quan hệ hỗ trợ constraint và transaction. Description không yêu cầu ORM; stack và nơi triển khai đã được nhóm chốt (AGENTS.md, constitution). |
| ADR-03 | HTTPS, REST/JSON, prefix `/api/v1`; OpenAPI 3.1 | Hợp đồng rõ ràng giữa frontend/backend, dễ test. Không yêu cầu WebSocket; polling đủ cho AI và notification. |
| ADR-04 | Session opaque do server quản lý, cookie HttpOnly, Secure (HTTPS), SameSite=Lax; hash mật khẩu Argon2id có salt | Logout thu hồi được ngay; session tuyệt đối 24 giờ. CSRF protection cho mutation, không lưu token trong localStorage. |
| ADR-05 | IndexedDB + cache shell/safe exam data, best-effort flush, server-anchored monotonic timer, last-write-wins theo ERD §7 | Khôi phục cùng Attempt và thời gian còn lại; không mất bản local khi reload. Offline cold reload cần cache và không thể xác thực thời gian tuyệt đối khi mất anchor; xem ASM-22. |
| ADR-06 | BackgroundJobs chạy bằng code backend, lịch và job state bền vững trong PostgreSQL | Không cần Redis/RabbitMQ; worker phải có khả năng chạy không phụ thuộc request. Dùng lease/locking và xử lý idempotent. |
| ADR-07 | Một DB, mỗi module sở hữu nhóm dữ liệu; chỉ giao tiếp qua service/port | Tránh truy cập repository của module khác; cho phép transaction xuyên module có kiểm soát. Không dùng nhiều DB hay network call nội bộ. |
| ADR-08 | Vitest (unit/integration), Playwright (E2E); CI quét secret, kiểm tra contract và coverage | Đáp ứng yêu cầu bảo trì, nghiệm thu và kiểm thử luồng thi. |
| ADR-09 | UTC/timestamptz; DB `now()` là nguồn giờ có thẩm quyền; hiển thị theo `organizations.timezone` (Asia/Ho_Chi_Minh mặc định) | Theo ERD §1, §7, §12; không tin giờ tường client. |
| ADR-10 | Một organization mặc định trong MVP; `users` toàn cục, `org_members` lưu vai trò, org_id tại bảng gốc | Theo ERD §2/4; scope org + ownership/enrollment bắt buộc; không cung cấp chọn tenant, admin hay RLS đầy đủ trong MVP. |
| ADR-11 | Lưu file ở Supabase Storage, chế độ riêng tư. Code chỉ gọi qua cổng `StoragePort` | Đã dùng Supabase nên không thêm nhà cung cấp. Máy cá nhân và CI dùng kho giả vì Docker Compose chỉ có PostgreSQL. |
| ADR-12 | Trình duyệt tải lên và mở file trực tiếp bằng link có hạn | Backend giới hạn mỗi yêu cầu 4 MB, audio tới 50 MB. Đổi lại, trình duyệt làm việc thêm với một địa chỉ ngoài Vercel. |
| ADR-13 | Mỗi kỹ năng có một bộ xử lý riêng; kỹ năng lạ thì báo lỗi | Thêm kỹ năng không đụng luồng Reading và Writing. |
| ADR-14 | Thêm module `MediaManagement` (CMP-12), sở hữu bảng `media_files` | v1.2 dành bảng này cho ExamManagement, nhưng nay lượt làm bài cũng có file. |
| ADR-15 | Bản ghi đăng ký trước khi đóng bài, file được đến sau tối đa 15 phút. Không mở lại bài đã nộp | Giữ đúng giờ thi mà không mất bài vì mạng chậm. |
| ADR-16 | Listening và Speaking có cờ bật tắt riêng (`FEATURE_LISTENING`, `FEATURE_SPEAKING`), mặc định tắt | Kỹ năng chưa đạt không chặn phát hành. |

## 3. System context

### 3.1. Actor registry

Tên kỹ thuật dưới đây được giữ xuyên suốt các tài liệu sau. `Guest` là người chưa xác thực, không phải giá trị role lưu trong User. Teacher và Student là hai role được phép đăng ký trong `org_members` của organization mặc định. ERD có giá trị admin để mở rộng, không thêm actor/API admin trong MVP.

| Actor | Trách nhiệm | Use case / yêu cầu |
|---|---|---|
| `Guest` | Đăng ký, đăng nhập | UC-01, FR-AUTH-01..02 |
| `Teacher` | Quản lý lớp, soạn đề, giao bài, theo dõi nộp, chấm Writing và Speaking, thống kê | UC-02, UC-04, UC-05, UC-07; FR-DSH-02..04 (SHOULD) |
| `Student` | Tham gia lớp, xem lịch/bài, làm bài, xem điểm | UC-03, UC-06, UC-08; FR-DSH-01 |
| `AIService` | Dịch vụ LLM bên ngoài, trả gợi ý Writing; không ghi hoặc công bố điểm | UC-07 extension, FR-GRD-07 (SHOULD) |

Google Meet/Zoom là đích của hyperlink do Teacher nhập, không phải tích hợp backend hay actor nghiệp vụ mới. BackgroundJobs là component nội bộ, không phải actor người dùng.

### 3.2. Context diagram (PlantUML)

```plantuml
@startuml
left to right direction
skinparam shadowing false
actor Guest
actor Teacher
actor Student
rectangle "IELTS Learning Platform\n(MVP Web Application)" as System
rectangle "AIService\n<<external, SHOULD>>" as AI
rectangle "Google Meet / Zoom\n<<external link only>>" as Meeting
Guest --> System : Register / login
Teacher --> System : Manage / assign / grade
Student --> System : Join / take / view results
System ..> AI : Writing suggestion (optional)
Student ..> Meeting : Open saved URL in browser
note bottom of System
  Reading, Listening, Writing Task 1 and 2, Speaking
  No direct meeting API integration
end note
@enduml
```

## 4. Logical architecture

### 4.0. Overall architecture overview diagram

Sơ đồ tổng thể hiện ba tầng giao tiếp cụ thể: **frontend feature subcomponent → API group trong WebApi → backend business component**. Không gộp mọi lời gọi thành một mũi tên WebFrontend → WebApi. Các đường xuyên tầng là các kênh request/response logic qua HTTPS/REST, không phải truy cập trực tiếp service hoặc DB.

```plantuml
@startuml
skinparam shadowing false
skinparam componentStyle rectangle
skinparam packageStyle rectangle
left to right direction
skinparam defaultFontSize 12
skinparam nodesep 28
skinparam ranksep 65

actor Guest
actor Teacher
actor Student

package "WebFrontend (CMP-01)\nVite + React + TypeScript / Browser" as FE {
  component "AuthUI\nRegister / login / logout" as F_AUTH
  component "ClassUI\nClasses / enrollment / sessions" as F_CLS
  component "ExamEditorUI\nAuthoring for 4 skills / media upload" as F_EXM
  component "AssignmentUI\nAssign / list / submissions" as F_ASG
  component "ExamRoomUI\nReading / Writing / Listening / Speaking room\nTimer / navigation / word count" as F_TAKE
  component "ListeningPlayer\nPreload / play once / position" as F_LIS #E3F2E6
  component "SpeakingRecorder\nRecord / local chunks / resend" as F_SPK #E3F2E6
  component "AttemptSyncClient\nAutosave / flush / restore / merge" as F_SYNC
  component "GradingUI\nWriting and Speaking rubric / draft / publish\nAI suggestion (SHOULD)" as F_GRD
  component "ResultUI\nResults for 4 skills" as F_RESULT
  component "DashboardUI\nStudent home / optional statistics" as F_DSH
  component "NotificationUI\nBell / read status\n<<SHOULD>>" as F_NTF #FFF3DC
  database "BrowserStorage\nIndexedDB / scoped safe snapshot" as Local
  component "Service Worker\nCached exam shell (ASM-22)" as Cache
  F_TAKE --> Cache : offline shell
  F_TAKE --> F_SYNC : draft changes / flush
  F_SYNC --> Local : persist / restore draft
  F_TAKE --> F_LIS
  F_TAKE --> F_SPK
  F_SPK --> Local : audio chunks
}

package "Backend — Modular Monolith" as BE {
  package "WebApi (CMP-02)\nHTTPS REST/JSON / api/v1\nSession + CSRF + validation + DTO" as API {
    component "AuthApi" as A_AUTH
    component "ClassApi" as A_CLS
    component "ExamApi" as A_EXM
    component "AssignmentApi" as A_ASG
    component "AttemptApi" as A_TAKE
    component "GradingApi" as A_GRD
    component "MediaApi" as A_MED #E3F2E6
    component "DashboardApi" as A_DSH
    component "NotificationApi\n<<SHOULD>>" as A_NTF #FFF3DC
  }
  package "Business Components" as DOMAIN {
    component "AuthManagement" as AUTH
    component "ClassManagement" as CLS
    component "ExamManagement" as EXM
    component "AssignmentManagement" as ASG
    component "AttemptManagement" as TAKE
    component "GradingManagement" as GRD
    component "MediaManagement" as MED #E3F2E6
    component "DashboardManagement" as DSH
    component "NotificationManagement\n<<SHOULD>>" as NTF #FFF3DC
  }
  component "BackgroundJobs\nDurable scheduler / worker" as JOB
}

database "PostgreSQL\n26 tables / DB clock" as DB
database "Private file storage\n(Supabase Storage)" as STO #E3F2E6
cloud "AIService\n<<external, SHOULD>>" as AI
cloud "Google Meet / Zoom\n<<external link only>>" as Meeting

Guest --> F_AUTH
Teacher --> FE : Teacher screens
Student --> FE : Student screens
F_CLS ..> Meeting : Student opens saved URL

F_AUTH --> A_AUTH : register / login / logout
F_CLS --> A_CLS : class / join / schedule / notes
F_EXM --> A_EXM : draft / edit / publish
F_ASG --> A_ASG : assign / list / submissions
F_ASG --> A_CLS : select owned class
F_ASG --> A_EXM : select published exam
F_TAKE --> A_TAKE : start / resume / submit
F_SYNC --> A_TAKE : autosave / restore sync / status
F_GRD --> A_GRD : rubric / draft / publish / AI
F_EXM --> A_MED : upload audio / image
F_LIS --> A_TAKE : playback position
F_SPK --> A_TAKE : register recording
F_LIS --> A_MED : signed audio link
F_SPK --> A_MED : confirm upload
F_GRD --> A_MED : signed recording link
F_RESULT --> A_MED : signed audio / recording link
F_EXM ..> STO : direct upload
F_SPK ..> STO : direct upload
F_LIS ..> STO : direct download
F_RESULT --> A_GRD : score / answer review
F_DSH --> A_DSH : home / statistics / CSV
F_NTF ..> A_NTF : list / mark read

A_AUTH --> AUTH
A_CLS --> CLS
A_EXM --> EXM
A_ASG --> ASG
A_TAKE --> TAKE
A_GRD --> GRD
A_MED --> MED
A_DSH --> DSH
A_NTF ..> NTF

AUTH --> DB
CLS --> DB
EXM --> DB
ASG --> DB
TAKE --> DB
GRD --> DB
MED --> DB
MED --> STO : sign / verify / delete
NTF ..> DB
JOB --> DB : due attempts / job state
JOB --> TAKE : finalize due attempts
JOB --> MED : clean up files
JOB ..> GRD : AI jobs
JOB ..> NTF : reminders / events
GRD ..> AI : async suggestion

note bottom of DSH
  Read-only aggregation via
  module query ports (see section 5).
  No direct database access.
end note
legend bottom
  Solid arrow: core logical call or data access
  Dashed arrow: optional feature, external hyperlink
  or direct file transfer with a signed link
  Green: added for Sprint 3 (new), CR-10
  UI/API links are logical REST request/response channels.
  All protected requests use shared WebApi middleware.
  Backend module-to-module calls: see section 5.
endlegend
@enduml
```

**Cách đọc:** `WebFrontend` và `WebApi` vẫn là hai component chính CMP-01 và CMP-02; các hộp UI/client và API group bên trong là phân rã logic, không phải component triển khai độc lập. Một API group có thể chứa nhiều controller/operation; các tên `*Api` ở đây là tên nhóm giao diện, không phải class hay URL đã chốt. Đường nối Teacher/Student vào WebFrontend biểu thị truy cập giao diện; quyền cụ thể theo bảng dưới và FR-AUTH-03. Mọi request được bảo vệ đều qua session/CSRF (CSRF cho mutation), role và object-level authorization ở server. Nét đứt đánh dấu tính năng tùy chọn hoặc hyperlink ngoài; phần SHOULD trong nhóm có cả MUST và SHOULD được ghi riêng ở mapping. Các dependency nội bộ backend chi tiết được giữ tại §5 để không làm rối sơ đồ tổng.

#### Frontend–API–Backend mapping (canonical subcomponent/interface names)

| Frontend subcomponent | Actor | API group (WebApi) | Backend business component | Logical operations | Trace |
|---|---|---|---|---|---|
| `AuthUI` | Guest; Teacher, Student (logout) | `AuthApi` | `AuthManagement` | Đăng ký, đăng nhập, đăng xuất | FR-AUTH-01..03 |
| `ClassUI` | Teacher, Student | `ClassApi` | `ClassManagement` | Teacher quản lý lớp, mã, học sinh, buổi học; Student xem trước/xác nhận tham gia, xem lịch; SessionNote (SHOULD) | FR-CLS-01..07 |
| `ExamEditorUI` | Teacher | `ExamApi` | `ExamManagement` | Tạo/sửa/lưu nháp/xuất bản đề, nhóm câu và đánh số; đề Listening, Speaking và Writing hai task; các dạng câu mới (SHOULD) | FR-EXM-01..14 |
| `AssignmentUI` | Teacher, Student | `AssignmentApi` | `AssignmentManagement` | Giao bài, Teacher xem danh sách nộp; Student xem bài được giao và trạng thái | FR-ASG-01..04 |
| `AssignmentUI` | Teacher | `ClassApi`, `ExamApi` | `ClassManagement`, `ExamManagement` | Đọc danh sách lớp sở hữu đang active và đề published của Teacher để chọn khi giao bài | FR-CLS-01, FR-EXM-04, FR-ASG-01, FR-AUTH-03 |
| `ExamRoomUI` | Student | `AttemptApi` | `AttemptManagement` | Start/resume, lấy đề an toàn + answers/startedAt/serverNow/endsAt, xác nhận/nộp tay hoặc client tự nộp; kết quả Reading trả theo nghiệp vụ submit | FR-TAKE-01..05, FR-TAKE-07..10, FR-GRD-01, NFR-TIME-01..02 |
| `AttemptSyncClient` | Student (qua ExamRoomUI) | `AttemptApi` | `AttemptManagement` | Autosave, flush trước rời trang/nộp, restore, merge theo clientTs và retry theo clientSeq | FR-TAKE-06..07, FR-TAKE-09, NFR-REL-01..03, NFR-TIME-02 |
| `ListeningPlayer` | Student (qua ExamRoomUI) | `AttemptApi`, `MediaApi` | `AttemptManagement`, `MediaManagement` | Thử loa, tải trước audio, phát một lần, ghi và khôi phục vị trí nghe | FR-TAKE-11..12, NFR-REL-05, NFR-PERF-05 |
| `SpeakingRecorder` | Student (qua ExamRoomUI) | `AttemptApi`, `MediaApi` | `AttemptManagement`, `MediaManagement` | Thử micro, thu theo từng câu, lưu khúc xuống máy, đăng ký và gửi lại bản ghi | FR-TAKE-13..15, NFR-REL-04, NFR-TIME-03, NFR-USA-03 |
| `ExamEditorUI`, `GradingUI`, `ResultUI` | Teacher, Student | `MediaApi` | `MediaManagement` | Tải audio, hình cho đề; mở audio, hình và bản ghi bằng link có hạn | FR-EXM-08, FR-GRD-09..11, NFR-SEC-05..06 |
| `GradingUI` | Teacher | `GradingApi` | `GradingManagement` | Mở bài Writing hoặc Speaking đã nộp, lưu nháp rubric, công bố, gửi yêu cầu/xem trạng thái AI (SHOULD) | FR-GRD-02..05, FR-GRD-07, FR-GRD-10..13, NFR-PERF-02, NFR-SEC-04 |
| `ResultUI` | Student | `GradingApi` | `GradingManagement` | Đọc điểm Reading; đáp án sau deadline + 30 giây ân hạn; Listening như Reading, kèm transcript; Writing và Speaking chỉ hiện điểm công bố | FR-GRD-01, FR-GRD-05..06, FR-GRD-08..09, FR-GRD-11, FR-GRD-14, NFR-SEC-02 |
| `DashboardUI` | Student; Teacher (SHOULD) | `DashboardApi` | `DashboardManagement` | Student home (bài sắp đến hạn, lịch sắp tới); thống kê lớp, tiến bộ, CSV (SHOULD; tiến bộ cho cả Student) | FR-DSH-01..04, NFR-PERF-04 |
| `NotificationUI` | Student | `NotificationApi` | `NotificationManagement` | Chuông thông báo, danh sách, đánh dấu đã đọc (SHOULD) | FR-NTF-01..02, ASM-15 |

**Luồng đặc biệt và giới hạn ranh giới:**

- `AssignmentUI` gọi ba nhóm API khác nhau: `ClassApi` và `ExamApi` để lấy dữ liệu lựa chọn, `AssignmentApi` để giao bài và theo dõi nộp. Không ghép các truy vấn này thành quyền truy cập tùy ý vào dữ liệu lớp/đề.
- `ExamRoomUI` sở hữu các vùng giao diện Reading/Writing, timer hiển thị từ mốc server, navigation/review flag, word count và hộp thoại xác nhận. `AttemptSyncClient` chịu trách nhiệm lưu IndexedDB, khôi phục/hợp nhất local-server và tự đồng bộ qua `AttemptApi`; cả hai thuộc CMP-01. Khi nộp, ExamRoomUI phối hợp flush dữ liệu pending theo §7.3–7.4 và gọi nghiệp vụ submit. Không gọi `ExamApi` để lấy đáp án hay `GradingApi` để chấm Reading trực tiếp. `AttemptManagement` lấy đề an toàn qua ExamManagement và gọi nghiệp vụ chấm Reading của GradingManagement ở server.
- `GradingUI` mở từ danh sách nộp của AssignmentUI; dữ liệu bài Writing/rubric được phục vụ qua GradingApi. `ResultUI` mở từ danh sách bài/kết quả, cũng gọi GradingApi nhưng response được chiếu theo quyền Student và mốc deadline + 30 giây ân hạn. Hai UI không dùng chung DTO có dữ liệu nháp/đáp án trái quyền.
- `DashboardUI` gọi DashboardApi để nhận dữ liệu tổng hợp; DashboardManagement lấy dữ liệu qua read ports của các module nguồn (§5), không truy cập trực tiếp PostgreSQL và không bắt frontend gọi nhiều API để tự tổng hợp.
- Student mở link Google Meet/Zoom từ ClassUI bằng browser, không có API tích hợp họp. AI chỉ được gọi từ GradingManagement ở backend; job xử lý nền qua BackgroundJobs. BrowserStorage chỉ lưu draft/pending data theo §6–7, không chứa answer key. Không có kết nối frontend → PostgreSQL/AIService hoặc frontend → BackgroundJobs.

Các tên trong mapping này được giữ cho Class Diagram, API Contract và Sequence Diagram sau khi SA-01 được duyệt. Mỗi class nội bộ vẫn có duy nhất một ownerComponent từ §4.2; nếu thuộc một frontend subcomponent hoặc API group, ghi thêm nhóm con để truy vết. API Contract sẽ gắn từng endpoint/operationId vào một API group và business operation phù hợp; URI/method cụ thể chưa được chốt tại bước Architecture. Các thao tác UI-only (đổi bố cục, điều hướng câu, đếm từ, cảnh báo timer) không sinh endpoint riêng.

### 4.1. Component diagram

```plantuml
@startuml
skinparam componentStyle rectangle
skinparam shadowing false
skinparam packageStyle rectangle
left to right direction
node "User browser" {
  component "WebFrontend" as FE
  database "BrowserStorage\n(IndexedDB)" as Local
  FE --> Local : draft / pending changes
}
node "Backend deployment\n(Modular Monolith)" {
  component "WebApi" as API
  package "Business modules" {
    component "AuthManagement" as AUTH
    component "ClassManagement" as CLS
    component "ExamManagement" as EXM
    component "AssignmentManagement" as ASG
    component "AttemptManagement" as TAKE
    component "GradingManagement" as GRD
    component "MediaManagement" as MED
    component "DashboardManagement" as DSH
    component "NotificationManagement\n<<SHOULD>>" as NTF
  }
  component "BackgroundJobs" as JOB
  API --> AUTH
  API --> CLS
  API --> EXM
  API --> ASG
  API --> TAKE
  API --> GRD
  API --> MED
  API --> DSH
  API ..> NTF
  JOB --> TAKE : finalize due
  JOB --> MED : clean up files
  JOB ..> GRD : AI jobs (SHOULD)
  JOB ..> NTF : reminders (SHOULD)
}
database "PostgreSQL\n(module-owned data)" as DB
database "Private file storage" as STO
rectangle "AIService\n<<external, SHOULD>>" as AI
FE --> API : HTTPS / REST JSON
AUTH --> DB
CLS --> DB
EXM --> DB
ASG --> DB
TAKE --> DB
GRD --> DB
MED --> DB
MED --> STO : sign / verify / delete
FE ..> STO : direct transfer, signed link
JOB --> DB : due attempts / job state
NTF ..> DB
GRD ..> AI : asynchronous requests
note bottom of DSH
  Read-only via module query ports
  No independent source of truth
end note
@enduml
```

Hình trên mô tả ranh giới component và truy cập hạ tầng. Quan hệ gọi nghiệp vụ chi tiết nằm tại §5, không hàm ý mọi component kết nối trực tiếp DB bằng cùng repository. Đường nét đứt biểu thị phần tùy chọn hoặc liên kết ngoài; Database và BrowserStorage là tài nguyên hạ tầng, không phải module sở hữu class nghiệp vụ.

### 4.2. Component registry (canonical names)

| ID | Component | Trách nhiệm / interface logic | Ưu tiên |
|---|---|---|---|
| CMP-01 | `WebFrontend` | Màn hình Guest/Teacher/Student; exam editor; phòng thi; local draft, timer display, sync, kết quả; gọi WebApi | MUST + SHOULD theo màn hình |
| CMP-02 | `WebApi` | HTTP routing/controllers, session/CSRF middleware, validation, DTO/projection, phối hợp các service, mapping lỗi, audit writer nội bộ | MUST |
| CMP-03 | `AuthManagement` (AUTH) | Register, login/logout, session, tra cứu User, kiểm tra danh tính/role | MUST |
| CMP-04 | `ClassManagement` (CLS) | Class, mã tham gia, Enrollment, ClassSession, quyền owner/member, SessionNote tùy chọn | MUST + SHOULD |
| CMP-05 | `ExamManagement` (EXM) | Exam authoring cho 4 kỹ năng, Passage, part, task, QuestionGroup, Question, validation/publish/lock; exam snapshot an toàn cho Student | MUST + SHOULD |
| CMP-06 | `AssignmentManagement` (ASG) | Giao đề, khung thời gian, eligibility, trạng thái bài được giao và danh sách nộp qua dữ liệu tổng hợp | MUST |
| CMP-07 | `AttemptManagement` (TAKE) | Start/resume, sync, latest valid update wins, cutoff, manual/auto submission, lưu câu trả lời, vị trí nghe, đăng ký bản ghi và điểm Reading, Listening | MUST |
| CMP-08 | `GradingManagement` (GRD) | Tính điểm Reading và Listening, WritingGrade (từng task, band có trọng số), SpeakingGrade, rubric, publish, result visibility, AI suggestion job state/adapter | MUST + SHOULD |
| CMP-09 | `DashboardManagement` (DSH) | Trang chủ Student; dashboard lớp, progress, CSV qua read ports | MUST + SHOULD |
| CMP-10 | `NotificationManagement` (NTF) | In-app notification, nhắc hạn, chống trùng, quyền người nhận | SHOULD |
| CMP-11 | `BackgroundJobs` | Lịch đóng Attempt, worker, lease/retry/recovery; dọn file chưa xác nhận; thực thi AI, reminder và xóa bản ghi quá hạn nếu bật | MUST + SHOULD |
| CMP-12 | `MediaManagement` (MED) | Cấp link tải lên và link mở có hạn, kiểm tra file thật, quản lý vòng đời file. Hỏi quyền qua ExamManagement hoặc AttemptManagement; gọi kho file qua `StoragePort` | MUST + SHOULD |

### 4.3. Layers và ownership của class

- **Presentation:** WebFrontend sở hữu class/module UI, browser storage adapter, timer/sync client. Không chứa answer key, điểm Writing nháp hoặc logic phân quyền có tính thẩm quyền.
- **HTTP adapter:** WebApi sở hữu controller, request/response DTO, HTTP middleware, error mapper và phối hợp use case liên module khi cần. Không truy cập bảng nghiệp vụ trực tiếp; audit writer nội bộ là adapter dùng chung, chỉ ghi audit_logs qua port trong transaction nghiệp vụ.
- **Application/domain:** chín business component sở hữu service, entity, value object, enum, policy và repository interface/implementation của miền mình. Controller gọi service, không gọi repository. Domain không phụ thuộc HTTP hoặc UI.
- **Infrastructure:** Prisma/SQL adapter của từng miền nằm trong component sở hữu repository; BackgroundJobs sở hữu scheduler, job runner và job-store adapter. DB là hạ tầng dùng chung, không cấp quyền truy cập dữ liệu xuyên module tùy ý.

Class Diagram sẽ ghi đúng một `ownerComponent` cho mọi class được mô hình hóa, bao gồm controller, DTO, port, adapter và enum. Class kỹ thuật dùng chung HTTP thuộc WebApi; class dùng chung job thuộc BackgroundJobs. Thư viện ngoài không được coi là class nội bộ. Các tên class chi tiết chưa chốt ở tài liệu này. Tên frontend subcomponent và API group ở §4.0 là phân rã logic chuẩn để phân nhóm class, không thay thế ownerComponent CMP-01/CMP-02.

## 5. Component interfaces và dependencies

Đây là danh mục giao tiếp logic, không phải danh sách endpoint. Mapping cụ thể từ frontend subcomponent đến API group và business component nằm tại §4.0. Tất cả mutation phải xác thực actor (trừ register/login), kiểm tra role/owner/membership ở server; service nghiệp vụ kiểm tra lại điều kiện dữ liệu trong transaction khi có race. Read port chỉ trả dữ liệu cần dùng, không trao repository/ORM entity ra ngoài module.

| Caller | Callee | Purpose / data exchanged |
|---|---|---|
| WebFrontend | WebApi | HTTP request/response; session cookie; serverNow; DTO không chứa bí mật trái quyền |
| WebApi | AuthManagement | Xác thực, session, role, identity cho các request |
| WebApi | ClassManagement | Class/session/enrollment CRUD theo FR; check owner/member; preview và confirm join |
| WebApi | ExamManagement | Draft, edit, reorder, publish; dữ liệu đề theo quyền Teacher |
| WebApi | AssignmentManagement | Tạo assignment, danh sách, status và submissions projection |
| WebApi | AttemptManagement | Start/resume, autosave, status, submit; bản làm theo quyền |
| WebApi | GradingManagement | Writing grade draft/publish; result projection; AI request/status |
| WebApi | MediaManagement | Xin link tải lên, xác nhận file, xin link mở |
| WebApi | DashboardManagement | Student home; class statistics/progress/CSV nếu bật |
| WebApi | NotificationManagement | Danh sách thông báo của chính user, đánh dấu đã đọc (SHOULD, ASM-15) |
| ClassManagement | AssignmentManagement, AttemptManagement | Read ports kiểm tra điều kiện archive/remove; serialize với thao tác start/assign để không cắt Attempt đang mở |
| AssignmentManagement | ClassManagement, ExamManagement | Kiểm tra owner, lớp active, đề published/owner; khóa đề khi giao lần đầu |
| AssignmentManagement | AttemptManagement, GradingManagement | Read ports cho danh sách/trạng thái và điểm; không gọi use case submit/grade |
| AttemptManagement | AssignmentManagement, ClassManagement, ExamManagement | Read ports kiểm tra eligibility, access, window, đề đã khóa; lấy nội dung thi và answer key nội bộ khi chấm |
| AttemptManagement | GradingManagement | Tính điểm Reading và Listening bằng pure scoring operation; ghi raw score/band cùng transaction đóng Attempt |
| ExamManagement | MediaManagement | Kiểm tra file `READY`, đúng loại, đúng đề trước khi gắn vào part hoặc Task 1; đọc thời lượng audio |
| AttemptManagement | MediaManagement | Tạo bản ghi file khi đăng ký câu trả lời Speaking, trong cùng transaction |
| MediaManagement | ExamManagement, AttemptManagement, AssignmentManagement, ClassManagement | Read ports hỏi người gọi có quyền với file không; MediaManagement không tự suy ra quyền |
| MediaManagement | Kho file (`StoragePort`) | Ký link, đọc thông tin file thật, xóa file. Khóa truy cập chỉ có ở backend |
| GradingManagement | AttemptManagement, AssignmentManagement, ClassManagement, ExamManagement | Read ports lấy bản nộp bất biến, assignment/deadline, quyền teacher/student, answer key nội bộ phục vụ review; gọi operation cập nhật result_status/band của Attempt trong cùng transaction publish; draft không đổi result_status |
| DashboardManagement | ClassManagement, AssignmentManagement, AttemptManagement, GradingManagement | Read ports tổng hợp lịch, bài, điểm đã được phép hiển thị |
| BackgroundJobs | AttemptManagement | Gọi cùng nghiệp vụ finalize, kiểm tra status và cutoff trước khi đóng |
| BackgroundJobs | MediaManagement | Dọn file chưa xác nhận sau 24 giờ; xóa bản ghi 90 ngày sau công bố (SHOULD) |
| BackgroundJobs | GradingManagement | Claim AI job, gọi adapter, validate, ghi outcome (SHOULD) |
| BackgroundJobs | NotificationManagement | Quét assignment gần hạn và tạo reminder idempotent (SHOULD) |
| NotificationManagement | ClassManagement, AssignmentManagement, AttemptManagement | Read ports xác định người nhận đủ điều kiện và chưa nộp |
| GradingManagement | AIService | Adapter gửi nội dung cần thiết, nhận suggestion; không gửi secret/identity không cần thiết |

Các read port được inject tại composition root của WebApi/BackgroundJobs. Dependency hai chiều ở bảng là giao tiếp logic một chiều theo từng operation, không phải vòng import module hoặc gọi đệ quy: ví dụ `AttemptManagement` hỏi eligibility của ASG, không gọi projection danh sách; projection ASG hỏi read snapshot của TAKE, không gọi eligibility lại. Reading scoring không đọc ngược Attempt (nhận input bất biến). Không phát sinh HTTP nội bộ giữa module.

Khi bật NTF, `AssignmentCreated` và `WritingGradePublished` là logical events; NotificationManagement tạo notification trực tiếp trong transaction nghiệp vụ qua port, dedupe_key chống trùng. BackgroundJobs tạo nhắc hạn. Nếu cần outbox riêng để giao sự kiện bất đồng bộ, phải duyệt bổ sung schema (ASM-24); không giả định ERD v1 đã có bảng outbox. Event không phải endpoint public.

## 6. Data architecture

### 6.1. Logical ownership và ERD v1 mapping

ERD v1 §1–9, sơ đồ tổng/domain trang 94–97, là căn cứ vật lý: 24 bảng, 6 domain. Hiện có thêm `idempotency_keys` và, theo CR-10, `attempt_playbacks`, tổng cộng 26 bảng (Database Design mục 12). Giữ tên 12 khái niệm SRS ở API/domain; tên bảng snake_case không bắt buộc trùng tên class/DTO. Mỗi bảng có một component sở hữu ghi chính; đọc/ghi xuyên module qua port và transaction có kiểm soát. Không tạo thêm component triển khai.

| ERD domain | Bảng (đủ 26) | Owner | Trách nhiệm / mapping |
|---|---|---|---|
| Identity & Tenancy | `organizations`, `users`, `org_members`, `auth_sessions` | AuthManagement | User + membership; role theo org; email unique lower(email); token_hash/expiry/revocation; seed 1 org |
| Classroom | `classes`, `enrollments`, `class_sessions`, `session_notes` | ClassManagement | Class, Enrollment, ClassSession, SessionNote (SHOULD); soft remove/archive; join code unique |
| Content | `exams`, `exam_sections`, `question_groups`, `questions`, `question_keys` | ExamManagement | Exam/Passage/QuestionGroup/Question; Reading section kind reading_passage; Writing section kind writing_task + 1 essay question, mỗi task một section; Listening kind listening_part có `media_id` và `transcript`; Speaking kind speaking_part; key tách riêng |
| Content | `band_scales` | GradingManagement | Mapping band theo skill và total_questions; ExamManagement tham chiếu band_scale_id qua port |
| Assignment & Attempt | `assignments` | AssignmentManagement | Assignment; opens_at, due_at, duration_minutes; status active trong MVP |
| Assignment & Attempt | `attempts`, `attempt_answers`, `attempt_playbacks` | AttemptManagement | Attempt, 1 answer/question, essay cùng bảng; status, thời gian, submit_source, client_ts/client_seq, flagged, raw_score/band; câu trả lời Speaking chứa `media_id`; attempt_playbacks giữ vị trí xa nhất đã nghe của từng part |
| Grading | `grades`, `grade_items`, `grade_annotations` | GradingManagement | WritingGrade theo (attempt_id, question_id), 4 tiêu chí TR/CC/LR/GRA (Task 1 dùng TA thay TR). Speaking một dòng cho cả lượt làm, question_id trống, FC/LR/GRA/P; grade_annotations chỉ phục vụ trích dẫn AI nếu bật, không mở rộng nhận xét inline Teacher trong MVP |
| Platform | `ai_jobs` | GradingManagement | SHOULD; job state, input_hash, retry, model, cost; BackgroundJobs claim qua port |
| Platform | `notifications` | NotificationManagement | SHOULD; user_id, dedupe_key, read_at |
| Platform | `audit_logs` | WebApi (hạ tầng audit dùng chung) | Design ownership: audit writer dùng trong transaction nghiệp vụ, không public endpoint; actor/org/action/entity/diff tối thiểu, không ghi secret |
| Platform | `media_files` | MediaManagement | Thông tin của audio, hình và bản ghi; file nằm ở kho riêng tư. Không lưu link |
| Platform | `idempotency_keys` | WebApi | Lưu Idempotency-Key và operationKey (API contract v1.1.1) |

DashboardManagement chỉ đọc qua read ports; BackgroundJobs điều phối lịch/claim, không sở hữu trạng thái nghiệp vụ; WebFrontend sở hữu BrowserStorage/IndexedDB và cache shell an toàn. WebApi sở hữu HTTP context/projection và audit writer dùng chung, không truy cập trực tiếp bảng của module khác. Job/receipt/idempotency/outbox là cơ chế kỹ thuật, **không phải bảng đã được ERD phê duyệt** (trừ `idempotency_keys`); tận dụng unique constraints, status và khóa hàng, bổ sung bảng/cột chỉ qua change control (§12).

### 6.2. Integrity, transaction và concurrency

- Dùng UUID, FK, unique constraints `lower(email)`, `join_code`, `(class_id,student_id)`, `(assignment_id,student_id)`, `(attempt_id,question_id)` cho answers và grades, `(grade_id,criterion)` cho rubric. Soft delete/archive; rejoin kích hoạt lại Enrollment hiện có. Kiểm tra org scope cả FK chéo và read/write port; `band_scales.org_id=NULL` là config hệ thống được phép đọc. Role lấy từ membership active trong org mặc định, không tin role/org client gửi.
- Tạo User + org_members + session trong một transaction; session chỉ lưu hash token. Tạo lại join code, remove, publish điểm ghi audit cùng transaction; không ghi essay/password/token/key vào audit/log.
- Đề JSONB theo type (`mcq_single`, `tfng`, `gap_fill`, `matching_heading` nếu bật, `essay`), validate draft lỏng/publish chặt; question_keys tách riêng, essay không có key. `questions.exam_id` khớp cây cha. Renumber/hoán đổi position transaction với unique DEFERRABLE theo ERD; nếu Prisma không biểu diễn được, migration SQL thủ công có review. Tạo Assignment kiểm tra Class/Exam ownership, org, published, band scale và đặt `exams.locked_at` trong cùng transaction; giữ khóa nội dung chặt hơn đề xuất sửa lỗi chính tả của ERD (ASM-04).
- Start/resume: INSERT ON CONFLICT DO NOTHING, đọc Attempt đã tồn tại; chỉ tạo mốc started_at/ends_at lần đầu. Autosave, submit, auto-finalize serialize bằng khóa Attempt; upsert có điều kiện `excluded.client_ts > attempt_answers.client_ts`, không ghi đè bản mới hơn. ACK sau commit. Không đổi mốc thời gian khi resume. Chi tiết §7.2–7.4.
- Reading finalize khóa Attempt, chấm `is_correct`/score từng câu và ghi raw_score/max_score/band, `status=submitted`, `result_status=graded` trong cùng transaction. Writing publish kiểm tra đủ rubric, set grades.status=published, copy overall_band sang attempts.band và result_status=graded atomic; draft không làm graded. Notification optional tạo cùng transaction hoặc sự kiện bền vững, idempotent. Không có hai nguồn điểm authoritative: grades là nguồn Writing, attempts.band là projection.
- Index theo ERD §11: enrollments(student_id) active, assignments(class_id,due_at), class_sessions(class_id,starts_at), attempts(assignment_id,student_id) unique, attempts(student_id,submitted_at), partial attempts(ends_at) in_progress, questions(exam_id,number), ai_jobs(status,queued_at), notifications(user_id,created_at DESC). Pool connection; đo p95 bằng tải thật.

### 6.3. Kiểu dữ liệu, bảo mật và retention

DB `timestamptz` UTC; giao diện timezone của organization; DB now() là nguồn giờ. UUID; text + CHECK cho enum; band numeric(2,1) với CHECK 0–9 bước 0,5; trường điểm nháp có thể null. Answer JSONB: choice, text, word_count (server tính lại khi nộp); flagged không chấm điểm. Dọn session hết hạn và notification đã đọc quá 90 ngày theo ERD §11; bài làm/điểm/audit giữ trong MVP. Bản ghi giọng nói là ngoại lệ: xóa 90 ngày sau khi công bố điểm, điểm và nhận xét vẫn giữ (BR-MED-03, NFR-SEC-07). Cache/IndexedDB chỉ chứa đề an toàn + draft + khúc âm thanh chưa được server xác nhận, scope org/user/attempt; xóa sau xác nhận nộp hoặc hết quyền theo §7.3. Không cache key, điểm nháp, cookie/token; không ghi dữ liệu nhạy cảm vào log.

### 6.4. ERD domain overview (PlantUML)

```plantuml
@startuml
left to right direction
skinparam shadowing false
package "Identity & Tenancy" {
  database "organizations / users / org_members / auth_sessions" as ID
}
package "Classroom" {
  database "classes / enrollments / class_sessions / session_notes" as CLS
}
package "Content" {
  database "exams / exam_sections / question_groups / questions" as EXM
  database "question_keys" as KEY
  database "band_scales" as BAND
}
package "Assignment & Attempt" {
  database "assignments" as ASG
  database "attempts / attempt_answers / attempt_playbacks" as TAKE
}
package "Grading" {
  database "grades / grade_items / grade_annotations" as GRD
}
package "Platform" {
  database "ai_jobs / notifications / audit_logs / idempotency_keys" as PLAT
  database "media_files" as MED
}
ID --> CLS : org / owner / member
ID --> EXM : org / owner
CLS --> ASG : class
EXM --> ASG : exam
ASG --> TAKE : assignment
EXM --> TAKE : question
EXM --> KEY : restricted key
BAND --> EXM : band_scale_id
TAKE --> GRD : submitted work
EXM --> MED : audio / image
TAKE --> MED : recording
GRD ..> PLAT : optional AI / notification / audit
@enduml
```

Đây là domain mapping, không thay thế ERD quan hệ/cột/constraint do nhóm quản lý. Mũi tên biểu diễn quan hệ dữ liệu, không phải call direction hay đầy đủ FK.

## 7. Critical architecture flows và state

Các mô tả sau xác định hành vi kiến trúc, chưa phải Sequence Diagram chính thức.

### 7.1. Auth, class và exam authoring

- Register: Guest nhập tên/email/password/role, AuthManagement validate, hash có salt, tạo User duy nhất + org_members trong org mặc định, tạo session 24h và trả role để chuyển trang. Login lỗi trả thông báo chung; logout revoke session; session hết hạn → 401, giữ bản local cô lập và yêu cầu đăng nhập lại đúng tài khoản trước khi resume; không cấp quyền ngầm.
- ClassManagement tạo/sửa/archive Class, regenerate code, list/remove Student, tạo ClassSession có end > start và URL hợp lệ; join preview chỉ trả tên lớp/Teacher, confirm kiểm tra lại code. Student thấy lịch upcoming của các membership active, mở meeting hyperlink ở browser.
- ExamManagement lưu draft không cần đủ đáp án; Reading hỗ trợ MCQ (2–6 lựa chọn, một đáp án), TFNG/YNNG, gap fill (nhiều accepted answers, word limit), Matching Headings nếu bật. Frontend chọn form theo type, kế thừa type câu trước, xác nhận trước khi đổi type mất dữ liệu; backend validate shape, renumber toàn đề, publish chỉ khi hợp lệ. Writing Task 2 prompt không rỗng, minWords mặc định 250.
- AssignmentManagement tạo Assignment từ Exam published của Teacher và Class sở hữu; server xác định cửa sổ mở. Sau khi giao, Exam content bị khóa (ASM-04). Teacher theo dõi ai đã nộp, lúc nộp, điểm, ai chưa; Student xem danh sách và trạng thái tính toán ở server.

### 7.2. Attempt start/resume và server-authoritative timer

Nguồn: FR-TAKE-01, FR-TAKE-07, NFR-REL-03, NFR-TIME-01..02, BR-ASG-03/05, BR-TAKE-02/04, UC-06 và ERD §7. API group vẫn là AttemptApi; đề xuất operation `startOrResume` thay tên cũ, giữ path hiện tại ở bước API Contract.

1. Start: Student active enrollment, class/assignment active, giờ DB trong `[opensAt, deadline]`, chưa nộp. Transaction INSERT unique (assignment_id, student_id); chỉ lần tạo mới đặt `startedAt = dbNow`, `endsAt = min(startedAt + durationMinutes, deadline)`. `closeAt = endsAt + 30s` là mốc đóng, phân biệt `assignments.due_at` = deadline. Khi đúng deadline start có 0 giây theo biên inclusive; không edit, vào luồng đóng bài (ASM-08). Lần start đầu (không phải resume) yêu cầu phiên còn ít nhất durationMinutes + 30 giây, nếu không trả 401 REAUTH_REQUIRED và không tạo Attempt (NFR-SEC-01, BR-AUTH-05).
2. Resume: tìm Attempt hiện hữu; nếu còn in_progress và `dbNow < endsAt`, trả cùng ID, startedAt, endsAt, serverNow, safe exam DTO và bản trả lời server kèm metadata cập nhật/flagged. Không tạo Attempt mới, không xóa câu trả lời/essay, không thay startedAt/endsAt. Attempt đã hết hạn: không mở lại editing, chỉ status/submit hợp lệ trong grace; đã đóng trả trạng thái/kết quả theo quyền. Request retry không tạo lần làm thứ hai.
3. ExamRoomUI tính timer từ serverNow và monotonic elapsed (`performance.now()`), trừ độ trễ mạng ước tính qua round-trip; resync khi online/reconnect/foreground, cảnh báo 5 phút. DB time authoritative, không tin thời gian client; mục tiêu lệch ≤2s khi khôi phục online (UC-06).
4. Trước reload/rời trang, AttemptSyncClient cố lưu local/flush pending + metadata thời gian (best effort; không đợi unload hoàn thành); khôi phục từ server và IndexedDB theo §7.3. Đổi máy nhận dữ liệu đã đồng bộ; dữ liệu chưa từng rời máy cũ chỉ khôi phục được trên máy cũ. Đăng nhập lại đúng tài khoản giữ nguyên Attempt và thời gian.

Ví dụ nghiệm thu SRS trang 16: bắt đầu 20:00, thời lượng 60 phút, deadline 22:00 → endsAt 21:00. Reload 20:20 giữ nguyên 5 câu đã trả lời, còn khoảng 40 phút (lệch ≤2 giây khi online), không được cấp lại 60 phút.

### 7.3. Autosave, recovery và conflict resolution

| Giai đoạn | Client (ExamRoomUI / AttemptSyncClient) | Server (AttemptManagement) |
|---|---|---|
| Online | Lưu mỗi change ≤1s; gửi batch đủ sớm để commit ≤10s; scope org/user/attempt | Validate auth, ownership, question/type, time; conditional upsert, ACK sau commit |
| Offline trong trang mở | Banner; tiếp tục local pending và monotonic timer | Giữ bản đã commit, không chờ vô hạn |
| Trước reload/rời trang | Lưu transaction IndexedDB; best-effort keepalive fetch khi có mạng, cùng session/CSRF; không coi request unload là ACK | Nhận như autosave thông thường; không lấy client remaining time để sửa endsAt |
| Reload / máy khác online | Start/resume, đọc server snapshot; merge local pending với bản server; gửi các change hợp lệ chưa ACK | Trả authoritative snapshot, mốc giờ; upsert theo client_ts |
| Reload hoàn toàn offline trên máy đã tải đề | Service Worker cache app shell/assets; IndexedDB safe exam snapshot và draft, hiển thị câu trả lời; timer provisional theo anchor đã persist, nếu không xác lập được thời gian đáng tin thì khóa edit, chờ kết nối (ASM-22) | Không xác minh được session/giờ mới cho tới khi online; không cấp thời lượng mới |
| Reconnect | Status/refresh anchor; reconcile cùng Attempt, sync trong ≤10s nếu còn điều kiện hợp lệ | Trả trạng thái, reject closed/expired edits, ACK + canonical value nếu stale |
| Hết giờ / đã nộp | Khóa edit; auto submit hoặc retry pending trong grace; xóa bản local sau ACK đóng hoặc khi hết quyền | Finalize theo §7.4; không mở lại |

**Thứ tự cập nhật:** theo từng `(attempt_id, question_id)`; `client_ts` là timestamp ước tính hiệu chỉnh từ mốc DB và monotonic elapsed, không phải wall clock thô; `client_seq` tăng dần trong một client instance, persist pending cùng operation identity. Các thiết bị có sequence độc lập; không so sánh sequence giữa thiết bị. Server kiểm tra anchor thuộc user/attempt, phạm vi thời gian và dữ liệu; `server_updated_at` lưu mốc commit riêng. Upsert chỉ khi client_ts lớn hơn; timestamp bằng nhau giữ bản đã commit (ERD điều kiện strict >; payload khác là conflict, trả canonical). Duplicate cùng operation không làm đổi dữ liệu; stale được ACK dạng superseded, không ghi đè. Client merge theo cùng rule, không bỏ pending khi chưa có ACK hoặc xác nhận superseded/rejected; chi tiết wire contract sẽ chốt ở API Contract. Client không dùng revision để xóa hoặc vô hiệu hóa bài do reload. Review flags lưu cùng answer, essay là một answer.

Cache chỉ gồm shell không cá nhân hóa và safe DTO/draft scope org/user/attempt; không cache HTTP response nhạy cảm rộng rãi. Offline resume chỉ trên thiết bị đã tải và chưa biết bị revoke/closed; không cho tài khoản khác đọc draft. Khi session hết hạn, giữ local cô lập để đúng user reauth, nhưng không cho sync trước khi auth lại; logout rõ ràng xóa cache cá nhân sau cảnh báo/flush best effort. Dữ liệu chưa ACK có thể mất nếu logout chủ động hoặc thiết bị bị xóa; không tuyên bố khôi phục cross-device dữ liệu chưa từng đồng bộ. Offline cold reload không thể xác thực tuyệt đối thời gian server nếu monotonic anchor cũ mất hiệu lực; xem ASM-22 và RSK-02.

### 7.3.1. Attempt recovery architecture flow (PlantUML)

```plantuml
@startuml
skinparam shadowing false
start
:Load cached shell / local draft if available;
if (Online and authenticated?) then (yes)
  :AttemptApi start/resume;
  :AttemptManagement checks membership,\nDB time and existing Attempt;
  if (Attempt active?) then (yes)
    :Create once or load existing ID,\noriginal endsAt and safe snapshot;
    :Re-anchor timer from serverNow;
    :Merge local and server per question\nlatest valid client_ts wins;
    :Sync pending and wait for durable ACK;
  else (closed / expired / denied)
    :Show status / result or auth error;\nNo editing;
    stop
  endif
else (no)
  if (Previously cached active room?) then (yes)
    :Restore safe local answers / flags;
    if (Elapsed continuity established?) then (yes)
      :Provisional countdown, local edits only\nuntil original cutoff;
    else (no)
      :Preserve draft, lock editing until\nserver time can be re-established;
    endif
    :On reconnect, reauth if needed\nand reconcile same Attempt;
  else (no)
    :Require network; no new Attempt offline;
    stop
  endif
endif
:Continue within original endsAt;\nBest-effort flush on page leave;
:At cutoff lock edits;\nsubmit or worker finalization after grace;
stop
@enduml
```

Architecture flow này không thay thế Sequence Diagram chi tiết. Nhánh offline mất mốc monotonic là giới hạn cần xác nhận ở ASM-22; không được tính như một lần bắt đầu mới.

### 7.4. Grace period và submission policy

- Mốc cutoff `endsAt` bất biến; DB time quyết định. Trước cutoff nhận thay đổi hợp lệ. Từ cutoff trở đi UI khóa editing; trong `[endsAt, endsAt+30s]` chỉ chấp nhận pending được ước tính cập nhật **trước** endsAt, có anchor/sequence hợp lệ và receipt theo DB không quá grace. ERD §7 dùng `client_ts ≤ ends_at`; chọn strict `< endsAt` theo BR-TAKE-06/UC-06 (ASM-09). Không tin giờ tường hoặc timestamp tùy ý; invalid/late bị loại, giữ bản hợp lệ trước đó.
- Manual submit: xác nhận số câu chưa trả lời hoặc số từ; gửi final pending + operationKey. Hợp nhất theo cùng LWW, khóa Attempt, finalize một lần. Client timeout và server_close dùng chung nghiệp vụ; DB submit_source map `MANUAL`/`CLIENT_TIMEOUT`/`SERVER_CLOSE`. Retry sau commit trả kết quả cũ nếu có quyền.
- Worker đóng khi hết grace bằng bản hợp lệ cuối cùng; serialize submit/auto-finalize bằng row lock và recheck status, admission DB time. Đề xuất admission/receipt bền vững hoặc khóa nhận request trước cutoff để không loại request đã tiếp nhận hợp lệ do queue delay; chi tiết kỹ thuật cần chốt cùng API và ERD owner (ASM-24). Không chờ client vô hạn. Khi DB/host gián đoạn, đóng khi phục hồi nhưng cutoff không kéo dài. Reading chấm trong transaction finalize, Writing chờ công bố.
- Rủi ro: server anchor giảm gian lận chỉnh giờ thông thường, không chứng minh tuyệt đối thời điểm tạo answer offline trên client bị can thiệp. Không coi việc cập nhật timestamp client là quyền kéo dài giờ.

### 7.5. Attempt, Assignment display và grade state

```plantuml
@startuml
hide empty description
[*] --> IN_PROGRESS : first start
IN_PROGRESS --> IN_PROGRESS : resume / sync\n[same ID, original endsAt]
IN_PROGRESS --> SUBMITTED : manual / client_timeout / server_close
SUBMITTED --> GRADED : Reading / Listening auto-score\nOR Writing / Speaking publish
note right of IN_PROGRESS
  Editing ends at endsAt.
  Grace is not editing time.
end note
note right of SUBMITTED
  Writing and Speaking draft stay pending.
  No Student grade until publication.
end note
note right of GRADED
  Reading or Listening scored,
  Writing or Speaking published.
  DB status remains submitted.
end note
@enduml
```

SRS trang 16 biểu diễn 5 trạng thái, bao gồm tự động và công bố Writing. ERD §7–8 tách cột, không lưu 5 nhãn UI: `attempts.status=in_progress/submitted`, `result_status=pending/graded`, `submit_source=manual/client_timeout/server_close`, `grades.status=draft/published`. Sơ đồ là projection logic. Reading chuyển submitted+graded trong cùng transaction; Writing vẫn pending trong mọi draft (kể cả đủ 4 điểm), chỉ graded khi publish. API có thể giữ enum uppercase qua mapping, không thêm trạng thái DB trái ERD.

| Assignment display code | Nhãn nguồn | Điều kiện (ưu tiên từ trên xuống) |
|---|---|---|
| GRADED | Đã chấm | Reading, Listening result_status graded hoặc Writing, Speaking grade published/result_status graded |
| SUBMITTED | Đã nộp | Attempt submitted và result_status pending |
| OPEN | Đang mở | Attempt in_progress (kể cả đang grace, hiển thị đang hoàn tất nếu hết giờ); hoặc chưa có Attempt và opensAt ≤ now ≤ deadline |
| NOT_OPEN | Chưa mở | Chưa có Attempt, now < opensAt |
| OVERDUE | Quá hạn | Chưa có Attempt, now > deadline |

Access policy được kiểm tra trước projection; OPEN không đồng nghĩa được edit/resume khi hết endsAt. Nếu worker trễ, vẫn hiển thị đang hoàn tất, không mở thêm thời gian. Teacher submission list đọc submittedAt/score theo quyền; Student không thấy Writing draft.

### 7.6. Grading và result access

Reading: GradingManagement nhận snapshot và answer key qua nội bộ; MCQ/TFNG/YNNG match exact, gap fill chuẩn hóa Unicode NFC, trim, gộp khoảng trắng, đổi nháy cong thành nháy thẳng, case-insensitive (ERD §12), sai nếu vượt word limit, blank sai. Đếm rawCorrect và totalQuestions; tra `band_scales` theo `total_questions`; đề 40 câu dùng Academic, đề ngắn cần bảng riêng được nhóm chốt (ASM-12), không mặc định quy đổi tuyến tính. Không tự cung cấp bảng band cụ thể vì nguồn không có giá trị. Cấu hình phải hợp lệ trước khi cho phép giao Reading. Sau nộp Student thấy raw correct/total/band; chỉ sau assignment deadline + 30 giây ân hạn (FR-GRD-06, NFR-SEC-02) mới có review từng câu đúng/sai và correct answer. Không gửi correctness từng câu trước mốc này. Safe exam DTO luôn loại answer key, kể cả khi deadline đã qua; result-review DTO tách riêng và kiểm tra cả đã nộp lẫn deadline.

Writing: rubric TR, CC, LR, GRA mỗi điểm 0–9 bước 0.5, comment theo tiêu chí; lưu nháp có thể thiếu điểm. Overall = round-half-up(2 × mean)/2; dùng số học chính xác. Các ví dụ nguồn 6.125→6.0, 6.25→6.5, 6.625→6.5, 6.75→7.0. Không publish khi thiếu điểm; lưu người chấm, publish timestamp; Student chỉ thấy điểm/nhận xét khi PUBLISHED. Không sửa điểm đã công bố trong MVP (ASM-05).

AI (SHOULD): Teacher request; kiểm tra input_hash/prompt version để reuse gợi ý hợp lệ cùng target và quyền, không cache chéo org; GradingManagement ghi `ai_jobs.status=queued` (API có thể map PENDING) và trả acknowledgement ≤300ms; BackgroundJobs claim job, gọi AIProvider/AIService ngoài request, validate đủ 4 score, range/step và cấu trúc lỗi/trích dẫn; kết quả sai format retry tối đa 2 lần (tổng 3 lần gọi), tất cả trong budget 90s từ lúc tiếp nhận. Trạng thái DB queued/running/succeeded/failed/timeout (API projection sẽ chốt), client polling; timeout/failure cho retry thủ công. Kết quả AI chỉ là suggestion; không tự ghi rubric chính thức hay publish; điểm Teacher đang nhập không bị overwrite. Teacher chủ động áp dụng/chỉnh rồi lưu draft/publish. Tắt AI không ảnh hưởng manual grading.

### 7.7. Dashboard và Notification

DashboardManagement tổng hợp dữ liệu qua read ports: Student home gồm bài sắp đến hạn chưa nộp và lịch sắp tới (MUST). Optional class dashboard: tỷ lệ nộp = số Student đủ điều kiện đã nộp / tổng Student đủ điều kiện (population theo ASM-14); mean band chỉ tính điểm Reading đã chấm hoặc Writing đã công bố. Mẫu số 0 → không có dữ liệu, không chia 0. Progress theo thời gian nộp, tách Reading/Writing; quyền chính Student hoặc Teacher sở hữu lớp chứa dữ liệu tương ứng. CSV chứa bảng điểm theo quyền Teacher. Không có data warehouse riêng.

NotificationManagement (SHOULD) nhận event AssignmentCreated/WritingGradePublished qua port trong cùng transaction; chỉ thông báo người nhận hợp lệ, kiểm tra quyền khi đọc. BackgroundJobs quét assignment chưa hết hạn, còn dưới 24h, chưa nộp; một reminder cho mỗi Student/Assignment, dedup persisted. Notification in-app, không email/Zalo. Chấm nháp/AI không tạo thông báo điểm. Nếu tắt NTF, nghiệp vụ MUST không phụ thuộc notification.

### 7.8. Luồng file, Listening, Speaking và Writing hai task (Sprint 3 (mới))

**Tải file cho đề (API-45, 46, 47)**

1. Teacher xin link; server kiểm tra quyền sở hữu đề, đề chưa khóa, loại và dung lượng khai báo.
2. Trình duyệt tải thẳng lên kho file riêng tư.
3. Teacher xác nhận; server đọc lại loại, dung lượng và thời lượng thật rồi mới cho gắn vào đề.
4. File không được xác nhận trong 24 giờ bị dọn.

**Nghe Listening (API-28, 47, 48)**

1. Student thử loa rồi bắt đầu. Server chỉ cấp link audio cho lượt làm đang mở.
2. Trình duyệt tải xong toàn bộ audio vào bộ nhớ rồi mới phát, nên mất mạng giữa chừng không làm ngắt audio.
3. Vị trí nghe được gửi khoảng 5 giây một lần; server chỉ nhận vị trí tiến tới, không nhận lùi.
4. Khi tải lại trang, audio tiếp tục từ vị trí đã ghi nhận, lệch tối đa 5 giây. Đồng hồ vẫn chạy theo server.
5. Nộp bài hoặc hết giờ thì chấm ngay trong transaction đóng bài, dùng bộ so đáp án của Reading và bảng band Listening.

**Thu và nộp Speaking (API-28, 46, 49, 50 đến 52)**

1. Student thử micro và xác nhận thông báo về bản ghi trước khi lượt làm được tạo.
2. Trình duyệt ghi từng khúc tối đa 5 giây xuống máy trong lúc thu.
3. Thu xong một câu, trình duyệt đăng ký bản ghi với server và tải file lên. Bản trên máy chỉ xóa khi server xác nhận.
4. Đăng ký phải tới trước giờ kết thúc + 30 giây. File được chờ tới giờ kết thúc + 15 phút.
5. Bài đóng đúng giờ như §7.4. Bản ghi chưa tới hiện là đang chờ, quá 15 phút thì thành Không có bản ghi.
6. Teacher chỉ công bố được khi đủ 4 tiêu chí và không còn bản ghi đang chờ.

**Chấm Writing hai task (API-32 đến 35)**

Mỗi task có một dòng `grades`. Band chung = (trung bình Task 1 + 2 × trung bình Task 2) / 3, tính từ điểm từng tiêu chí trong `grade_items` và làm tròn một lần. Không tính từ `overall_band` đã làm tròn vì có thể lệch 0,5. Hai dòng được công bố trong cùng transaction. Gợi ý AI chỉ lấy bài Task 2.

**Kỹ năng lạ:** mọi chỗ rẽ nhánh theo kỹ năng đi qua một bảng đăng ký bộ xử lý. Kỹ năng không có trong bảng thì báo lỗi, không rơi vào Reading hoặc Writing (ADR-13).

## 8. Security architecture

| Boundary / concern | Control | Trace |
|---|---|---|
| Browser → WebApi | HTTPS, session cookie HttpOnly/Secure/SameSite, CSRF token hoặc kiểm tra origin chặt cho mutation, body size limit; kiểm tra input server | FR-AUTH-03, NFR-SEC-01 |
| Authentication | Salted Argon2id hash, session opaque lưu hash token phía server, expiry 24h tuyệt đối, revoke logout; rate-limit login/join code; lỗi login chung | FR-AUTH-01..02, NFR-SEC-01 |
| Authorization | Active org_members + role + resource ownership/membership; ID do client gửi không phải bằng chứng quyền; filter theo Student chính mình, Teacher sở hữu lớp/đề | FR-AUTH-03, FR-CLS-04, FR-ASG-04 |
| Exam confidentiality | Separate question_keys storage + teacher/student DTO, không serialize ORM entity trực tiếp; server gate review sau deadline + 30 giây ân hạn; áp dụng cho cả transcript Listening; không answer key trong IndexedDB, frontend bundle hoặc log | NFR-SEC-02, FR-GRD-06 |
| Writing confidentiality | Student không đọc draft/AI suggestion; chỉ bản PUBLISHED, session notes chỉ đúng recipient; dashboard/progress không bypass quyền | FR-GRD-05, FR-CLS-07, FR-DSH-03 |
| Private files | Kho file riêng tư, link mở có hạn tối đa 10 phút và chỉ cấp sau khi kiểm tra quyền; người không có quyền nhận 404. Khóa kho có toàn quyền nên chỉ đặt trên Railway, không gửi xuống trình duyệt | NFR-SEC-05, FR-AUTH-03 |
| Uploaded content | Kiểm tra loại và dung lượng thật ở bước xác nhận; kho đặt giới hạn loại, dung lượng và không cho ghi đè. Mốc 15 phút của bản ghi kiểm tra ở bước xác nhận vì link tải lên của Supabase có hạn cố định 2 giờ | NFR-SEC-06, NFR-TIME-03 |
| Voice recordings | Student xác nhận mục đích và thời hạn lưu trước khi thu; chỉ Student đã thu và Teacher sở hữu lớp nghe được; xóa sau 90 ngày kể từ khi công bố | BR-MED-02..03, NFR-SEC-07 |
| Time and concurrency | DB clock, client_ts/client_seq, transaction, idempotency, cutoff/grace validation; không tin wall clock client | NFR-TIME-01..02, FR-TAKE-07..09 |
| DB and secrets | DB chỉ backend/worker truy cập, least privilege; secrets injected từ môi trường, không commit, không log; scan mọi PR | NFR-SEC-03 |
| External AI | Minimal payload, secret chỉ server, treat output untrusted, validate schema/range/step, render text an toàn, retry/timeout | NFR-SEC-04, NFR-PERF-02 |
| User-authored text / meeting URLs | Escape/sanitize khi render, parameterized SQL, chỉ URL http(s) hợp lệ, không backend fetch URL; tránh XSS/SSRF | FR-CLS-05, FR-EXM-01, NFR-SEC-01 |

Security bổ sung là biện pháp thiết kế, không phát sinh tính năng ngoài phạm vi. Với đề được giao lại cho lớp khác, review được mở sau deadline + 30 giây ân hạn của chính Assignment như nguồn (FR-GRD-06); rủi ro lộ đáp án giữa các assignment trùng thời gian được ghi ở RSK-05, không âm thầm đổi rule FR-GRD-06.

## 9. Deployment and operations

### 9.1. Deployment diagram

```plantuml
@startuml
skinparam shadowing false
node "Desktop browser\nChrome / Edge / Firefox; Safari best effort" {
  artifact "WebFrontend\nVite + React build" as FE
  database "BrowserStorage\nIndexedDB" as IDB
  FE --> IDB
}
cloud "Public HTTPS URL\nVercel (static build + /api rewrite)" as HTTPS
node "Railway" {
  node "Node.js application runtime" {
    artifact "WebApi + business modules\nExpress / TypeScript" as API
    artifact "BackgroundJobs\nscheduler / executor" as Worker
  }
}
database "PostgreSQL (Supabase)\nPersistent DB" as DB
cloud "AIService\n<<SHOULD>>" as AI
database "Supabase Storage\nPrivate bucket" as STO
FE --> HTTPS : HTTPS / JSON
HTTPS --> API : same-origin /api/* rewrite
API --> DB : Prisma / SQL
Worker --> DB : due attempts / job state / domain operations
Worker ..> AI : via GradingManagement / AIProvider
API --> STO : sign links / verify files
Worker --> STO : delete expired files
FE ..> STO : upload / download with signed link
@enduml
```

**Deployment baseline:** frontend static build triển khai trên Vercel; Vercel rewrite `/api/*` sang backend trên Railway nên trình duyệt chỉ làm việc với một origin, giảm CORS/cookie complexity. Một backend codebase chạy WebApi và BackgroundJobs; worker có thể là executor trong cùng process hoặc process riêng cùng build nếu hosting cho phép, không phải microservice. PostgreSQL trên Supabase có persistent storage (`DATABASE_URL` qua pooler, `DIRECT_URL` cho migration), không dùng file tạm làm nguồn dữ liệu. Local development chạy tương đương bằng PostgreSQL qua Docker Compose và Node process. URL công khai qua HTTPS; AI secret chỉ trong backend. Kho file là một bucket riêng tư trên Supabase Storage; máy cá nhân và CI dùng kho giả sau `StoragePort`. Bucket phải cho phép origin của staging và production gọi trực tiếp. Micro cần HTTPS, hai môi trường này đã có. Gói Supabase Free có 1 GB lưu trữ và 5 GB băng thông mỗi tháng, đủ chạy thử một hoặc hai lớp. Backend luôn được đưa lên trước giao diện.

Nhà cung cấp đã được nhóm chốt: Vercel (frontend), Railway (backend WebApi + BackgroundJobs), Supabase (PostgreSQL). Điều kiện vẫn phải kiểm chứng trên môi trường này: runtime/worker hoạt động ngay cả khi không có HTTP traffic, DB bền vững, và đo được p95/timeout. Nếu nền tảng ngủ hoặc chỉ hỗ trợ cron theo phút, không được coi là đạt NFR-TIME-02. Nếu không tìm được phương án miễn phí phù hợp, đây là blocker triển khai cần nhóm xử lý, không tự đổi NFR.

### 9.2. Job scheduling and failure recovery

- Lịch đóng suy ra từ `attempts.ends_at + 30s` bất biến; worker dùng partial index in_progress, `FOR UPDATE SKIP LOCKED`, DB time và recheck state. ERD §7 đề xuất scan 15–30s: dùng wake-up gần closeAt + recovery scan để giảm jitter; cutoff logic cố định, không đảm bảo vật lý đúng từng mili giây. Không phụ thuộc browser.
- Job runner có recovery scan lúc startup và định kỳ; job lease hết hạn có thể được claim lại. Finalize idempotent, không chấm hai lần. Job lỗi có retry có giới hạn/backoff và ghi trạng thái lỗi để vận hành phát hiện; due Attempt chưa đóng được recovery tiếp theo.
- Target: finalize khi grace kết thúc; đo độ trễ scheduler thực tế bằng integration test và môi trường deploy. Scheduler không thể đảm bảo thời gian vật lý tuyệt đối khi host/DB ngừng hoạt động; không được nới cửa sổ nhận bài khi recovery. Khi service khởi động lại, cutoff vẫn lấy mốc đã persist.
- Tách execution capacity của AI khỏi finalize jobs; async I/O, giới hạn concurrency, time budget 90s và timeout request. AI lỗi không chặn job MUST hoặc manual grading. Notification/AI optional không bắt buộc để finalize.
- Log structured: request ID, operation, component, status code, latency, jobId/attemptId và error category; không log password/session/answer key/essay. Theo dõi p95, sync ACK delay, overdue job lag, AI timeout và lỗi transaction.

### 9.3. Development / CI / release

Cấu trúc repo đề xuất (tên thư mục không phải component registry):

```text
src/
  frontend/
  backend/
    web-api/
    modules/
      auth/ classes/ exams/ assignments/ attempts/ grading/ media/ dashboard/ notifications/
    background-jobs/
  shared-contracts/    # schema HTTP thuộc WebApi; frontend dùng bản public/generated
specs/                # spec/plan/data-model/contracts/quickstart/tasks theo WF
scripts/              # migration, seed demo
tests/                # unit / integration / e2e
```

Mỗi PR chạy lint/typecheck, unit/integration tests, secret scanning và contract checks; cần ≥1 review trước merge và business coverage ≥60%. E2E chạy các luồng UC và các FR chưa có UC. Seed 1 organization mặc định và tái lập 1 Teacher, 2 Class, 15 Student, 3 Exam (Reading/Writing đủ demo) theo NFR-DEP-01. Migration có version, test trước deploy; sao lưu/khôi phục DB theo khả năng môi trường miễn phí. Release dùng cùng API contract version, kiểm tra drift giữa OpenAPI, route và DTO. WF trang 19–21 được dùng cho quy trình feature specs; không truy cập các link/README/repo bên ngoài description và không suy đoán nội dung convention chưa được cung cấp.

## 10. Interface conventions (baseline for next documents)

Đây là chuẩn thiết kế đề xuất cho API Contract, chưa phải endpoint registry. Chi tiết URI, operationId, DTO, status code cho từng operation sẽ được duyệt trong tài liệu 03.

| Concern | Convention |
|---|---|
| Component / class / enum type | PascalCase; dùng đúng registry §4.2 và tên nhóm con/API group §4.0; mỗi class có một ownerComponent |
| Actor | `Guest`, `Teacher`, `Student`, `AIService` (không đổi giữa diagram) |
| Method / field | camelCase, ví dụ `attemptId`, `assignmentId`, `startedAt`, `endsAt`, `deadline`, `clientTs`, `clientSeq`, `submissionType`, `serverNow` |
| Enum values | UPPER_SNAKE_CASE; phân biệt enum của org membership role, Exam status (DRAFT/PUBLISHED), Attempt status, WritingGrade status, Assignment display status |
| URL | `/api/v1`, plural resource nouns, kebab-case, opaque IDs; endpoint cụ thể chốt trong API Contract |
| JSON success/error | Success `{ "data": ... }`; error `{ "error": { "code": "...", "message": "...", "details": ... } }`; 204 không body; CSV dùng `text/csv`, không bọc JSON |
| HTTP semantics | 200/201/202/204 theo operation; 400 malformed, 401 unauthenticated/expired, 403 role/access denied, 404 not found (hoặc che resource ngoài scope), 409 state/conflict, 422 field/domain validation, 429 throttled, 5xx unexpected |
| Security | Session cookie và CSRF cho mutation; server check object-level authorization; no answer key in student exam DTO |
| Idempotency | Operation key cho start/resume/submit/duplicate-prone mutations; client identity + sequence + clientTs cho autosave; không replay qua actor/resource scope khác |
| Time | ISO 8601 có timezone; serverNow/endsAt để sync timer; không tin wall clock client |
| Pagination | Cho list có thể lớn; query/filter hợp lệ server; giới hạn cụ thể chốt API Contract |
| Trace IDs | FR-*/NFR-* gốc; UC-01..08 gốc; UC-09 chỉ là design extension; CMP-* và operation/SEQ IDs nội bộ để đối chiếu |

Các tên component/actor và state semantics trong tài liệu này là baseline đề xuất sau duyệt. Class Diagram do thành viên khác phụ trách, cần đối chiếu class/method/ownership khi có bản mới; API Contract cập nhật operation theo architecture này và thông báo cho người phụ trách class, gắn ID endpoint/operationId và yêu cầu liên quan; Sequence Diagram phải có ít nhất một message HTTP đúng method/path cho từng endpoint (kể cả SHOULD nếu được thiết kế). Không bịa endpoint cho chức năng UI-only; chúng được trace bằng component/flow/test thay vì API.

## 11. Requirements traceability

### 11.1. Functional requirement matrix (65/65)

Mỗi dòng là một FR gốc. Việc có dòng trong ma trận là **coverage thiết kế**, không chứng nhận đã triển khai hoặc test pass. Abbreviation FE=WebFrontend, API=WebApi, AUTH=AuthManagement, CLS=ClassManagement, EXM=ExamManagement, ASG=AssignmentManagement, TAKE=AttemptManagement, GRD=GradingManagement, DSH=DashboardManagement, NTF=NotificationManagement, JOB=BackgroundJobs, MED=MediaManagement. Các alias này chỉ dùng để rút gọn bảng, không thay canonical component name.

| FR ID | Priority | Primary owner | Supporting components | Architecture behavior / reference |
|---|---|---|---|---|
| FR-AUTH-01 | MUST | AUTH | FE, API | Unique email, role, hash, registration session; §7.1 |
| FR-AUTH-02 | MUST | AUTH | FE, API | Login/logout, revoke session; §7.1, §8 |
| FR-AUTH-03 | MUST | API | AUTH, CLS, EXM, ASG, TAKE, GRD, DSH, NTF | Object-level authorization; §5, §8 |
| FR-CLS-01 | MUST | CLS | API, FE | Create/edit/archive Class; §7.1, ASM-01 |
| FR-CLS-02 | MUST | CLS | API, FE | Unique code and regeneration; §6.2 |
| FR-CLS-03 | MUST | CLS | API, FE | Preview/confirm join, Enrollment uniqueness, many classes; §6.2 |
| FR-CLS-04 | MUST | CLS | API, FE, ASG, TAKE | List/remove, preserve history, access policy; ASM-02, ASM-07 |
| FR-CLS-05 | MUST | CLS | API, FE | ClassSession with valid time and link; §7.1 |
| FR-CLS-06 | MUST | CLS | API, FE | Upcoming schedule, browser hyperlink; §7.1 |
| FR-CLS-07 | SHOULD | CLS | API, FE | SessionNote after session ends, recipient-only visibility; §6, §8 |
| FR-EXM-01 | MUST | EXM | FE, API | Reading exam, passage hierarchy; §7.1 |
| FR-EXM-02 | MUST | EXM | FE, API | Type-dependent form, validation, default previous type; §7.1 |
| FR-EXM-03 | MUST | EXM | FE, API | Writing Task 2 prompt and minWords default; §7.1 |
| FR-EXM-04 | MUST | EXM | API, FE, ASG | Draft/publish gate, lock content on assignment; §6.2, ASM-04 |
| FR-EXM-05 | MUST | EXM | API, FE | Add/delete/reorder, contiguous numbering; §7.1 |
| FR-EXM-06 | SHOULD | EXM | FE, GRD, TAKE | Extensible Matching Headings type and scoring; ASM-16 |
| FR-EXM-07 | MUST | EXM | MED, FE, API | Listening part, audio, transcript, question groups; §7.8 |
| FR-EXM-08 | MUST | MED | EXM, FE, API | Direct upload, server verification; §7.8, ADR-11..12 |
| FR-EXM-09 | MUST | EXM | FE, API | Speaking parts, cue card, total time; §7.8 |
| FR-EXM-10 | MUST | EXM | MED, ASG, API, FE | Publish rules and content lock per skill; ADR-13 |
| FR-EXM-11 | MUST | EXM | MED, FE, API | Writing tasks, Task 1 image; §7.8 |
| FR-EXM-12 | SHOULD | EXM | GRD, TAKE, FE | Matching Information and Features |
| FR-EXM-13 | SHOULD | EXM | GRD, TAKE, FE | Multiple answers, extra band scales |
| FR-EXM-14 | SHOULD | EXM | MED, GRD, TAKE, FE | Map and diagram labelling |
| FR-ASG-01 | MUST | ASG | CLS, EXM, API, FE | Published exam, own class, time window/duration; §7.1 |
| FR-ASG-02 | MUST | ASG | TAKE, API, FE | Server-enforced start gate; §7.2 |
| FR-ASG-03 | MUST | ASG | TAKE, GRD, API, FE | Five display states; §7.5 |
| FR-ASG-04 | MUST | ASG | CLS, TAKE, GRD, API, FE | Submission projection with historical data; §7.1, §7.5 |
| FR-ASG-05 | MUST | ASG | EXM, GRD, TAKE, API, FE | Minimum duration, band scale gate, five states for 4 skills; ADR-13 |
| FR-TAKE-01 | MUST | TAKE | ASG, EXM, CLS, JOB, API, FE | Unique Attempt, server start/end; §7.2 |
| FR-TAKE-02 | MUST | FE | TAKE, EXM | Resizable split Reading layout, independent scroll; §13.1 |
| FR-TAKE-03 | MUST | FE | TAKE | Question navigation, answered/unanswered/review; §13.1 |
| FR-TAKE-04 | MUST | FE | TAKE | Server-anchored countdown, 5-minute warning; §7.2 |
| FR-TAKE-05 | MUST | FE | TAKE, EXM | Split Writing editor, real-time word count; §13.1 |
| FR-TAKE-06 | MUST | TAKE | FE, API | IndexedDB autosave and batch sync; §7.3 |
| FR-TAKE-07 | MUST | TAKE | FE, API, AUTH | Best-effort flush, restore same Attempt/answers/flags/original endsAt, latest valid update wins; §7.2–7.3; BR-TAKE-04, NFR-REL-03 |
| FR-TAKE-08 | MUST | FE | TAKE, API | Submit confirmation and finalization; §7.4 |
| FR-TAKE-09 | MUST | TAKE | JOB, FE, GRD, API | Auto-submit, grace, durable worker finalization; §7.4, §9.2 |
| FR-TAKE-10 | MUST | FE | TAKE | Mark for review; saved draft metadata; §7.3 |
| FR-TAKE-11 | MUST | FE | MED, TAKE, EXM | ListeningPlayer: sound check, preload, navigation; §7.8 |
| FR-TAKE-12 | MUST | TAKE | FE, API | Play once, forward-only position; §7.8 |
| FR-TAKE-13 | MUST | FE | TAKE | SpeakingRecorder: microphone check and consent before the attempt starts; §7.8 |
| FR-TAKE-14 | MUST | FE | TAKE, EXM | Preparation and answer timing per question; §7.8 |
| FR-TAKE-15 | MUST | TAKE | FE, MED, API, JOB | Local chunks, registration before file, late files; ADR-15, §7.8 |
| FR-TAKE-16 | MUST | FE | TAKE, EXM | Switch between tasks, separate word counts; §13.1 |
| FR-GRD-01 | MUST | GRD | TAKE, EXM, FE, API | Automatic Reading score and band; §7.6 |
| FR-GRD-02 | MUST | FE | GRD, TAKE, API | Split Writing grading UI, essay and word count; §13.1 |
| FR-GRD-03 | MUST | GRD | FE, API | 4 rubric scores/comments and validation; §7.6 |
| FR-GRD-04 | MUST | GRD | FE | Exact rounding algorithm; §7.6 |
| FR-GRD-05 | MUST | GRD | TAKE, FE, API | Save draft/publish, student visibility; §7.5–7.6 |
| FR-GRD-06 | MUST | GRD | EXM, ASG, TAKE, FE, API | Reading review gated at deadline + 30s grace; §7.6 |
| FR-GRD-07 | SHOULD | GRD | JOB, FE, API | Async AI suggestion, human publish; §7.6 |
| FR-GRD-08 | MUST | GRD | TAKE, EXM, API, FE | Automatic Listening score and band; §7.8 |
| FR-GRD-09 | MUST | GRD | EXM, MED, ASG, FE, API | Answers, transcript and audio after deadline + 30s; §7.6, §7.8 |
| FR-GRD-10 | MUST | GRD | MED, TAKE, FE, API | Speaking grading view; §13.1 |
| FR-GRD-11 | MUST | GRD | TAKE, FE, API | Speaking draft and publish; §7.8 |
| FR-GRD-12 | MUST | GRD | EXM, FE, API | Prompt and minimum words next to the essay; §13.1 |
| FR-GRD-13 | MUST | GRD | TAKE, FE, API | Per-task scores, weighted band; §7.8 |
| FR-GRD-14 | SHOULD | GRD | EXM, FE, API | Review with source text and explanation |
| FR-DSH-01 | MUST | DSH | CLS, ASG, TAKE, GRD, API, FE | Student home due assignments/upcoming sessions; §7.7 |
| FR-DSH-02 | SHOULD | DSH | CLS, ASG, TAKE, GRD, FE, API | Class submission rate and mean band; §7.7 |
| FR-DSH-03 | SHOULD | DSH | CLS, ASG, TAKE, GRD, FE, API | Student progress, scoped access; §7.7 |
| FR-DSH-04 | SHOULD | DSH | CLS, ASG, TAKE, GRD, API, FE | CSV class scores, teacher scoped; §7.7 |
| FR-NTF-01 | SHOULD | NTF | ASG, GRD, JOB, CLS, FE, API | Durable events on assignment/publish; §5, §7.7 |
| FR-NTF-02 | SHOULD | NTF | JOB, ASG, TAKE, CLS, FE, API | Reminder below 24h, dedup; §7.7 |

### 11.2. Non-functional requirement matrix (26/26)

| NFR ID | Priority | Owner / scope | Design response | Verification target |
|---|---|---|---|---|
| NFR-REL-01 | MUST | FE, TAKE, API | IndexedDB ≤1s; batch ACK ≤10s online; §7.3 | E2E 5 answers, local and server inspected without reload |
| NFR-REL-02 | MUST | FE, TAKE | Offline banner, queue and reconnect same Attempt | E2E disconnect, answers 6–10 arrive ≤10s after reconnect before cutoff |
| NFR-REL-03 | MUST | FE, TAKE, API, AUTH | Best-effort flush; restore same Attempt, LWW, DB time; §7.2–7.3 | Unit merge + E2E reload 5 answers, timer drift ≤2s online, device switch, reauth and offline recovery |
| NFR-TIME-01 | MUST | TAKE, FE | Server endsAt, monotonic timer, validation | Change machine wall clock −30m, no extension; post-cutoff late changes rejected |
| NFR-TIME-02 | MUST | TAKE, JOB | Durable finalization at endsAt+30s; grace policy | Fake clock + deployed job test; close browser, finalize with last eligible snapshot |
| NFR-PERF-01 | MUST | API and business modules | Indexes, short transactions, no synchronous AI | Load test login/open/save/submit p95 <500ms at source dataset 50×20 |
| NFR-PERF-02 | SHOULD | GRD, JOB, API, FE | Async job and bounded timeout | Stub AI, ACK ≤300ms, states, fail by 90s, manual unaffected |
| NFR-PERF-03 | SHOULD | FE, API, EXM, TAKE | Minimize bundle, lazy load non-exam screens, safe DTO | Exam page load <2s on simulated 4G |
| NFR-PERF-04 | SHOULD | DSH, API, FE | Indexed aggregated queries, no N+1 | Statistics/dashboard display <1s at 50×20 |
| NFR-SEC-01 | MUST | AUTH, API | Salted hash, no plaintext log, 24h session | DB/log inspection, expiry/logout integration tests |
| NFR-SEC-02 | MUST | EXM, TAKE, GRD, API | Separate DTO and review deadline gate | Inspect Student payload before/after deadline + 30s grace; no key/correctness before deadline + 30s grace |
| NFR-SEC-03 | MUST | All components / CI | Environment secrets, PR scanner | Secret scan runs on every PR; check repo/log |
| NFR-SEC-04 | SHOULD | GRD, JOB | Validate AI format, bounds/step, max 2 retries | Unit/integration invalid result and retries |
| NFR-USA-01 | MUST | FE | IELTS layout, timer/name, navigation for Reading, sans-serif | UI review against description layout; desktop 1280×720 |
| NFR-USA-02 | SHOULD | FE | WCAG AA contrast, accessible button labels | Accessibility scanner + manual checks |
| NFR-MNT-01 | MUST | All components / CI | Automated tests, review, coverage | Business coverage ≥60%, ≥1 reviewer, CI history |
| NFR-MNT-02 | MUST | API / contract owners | OpenAPI versioned and route/schema checks | Contract diff/check against deployed API |
| NFR-DEP-01 | MUST | API, FE, JOB / deployment | Public URL, persistent DB, demo seed | Run seed on fresh env: 1 Teacher, 2 classes, 15 students, 3 exams; public URL works |
| NFR-REL-04 | MUST | FE | Chunks of at most 5s in IndexedDB | E2E: record 20s, reload, at least 15s recovered |
| NFR-REL-05 | MUST | FE | Whole audio in memory before playback | E2E: cut the network mid-part, playback continues |
| NFR-TIME-03 | MUST | TAKE, MED | Registration deadline and separate file deadline | Fake clock: minute 14 accepted, minute 16 rejected |
| NFR-SEC-05 | MUST | MED, API | Private bucket, authorised links of at most 10 minutes | Security test: outsider rejected, expired link fails |
| NFR-SEC-06 | MUST | MED | Real type and size checked on confirmation | Renamed PDF rejected |
| NFR-SEC-07 | SHOULD | MED, JOB | Daily deletion of recordings past 90 days | Fake clock: day 89 kept, day 91 deleted |
| NFR-USA-03 | MUST | FE | Capability check before start, format set by T-060 | Manual test with a real microphone on 3 browsers |
| NFR-PERF-05 | SHOULD | FE, MED | Direct download from storage | 14 MB in 20s at 10 Mbps |

### 11.3. Use case mapping

| Use case | Primary components | Trace note |
|---|---|---|
| UC-01 | WebApi, AuthManagement | Register/login/logout, role routing, reauth/resume |
| UC-02 | ClassManagement | Manage class/session, remove, optional notes |
| UC-03 | ClassManagement | Preview/confirm join, upcoming sessions |
| UC-04 | ExamManagement, MediaManagement | Authoring for 4 skills, validation, upload |
| UC-05 | AssignmentManagement | Assign, submissions, FR-ASG-03 list/status explicitly included |
| UC-06 | AttemptManagement, WebFrontend, BackgroundJobs | Start/resume, restore, offline sync, submit, timeout; NFR-REL-03 |
| UC-07 | GradingManagement | Writing and Speaking rubric/publish and optional AIService |
| UC-08 | GradingManagement, AttemptManagement | Reading and Listening result/review, published Writing and Speaking |
| UC-09 (design extension only) | DashboardManagement | FR-DSH-01..04; source proposed new UC, not a change to source |
| UC-05/UC-07 extensions + scheduler | NotificationManagement, BackgroundJobs | FR-NTF-01..02 optional; no new source UC ID assigned |

## 12. Assumptions and unresolved issues

User delegated handling of missing details provided the design stays close to description. The following assumptions are **proposed design choices**, explicitly disclosed for review, not claims that the source already specifies them. No external documents used.

| ID | Source gap / conflict | Adopted assumption and effect |
|---|---|---|
| ASM-01 | UC-02/BR §10.3: archived class visibility/code | Archive hides class from active Student list, invalidates join, forbids new assignments/sessions; previous submissions/results remain read-only and authorized Student may see own history. No new starts in archived class. Teacher retains history. |
| ASM-02 | UC-02/BR §10.3: removed Student score | Inactivate Enrollment, keep history/grades for Teacher; Student no longer sees class/assignments/schedule/results through that class. Rejoin with valid code reactivates enrollment. |
| ASM-03 | UC-05/BR §10.3: extension/cancel missing | No assignment deadline extension/cancel in MVP; late join allowed for active class and assignments still in window. Existing closed results not modified. |
| ASM-04 | FR-EXM-04 only explicitly locks answers after assignment | Lock all exam content affecting rendering/scoring after first assignment (passages, questions, answers, order, prompt/minWords); title metadata may be edited without changing scoring. New content requires new Exam; no clone endpoint assumed. Prevent empty Reading publish (at least one valid question) and nonpositive minWords. |
| ASM-05 | UC-07/BR §10.3: grade correction/open proposals | No edit after publish; allow incomplete draft, require all 4 scores to publish; preserve source rubric and examples. No grade-change notification because correction not supported. |
| ASM-06 | UC-01 login error proposal, code/email normalization absent | Generic invalid-credentials error, email trim/case-insensitive unique, join code six uppercase alphanumeric characters excluding ambiguous 0/O and 1/I/L (ERD §5), normalize entered code trim/uppercase. Password minimum 8 unchanged. |
| ASM-07 | Archive/remove during active assignments/attempts | Block remove if target Student has unfinalized Attempt in class; block archive if class has any unfinalized Attempt or Assignment whose deadline has not passed. This avoids cutting an active exam or newly assigned work. Retain access policies after operations. |
| ASM-08 | FR-TAKE-07 / NFR-REL-03 / BR-TAKE-04 (đã thay requirement) | Same Attempt ID, giữ nguyên startedAt/endsAt, restore answers/flagged, merge latest valid per question. Tại đúng deadline first start có 0 giây theo inclusive window; resume editing chỉ trước endsAt. Không dùng reset/revision invalidation. |
| ASM-09 | BR-TAKE-06 yêu cầu trước ends_at, ERD §7 dùng ≤; client offline không đáng tin tuyệt đối | Dùng strict clientTs < endsAt cho changes; receipt DB ≤ endsAt+30s; anchor/monotonic + validation; giả định browser không bị can thiệp, rủi ro còn lại RSK-02. |
| ASM-10 | SRS trang 16 state diagram và ERD §7–8 | State logic là projection của status/result_status/submit_source/grades.status; Writing draft pending kể cả đủ điểm; tự động là submit_source, không là trạng thái edit. |
| ASM-11 | UC-06 Writing under minWords; review flag storage defined by ERD §7 | Allow submit below minWords with warning; blank responses allowed; review flags stored with draft, not scored. Word count uses one shared FE/BE function, server recomputes on submit per ERD §12; whitespace tokenization is proposed MVP default, hyphen/apostrophe/number edge cases need shared fixtures. |
| ASM-12 | FR-GRD-01 / ERD §6, §12: bảng Academic và quy tắc đề ngắn chưa có đủ giá trị | Dùng band_scales theo total_questions; không tự quy đổi tuyến tính về 40. Nhóm cung cấp bảng được xác nhận cho mỗi số câu trước khi giao; gap fill chuẩn hóa theo ERD, word limit theo đề xuất BR-GRD-01. |
| ASM-13 | FR-GRD-04 open question in BR §10.3 | Keep exact specified half-band rounding, no external reinterpretation/verification. |
| ASM-14 | FR-DSH-02..04 và ERD enrollments chỉ giữ joined_at/removed_at, không có đầy đủ lịch sử rejoin | MVP đề xuất denominator active enrollment tại thời điểm đọc + Student đã nộp trong Assignment (không đếm trùng); mean chỉ grade hiển thị, 0 denominator → no data. Nếu cần thống kê lịch sử bất biến, cần membership event history/snapshot được ERD owner duyệt. |
| ASM-15 | FR-NTF-01..02 read status/timing unspecified | Notify on assignment creation and Writing publish only; one reminder per recipient/assignment below 24h and not submitted; in-app read marker included as minimal bell behavior. Recipients checked against active enrollment and archive policy. |
| ASM-16 | FR-EXM-06 lacks exact Matching Headings format | If enabled, group heading bank and each question selects one heading; validate IDs, grade exact match; leave existing types unchanged. Reuse of heading IDs within a group allowed unless group later specifies otherwise; do not import IELTS rules outside source. |
| ASM-17 | SRS §2.4 vs BR §10.1/FS §4: 8 vs 5 weeks; PD P2 vs SRS outside scope | Timeline conflict does not alter architecture scope; P2 excluded in MVP. Follow MUST/SHOULD priorities and mark optional NFR testing, no new scheduling commitments. |
| ASM-18 | NFR-USA-01 mentions question nav; UC-06 trang 51 excludes Writing nav | Question navigation only Reading; Writing has prompt/editor/word counter and top timer/name. NFR-PERF-03 and NFR-USA-02 remain optional with test strategy, not silently dropped. |
| ASM-19 | SRS §2.1 no stack; WF references external conventions not provided | Stack and hosting confirmed by the team (AGENTS.md, constitution): Vite + React + TypeScript on Vercel, Node.js + Express + TypeScript on Railway, PostgreSQL on Supabase + Prisma. Other ADRs and §10 remain proposed defaults; API envelope/route standards are design conventions. |
| ASM-20 | FR-ASG-03/DSH/NTF not fully represented in UC list | Trace ASG-03 to UC-05; UC-09 design-only for DSH; NTF via existing use case extensions + scheduler. Requirement IDs unchanged. |
| ASM-21 | Description specifies screens/behaviors but no frontend feature or API grouping | §4.0 defines UI/client subcomponents under WebFrontend and logical API groups under WebApi; explicit cross-group calls for assignment selectors; all access and business rules remain server-side. Naming is a design choice, not a new FR or separate deployable service. |
| ASM-22 | Offline cold reload in PD/SRS demo; browser cannot obtain DB time while disconnected | Service Worker shell + scoped safe snapshot/draft; persist server anchor and last observed remaining time. Use provisional countdown only if elapsed continuity can be established, otherwise preserve answers and lock edits until re-anchor. No time extension; exact ≤2s offline after lost anchor not guaranteed. Spike with real browsers; PO review trade-off. |
| ASM-23 | ERD §12 proposes allowing active removed Student to submit, typo edit, deadline extension and post-publish edit | Keep prior approved conservative rules ASM-03/04/05/07: block remove/archive during active attempt, no extension/cancel or post-publish grade correction, immutable exam content. ERD capability does not imply MVP feature; PO can change separately. |
| ASM-24 | ERD v1 no dedicated durable receipt/idempotency/outbox or client identity fields | Use existing unique keys, strict timestamp upsert, DB locks and existing job state first. Durable admission, per-client operation identity, server anchor storage and historical enrollment snapshot may require schema extension; agree with ERD owner before migrations; no extra table treated as approved. Cập nhật 04/12/2026: bảng `idempotency_keys` đã được bổ sung vào ERD và Prisma ngày 01/12/2026 (database-design §1, §9). |
| ASM-25 | ERD §9 includes audit/media, admin role, grade_annotations; SRS excludes admin/multi-tenant UI/inline comments | Audit internal only, media do MediaManagement quản lý từ v1.3 (CR-10), admin not exposed, annotations limited to optional AI quotes; no extra public features. |
| ASM-26 | ERD §7 still mentions old FRD reset conflict, and UC-05 header/UC-06 trace in final description have inconsistent IDs | Prioritize final SRS FR-TAKE-07/NFR-REL-03, BR-TAKE-04 and actual UC-06 flow; UC-05 remains Teacher ASG, correct trace in this design only. Cập nhật 04/12/2026: ERD §7 đã đồng bộ theo CR-08 (khôi phục Attempt), không còn xung đột reset cũ. |
| ASM-27 | IDP không công bố band Listening dưới 11 câu đúng; đề ngắn chưa có bảng | Chỉ giao đề Listening 40 câu. Band cho 0–10 câu đúng còn mở (BR-GRD-07), PO cần cung cấp trước T-063. |
| ASM-28 | Phòng thi thật (T-028) chưa ở trên `main` | Phòng thi Listening, Speaking và Writing hai task dựng trên nhánh `feat/T-028-autosave-ui` sau khi nhánh này được merge. |

## 13. Frontend and verification details

### 13.1. Screen responsibility (WebFrontend)

Các nhóm màn hình dưới đây triển khai trong các frontend subcomponent ở §4.0; trách nhiệm local sync thuộc `AttemptSyncClient`.

| Screen group / frontend subcomponent | UI requirements / behavior | FR trace |
|---|---|---|
| Guest — `AuthUI` | Register/login forms, field error, generic invalid credentials, redirect by role | AUTH-01..03 |
| Teacher class — `ClassUI` | Class management, code, sessions, student list/remove confirm, optional notes | CLS-01..05, CLS-07 |
| Student class/home — `ClassUI`, `DashboardUI`, `AssignmentUI` | Join preview/confirm, class schedule, due assignments and statuses | CLS-03, CLS-06, ASG-03, DSH-01 |
| Teacher exam editor — `ExamEditorUI` | Dynamic form by question type, reorder/add/delete, warn before changing type, mark invalid question and scroll to first, publish gate; Writing prompt/minWords; Listening part với audio và transcript; Speaking part với thẻ đề; Writing Task 1 với hình | EXM-01..14 |
| Teacher assignments — `AssignmentUI` | Published exam selector, class/time window form, submission list | ASG-01..04 |
| Reading exam — `ExamRoomUI` | Passage left/questions right, resizable split and independent scroll, top candidate name/timer/warning at 5m, bottom nav answered/unanswered/marked, click jump, review flag | TAKE-02..04, TAKE-10 |
| Writing exam — `ExamRoomUI` | Prompt left, plain text editor right, real-time word count, top candidate name/timer, no question nav | TAKE-04..05 |
| Writing two tasks — `ExamRoomUI` | Chuyển qua lại giữa Task 1 và Task 2, hình ở khung đề, mỗi task có ô viết và bộ đếm từ riêng | TAKE-16 |
| Listening exam — `ExamRoomUI`, `ListeningPlayer` | Thử loa, thanh trạng thái audio ở trên, câu hỏi theo part ở giữa, điều hướng câu ở dưới, chỉnh âm lượng; không có nút dừng, tua, phát lại | TAKE-11..12 |
| Speaking exam — `ExamRoomUI`, `SpeakingRecorder` | Thử micro và xác nhận thông báo; mỗi lần một câu hỏi hoặc thẻ đề, đếm giờ chuẩn bị và trả lời, sóng âm, trạng thái gửi từng bản ghi, nút Xong câu này | TAKE-13..15 |
| Exam shared — `ExamRoomUI`, `AttemptSyncClient` | Sans-serif, desktop 1280×720, autosave/offline banner, restore local/server, best-effort flush, confirm submit, no answer key; pending/closed status | TAKE-06..09, NFR-USA-01 |
| Teacher grading — `GradingUI` | Essay/word count left, four rubric fields/comments right, live band calculation preview (server authoritative), draft/publish, optional AI job states and explicit apply; đề bài và số từ tối thiểu cạnh bài làm; điểm theo từng task; Speaking có câu hỏi và trình phát bên trái, FC/LR/GRA/P bên phải | GRD-02..05, GRD-07, GRD-10..13 |
| Student result — `ResultUI` | Reading raw score/band, review after deadline + 30s grace; Writing published rubric/comments only; Listening kèm transcript và audio sau mốc mở đáp án; Speaking kèm bản ghi sau công bố; đáp án trắc nghiệm hiện nhãn và nội dung | GRD-01, GRD-05..06, GRD-08..09, GRD-11, GRD-14 |
| Optional — `DashboardUI`, `NotificationUI` | Dashboard, progress chart, CSV action, notification bell/read status | DSH-02..04, NTF-01..02 |

UI Vietnamese; exam content English. Latest Chrome/Edge/Firefox supported, Safari best effort. No mobile exam guarantee; show unsupported viewport message rather than promise faithful layout. FE local validation supports usability but server remains authoritative.

### 13.2. Critical acceptance / architecture tests

| Test | Expected | Trace |
|---|---|---|
| AT-01 Auth/session | Duplicate email rejected, wrong login generic, role/object access forbidden, revoke/logout and 24h expiry | FR-AUTH-01..03, NFR-SEC-01 |
| AT-02 Join code | Regenerate invalidates old code; existing enrollments unchanged; concurrent duplicate join unique | FR-CLS-02..03 |
| AT-03 Exam publish/lock | Missing answer rejects and indicates question; draft survives; assigned exam content locked | FR-EXM-02..05 |
| AT-04 Assignment window | Start after deadline rejected; 21:30 start with 22:00 deadline and 60m duration gives 30m | FR-ASG-02, FR-TAKE-01 |
| AT-05 Reload | 20:00→20:20: same ID, 5 answers/flags restored, original endsAt 21:00, ~40m remaining, drift ≤2s online; no second Attempt | FR-TAKE-07, NFR-REL-03 |
| AT-06 Offline | local ≤1s/server ≤10s online; reload cached room offline preserves draft; reconnect sync within 10s when valid; no new time; no cross-user cache | NFR-REL-01..03 |
| AT-07 Timer/grace | Wall-clock change doesn't extend; after cutoff editing locked; grace boundary and pending validation; after grace reject new data | NFR-TIME-01..02 |
| AT-08 Browser closed | Last valid snapshot saved 10:35, browser closes 10:36, endsAt 10:40 → auto-finalize at 10:40:30, Reading scored once | FR-TAKE-09, NFR-TIME-02 |
| AT-09 Concurrent resume/sync/submit/job | One Attempt/final snapshot/score; late older updates cannot overwrite; equal timestamps retain canonical; duplicate submit returns same result; no changes after grace | FR-TAKE-07..09, FR-GRD-01, NFR-REL-03 |
| AT-10 Answer security | Student gets aggregate only before deadline + 30s grace, correct answers and per-question review only after; no answer key in exam DTO ever | FR-GRD-06, NFR-SEC-02 |
| AT-11 Writing | Round four example bands exactly; draft hidden; missing score blocks publish; published result visible | FR-GRD-03..05 |
| AT-12 AI optional | ACK ≤300ms, invalid schema max 2 retries, timeout 90s, manual draft unaffected | FR-GRD-07, NFR-PERF-02, NFR-SEC-04 |
| AT-13 Dashboard/notification | Student home scoped; optional denominator/mean correct; publish/assignment event idempotent, one reminder | FR-DSH-01..04, FR-NTF-01..02 |
| AT-14 Deploy/load | Public URL/seed, p95 <500ms, worker runs without traffic, coverage/review/contract checks | NFR-PERF-01, NFR-MNT-01..02, NFR-DEP-01, NFR-TIME-02 |
| AT-15 Device switch / reauth | Different device gets server answers, original timer; reauth same user restores local pending; foreign account cannot access | FR-TAKE-07, NFR-REL-03, FR-AUTH-03 |
| AT-16 ERD / org security | All 26 tables mapped; default org registration atomic; unauthorized org/class rejected; answer key never in safe DTO | FR-AUTH-01..03, NFR-SEC-02, ERD §2–7 |
| AT-17 Conflict / grace | Newer valid client_ts wins independent of arrival; equal timestamp canonical; stale old packet after cutoff rejected; accepted-before-grace request not lost to worker | NFR-REL-03, NFR-TIME-02 |
| AT-18 Skill dispatch | Tắt cờ thì bị từ chối rõ ràng; Reading và Writing không đổi (TC-038) | FR-ASG-05, ADR-13 |
| AT-19 Private files | File giả loại bị từ chối; người ngoài không xin được link; link quá hạn không mở được (TC-040, TC-041) | NFR-SEC-05..06 |
| AT-20 Listening | Mất mạng vẫn phát hết part; tải lại nghe tiếp trong 5 giây; không lộ transcript trước mốc (TC-044 đến TC-047, TC-049) | FR-TAKE-11..12, FR-GRD-09 |
| AT-21 Speaking | Thu offline rồi gửi đủ; đăng ký và file đến muộn theo đúng mốc; bài vẫn đóng đúng giờ (TC-050 đến TC-053) | FR-TAKE-13..15, NFR-TIME-03 |
| AT-22 Speaking grading | Nháp ẩn, thiếu tiêu chí bị chặn, band đúng (TC-054, TC-055) | FR-GRD-10..11 |
| AT-23 Writing two tasks | Giữ riêng nội dung từng task; band 6.0 và 7.0 cho 6.5 (TC-060, TC-061) | FR-TAKE-16, FR-GRD-13 |

Tests here are planned, not executed. Source example dataset is not a specified concurrency level; load test profile (number of concurrent users, request mix, warm-up) must be documented during verification instead of claiming p95 solely from data volume.

## 14. Risks, blockers and review gates

| ID | Risk / blocker | Mitigation / remaining decision |
|---|---|---|
| RSK-01 | Multi-device recovery: pending unsynced data only on original device; timestamp ties/clock uncertainty | LWW strict >, canonical ACK, persistent pending and reconnect test; no claim that unsynced data on A can be retrieved on B. |
| RSK-02 | No absolute proof of offline change time from untrusted browser | DB anchor + monotonic time + clientTs/clientSeq + grace bounds; spike against ordinary wall-clock change and manipulated requests. If stronger guarantee required, escalate requirement trade-off. |
| RSK-03 | Free tier of Railway/Supabase may sleep, limit background tasks, or fail p95; auto-finalize timing not guaranteed under outage | Hosting spike on Railway/Supabase mandatory before implementation baseline deployment; persistent job recovery; do not claim requirement met until measured. |
| RSK-04 | Actual Reading Academic conversion table absent | Require group-provided approved config before real scoring; test mapping formula with synthetic fixtures only, not invented official bands. |
| RSK-05 | Same Exam reused with different assignment deadlines could expose key to other learners after first deadline | Preserve per-assignment rule; operational advice avoid overlapping windows for reused exam. Do not add global gate without approval. |
| RSK-06 | Optional AI cost/latency/privacy and provider unspecified | Provider adapter, budget cap (<10 USD total), minimum payload, cảnh báo chi phí khi chạm 5 USD (FS §3.1), explicit optional mode, stub for tests/manual fallback; select provider before enabling. |
| RSK-07 | Source references external project conventions and conflicting time plans, unavailable by user restriction | §10 defaults and ASM-17/19 transparent; no claim of compatibility with existing repo/spec files. |
| RSK-08 | Data retention/backups and expected job jitter not fully specified | Keep history per source, define retention only when approved; measure job lateness on deployed host; record failures. |
| RSK-09 | ERD schema extensions for admission, dedupe and client anchor not yet approved | Coordinate with ERD owner before migration; verify concurrent cutoff and durable recovery. |
| RSK-10 | Offline reload loses monotonic context or browser cache; no server connection to validate time | Spike Service Worker/IndexedDB/anchor persistence; preserve answers, lock if uncertain, resync; cannot guarantee ≤2s during disconnected reload. |
| RSK-11 | Trình duyệt này không phát được bản ghi của trình duyệt kia | T-060 thử trên 3 trình duyệt và chốt định dạng trước T-068, T-069. |
| RSK-12 | Tách kỹ năng làm hỏng Reading hoặc Writing | Chạy lại toàn bộ test hiện có ở T-057, trước khi thêm kỹ năng. |
| RSK-13 | Máy yếu hoặc mạng chậm khi tải hết audio trước | Đo bằng file 50 MB ở T-065; giảm mức tối đa nếu cần. |
| RSK-14 | Trình duyệt bị đóng trước khi gửi bản ghi | Bản ghi nằm trên máy cũ; chỉ gửi được nếu mở lại trong thời gian chờ. |
| RSK-15 | Tải lại trang khi mất mạng hoàn toàn | Giữ giới hạn hiện tại: Service Worker mới có trong thiết kế, code chưa có và Sprint 3 (mới) không thêm. |
| RSK-16 | Lưu trữ miễn phí hết dung lượng hoặc băng thông | Theo dõi mỗi tuần; nâng gói trả phí cần PO duyệt. |

### Review gate for v1.3

- [x] PO duyệt phạm vi và ADR-11 đến ADR-16 (CR-10, 27/12/2026).
- [x] API contract v1.2 và Database Design mục 12 khớp với tài liệu này.
- [ ] T-057: toàn bộ test Reading và Writing hiện có vẫn đạt sau khi tách kỹ năng.
- [ ] T-060: chốt định dạng bản ghi.
- [ ] Sequence Diagram v1.2 (SEQ-21 đến 24) và sơ đồ lớp của từng kỹ năng, vẽ trong task backend của kỹ năng đó.

### Review gate for SA-01 (v1.2)

- [x] Sole requirement source is the 97-page final description; v1.1 used only as design baseline.
- [x] 43 FR and 18 NFR enumerated, priority preserved; 8 source UC mapped and missing coverage addressed as design extensions; 24 ERD tables mapped to owners.
- [x] Actor/component names defined; data ownership, dependency direction, runtime, security and critical flows documented.
- [x] Frontend subcomponents mapped to API groups and backend owners (§4.0); names and ownership remain consistent with §4.2 and §13.1.
- [x] Assumptions, trade-offs and source gaps disclosed; no unsupported actual band values; hosting follows the team decision (Vercel, Railway, Supabase).
- [ ] User approval of SA-01 (including delegated assumptions and outstanding risks).
- [ ] Class Diagram external owner: communicate changes; compatibility not verified until new class document is provided.
- [ ] API Contract: exact endpoint/operationId, service method, auth, validation, schemas, errors, trace IDs aligned with approved design.
- [ ] Sequence Diagram: every endpoint appears in ≥1 sequence; actors/classes/methods/paths consistent.
- [ ] Final cross-document consistency checklist after document 04, not before.

If a later design requires changing SA-01 or another approved document, submit change request with old/new text, reason, impacted FR/NFR/UC/component/class/endpoint/sequence, and wait for approval before modifying it. User-approved version becomes design baseline only for subsequent documents; description remains sole requirement source.

## 15. Handoff / change request for API and Sequence (v1.2, historical)

Mục này ghi lại bàn giao của v1.2. Bàn giao của v1.3 nằm trong [API contract v1.2](<../API contract/03-api-contract-v1.2.md>).

- Keep 11 component IDs, 10 frontend subcomponents, 8 API groups and all existing actor names. Propose API-28 `startOrResume` (same path, 201 create/200 resume); API-29 merge clientTs/clientSeq, API-30 same merge and idempotent finalize, API-31 status/anchor; API-25/26/39 `canStartOrResume`. API-01/02 org membership and reauth; no new endpoint required at architecture level. Exact fields/status/error codes await API review.
- SEQ-11 replace start/reset, SEQ-12 restore/sync, SEQ-13/14 cutoff/finalize, SEQ-00/01 auth/recovery, SEQ-10/18 status; add separate recovery diagram if needed. Preserve coverage of 44 existing endpoints, recheck after contract revision. Class Diagram owner: remove reset behavior, align Attempt state/projection, org member role, Answer metadata and persistence mapping; no class file edited.
- Previous API, Sequence and Class Diagram files **remain old baseline** pending respective revision/coordination. This review is SA-01 only; no claim of new cross-document consistency or runtime test.

**End of SA-01 v1.3.**
