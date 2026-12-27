# Sequence Diagram — Nền tảng luyện thi IELTS (MVP)

> **Sprint 3 (mới), CR-10, 27/12/2026:** file này mô tả API v1.1.1. Bản v1.2 sẽ thêm SEQ-21 (tải file), SEQ-22 (nghe Listening), SEQ-23 (thu và nộp Speaking), SEQ-24 (chấm Speaking) và sửa SEQ-07, 08, 09, 11, 13, 14, 15, 16. Các sơ đồ này được vẽ trong task backend của từng kỹ năng. Luồng bằng chữ đã có ở mục 7.8 của [System Architecture v1.3](<../system architecture/01-system-architecture-v1.3.md>).

| Thuộc tính | Giá trị |
|---|---|
| Document ID | SD-04 |
| Version | 1.1 — Draft for review |
| Baseline | SA-01 v1.2 và AC-03 v1.1 (được duyệt trong hội thoại); ERD v1 |
| Nguồn yêu cầu | `EdTech Ielts & SAT final cuoi cung .docx` (97 trang) |
| Scope | 43 FR (35 MUST, 8 SHOULD); 18 NFR (13 MUST, 5 SHOULD) |
| Class Diagram | Ngoài phạm vi; phiên bản của thành viên khác chưa có để đối chiếu |

## 1. Quy ước và phạm vi

- Giữ 11 component, 10 frontend subcomponent, 8 API group. Dùng đúng 44 API-ID/method/path/operationId theo AC-03 v1.1 (35 MUST, 9 SHOULD). SEQ-00 dùng chung, SEQ-14 nội bộ; SEQ-20 mới dành cho recovery. Không có public endpoint cho worker, auth refresh hoặc tenant admin.
- Lifeline UI/controller/service lấy từ API registry; nhãn trong ngoặc vuông là ownerComponent. `...Port`/`...Store`, Admission, Audit, Pipeline, Worker là alias **logic** của interface trách nhiệm/module (không phải tên class, method, bảng được phê duyệt). Chỉ operation name trong registry là tên method handoff. DB hạ tầng, BrowserStorage/Service Worker thuộc WebFrontend; Google Meet/Zoom và AIService ngoài hệ thống. Không giả định Class Diagram của thành viên khác trùng các tên nội bộ.
- Mỗi HTTP message ghi API-ID và full path, schema request khi có. Các response chỉ biểu diễn schema chính và status; envelope, headers, query/path params, validation/error details theo AC-03 §2, §5–7/YAML; không định nghĩa lại wire contract. `ref` dẫn chiếu logic, không tạo HTTP mới. Các khối `== API-xx ==` là thao tác độc lập (không bắt buộc thực hiện tất cả liên tiếp); common failure ở SEQ-00 dừng request. Trong các nhóm nhiều actor, mỗi block là luồng riêng, không chia sẻ principal.
- Các read port giao tiếp nội bộ (không HTTP). Mỗi Store đại diện persistence adapter của owner; read/write chỉ trên dữ liệu thuộc quyền, cross-module qua port, không để controller/UI/Dashboard trực tiếp DB. Các nhãn COMMIT thể hiện ranh giới transaction; ghi đa module trong cùng transaction context. Điều kiện kiểm tra trạng thái/ownership lặp lại dưới khóa khi có race. Lỗi rollback/no unauthorized data. Các ví dụ lỗi chọn lọc, danh sách đầy đủ ở AC.
- Các mục SHOULD được đặc tả nhưng chạy theo feature flag; MUST độc lập khi tắt. `media_files` Phase 2, không có luồng upload. Không bổ sung class/endpoint hoặc migration mới.

## 2. Sequence registry

| ID | Sequence | UC | API IDs | Trace |
|---|---|---|---|---|
| SEQ-00 | Shared HTTP pipeline | UC-01..08; UC-09 design extension | Internal/shared | FR-AUTH-03; NFR-SEC-01/02/03; NFR-MNT-02 |
| SEQ-01 | Register, login and logout | UC-01 | API-01, API-02, API-03 | FR-AUTH-01..03; NFR-SEC-01 |
| SEQ-02 | Create, list and edit class | UC-02 / UC-03 | API-04, API-05, API-06, API-07 | FR-CLS-01/03/05; FR-AUTH-03 |
| SEQ-03 | Archive, join code, roster and remove | UC-02 | API-08, API-09, API-12, API-13 | FR-CLS-01/02/04; BR-CLS-02/03/06 |
| SEQ-04 | Join class by code | UC-03 | API-10, API-11 | FR-CLS-02/03; BR-CLS-04/05 |
| SEQ-05 | Class sessions and meeting link | UC-02 / UC-03 | API-14, API-15 | FR-CLS-05/06 |
| SEQ-06 | Private session note (SHOULD) | UC-02 / UC-03 extension | API-16, API-17 | FR-CLS-07; BR-CLS-09 |
| SEQ-07 | Create and open exam editor | UC-04 | API-18, API-19, API-20 | FR-EXM-01/02/03/04 |
| SEQ-08 | Draft, validate and publish exam | UC-04 | API-21, API-22, API-23 | FR-EXM-01..06 |
| SEQ-09 | Select class/exam and assign work | UC-05 | API-05, API-19, API-24 | FR-ASG-01; FR-CLS-01; FR-EXM-04; FR-NTF-01 |
| SEQ-10 | Assignment list, detail and submissions | UC-05 / UC-06 | API-25, API-26, API-27 | FR-ASG-02..04 |
| SEQ-11 | Start or resume Attempt; room UI and timer | UC-06 | API-28 | FR-TAKE-01..05/07/10; FR-ASG-02; NFR-REL-03; NFR-TIME-01/02; NFR-SEC-02; NFR-USA-01 |
| SEQ-12 | Autosave, offline and reconnect (LWW) | UC-06 | API-29, API-31 | FR-TAKE-04/06/07/09/10; NFR-REL-01..03; NFR-TIME-01/02; NFR-SEC-02 |
| SEQ-13 | Manual and client-timeout submission | UC-06 / UC-08 | API-30 | FR-TAKE-08/09/07; FR-GRD-01; NFR-REL-03; NFR-TIME-01/02; NFR-SEC-02 |
| SEQ-14 | Server auto-finalize and crash recovery | UC-06 | Internal/shared | FR-TAKE-09; FR-GRD-01; NFR-TIME-02; NFR-REL-02/03 |
| SEQ-15 | Writing rubric draft and publication | UC-07 | API-32, API-33, API-34 | FR-GRD-02..05; FR-NTF-01 |
| SEQ-16 | Student result and Reading review | UC-08 | API-35, API-36 | FR-GRD-01/05/06; NFR-SEC-02 |
| SEQ-17 | Asynchronous AI suggestion and polling (SHOULD) | UC-07 extension | API-37, API-38 | FR-GRD-07; NFR-PERF-02; NFR-SEC-04 |
| SEQ-18 | Student home, dashboard, progress and CSV | UC-09 design extension | API-39, API-40, API-41, API-42 | FR-DSH-01..04; NFR-PERF-04 |
| SEQ-19 | Notification list, mark read and deadline reminders (SHOULD) | UC-05 / UC-07 extension | API-43, API-44 | FR-NTF-01/02; BR-NTF-01 |
| SEQ-20 | Reload, device switch and session recovery | UC-06 / UC-01 | API-02, API-28, API-29, API-31 | FR-TAKE-07; NFR-REL-01..03; NFR-TIME-01/02; FR-AUTH-02/03; NFR-SEC-01/02 |

## 3. Detailed sequence diagrams

### SEQ-00 — Shared HTTP pipeline

**Use case:** UC-01..08; UC-09 design extension. **Trace:** FR-AUTH-03; NFR-SEC-01/02/03; NFR-MNT-02.

Logical FE/API/Domain lifelines represent the target groups; not new components. Common errors from AC; checks apply to each HTTP call.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-00 | Shared HTTP pipeline
control "Shared HTTP pipeline [WebApi]" as Pipeline
control "AuthService [AuthManagement]" as AuthService
participant "AuthManagement persistence port" as AuthStore
database "PostgreSQL (ERD v1)" as DB

participant "WebFrontend (requesting UI)" as FE
participant "WebApi (target API group)" as API
participant "Business component (authorized service)" as Domain
FE -> Pipeline: HTTPS request, cookie where required, exact Origin on mutation
alt malformed JSON / media or too large / rate limit
  Pipeline --> FE: 400 MALFORMED_REQUEST / 413 PAYLOAD_TOO_LARGE / 429 RATE_LIMITED
else request transport acceptable
  alt mutation with invalid/missing/null Origin
    Pipeline --> FE: 403 CSRF_REJECTED
  else Origin accepted or safe GET
    opt protected route
      Pipeline -> AuthService: resolve session token hash, active org membership and role
      AuthService -> AuthStore: load session and active membership
      AuthStore -> DB: read auth_sessions/users/org_members + DB now
      DB --> AuthStore: session/expiry/revocation/member
      AuthStore --> AuthService: scoped session/membership record
      AuthService --> Pipeline: principal or no valid session
    end
    alt protected route without valid session
      Pipeline --> FE: 401 UNAUTHENTICATED
      note over FE: exam local draft isolated until same user/org reauth (SEQ-20)
    else valid session or Guest route
      alt role forbidden / optional feature disabled
        Pipeline --> FE: 403 FORBIDDEN / 404 FEATURE_DISABLED
      else route allowed
        alt schema validation fails
          Pipeline --> FE: 422 VALIDATION_ERROR (JSON pointer details)
        else valid input
          Pipeline -> API: route validated DTO + principal (not client role/org)
          API -> Domain: operation from AC registry
          alt domain ownership or rule failure
            Domain --> API: scoped error; rollback where applicable
            API --> Pipeline: AC error envelope
          else domain succeeds
            Domain --> API: result after commit for mutation
            API --> Pipeline: role-safe projection
          end
          Pipeline --> FE: AC response; no-store; no secrets or raw DB entity
        end
      end
    end
  end
end
note over Pipeline,Domain: Idempotency checked within operation scope after auth.\nDurable replay/receipt needs approved persistence (ASM-24).\nNo HTTP call from one backend module to another.
@enduml
```

### SEQ-01 — Register, login and logout

**Use case:** UC-01. **Trace:** FR-AUTH-01..03; NFR-SEC-01.

Session expiry recovery is separate SEQ-20. No refresh endpoint.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-01 | Register, login and logout
actor Guest
boundary "AuthUI [WebFrontend]" as AuthUI
control "AuthApi [WebApi]" as AuthApi
control "AuthService [AuthManagement]" as AuthService
participant "AuthManagement persistence port" as AuthStore
database "PostgreSQL (ERD v1)" as DB
actor Teacher
actor Student

note over AuthUI: Guest registration auto signs in; role determined by active org membership.\nNo user-selected organization. Before explicit logout, warn about unsynced answers and best-effort flush (SEQ-12).

== API-01 | register ==
Guest -> AuthUI: register()
AuthUI -> AuthApi: API-01 POST /api/v1/auth/register\nRegisterInput
ref over AuthUI, AuthApi: SEQ-00 shared HTTP checks (success path below)
AuthApi -> AuthService: register(validated input)
alt email unique lower(email); valid role; password >= 8
  AuthService -> AuthStore: insert users + active org_members + auth_sessions atomically; salted password hash, token hash
  AuthStore -> DB: scoped query / transaction
  DB --> AuthStore: result / transaction state
  AuthStore --> AuthService: result
  AuthService --> AuthApi: authorized result
  AuthApi --> AuthUI: 201 AuthResult
  AuthUI --> Guest: Set-Cookie 24h; route by role
else domain guard fails
  AuthService --> AuthApi: domain error; no unauthorized data
  AuthApi --> AuthUI: 409 EMAIL_IN_USE / 422 VALIDATION_ERROR (or scoped error per AC-03)
  AuthUI --> Guest: display error / keep input as permitted
end

== API-02 | login ==
Guest -> AuthUI: login()
AuthUI -> AuthApi: API-02 POST /api/v1/auth/login\nLoginInput
ref over AuthUI, AuthApi: SEQ-00 shared HTTP checks (success path below)
AuthApi -> AuthService: login(validated input)
alt valid credentials + active membership in default organization
  AuthService -> AuthStore: verify hash and store new auth_sessions token hash / DB expiry 24h
  AuthStore -> DB: scoped query / transaction
  DB --> AuthStore: result / transaction state
  AuthStore --> AuthService: result
  AuthService --> AuthApi: authorized result
  AuthApi --> AuthUI: 200 AuthResult
  AuthUI --> Guest: Set-Cookie; route by role; reauth same user/org preserves local draft
else domain guard fails
  AuthService --> AuthApi: domain error; no unauthorized data
  AuthApi --> AuthUI: 401 INVALID_CREDENTIALS (or scoped error per AC-03)
  AuthUI --> Guest: display error / keep input as permitted
end

== API-03 | logout ==
Teacher -> AuthUI: logout()
AuthUI -> AuthApi: API-03 POST /api/v1/auth/logout
ref over AuthUI, AuthApi: SEQ-00 shared HTTP checks (success path below)
AuthApi -> AuthService: logout(validated input, principal)
alt current session valid
  AuthService -> AuthStore: revoke auth_sessions
  AuthStore -> DB: scoped query / transaction
  DB --> AuthStore: result / transaction state
  AuthStore --> AuthService: result
  AuthService --> AuthApi: authorized result
  AuthApi --> AuthUI: 204 No Content
  AuthUI --> Teacher: clear cookie; explicit logout clears private cache after warning/flush
else domain guard fails
  AuthService --> AuthApi: domain error; no unauthorized data
  AuthApi --> AuthUI: 401 UNAUTHENTICATED (or scoped error per AC-03)
  AuthUI --> Teacher: display error / keep input as permitted
end

== API-03 | logout ==
Student -> AuthUI: logout()
AuthUI -> AuthApi: API-03 POST /api/v1/auth/logout
ref over AuthUI, AuthApi: SEQ-00 shared HTTP checks (success path below)
AuthApi -> AuthService: logout(validated input, principal)
alt current session valid
  AuthService -> AuthStore: revoke auth_sessions
  AuthStore -> DB: scoped query / transaction
  DB --> AuthStore: result / transaction state
  AuthStore --> AuthService: result
  AuthService --> AuthApi: authorized result
  AuthApi --> AuthUI: 204 No Content
  AuthUI --> Student: clear cookie; explicit logout clears private cache after warning/flush
else domain guard fails
  AuthService --> AuthApi: domain error; no unauthorized data
  AuthApi --> AuthUI: 401 UNAUTHENTICATED (or scoped error per AC-03)
  AuthUI --> Student: display error / keep input as permitted
end
@enduml
```

### SEQ-02 — Create, list and edit class

**Use case:** UC-02 / UC-03. **Trace:** FR-CLS-01/03; FR-AUTH-03.



```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-02 | Create, list and edit class
actor Teacher
boundary "ClassUI [WebFrontend]" as ClassUI
control "ClassApi [WebApi]" as ClassApi
control "ClassService [ClassManagement]" as ClassService
participant "ClassManagement persistence port" as ClassStore
database "PostgreSQL (ERD v1)" as DB
actor Student

== API-04 | createClass ==
Teacher -> ClassUI: createClass()
ClassUI -> ClassApi: API-04 POST /api/v1/classes\nClassInput
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: createClass(validated input, principal)
alt Teacher; valid name/description/target band
  ClassService -> ClassStore: insert classes with unique six-character join code in default org
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 201 TeacherClass
  ClassUI --> Teacher: display class and join code
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 409 IDEMPOTENCY_CONFLICT / 422 VALIDATION_ERROR (or scoped error per AC-03)
  ClassUI --> Teacher: display error / keep input as permitted
end

== API-05 | listClasses ==
Teacher -> ClassUI: listClasses()
ClassUI -> ClassApi: API-05 GET /api/v1/classes
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: listClasses(validated input, principal)
alt Teacher owner or Student active enrollment; scope before pagination
  ClassService -> ClassStore: query classes/enrollments; archived filter according to actor
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 200 array<ClassView> + pagination
  ClassUI --> Teacher: show only scoped classes; stable pagination
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 404 NOT_FOUND (or scoped error per AC-03)
  ClassUI --> Teacher: display error / keep input as permitted
end

== API-05 | listClasses ==
Student -> ClassUI: listClasses()
ClassUI -> ClassApi: API-05 GET /api/v1/classes
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: listClasses(validated input, principal)
alt Teacher owner or Student active enrollment; scope before pagination
  ClassService -> ClassStore: query classes/enrollments; archived filter according to actor
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 200 array<ClassView> + pagination
  ClassUI --> Student: show only scoped classes; stable pagination
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 404 NOT_FOUND (or scoped error per AC-03)
  ClassUI --> Student: display error / keep input as permitted
end

== API-06 | getClass ==
Teacher -> ClassUI: getClass()
ClassUI -> ClassApi: API-06 GET /api/v1/classes/{classId}
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: getClass(validated input, principal)
alt Teacher owner or Student with permitted history
  ClassService -> ClassStore: read classes/enrollments; archived history read-only
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 200 ClassView
  ClassUI --> Teacher: display class details
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 404 NOT_FOUND (or scoped error per AC-03)
  ClassUI --> Teacher: display error / keep input as permitted
end

== API-06 | getClass ==
Student -> ClassUI: getClass()
ClassUI -> ClassApi: API-06 GET /api/v1/classes/{classId}
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: getClass(validated input, principal)
alt Teacher owner or Student with permitted history
  ClassService -> ClassStore: read classes/enrollments; archived history read-only
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 200 ClassView
  ClassUI --> Student: display class details
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 404 NOT_FOUND (or scoped error per AC-03)
  ClassUI --> Student: display error / keep input as permitted
end

== API-07 | updateClass ==
Teacher -> ClassUI: updateClass()
ClassUI -> ClassApi: API-07 PATCH /api/v1/classes/{classId}\nClassPatch
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: updateClass(validated input, principal)
alt Teacher owner; active class; valid patch
  ClassService -> ClassStore: update class metadata
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 200 TeacherClass
  ClassUI --> Teacher: render updated class
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 409 CLASS_ARCHIVED / 422 VALIDATION_ERROR (or scoped error per AC-03)
  ClassUI --> Teacher: display error / keep input as permitted
end
@enduml
```

### SEQ-03 — Archive, join code, roster and remove

**Use case:** UC-02. **Trace:** FR-CLS-01/02/04; BR-CLS-02/03/06.

Archive and remove blocked while affected Attempt is open (including grace); approved SA assumption.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-03 | Archive, join code, roster and remove
actor Teacher
boundary "ClassUI [WebFrontend]" as ClassUI
control "ClassApi [WebApi]" as ClassApi
control "ClassService [ClassManagement]" as ClassService
participant "ClassManagement persistence port" as ClassStore
database "PostgreSQL (ERD v1)" as DB
participant "AssignmentManagement read/write port" as AssignmentPort
participant "AttemptManagement read/write port" as AttemptPort
participant "Audit writer [WebApi]" as Audit

note over ClassUI: Teacher confirms archive/removal; class/enrollment guards serialize with start/assign.

== API-08 | archiveClass ==
Teacher -> ClassUI: archiveClass()
ClassUI -> ClassApi: API-08 POST /api/v1/classes/{classId}/archive
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: archiveClass(validated input, principal)
ClassService -> AssignmentPort: scope class and assignments
AssignmentPort --> ClassService: scoped result
ClassService -> AttemptPort: check no active Attempt under class guard
AttemptPort --> ClassService: scoped result
alt Teacher owner; no open Attempt, including grace
  ClassService -> ClassStore: begin transaction; acquire guards and recheck conditions
  ClassStore -> DB: BEGIN / lock scoped rows
  DB --> ClassStore: transaction context
  ClassService -> ClassStore: archive class, retain answers/grades and history; disable new join/assignment
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService -> ClassStore: commit transaction
  ClassStore -> DB: COMMIT
  DB --> ClassStore: committed
  ClassStore --> ClassService: committed
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 204 No Content
  ClassUI --> Teacher: remove from active list, retain history
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 409 CLASS_BUSY (or scoped error per AC-03)
  ClassUI --> Teacher: display error / keep input as permitted
end

== API-09 | regenerateJoinCode ==
Teacher -> ClassUI: regenerateJoinCode()
ClassUI -> ClassApi: API-09 POST /api/v1/classes/{classId}/join-code
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: regenerateJoinCode(validated input, principal)
alt Teacher owner; active class; idempotency key valid
  ClassService -> ClassStore: begin transaction; acquire guards and recheck conditions
  ClassStore -> DB: BEGIN / lock scoped rows
  DB --> ClassStore: transaction context
  ClassService -> ClassStore: replace code atomically; existing enrollments unchanged
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService -> Audit: append action/org/actor/entity (same transaction)
  Audit -> DB: insert audit_logs (no secrets/essay/key)
  DB --> Audit: inserted
  Audit --> ClassService: recorded
  ClassService -> ClassStore: commit transaction
  ClassStore -> DB: COMMIT
  DB --> ClassStore: committed
  ClassStore --> ClassService: committed
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 200 JoinCodeResult
  ClassUI --> Teacher: show new code; old code invalid
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 409 CLASS_ARCHIVED / IDEMPOTENCY_CONFLICT (or scoped error per AC-03)
  ClassUI --> Teacher: display error / keep input as permitted
end

== API-12 | listStudents ==
Teacher -> ClassUI: listStudents()
ClassUI -> ClassApi: API-12 GET /api/v1/classes/{classId}/students
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: listStudents(validated input, principal)
alt Teacher owns class
  ClassService -> ClassStore: query active enrollments and scoped student identity
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 200 array<StudentRosterItem> + pagination
  ClassUI --> Teacher: show roster
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 404 NOT_FOUND (or scoped error per AC-03)
  ClassUI --> Teacher: display error / keep input as permitted
end

== API-13 | removeStudent ==
Teacher -> ClassUI: removeStudent()
ClassUI -> ClassApi: API-13 DELETE /api/v1/classes/{classId}/students/{studentId}
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: removeStudent(validated input, principal)
ClassService -> AttemptPort: check active Attempt under enrollment guard
AttemptPort --> ClassService: scoped result
alt Teacher owns class; confirmed; no open Attempt for Student in class
  ClassService -> ClassStore: begin transaction; acquire guards and recheck conditions
  ClassStore -> DB: BEGIN / lock scoped rows
  DB --> ClassStore: transaction context
  ClassService -> ClassStore: soft remove enrollment; preserve submitted attempts and grades
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService -> Audit: append action/org/actor/entity (same transaction)
  Audit -> DB: insert audit_logs (no secrets/essay/key)
  DB --> Audit: inserted
  Audit --> ClassService: recorded
  ClassService -> ClassStore: commit transaction
  ClassStore -> DB: COMMIT
  DB --> ClassStore: committed
  ClassStore --> ClassService: committed
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 204 No Content
  ClassUI --> Teacher: Student loses class/assignment/schedule access
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 409 ACTIVE_ATTEMPT_EXISTS (or scoped error per AC-03)
  ClassUI --> Teacher: display error / keep input as permitted
end
@enduml
```

### SEQ-04 — Join class by code

**Use case:** UC-03. **Trace:** FR-CLS-02/03; BR-CLS-04/05.

Preview and confirm are separate requests; confirmation rechecks code. Already joined is 200, no duplicate enrollment.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-04 | Join class by code
actor Student
boundary "ClassUI [WebFrontend]" as ClassUI
control "ClassApi [WebApi]" as ClassApi
control "ClassService [ClassManagement]" as ClassService
participant "ClassManagement persistence port" as ClassStore
database "PostgreSQL (ERD v1)" as DB

== API-10 | previewJoin ==
Student -> ClassUI: previewJoin()
ClassUI -> ClassApi: API-10 POST /api/v1/classes/join-preview\nJoinCodeInput
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: previewJoin(validated input, principal)
alt Student; normalized valid active join code
  ClassService -> ClassStore: read class and Teacher display name; no enrollment write
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 200 JoinPreview
  ClassUI --> Student: show class/teacher preview; ask confirmation
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 404 INVALID_JOIN_CODE (or scoped error per AC-03)
  ClassUI --> Student: display error / keep input as permitted
end

== API-11 | joinClass ==
Student -> ClassUI: joinClass()
ClassUI -> ClassApi: API-11 POST /api/v1/classes/join\nJoinCodeInput
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: joinClass(validated input, principal)
alt Student confirmed; recheck current join code + active class
  ClassService -> ClassStore: insert unique enrollment or reactivate removed row; active existing returns same membership
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 200 JoinResult
  ClassUI --> Student: open class; no duplicate enrollment
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 404 INVALID_JOIN_CODE (or scoped error per AC-03)
  ClassUI --> Student: display error / keep input as permitted
end
@enduml
```

### SEQ-05 — Class sessions and meeting link

**Use case:** UC-02 / UC-03. **Trace:** FR-CLS-05/06.



```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-05 | Class sessions and meeting link
participant "Google Meet / Zoom [external link]" as Meeting
actor Teacher
boundary "ClassUI [WebFrontend]" as ClassUI
control "ClassApi [WebApi]" as ClassApi
control "ClassService [ClassManagement]" as ClassService
participant "ClassManagement persistence port" as ClassStore
database "PostgreSQL (ERD v1)" as DB
actor Student

== API-14 | createSession ==
Teacher -> ClassUI: createSession()
ClassUI -> ClassApi: API-14 POST /api/v1/classes/{classId}/sessions\nSessionInput
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: createSession(validated input, principal)
alt Teacher owner; active class; end > start; valid meeting URL
  ClassService -> ClassStore: insert class_sessions (no title)
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 201 SessionView
  ClassUI --> Teacher: show scheduled session
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 409 CLASS_ARCHIVED / 422 INVALID_SESSION_TIME or INVALID_MEETING_URL (or scoped error per AC-03)
  ClassUI --> Teacher: display error / keep input as permitted
end

== API-15 | listUpcomingSessions ==
Student -> ClassUI: listUpcomingSessions()
ClassUI -> ClassApi: API-15 GET /api/v1/class-sessions/upcoming
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: listUpcomingSessions(validated input, principal)
alt Student active memberships
  ClassService -> ClassStore: query upcoming class_sessions across active classes; DB now
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 200 array<SessionView> + pagination
  ClassUI --> Student: display upcoming sessions + hyperlink
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 404 NOT_FOUND (or scoped error per AC-03)
  ClassUI --> Student: display error / keep input as permitted
end

opt Student opens meeting link
  Student -> ClassUI: select scheduled session
  ClassUI -> Meeting: open external URL in browser
end
@enduml
```

### SEQ-06 — Private session note (SHOULD)

**Use case:** UC-02 / UC-03 extension. **Trace:** FR-CLS-07; BR-CLS-09.



```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-06 | Private session note (SHOULD)
actor Teacher
boundary "ClassUI [WebFrontend]" as ClassUI
control "ClassApi [WebApi]" as ClassApi
control "ClassService [ClassManagement]" as ClassService
participant "ClassManagement persistence port" as ClassStore
database "PostgreSQL (ERD v1)" as DB
actor Student

== API-16 | saveSessionNote ==
Teacher -> ClassUI: saveSessionNote()
ClassUI -> ClassApi: API-16 PUT /api/v1/class-sessions/{sessionId}/students/{studentId}/note\nNoteInput
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: saveSessionNote(validated input, principal)
alt SHOULD enabled; owner; eligible Student; session ended
  ClassService -> ClassStore: upsert unique session_notes(session,student)
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 200 NoteView
  ClassUI --> Teacher: show private saved note
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 404 FEATURE_DISABLED / 409 SESSION_NOT_ENDED (or scoped error per AC-03)
  ClassUI --> Teacher: display error / keep input as permitted
end

== API-17 | getSessionNote ==
Student -> ClassUI: getSessionNote()
ClassUI -> ClassApi: API-17 GET /api/v1/class-sessions/{sessionId}/note
ref over ClassUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: getSessionNote(validated input, principal)
alt SHOULD enabled; current Student is recipient and has access
  ClassService -> ClassStore: read own session note only
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService --> ClassApi: authorized result
  ClassApi --> ClassUI: 200 data
  ClassUI --> Student: render private note
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> ClassUI: 404 FEATURE_DISABLED or NOT_FOUND (or scoped error per AC-03)
  ClassUI --> Student: display error / keep input as permitted
end
@enduml
```

### SEQ-07 — Create and open exam editor

**Use case:** UC-04. **Trace:** FR-EXM-01/02/03/04.

Teacher DTO may contain keys, never shared with Student exam cache.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-07 | Create and open exam editor
actor Teacher
boundary "ExamEditorUI [WebFrontend]" as ExamEditorUI
control "ExamApi [WebApi]" as ExamApi
control "ExamService [ExamManagement]" as ExamService
participant "ExamManagement persistence port" as ExamStore
database "PostgreSQL (ERD v1)" as DB

== API-18 | createExam ==
Teacher -> ExamEditorUI: createExam()
ExamEditorUI -> ExamApi: API-18 POST /api/v1/exams\nCreateExamInput
ref over ExamEditorUI, ExamApi: SEQ-00 shared HTTP checks (success path below)
ExamApi -> ExamService: createExam(validated input, principal)
alt Teacher; valid skill/title
  ExamService -> ExamStore: insert exams draft; Writing default minWords=250
  ExamStore -> DB: scoped query / transaction
  DB --> ExamStore: result / transaction state
  ExamStore --> ExamService: result
  ExamService --> ExamApi: authorized result
  ExamApi --> ExamEditorUI: 201 TeacherExam
  ExamEditorUI --> Teacher: open editor
else domain guard fails
  ExamService --> ExamApi: domain error; no unauthorized data
  ExamApi --> ExamEditorUI: 409 IDEMPOTENCY_CONFLICT / 422 VALIDATION_ERROR (or scoped error per AC-03)
  ExamEditorUI --> Teacher: display error / keep input as permitted
end

== API-19 | listExams ==
Teacher -> ExamEditorUI: listExams()
ExamEditorUI -> ExamApi: API-19 GET /api/v1/exams
ref over ExamEditorUI, ExamApi: SEQ-00 shared HTTP checks (success path below)
ExamApi -> ExamService: listExams(validated input, principal)
alt Teacher owner; filter by status before pagination
  ExamService -> ExamStore: query exam summaries; no cross-owner data
  ExamStore -> DB: scoped query / transaction
  DB --> ExamStore: result / transaction state
  ExamStore --> ExamService: result
  ExamService --> ExamApi: authorized result
  ExamApi --> ExamEditorUI: 200 array<ExamSummary> + pagination
  ExamEditorUI --> Teacher: show exam list
else domain guard fails
  ExamService --> ExamApi: domain error; no unauthorized data
  ExamApi --> ExamEditorUI: 404 NOT_FOUND (or scoped error per AC-03)
  ExamEditorUI --> Teacher: display error / keep input as permitted
end

== API-20 | getExam ==
Teacher -> ExamEditorUI: getExam()
ExamEditorUI -> ExamApi: API-20 GET /api/v1/exams/{examId}
ref over ExamEditorUI, ExamApi: SEQ-00 shared HTTP checks (success path below)
ExamApi -> ExamService: getExam(validated input, principal)
alt Teacher owns exam
  ExamService -> ExamStore: read exam tree and question_keys (Teacher projection only)
  ExamStore -> DB: scoped query / transaction
  DB --> ExamStore: result / transaction state
  ExamStore --> ExamService: result
  ExamService --> ExamApi: authorized result
  ExamApi --> ExamEditorUI: 200 TeacherExam
  ExamEditorUI --> Teacher: display Teacher editor; form by question type
else domain guard fails
  ExamService --> ExamApi: domain error; no unauthorized data
  ExamApi --> ExamEditorUI: 404 NOT_FOUND (or scoped error per AC-03)
  ExamEditorUI --> Teacher: display error / keep input as permitted
end
@enduml
```

### SEQ-08 — Draft, validate and publish exam

**Use case:** UC-04. **Trace:** FR-EXM-01..06.

Stable UUIDs; placeholders per group; preserve passage formatting; backend validates and renumbers; assigned content locked except title.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-08 | Draft, validate and publish exam
actor Teacher
boundary "ExamEditorUI [WebFrontend]" as ExamEditorUI
control "ExamApi [WebApi]" as ExamApi
control "ExamService [ExamManagement]" as ExamService
participant "ExamManagement persistence port" as ExamStore
database "PostgreSQL (ERD v1)" as DB

note over ExamEditorUI: Add/reorder groups/questions; inherit previous type; confirm destructive type switch.\nReading MCQ 2-6 options, TFNG/YNNG, gap fill word limit; Matching Headings only if enabled.\nWriting Task 2 prompt + minWords 250 default. Draft can be incomplete.

== API-21 | saveDraft ==
Teacher -> ExamEditorUI: saveDraft()
ExamEditorUI -> ExamApi: API-21 PUT /api/v1/exams/{examId}/draft\nSaveExamDraftInput
ref over ExamEditorUI, ExamApi: SEQ-00 shared HTTP checks (success path below)
ExamApi -> ExamService: saveDraft(validated input, principal)
alt Teacher owner; not locked; valid tree shape and stable IDs
  ExamService -> ExamStore: transaction save exams/sections/groups/questions/keys; renumber globally; incomplete allowed
  ExamStore -> DB: scoped query / transaction
  DB --> ExamStore: result / transaction state
  ExamStore --> ExamService: result
  ExamService --> ExamApi: authorized result
  ExamApi --> ExamEditorUI: 200 TeacherExam
  ExamEditorUI --> Teacher: render saved draft; validation paths on error
else domain guard fails
  ExamService --> ExamApi: domain error; no unauthorized data
  ExamApi --> ExamEditorUI: 409 EXAM_LOCKED / 422 INVALID_DRAFT or QUESTION_TYPE_DISABLED (or scoped error per AC-03)
  ExamEditorUI --> Teacher: display error / keep input as permitted
end

== API-22 | publishExam ==
Teacher -> ExamEditorUI: publishExam()
ExamEditorUI -> ExamApi: API-22 POST /api/v1/exams/{examId}/publish
ref over ExamEditorUI, ExamApi: SEQ-00 shared HTTP checks (success path below)
ExamApi -> ExamService: publishExam(validated input, principal)
alt Teacher owner; valid Reading 1-3 passages and all keys or Writing prompt/minWords
  ExamService -> ExamStore: validate published tree; switch exam status only after pass
  ExamStore -> DB: scoped query / transaction
  DB --> ExamStore: result / transaction state
  ExamStore --> ExamService: result
  ExamService --> ExamApi: authorized result
  ExamApi --> ExamEditorUI: 200 TeacherExam
  ExamEditorUI --> Teacher: on validation failure mark all invalid fields, scroll to first
else domain guard fails
  ExamService --> ExamApi: domain error; no unauthorized data
  ExamApi --> ExamEditorUI: 422 EXAM_INVALID or QUESTION_TYPE_DISABLED (or scoped error per AC-03)
  ExamEditorUI --> Teacher: display error / keep input as permitted
end

== API-23 | updateTitle ==
Teacher -> ExamEditorUI: updateTitle()
ExamEditorUI -> ExamApi: API-23 PATCH /api/v1/exams/{examId}/title\nTitleInput
ref over ExamEditorUI, ExamApi: SEQ-00 shared HTTP checks (success path below)
ExamApi -> ExamService: updateTitle(validated input, principal)
alt Teacher owner; valid title
  ExamService -> ExamStore: update title only; no changes to locked exam content
  ExamStore -> DB: scoped query / transaction
  DB --> ExamStore: result / transaction state
  ExamStore --> ExamService: result
  ExamService --> ExamApi: authorized result
  ExamApi --> ExamEditorUI: 200 TeacherExam
  ExamEditorUI --> Teacher: show new title
else domain guard fails
  ExamService --> ExamApi: domain error; no unauthorized data
  ExamApi --> ExamEditorUI: 422 VALIDATION_ERROR (or scoped error per AC-03)
  ExamEditorUI --> Teacher: display error / keep input as permitted
end
@enduml
```

### SEQ-09 — Select class/exam and assign work

**Use case:** UC-05. **Trace:** FR-ASG-01; FR-CLS-01; FR-EXM-04; FR-NTF-01.

Band scale read before assignment; notification optional; no public internal event route.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-09 | Select class/exam and assign work
actor Teacher
boundary "AssignmentUI [WebFrontend]" as AssignmentUI
control "ClassApi [WebApi]" as ClassApi
control "ClassService [ClassManagement]" as ClassService
participant "ClassManagement persistence port" as ClassStore
database "PostgreSQL (ERD v1)" as DB
control "ExamApi [WebApi]" as ExamApi
control "ExamService [ExamManagement]" as ExamService
participant "ExamManagement persistence port" as ExamStore
control "AssignmentApi [WebApi]" as AssignmentApi
control "AssignmentService [AssignmentManagement]" as AssignmentService
participant "AssignmentManagement persistence port" as AssignmentStore
participant "ClassManagement read/write port" as ClassPort
participant "ExamManagement read/write port" as ExamPort
participant "GradingManagement read/write port" as GradingPort
participant "NotificationManagement read/write port" as NotificationPort

== API-05 | listClasses ==
Teacher -> AssignmentUI: loadClassOptions()
AssignmentUI -> ClassApi: API-05 GET /api/v1/classes\nactive owned class options
ref over AssignmentUI, ClassApi: SEQ-00 shared HTTP checks (success path below)
ClassApi -> ClassService: listClasses(validated input, principal)
alt Teacher owner or Student active enrollment; scope before pagination
  ClassService -> ClassStore: query classes/enrollments; archived filter according to actor
  ClassStore -> DB: scoped query / transaction
  DB --> ClassStore: result / transaction state
  ClassStore --> ClassService: result
  ClassService --> ClassApi: authorized result
  ClassApi --> AssignmentUI: 200 array<ClassView> + pagination
  AssignmentUI --> Teacher: show only scoped classes; stable pagination
else domain guard fails
  ClassService --> ClassApi: domain error; no unauthorized data
  ClassApi --> AssignmentUI: 404 NOT_FOUND (or scoped error per AC-03)
  AssignmentUI --> Teacher: display error / keep input as permitted
end

== API-19 | listExams ==
Teacher -> AssignmentUI: loadPublishedExamOptions()
AssignmentUI -> ExamApi: API-19 GET /api/v1/exams\nstatus=PUBLISHED
ref over AssignmentUI, ExamApi: SEQ-00 shared HTTP checks (success path below)
ExamApi -> ExamService: listExams(validated input, principal)
alt Teacher owner; filter by status before pagination
  ExamService -> ExamStore: query exam summaries; no cross-owner data
  ExamStore -> DB: scoped query / transaction
  DB --> ExamStore: result / transaction state
  ExamStore --> ExamService: result
  ExamService --> ExamApi: authorized result
  ExamApi --> AssignmentUI: 200 array<ExamSummary> + pagination
  AssignmentUI --> Teacher: show exam list
else domain guard fails
  ExamService --> ExamApi: domain error; no unauthorized data
  ExamApi --> AssignmentUI: 404 NOT_FOUND (or scoped error per AC-03)
  AssignmentUI --> Teacher: display error / keep input as permitted
end

== API-24 | createAssignment ==
Teacher -> AssignmentUI: createAssignment()
AssignmentUI -> AssignmentApi: API-24 POST /api/v1/assignments\nAssignmentInput
ref over AssignmentUI, AssignmentApi: SEQ-00 shared HTTP checks (success path below)
AssignmentApi -> AssignmentService: createAssignment(validated input, principal)
AssignmentService -> ClassPort: verify owner + active class; serialize against archive
ClassPort --> AssignmentService: scoped result
AssignmentService -> ExamPort: verify owned published Exam; lock only on success below
ExamPort --> AssignmentService: scoped result
AssignmentService -> GradingPort: resolve exact question-count band scale (Reading)
GradingPort --> AssignmentService: scoped result
alt Teacher owns active class and published exam; window valid; exact Reading scale exists
  AssignmentService -> AssignmentStore: begin transaction; acquire guards and recheck conditions
  AssignmentStore -> DB: BEGIN / lock scoped rows
  DB --> AssignmentStore: transaction context
  AssignmentService -> AssignmentStore: insert assignments; exam lock written by ExamManagement port below
  AssignmentStore -> DB: scoped query / transaction
  DB --> AssignmentStore: result / transaction state
  AssignmentStore --> AssignmentService: result
  AssignmentService -> ExamPort: lock exam content (same transaction)
  ExamPort --> AssignmentService: locked
  opt notification SHOULD enabled
    AssignmentService -> NotificationPort: AssignmentCreated; dedupe per recipient
    NotificationPort --> AssignmentService: idempotent notification write (same transaction)
  end
  AssignmentService -> AssignmentStore: commit transaction
  AssignmentStore -> DB: COMMIT
  DB --> AssignmentStore: committed
  AssignmentStore --> AssignmentService: committed
  AssignmentService --> AssignmentApi: authorized result
  AssignmentApi --> AssignmentUI: 201 TeacherAssignment
  AssignmentUI --> Teacher: show assignment and submission tracking
else domain guard fails
  AssignmentService --> AssignmentApi: domain error; no unauthorized data
  AssignmentApi --> AssignmentUI: 409 CLASS_ARCHIVED or EXAM_NOT_PUBLISHED / 422 INVALID_ASSIGNMENT_WINDOW / 503 READING_CONFIG_UNAVAILABLE (or scoped error per AC-03)
  AssignmentUI --> Teacher: display error / keep input as permitted
end
@enduml
```

### SEQ-10 — Assignment list, detail and submissions

**Use case:** UC-05 / UC-06. **Trace:** FR-ASG-02..04.



```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-10 | Assignment list, detail and submissions
actor Teacher
boundary "AssignmentUI [WebFrontend]" as AssignmentUI
control "AssignmentApi [WebApi]" as AssignmentApi
control "AssignmentService [AssignmentManagement]" as AssignmentService
participant "AssignmentManagement persistence port" as AssignmentStore
database "PostgreSQL (ERD v1)" as DB
participant "ClassManagement read/write port" as ClassPort
participant "AttemptManagement read/write port" as AttemptPort
participant "GradingManagement read/write port" as GradingPort
actor Student

note over AssignmentUI: NOT_OPEN / OPEN / SUBMITTED / GRADED / OVERDUE are display states.\nOPEN during grace does not permit edit; canStartOrResume separate.\nLate join eligible while window open, archive history read-only.

== API-25 | listAssignments ==
Teacher -> AssignmentUI: listAssignments()
AssignmentUI -> AssignmentApi: API-25 GET /api/v1/assignments
ref over AssignmentUI, AssignmentApi: SEQ-00 shared HTTP checks (success path below)
AssignmentApi -> AssignmentService: listAssignments(validated input, principal)
AssignmentService -> ClassPort: scope eligible class/history
ClassPort --> AssignmentService: scoped result
AssignmentService -> AttemptPort: read scoped Attempt state/times
AttemptPort --> AssignmentService: scoped result
AssignmentService -> GradingPort: permitted band projection
GradingPort --> AssignmentService: scoped result
alt Teacher owner or Student authorized membership/history
  AssignmentService -> AssignmentStore: read assignments with scoped attempt/result snapshots; project display state and canStartOrResume
  AssignmentStore -> DB: scoped query / transaction
  DB --> AssignmentStore: result / transaction state
  AssignmentStore --> AssignmentService: result
  AssignmentService --> AssignmentApi: authorized result
  AssignmentApi --> AssignmentUI: 200 array<AssignmentView> + pagination
  AssignmentUI --> Teacher: display assignment list
else domain guard fails
  AssignmentService --> AssignmentApi: domain error; no unauthorized data
  AssignmentApi --> AssignmentUI: 404 NOT_FOUND (or scoped error per AC-03)
  AssignmentUI --> Teacher: display error / keep input as permitted
end

== API-25 | listAssignments ==
Student -> AssignmentUI: listAssignments()
AssignmentUI -> AssignmentApi: API-25 GET /api/v1/assignments
ref over AssignmentUI, AssignmentApi: SEQ-00 shared HTTP checks (success path below)
AssignmentApi -> AssignmentService: listAssignments(validated input, principal)
AssignmentService -> ClassPort: scope eligible class/history
ClassPort --> AssignmentService: scoped result
AssignmentService -> AttemptPort: read scoped Attempt state/times
AttemptPort --> AssignmentService: scoped result
AssignmentService -> GradingPort: permitted band projection
GradingPort --> AssignmentService: scoped result
alt Teacher owner or Student authorized membership/history
  AssignmentService -> AssignmentStore: read assignments with scoped attempt/result snapshots; project display state and canStartOrResume
  AssignmentStore -> DB: scoped query / transaction
  DB --> AssignmentStore: result / transaction state
  AssignmentStore --> AssignmentService: result
  AssignmentService --> AssignmentApi: authorized result
  AssignmentApi --> AssignmentUI: 200 array<AssignmentView> + pagination
  AssignmentUI --> Student: display assignment list
else domain guard fails
  AssignmentService --> AssignmentApi: domain error; no unauthorized data
  AssignmentApi --> AssignmentUI: 404 NOT_FOUND (or scoped error per AC-03)
  AssignmentUI --> Student: display error / keep input as permitted
end

== API-26 | getAssignment ==
Teacher -> AssignmentUI: getAssignment()
AssignmentUI -> AssignmentApi: API-26 GET /api/v1/assignments/{assignmentId}
ref over AssignmentUI, AssignmentApi: SEQ-00 shared HTTP checks (success path below)
AssignmentApi -> AssignmentService: getAssignment(validated input, principal)
AssignmentService -> ClassPort: check access
ClassPort --> AssignmentService: scoped result
AssignmentService -> AttemptPort: read own state and DB time
AttemptPort --> AssignmentService: scoped result
AssignmentService -> GradingPort: visible result projection
GradingPort --> AssignmentService: scoped result
alt Teacher owner or Student authorized membership/history
  AssignmentService -> AssignmentStore: read assignment, own state; canStartOrResume computed separately; no exam/key
  AssignmentStore -> DB: scoped query / transaction
  DB --> AssignmentStore: result / transaction state
  AssignmentStore --> AssignmentService: result
  AssignmentService --> AssignmentApi: authorized result
  AssignmentApi --> AssignmentUI: 200 AssignmentView
  AssignmentUI --> Teacher: render detail / Start or Resume eligibility
else domain guard fails
  AssignmentService --> AssignmentApi: domain error; no unauthorized data
  AssignmentApi --> AssignmentUI: 404 NOT_FOUND (or scoped error per AC-03)
  AssignmentUI --> Teacher: display error / keep input as permitted
end

== API-26 | getAssignment ==
Student -> AssignmentUI: getAssignment()
AssignmentUI -> AssignmentApi: API-26 GET /api/v1/assignments/{assignmentId}
ref over AssignmentUI, AssignmentApi: SEQ-00 shared HTTP checks (success path below)
AssignmentApi -> AssignmentService: getAssignment(validated input, principal)
AssignmentService -> ClassPort: check access
ClassPort --> AssignmentService: scoped result
AssignmentService -> AttemptPort: read own state and DB time
AttemptPort --> AssignmentService: scoped result
AssignmentService -> GradingPort: visible result projection
GradingPort --> AssignmentService: scoped result
alt Teacher owner or Student authorized membership/history
  AssignmentService -> AssignmentStore: read assignment, own state; canStartOrResume computed separately; no exam/key
  AssignmentStore -> DB: scoped query / transaction
  DB --> AssignmentStore: result / transaction state
  AssignmentStore --> AssignmentService: result
  AssignmentService --> AssignmentApi: authorized result
  AssignmentApi --> AssignmentUI: 200 AssignmentView
  AssignmentUI --> Student: render detail / Start or Resume eligibility
else domain guard fails
  AssignmentService --> AssignmentApi: domain error; no unauthorized data
  AssignmentApi --> AssignmentUI: 404 NOT_FOUND (or scoped error per AC-03)
  AssignmentUI --> Student: display error / keep input as permitted
end

== API-27 | listSubmissions ==
Teacher -> AssignmentUI: listSubmissions()
AssignmentUI -> AssignmentApi: API-27 GET /api/v1/assignments/{assignmentId}/submissions
ref over AssignmentUI, AssignmentApi: SEQ-00 shared HTTP checks (success path below)
AssignmentApi -> AssignmentService: listSubmissions(validated input, principal)
AssignmentService -> ClassPort: authorized roster
ClassPort --> AssignmentService: scoped result
AssignmentService -> AttemptPort: submission summaries
AttemptPort --> AssignmentService: scoped result
AssignmentService -> GradingPort: Teacher grade projection
GradingPort --> AssignmentService: scoped result
alt Teacher owner class
  AssignmentService -> AssignmentStore: read roster + attempt/result summaries incl retained submitted history; draft grades Teacher-only
  AssignmentStore -> DB: scoped query / transaction
  DB --> AssignmentStore: result / transaction state
  AssignmentStore --> AssignmentService: result
  AssignmentService --> AssignmentApi: authorized result
  AssignmentApi --> AssignmentUI: 200 array<SubmissionRow> + pagination
  AssignmentUI --> Teacher: display who submitted, time, score and who has not
else domain guard fails
  AssignmentService --> AssignmentApi: domain error; no unauthorized data
  AssignmentApi --> AssignmentUI: 404 NOT_FOUND (or scoped error per AC-03)
  AssignmentUI --> Teacher: display error / keep input as permitted
end
@enduml
```

### SEQ-11 — Start or resume Attempt; room UI and timer

**Use case:** UC-06. **Trace:** FR-TAKE-01..05/07/10; FR-ASG-02; NFR-REL-03; NFR-TIME-01/02; NFR-SEC-02; NFR-USA-01.

API-28 retries return a fresh authorized snapshot, never replay old time. First start (not resume) requires the current session to remain valid for at least durationMinutes + 30s; otherwise 401 REAUTH_REQUIRED and no Attempt is created (NFR-SEC-01, BR-AUTH-05, FRD §2.3). Example 20:00 start, 20:20 reload, endsAt 21:00, ~40 min. Online target ±2s.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-11 | Start or resume Attempt; room UI and timer
actor Student
boundary "ExamRoomUI [WebFrontend]" as ExamRoomUI
control "AttemptApi [WebApi]" as AttemptApi
control "AttemptService [AttemptManagement]" as AttemptService
participant "ClassManagement read/write port" as ClassPort
participant "AssignmentManagement read/write port" as AssignmentPort
participant "ExamManagement read/write port" as ExamPort
participant "AttemptManagement persistence port" as AttemptStore
database "PostgreSQL (ERD v1)" as DB
database "BrowserStorage / IndexedDB [WebFrontend]" as Local
participant "Service Worker cache [WebFrontend]" as Cache
boundary "AttemptSyncClient [WebFrontend]" as AttemptSyncClient

Student -> ExamRoomUI: startOrResume()
ExamRoomUI -> AttemptApi: API-28 POST /api/v1/assignments/{assignmentId}/attempts\nStartInput
ref over ExamRoomUI,AttemptApi: SEQ-00 auth + Origin + validation
AttemptApi -> AttemptService: startOrResume(validated input, principal)
AttemptService -> ClassPort: check active enrollment / class; serialize against remove/archive
ClassPort --> AttemptService: scoped eligibility
AttemptService -> AssignmentPort: read active assignment, opensAt, deadline, duration
AssignmentPort --> AttemptService: assignment window
AttemptService -> AttemptStore: transaction; DB clock; unique assignment/student; lock existing Attempt
AttemptStore -> DB: DB now(); SELECT existing Attempt for update
DB --> AttemptStore: existing row or none
AttemptStore --> AttemptService: authoritative state/time
opt eligible first start and no existing Attempt; opensAt <= dbNow <= deadline
  AttemptService -> AttemptStore: insert once: startedAt=dbNow, endsAt=min(startedAt+duration, deadline)
  AttemptStore -> DB: INSERT ON CONFLICT DO NOTHING; read winning row
  DB --> AttemptStore: persisted row + whether inserted
  AttemptStore --> AttemptService: insert outcome and persisted state
end
alt actual insert succeeded
  note over AttemptService: Only this branch returns 201. A concurrent winner is an existing Attempt.
  AttemptService -> ExamPort: safe exam projection (no question_keys)
  ExamPort --> AttemptService: SafeExamDto + candidate context from scoped identity
  AttemptService -> AttemptStore: commit; issue signed anchor only if dbNow < endsAt
  AttemptStore -> DB: COMMIT
  DB --> AttemptStore: committed
  AttemptStore --> AttemptService: committed snapshot
  AttemptService --> AttemptApi: AttemptSessionDto (resumed=false for actual insert)
  AttemptApi --> ExamRoomUI: 201 AttemptSessionDto (actual first create)
else existing IN_PROGRESS and dbNow < endsAt; eligible
  AttemptService -> AttemptStore: read canonical answers + flags and original times
  AttemptStore -> DB: select attempt_answers
  DB --> AttemptStore: saved snapshot
  AttemptStore --> AttemptService: answers
  AttemptService -> ExamPort: safe exam projection (no keys)
  ExamPort --> AttemptService: SafeExamDto
  AttemptService -> AttemptStore: commit read/lock transaction
  AttemptStore -> DB: COMMIT
  DB --> AttemptStore: committed
  AttemptStore --> AttemptService: committed snapshot
  AttemptService --> AttemptApi: same ID/times; fresh serverNow/anchorToken; resumed=true
  AttemptApi --> ExamRoomUI: 200 AttemptSessionDto
else closed / expired / window or scope failure
  AttemptService -> AttemptStore: rollback / release locks
  AttemptStore -> DB: ROLLBACK
  AttemptService --> AttemptApi: domain rejection
  AttemptApi --> ExamRoomUI: 409 ATTEMPT_CLOSED / ATTEMPT_EXPIRED / ASSIGNMENT_NOT_OPEN / CLASS_ARCHIVED or 404
  note over ExamRoomUI: Do not reopen; status via SEQ-12 where authorized.
end
opt successful 201/200
  ExamRoomUI -> Cache: cache shell/assets only (private safe exam snapshot scoped in Local)
  ExamRoomUI -> Local: persist safe exam + canonical answers + timing metadata under org/user/attempt
  ExamRoomUI -> AttemptSyncClient: reconcile local pending (SEQ-20); keep same Attempt
  AttemptSyncClient --> ExamRoomUI: merged view
  alt can edit (server time before endsAt)
    ExamRoomUI -> ExamRoomUI: countdown from serverNow + monotonic elapsed; RTT estimate; warning <=5min
    note over ExamRoomUI: Reading split, independent scroll, nav and flags; Writing prompt/essay + word count.\nDesktop >=1280x720, candidate name, no answer keys.
    ExamRoomUI --> Student: safe exam + remaining time
  else first start exactly at deadline: 0 seconds, anchorToken=null
    ExamRoomUI --> Student: lock editor; submit/worker (SEQ-13/14)
  end
end
@enduml
```

### SEQ-12 — Autosave, offline and reconnect (LWW)

**Use case:** UC-06. **Trace:** FR-TAKE-04/06/07/09/10; NFR-REL-01..03; NFR-TIME-01/02; NFR-SEC-02.

The admission/journal is an unresolved persistence dependency, not an approved table or class. Checks after lock are mandatory; alt guard is shorthand for transaction check. Best-effort unload and cold reload in SEQ-20.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-12 | Autosave, offline and reconnect (LWW)
actor Student
boundary "ExamRoomUI [WebFrontend]" as ExamRoomUI
boundary "AttemptSyncClient [WebFrontend]" as AttemptSyncClient
database "BrowserStorage / IndexedDB [WebFrontend]" as Local
control "AttemptApi [WebApi]" as AttemptApi
control "AttemptService [AttemptManagement]" as AttemptService
participant "ClassManagement read/write port" as ClassPort
participant "AssignmentManagement read/write port" as AssignmentPort
participant "ExamManagement read/write port" as ExamPort
participant "Admission / operation journal [WebApi] (unresolved persistence)" as Admission
participant "AttemptManagement persistence port" as AttemptStore
database "PostgreSQL (ERD v1)" as DB

Student -> ExamRoomUI: edit answer / mark review / essay
ExamRoomUI -> AttemptSyncClient: record complete row with original signed anchor + elapsedMs
AttemptSyncClient -> Local: persist pending by org/user/attempt/clientId/clientSeq (<=1s)
Local --> AttemptSyncClient: committed locally
alt disconnected, page stays open
  ExamRoomUI --> Student: offline banner; keep editing while trusted timer allows
  note over AttemptSyncClient: Local changes retained; no server ACK implied.
else online
  note over AttemptSyncClient: Schedule batch early for server commit <=10s after change.
end
opt reconnect / foreground / uncertain status
  ExamRoomUI -> ExamRoomUI: getAttemptStatus()
  ExamRoomUI -> AttemptApi: API-31 GET /api/v1/attempts/{attemptId}/status
  ref over ExamRoomUI,AttemptApi: SEQ-00
  AttemptApi -> AttemptService: getAttemptStatus(validated input, principal)
  AttemptService -> ClassPort: authorized owner/history scope
  ClassPort --> AttemptService: scope
  alt authorized
    AttemptService -> AttemptStore: read canonical state, DB now, original times; no write
    AttemptStore -> DB: select Attempt + answers if IN_PROGRESS
    DB --> AttemptStore: state snapshot
    AttemptStore --> AttemptService: state
    AttemptService --> AttemptApi: AttemptStatusView; new anchor only if canEdit
    AttemptApi --> ExamRoomUI: 200 AttemptStatusView
    alt IN_PROGRESS (including grace)
      ExamRoomUI -> AttemptSyncClient: merge canonical with valid newer pending, reanchor if editable
      note over ExamRoomUI: canEdit=false at endsAt; pending flush only before closeAt admission boundary
    else SUBMITTED
      ExamRoomUI -> Local: purge draft after authorized final status
      ExamRoomUI --> Student: result summary or Writing pending; no answers in status
    end
  else scope/session fails
    AttemptService --> AttemptApi: unauthorized scope
    AttemptApi --> ExamRoomUI: 404 NOT_FOUND (401 at shared pipeline if expired)
  end
end
opt connected + pending; authorized, not known closed
  AttemptSyncClient -> AttemptApi: API-29 POST /api/v1/attempts/{attemptId}/sync\nSyncInput
  ref over AttemptSyncClient,AttemptApi: SEQ-00
  AttemptApi -> Admission: record/check trusted DB admission <= closeAt; operationKey (design dependency)
  Admission --> AttemptApi: receipt or rejection (durability unresolved)
  AttemptApi -> AttemptService: syncAnswers(validated input, principal)
  AttemptService -> ClassPort: active membership + ownership
  ClassPort --> AttemptService: scope
  AttemptService -> AssignmentPort: authorized assignment context
  AssignmentPort --> AttemptService: context
  AttemptService -> ExamPort: validate question belongs to locked exam/type (no keys in DTO)
  ExamPort --> AttemptService: allowed shape
  AttemptService -> AttemptStore: begin + lock authorized Attempt; verify admission and current state
  AttemptStore -> DB: SELECT FOR UPDATE; read latest answer rows
  DB --> AttemptStore: locked state
  AttemptStore --> AttemptService: state
  alt scope valid, receipt timely, Attempt IN_PROGRESS after lock
    loop each input change in batch order
      AttemptService -> AttemptService: validate signature/scope, elapsed>=0, clientTs=issued DB time+elapsedMs
      note over AttemptService: clientTs < endsAt and <= DB admission; check per-client identity/reused seq.\nDo not compare clientSeq between devices. Full row includes nullable value + flag, or essay.
      alt invalid change / sequence conflict
        AttemptService -> AttemptService: REJECTED with code; no write
      else valid
        AttemptService -> AttemptStore: conditional upsert WHERE candidate.client_ts > stored.client_ts
        AttemptStore -> DB: upsert attempt_answers, retain newer/equal committed row
        DB --> AttemptStore: applied / unchanged + current row
        AttemptStore --> AttemptService: result
        alt newer or first
          AttemptService -> AttemptService: APPLIED
        else equivalent equal timestamp
          AttemptService -> AttemptService: DUPLICATE
        else older or equal different payload
          AttemptService -> AttemptService: SUPERSEDED (equal different: TIMESTAMP_CONFLICT)
        end
      end
    end
    AttemptService -> AttemptStore: read final canonical per question; update last_synced_at; commit
    AttemptStore -> DB: COMMIT
    DB --> AttemptStore: committed
    AttemptStore --> AttemptService: final canonical snapshot
    AttemptService --> AttemptApi: SyncAck outcomes in input order; current status/time/anchor if editable
    AttemptApi --> AttemptSyncClient: 200 SyncAck after commit
    AttemptSyncClient -> Local: merge final canonical without replacing newer pending; clear only acknowledged entries
    AttemptSyncClient --> ExamRoomUI: show conflicts/rejected edits; continue timer from server anchor
  else no access / closed / late / idempotency conflict
    AttemptService -> AttemptStore: rollback / release lock if acquired
    AttemptService --> AttemptApi: domain error; no new write
    AttemptApi --> AttemptSyncClient: 404 or 409 ATTEMPT_CLOSED / GRACE_EXPIRED / IDEMPOTENCY_CONFLICT
    AttemptSyncClient -> Local: retain unresolved pending; purge only after final status or lost authorization
    note over AttemptSyncClient: Retry same operationKey on uncertain network; reauth same user for 401.\nDo not drop local pending just because request was sent.
  end
end
@enduml
```

### SEQ-13 — Manual and client-timeout submission

**Use case:** UC-06 / UC-08. **Trace:** FR-TAKE-08/09/07; FR-GRD-01; NFR-REL-03; NFR-TIME-01/02; NFR-SEC-02.

The shared LWW ref is the internal merge block, not another API-29 call/commit. Manual cancellation sends nothing; premature AUTO rejected. Durable replay is blocked by unapproved journal.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-13 | Manual and client-timeout submission
actor Student
boundary "ExamRoomUI [WebFrontend]" as ExamRoomUI
boundary "AttemptSyncClient [WebFrontend]" as AttemptSyncClient
database "BrowserStorage / IndexedDB [WebFrontend]" as Local
control "AttemptApi [WebApi]" as AttemptApi
participant "Admission / operation journal [WebApi] (unresolved persistence)" as Admission
control "AttemptService [AttemptManagement]" as AttemptService
participant "ClassManagement read/write port" as ClassPort
participant "AssignmentManagement read/write port" as AssignmentPort
participant "AttemptManagement persistence port" as AttemptStore
participant "ExamManagement read/write port" as ExamPort
participant "GradingManagement read/write port" as GradingPort
database "PostgreSQL (ERD v1)" as DB

alt Student requests manual submit before cutoff
  Student -> ExamRoomUI: submitAttempt()
  ExamRoomUI --> Student: confirm unanswered Reading count / Writing word count vs minimum
  Student -> ExamRoomUI: confirm
else countdown reaches endsAt
  ExamRoomUI -> ExamRoomUI: lock editor; set AUTO intent
end
ExamRoomUI -> AttemptSyncClient: freeze pending final rows, preserve original anchor and sequence
AttemptSyncClient -> Local: persist pending before send
Local --> AttemptSyncClient: final pending
alt connected
  ExamRoomUI -> AttemptApi: API-30 POST /api/v1/attempts/{attemptId}/submit\nSubmitInput
  ref over ExamRoomUI,AttemptApi: SEQ-00
  AttemptApi -> Admission: validate same operationKey / trusted DB receipt <= closeAt
  Admission --> AttemptApi: receipt or replay candidate (persistence unresolved)
  AttemptApi -> AttemptService: submitAttempt(validated input, principal)
  AttemptService -> ClassPort: check ownership and permitted access
  ClassPort --> AttemptService: scope
  AttemptService -> AssignmentPort: read assignment/skill context
  AssignmentPort --> AttemptService: context
  AttemptService -> AttemptStore: lock Attempt; recheck authorization/state/receipt
  AttemptStore -> DB: SELECT FOR UPDATE
  DB --> AttemptStore: current state
  AttemptStore --> AttemptService: state
  alt already submitted, same key and authorized replay available
    AttemptService -> AttemptStore: release lock / end transaction
    AttemptService --> AttemptApi: committed SubmitResult
    AttemptApi --> ExamRoomUI: 200 SubmitResult replay
  else closed with different key / receipt after closeAt / key conflict
    AttemptService -> AttemptStore: rollback / release lock
    AttemptService --> AttemptApi: reject (no mutation)
    AttemptApi --> ExamRoomUI: 409 ATTEMPT_CLOSED / GRACE_EXPIRED / IDEMPOTENCY_CONFLICT
    note over ExamRoomUI: Read API-31 (SEQ-12) to recover final result.
  else premature AUTO or invalid input
    AttemptService -> AttemptStore: rollback / release lock
    AttemptService --> AttemptApi: validation failure
    AttemptApi --> ExamRoomUI: 422 VALIDATION_ERROR
  else active + valid admission
    ref over AttemptService,DB: SEQ-12 LWW validation/conditional upsert for final pending (same transaction, no separate ACK)
    note over AttemptService: strictly pre-endsAt changes only; grace admission <= closeAt.\nMANUAL before cutoff; CLIENT_TIMEOUT at/after cutoff. Invalid rows individually rejected.
    alt Reading
      AttemptService -> ExamPort: internal locked exam keys (never UI)
      ExamPort --> AttemptService: question keys + limits
      AttemptService -> GradingPort: pure scoring with frozen answers and exact band scale
      note over GradingPort: MCQ/TFNG exact; gap fill NFC, trim, collapse whitespace, normalize curly apostrophe, lowercase.
      note over GradingPort: Blank or over word limit incorrect; configured scale matches actual question count.
      GradingPort --> AttemptService: correctness/score/raw/max/band
      AttemptService -> AttemptStore: persist answers scores + raw_score/max_score/band; result_status=graded
    else Writing
      AttemptService -> AttemptStore: normalize CRLF, recompute word count; result_status=pending
    end
    AttemptService -> AttemptStore: set status=submitted, submitted_at DB time, submit_source; commit once
    AttemptStore -> DB: COMMIT
    DB --> AttemptStore: committed
    AttemptStore --> AttemptService: final result + outcomes
    AttemptService --> AttemptApi: SubmitResult (no key/correctness; Writing pending)
    AttemptApi --> ExamRoomUI: 200 SubmitResult after commit
  end
  opt successful 200 / authorized final status
    ExamRoomUI -> Local: purge closed draft after informing user of rejected edits
    ExamRoomUI --> Student: Reading score or Writing waiting for grade
  end
else offline / network uncertain
  ExamRoomUI --> Student: locked at cutoff; pending retained, retry only while timely admission possible
  note over ExamRoomUI: SEQ-14 closes independently of browser; SEQ-12 status on reconnect.
end
@enduml
```

### SEQ-14 — Server auto-finalize and crash recovery

**Use case:** UC-06. **Trace:** FR-TAKE-09; FR-GRD-01; NFR-TIME-02; NFR-REL-02/03.

Uses the same finalization transaction and row lock as API-30. No guarantee of exact physical closeAt or crash-safe replay before journal/hosting validation.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-14 | Server auto-finalize and crash recovery
control "BackgroundJobs" as Worker
control "AttemptService [AttemptManagement]" as AttemptService
participant "Admission / operation journal [WebApi] (unresolved persistence)" as Admission
participant "AttemptManagement persistence port" as AttemptStore
participant "ExamManagement read/write port" as ExamPort
participant "GradingManagement read/write port" as GradingPort
database "PostgreSQL (ERD v1)" as DB

loop near closeAt wake-up + periodic/startup recovery scan
  Worker -> AttemptService: find due in_progress Attempts (internal operation)
  AttemptService -> AttemptStore: query ends_at + 30s <= DB now; partial index
  AttemptStore -> DB: claim due rows using FOR UPDATE SKIP LOCKED
  DB --> AttemptStore: claimed candidate
  AttemptStore --> AttemptService: due Attempt under lock
  opt candidate found
    AttemptService -> Admission: check timely admitted pending operations before closing
    Admission --> AttemptService: receipt state (durable implementation unresolved)
    alt already finalized by submit / no longer due
      AttemptService -> AttemptStore: release / no-op
    else timely receipt still processing
      AttemptService -> AttemptStore: release/retry or drain timely operation under shared ordering protocol
      note over AttemptService,Admission: Do not accept new operations after closeAt.\nDo not wait indefinitely; durable ordering/drain is a design blocker ASM-24.
    else due and still open, valid receipts resolved
      AttemptService -> AttemptStore: freeze last valid answers with client_ts < ends_at
      AttemptStore -> DB: read saved answers under lock
      DB --> AttemptStore: frozen snapshot
      AttemptStore --> AttemptService: answers
      alt Reading
        AttemptService -> ExamPort: locked keys (internal only)
        ExamPort --> AttemptService: keys
        AttemptService -> GradingPort: pure scoring / exact band scale
        GradingPort --> AttemptService: raw/max/band + correctness
        AttemptService -> AttemptStore: write scores; result_status=graded
      else Writing
        AttemptService -> AttemptStore: recompute essay word count; result_status=pending
      end
      AttemptService -> AttemptStore: set submitted, SERVER_CLOSE, submitted_at DB now; commit
      AttemptStore -> DB: COMMIT
      DB --> AttemptStore: committed
      AttemptStore --> AttemptService: finalization result
    end
    AttemptService --> Worker: closed / already closed / retry
  end
end
note over Worker,DB: DB/host failure -> recovery scan; cutoff never extended.\nPhysical closing jitter must be measured; no browser or public scheduler endpoint.\nAI capacity separated from MUST finalize.
@enduml
```

### SEQ-15 — Writing rubric draft and publication

**Use case:** UC-07. **Trace:** FR-GRD-02..05; FR-NTF-01.

Full draft replacement; publish atomic with attempts band projection and audit. No post-publish correction.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-15 | Writing rubric draft and publication
actor Teacher
boundary "GradingUI [WebFrontend]" as GradingUI
control "GradingApi [WebApi]" as GradingApi
control "GradingService [GradingManagement]" as GradingService
participant "GradingManagement persistence port" as GradingStore
database "PostgreSQL (ERD v1)" as DB
participant "ClassManagement read/write port" as ClassPort
participant "AssignmentManagement read/write port" as AssignmentPort
participant "AttemptManagement read/write port" as AttemptPort
participant "Audit writer [WebApi]" as Audit
participant "NotificationManagement read/write port" as NotificationPort

note over GradingUI: Scores TR/CC/LR/GRA 0..9 step 0.5; each comment separate.\nRound half-up to nearest 0.5; 6.125->6, 6.25->6.5, 6.625->6.5, 6.75->7.\nDraft is not publication.

== API-32 | getWritingWork ==
Teacher -> GradingUI: getWritingWork()
GradingUI -> GradingApi: API-32 GET /api/v1/attempts/{attemptId}/writing-work
ref over GradingUI, GradingApi: SEQ-00 shared HTTP checks (success path below)
GradingApi -> GradingService: getWritingWork(validated input, principal)
GradingService -> ClassPort: owner scope
ClassPort --> GradingService: scoped result
GradingService -> AssignmentPort: assignment and exam scope
AssignmentPort --> GradingService: scoped result
GradingService -> AttemptPort: submitted immutable essay + word count
AttemptPort --> GradingService: scoped result
alt Teacher owner; submitted Writing
  GradingService -> GradingStore: read essay/word count and existing rubric via scoped ports
  GradingStore -> DB: scoped query / transaction
  DB --> GradingStore: result / transaction state
  GradingStore --> GradingService: result
  GradingService --> GradingApi: authorized result
  GradingApi --> GradingUI: 200 TeacherWritingDto
  GradingUI --> Teacher: split essay and four criterion form
else domain guard fails
  GradingService --> GradingApi: domain error; no unauthorized data
  GradingApi --> GradingUI: 409 ATTEMPT_NOT_SUBMITTED / 422 WRONG_EXAM_SKILL (or scoped error per AC-03)
  GradingUI --> Teacher: display error / keep input as permitted
end

== API-33 | saveWritingDraft ==
Teacher -> GradingUI: saveWritingDraft()
GradingUI -> GradingApi: API-33 PUT /api/v1/attempts/{attemptId}/writing-grade/draft\nWritingDraftInput
ref over GradingUI, GradingApi: SEQ-00 shared HTTP checks (success path below)
GradingApi -> GradingService: saveWritingDraft(validated input, principal)
GradingService -> ClassPort: owner scope
ClassPort --> GradingService: scoped result
GradingService -> AttemptPort: submitted Writing snapshot
AttemptPort --> GradingService: scoped result
alt Teacher owner; submitted Writing; not published; 0-4 distinct valid criteria
  GradingService -> GradingStore: replace draft grades and grade_items; overall null if incomplete; result_status stays pending
  GradingStore -> DB: scoped query / transaction
  DB --> GradingStore: result / transaction state
  GradingStore --> GradingService: result
  GradingService --> GradingApi: authorized result
  GradingApi --> GradingUI: 200 WritingGradeView
  GradingUI --> Teacher: save draft without Student visibility
else domain guard fails
  GradingService --> GradingApi: domain error; no unauthorized data
  GradingApi --> GradingUI: 409 GRADE_ALREADY_PUBLISHED or ATTEMPT_NOT_SUBMITTED / 422 INVALID_RUBRIC (or scoped error per AC-03)
  GradingUI --> Teacher: display error / keep input as permitted
end

== API-34 | publishWritingGrade ==
Teacher -> GradingUI: publishWritingGrade()
GradingUI -> GradingApi: API-34 POST /api/v1/attempts/{attemptId}/writing-grade/publish\nWritingPublishInput
ref over GradingUI, GradingApi: SEQ-00 shared HTTP checks (success path below)
GradingApi -> GradingService: publishWritingGrade(validated input, principal)
GradingService -> ClassPort: owner scope
ClassPort --> GradingService: scoped result
GradingService -> AttemptPort: lock/check submitted Writing and grade projection
AttemptPort --> GradingService: scoped result
alt Teacher owner; submitted Writing; not published; four valid rubric scores
  GradingService -> GradingStore: begin transaction; acquire guards and recheck conditions
  GradingStore -> DB: BEGIN / lock scoped rows
  DB --> GradingStore: transaction context
  GradingService -> GradingStore: persist published grades/items, grader/published_at; projection and audit through owner ports below
  GradingStore -> DB: scoped query / transaction
  DB --> GradingStore: result / transaction state
  GradingStore --> GradingService: result
  GradingService -> AttemptPort: set band and result_status=graded (same transaction)
  AttemptPort --> GradingService: updated
  GradingService -> Audit: append action/org/actor/entity (same transaction)
  Audit -> DB: insert audit_logs (no secrets/essay/key)
  DB --> Audit: inserted
  Audit --> GradingService: recorded
  opt notification SHOULD enabled
    GradingService -> NotificationPort: WritingGradePublished; dedupe per recipient
    NotificationPort --> GradingService: idempotent notification write (same transaction)
  end
  GradingService -> GradingStore: commit transaction
  GradingStore -> DB: COMMIT
  DB --> GradingStore: committed
  GradingStore --> GradingService: committed
  GradingService --> GradingApi: authorized result
  GradingApi --> GradingUI: 200 WritingGradeView
  GradingUI --> Teacher: show published grade; Student sees it only after commit
else domain guard fails
  GradingService --> GradingApi: domain error; no unauthorized data
  GradingApi --> GradingUI: 409 GRADE_ALREADY_PUBLISHED / 422 INVALID_RUBRIC (or scoped error per AC-03)
  GradingUI --> Teacher: display error / keep input as permitted
end
@enduml
```

### SEQ-16 — Student result and Reading review

**Use case:** UC-08. **Trace:** FR-GRD-01/05/06; NFR-SEC-02.

Strictly after assignment deadline, not Attempt endsAt. Overlapping reused exam assignments remain a risk, not a new gate.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-16 | Student result and Reading review
actor Student
boundary "ResultUI [WebFrontend]" as ResultUI
control "GradingApi [WebApi]" as GradingApi
control "GradingService [GradingManagement]" as GradingService
participant "GradingManagement persistence port" as GradingStore
database "PostgreSQL (ERD v1)" as DB
participant "ClassManagement read/write port" as ClassPort
participant "AssignmentManagement read/write port" as AssignmentPort
participant "AttemptManagement read/write port" as AttemptPort
participant "ExamManagement read/write port" as ExamPort

== API-35 | getStudentResult ==
Student -> ResultUI: getStudentResult()
ResultUI -> GradingApi: API-35 GET /api/v1/attempts/{attemptId}/result
ref over ResultUI, GradingApi: SEQ-00 shared HTTP checks (success path below)
GradingApi -> GradingService: getStudentResult(validated input, principal)
GradingService -> ClassPort: check authorized history
ClassPort --> GradingService: scoped result
GradingService -> AssignmentPort: assignment scope
AssignmentPort --> GradingService: scoped result
GradingService -> AttemptPort: own submitted result snapshot
AttemptPort --> GradingService: scoped result
alt Student owns submitted Attempt; authorized history
  GradingService -> GradingStore: read Reading raw score/band or published Writing rubric; pending Writing status only
  GradingStore -> DB: scoped query / transaction
  DB --> GradingStore: result / transaction state
  GradingStore --> GradingService: result
  GradingService --> GradingApi: authorized result
  GradingApi --> ResultUI: 200 StudentResultDto
  ResultUI --> Student: show permitted result; no answer keys
else domain guard fails
  GradingService --> GradingApi: domain error; no unauthorized data
  GradingApi --> ResultUI: 409 ATTEMPT_NOT_SUBMITTED (or scoped error per AC-03)
  ResultUI --> Student: display error / keep input as permitted
end

== API-36 | getReadingReview ==
Student -> ResultUI: getReadingReview()
ResultUI -> GradingApi: API-36 GET /api/v1/attempts/{attemptId}/reading-review
ref over ResultUI, GradingApi: SEQ-00 shared HTTP checks (success path below)
GradingApi -> GradingService: getReadingReview(validated input, principal)
GradingService -> ClassPort: authorized history
ClassPort --> GradingService: scoped result
GradingService -> AssignmentPort: assignment deadline + DB time
AssignmentPort --> GradingService: scoped result
GradingService -> AttemptPort: own submitted Reading answers/correctness
AttemptPort --> GradingService: scoped result
alt Student owns submitted Reading; DB now strictly after assignment deadline + 30s grace
  GradingService -> ExamPort: read question_keys after release guard
  ExamPort --> GradingService: authorized keys
  GradingService -> GradingStore: assemble authorized review from frozen answers, correctness and keys; no direct cross-owner query
  GradingStore -> DB: scoped query / transaction
  DB --> GradingStore: result / transaction state
  GradingStore --> GradingService: result
  GradingService --> GradingApi: authorized result
  GradingApi --> ResultUI: 200 ReadingReviewDto
  ResultUI --> Student: render per-question correctness and correct answers
else domain guard fails
  GradingService --> GradingApi: domain error; no unauthorized data
  GradingApi --> ResultUI: 409 REVIEW_NOT_AVAILABLE or ATTEMPT_NOT_SUBMITTED / 422 WRONG_EXAM_SKILL (or scoped error per AC-03)
  ResultUI --> Student: display error / keep input as permitted
end
@enduml
```

### SEQ-17 — Asynchronous AI suggestion and polling (SHOULD)

**Use case:** UC-07 extension. **Trace:** FR-GRD-07; NFR-PERF-02; NFR-SEC-04.

AI jobs owned by GradingManagement; worker claims via service. Poll 200 is a job projection, not automatic publication.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-17 | Asynchronous AI suggestion and polling (SHOULD)
actor Teacher
boundary "GradingUI [WebFrontend]" as GradingUI
control "GradingApi [WebApi]" as GradingApi
control "AIGradingService [GradingManagement]" as AIGradingService
participant "ClassManagement read/write port" as ClassPort
participant "AttemptManagement read/write port" as AttemptPort
participant "GradingManagement persistence port" as AIGradingStore
database "PostgreSQL (ERD v1)" as DB
control "BackgroundJobs" as Worker
participant "AIService [external]" as AIService

Teacher -> GradingUI: requestSuggestion()
GradingUI -> GradingApi: API-37 POST /api/v1/attempts/{attemptId}/ai-suggestions\nAIRequest
ref over GradingUI,GradingApi: SEQ-00 including feature flag
GradingApi -> AIGradingService: requestSuggestion(validated input, principal)
AIGradingService -> ClassPort: verify Teacher owns class
ClassPort --> AIGradingService: scope
AIGradingService -> AttemptPort: read submitted Writing snapshot
AttemptPort --> AIGradingService: prompt + essay
AIGradingService -> AIGradingStore: inspect scoped job by org/target/requester/input_hash/prompt_version
AIGradingStore -> DB: query ai_jobs
DB --> AIGradingStore: matching jobs
AIGradingStore --> AIGradingService: state
alt scope valid; matching succeeded job
  AIGradingService --> GradingApi: existing job ack
  GradingApi --> GradingUI: 200 AIJobAck (fetch result API-38)
else valid; same active job or no conflicting active job
  AIGradingService -> AIGradingStore: reuse queued/running or insert queued job; commit
  AIGradingStore -> DB: ai_jobs write / COMMIT
  DB --> AIGradingStore: committed
  AIGradingStore --> AIGradingService: job ack
  AIGradingService --> GradingApi: AIJobAck
  GradingApi --> GradingUI: 202 AIJobAck <=300ms target
else conflicting active input / invalid target or scope
  AIGradingService --> GradingApi: domain error
  GradingApi --> GradingUI: 409 AI_JOB_IN_PROGRESS / ATTEMPT_NOT_SUBMITTED or 404 / 422 WRONG_EXAM_SKILL
end
opt job acknowledged
  par Background processing (only queued job)
    Worker -> AIGradingService: claim job internally
    AIGradingService -> AIGradingStore: FOR UPDATE SKIP LOCKED; set running, release transaction
    AIGradingStore -> DB: update ai_jobs / commit
    DB --> AIGradingStore: claimed
    AIGradingStore --> AIGradingService: input + budget check
    loop initial call + at most 2 retries for invalid output, total <=90s
      AIGradingService -> AIService: prompt + essay only (no unnecessary identity/secret in payload)
      AIService --> AIGradingService: suggestion / provider error
      AIGradingService -> AIGradingService: validate JSON, four 0..9 half-step scores, quote evidence
      note over AIGradingService: Stop on valid result, provider failure, budget stop or timeout; retry only invalid output.
    end
    AIGradingService -> AIGradingStore: persist succeeded / failed / timeout, result, tokens/cost; commit
    AIGradingStore -> DB: update ai_jobs
    DB --> AIGradingStore: committed
  else Teacher continues manual grading and polls
    loop about every 2s until terminal
      GradingUI -> GradingApi: API-38 GET /api/v1/ai-suggestions/{jobId}
      ref over GradingUI,GradingApi: SEQ-00
      GradingApi -> AIGradingService: getSuggestionStatus(validated input, principal)
      AIGradingService -> ClassPort: recheck owner + requester scope
      ClassPort --> AIGradingService: allowed / denied
      alt authorized and enabled
        AIGradingService -> AIGradingStore: read scoped job
        AIGradingStore -> DB: select ai_jobs
        DB --> AIGradingStore: state
        AIGradingStore --> AIGradingService: projection
        AIGradingService --> GradingApi: AIJobView
        GradingApi --> GradingUI: 200 AIJobView (PENDING/RUNNING/SUCCEEDED/FAILED)
      else unauthorized or disabled
        AIGradingService --> GradingApi: scoped error
        GradingApi --> GradingUI: 404 NOT_FOUND / FEATURE_DISABLED
      end
    end
    alt succeeded
      GradingUI --> Teacher: show suggested scores and quoted issues; choose accept/edit
    else failed/timeout
      GradingUI --> Teacher: failure and retry option; keep manually entered scores
    end
  end
end
note over Teacher,GradingUI: Retry failed job with new operation key through API-37.\nNo auto official grade; save/publish via SEQ-15. AI optional; mock tests; warning $5, budget < $10.
@enduml
```

### SEQ-18 — Student home, dashboard, progress and CSV

**Use case:** UC-09 design extension. **Trace:** FR-DSH-01..04; NFR-PERF-04.

DashboardManagement uses module read ports, no direct DB access. Teacher progress classId required. 40-42 SHOULD.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-18 | Student home, dashboard, progress and CSV
actor Student
boundary "DashboardUI [WebFrontend]" as DashboardUI
control "DashboardApi [WebApi]" as DashboardApi
control "DashboardService [DashboardManagement]" as DashboardService
participant "ClassManagement read/write port" as ClassPort
participant "AssignmentManagement read/write port" as AssignmentPort
participant "AttemptManagement read/write port" as AttemptPort
actor Teacher
participant "GradingManagement read/write port" as GradingPort

== API-39 | getStudentHome ==
Student -> DashboardUI: getStudentHome()
DashboardUI -> DashboardApi: API-39 GET /api/v1/dashboard/student-home
ref over DashboardUI, DashboardApi: SEQ-00 shared HTTP checks (success path below)
DashboardApi -> DashboardService: getStudentHome(validated input, principal)
DashboardService -> ClassPort: active classes and upcoming sessions
ClassPort --> DashboardService: scoped result
DashboardService -> AssignmentPort: due assignments
AssignmentPort --> DashboardService: scoped result
DashboardService -> AttemptPort: scoped attempt state
AttemptPort --> DashboardService: scoped result
alt Student active memberships
  note over DashboardService: aggregate upcoming sessions and due assignments through read ports; canStartOrResume
  DashboardService --> DashboardApi: authorized result
  DashboardApi --> DashboardUI: 200 StudentHome
  DashboardUI --> Student: render Student home
else domain guard fails
  DashboardService --> DashboardApi: domain error; no unauthorized data
  DashboardApi --> DashboardUI: 404 NOT_FOUND (or scoped error per AC-03)
  DashboardUI --> Student: display error / keep input as permitted
end

== API-40 | getClassDashboard ==
Teacher -> DashboardUI: getClassDashboard()
DashboardUI -> DashboardApi: API-40 GET /api/v1/classes/{classId}/dashboard
ref over DashboardUI, DashboardApi: SEQ-00 shared HTTP checks (success path below)
DashboardApi -> DashboardService: getClassDashboard(validated input, principal)
DashboardService -> ClassPort: class scope and active enrollment
ClassPort --> DashboardService: scoped result
DashboardService -> AssignmentPort: assignments
AssignmentPort --> DashboardService: scoped result
DashboardService -> AttemptPort: submitted Students, visible band
AttemptPort --> DashboardService: scoped result
DashboardService -> GradingPort: published grade projection
GradingPort --> DashboardService: scoped result
alt SHOULD enabled; Teacher owner
  note over DashboardService: aggregate distinct active enrollment UNION submitted Students; numerator submitted; mean visible band; null if no denominator/score
  DashboardService --> DashboardApi: authorized result
  DashboardApi --> DashboardUI: 200 ClassDashboard
  DashboardUI --> Teacher: render rate and band per assignment
else domain guard fails
  DashboardService --> DashboardApi: domain error; no unauthorized data
  DashboardApi --> DashboardUI: 404 FEATURE_DISABLED or NOT_FOUND (or scoped error per AC-03)
  DashboardUI --> Teacher: display error / keep input as permitted
end

== API-41 | getStudentProgress ==
Teacher -> DashboardUI: getStudentProgress()
DashboardUI -> DashboardApi: API-41 GET /api/v1/dashboard/students/{studentId}/progress
ref over DashboardUI, DashboardApi: SEQ-00 shared HTTP checks (success path below)
DashboardApi -> DashboardService: getStudentProgress(validated input, principal)
DashboardService -> ClassPort: scope Teacher/class or Student self
ClassPort --> DashboardService: scoped result
DashboardService -> AttemptPort: allowed results
AttemptPort --> DashboardService: scoped result
DashboardService -> GradingPort: visible band history
GradingPort --> DashboardService: scoped result
alt SHOULD enabled; Student self or Teacher owner of required classId
  note over DashboardService: read allowed graded results; sort by submittedAt; separate Reading and Writing
  DashboardService --> DashboardApi: authorized result
  DashboardApi --> DashboardUI: 200 StudentProgress
  DashboardUI --> Teacher: render line chart
else domain guard fails
  DashboardService --> DashboardApi: domain error; no unauthorized data
  DashboardApi --> DashboardUI: 404 FEATURE_DISABLED or NOT_FOUND (or scoped error per AC-03)
  DashboardUI --> Teacher: display error / keep input as permitted
end

== API-41 | getStudentProgress ==
Student -> DashboardUI: getStudentProgress()
DashboardUI -> DashboardApi: API-41 GET /api/v1/dashboard/students/{studentId}/progress
ref over DashboardUI, DashboardApi: SEQ-00 shared HTTP checks (success path below)
DashboardApi -> DashboardService: getStudentProgress(validated input, principal)
DashboardService -> ClassPort: scope Teacher/class or Student self
ClassPort --> DashboardService: scoped result
DashboardService -> AttemptPort: allowed results
AttemptPort --> DashboardService: scoped result
DashboardService -> GradingPort: visible band history
GradingPort --> DashboardService: scoped result
alt SHOULD enabled; Student self or Teacher owner of required classId
  note over DashboardService: read allowed graded results; sort by submittedAt; separate Reading and Writing
  DashboardService --> DashboardApi: authorized result
  DashboardApi --> DashboardUI: 200 StudentProgress
  DashboardUI --> Student: render line chart
else domain guard fails
  DashboardService --> DashboardApi: domain error; no unauthorized data
  DashboardApi --> DashboardUI: 404 FEATURE_DISABLED or NOT_FOUND (or scoped error per AC-03)
  DashboardUI --> Student: display error / keep input as permitted
end

== API-42 | exportClassScores ==
Teacher -> DashboardUI: exportClassScores()
DashboardUI -> DashboardApi: API-42 GET /api/v1/classes/{classId}/scores.csv
ref over DashboardUI, DashboardApi: SEQ-00 shared HTTP checks (success path below)
DashboardApi -> DashboardService: exportClassScores(validated input, principal)
DashboardService -> ClassPort: owner and roster
ClassPort --> DashboardService: scoped result
DashboardService -> AssignmentPort: class assignments
AssignmentPort --> DashboardService: scoped result
DashboardService -> AttemptPort: submitted results
AttemptPort --> DashboardService: scoped result
DashboardService -> GradingPort: published score projection
GradingPort --> DashboardService: scoped result
alt SHOULD enabled; Teacher owner
  note over DashboardService: read scoped scores; unpublished blank; UTF-8 CSV quote and neutralize formula prefix
  DashboardService --> DashboardApi: authorized result
  DashboardApi --> DashboardUI: 200 text/csv attachment
  DashboardUI --> Teacher: download CSV attachment
else domain guard fails
  DashboardService --> DashboardApi: domain error; no unauthorized data
  DashboardApi --> DashboardUI: 404 FEATURE_DISABLED or NOT_FOUND (or scoped error per AC-03)
  DashboardUI --> Teacher: display error / keep input as permitted
end
@enduml
```

### SEQ-19 — Notification list, mark read and deadline reminders (SHOULD)

**Use case:** UC-05 / UC-07 extension. **Trace:** FR-NTF-01/02; BR-NTF-01.

No email/Zalo. Mark read is idempotent; no duplicate reminder.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-19 | Notification list, mark read and deadline reminders (SHOULD)
control "BackgroundJobs" as Worker
participant "ClassManagement read/write port" as ClassPort
participant "AssignmentManagement read/write port" as AssignmentPort
participant "AttemptManagement read/write port" as AttemptPort
actor Student
boundary "NotificationUI [WebFrontend]" as NotificationUI
control "NotificationApi [WebApi]" as NotificationApi
control "NotificationService [NotificationManagement]" as NotificationService
participant "NotificationManagement persistence port" as NotificationStore
database "PostgreSQL (ERD v1)" as DB

opt feature enabled
  note over NotificationService: AssignmentCreated / WritingGradePublished writes via port in SEQ-09 / SEQ-15.\nNo separate public endpoint; transaction or approved durable event.
  loop scheduled reminder scan
    Worker -> NotificationService: generate due reminders (internal)
    NotificationService -> AssignmentPort: active assignments with 0 < deadline-DB now <24h
    AssignmentPort --> NotificationService: due items
    NotificationService -> ClassPort: active recipients
    ClassPort --> NotificationService: eligible Students
    NotificationService -> AttemptPort: exclude already submitted
    AttemptPort --> NotificationService: pending recipients
    NotificationService -> NotificationStore: insert notifications with unique user_id + dedupe_key
    NotificationStore -> DB: INSERT ON CONFLICT DO NOTHING; commit
    DB --> NotificationStore: committed
    NotificationStore --> NotificationService: result
    NotificationService --> Worker: done
  end
end

== API-43 | listNotifications ==
Student -> NotificationUI: listNotifications()
NotificationUI -> NotificationApi: API-43 GET /api/v1/notifications
ref over NotificationUI, NotificationApi: SEQ-00 shared HTTP checks (success path below)
NotificationApi -> NotificationService: listNotifications(validated input, principal)
alt SHOULD enabled; Student recipient
  NotificationService -> NotificationStore: query own notifications sorted by createdAt; pagination
  NotificationStore -> DB: scoped query / transaction
  DB --> NotificationStore: result / transaction state
  NotificationStore --> NotificationService: result
  NotificationService --> NotificationApi: authorized result
  NotificationApi --> NotificationUI: 200 array<NotificationView> + pagination
  NotificationUI --> Student: display bell and list
else domain guard fails
  NotificationService --> NotificationApi: domain error; no unauthorized data
  NotificationApi --> NotificationUI: 404 FEATURE_DISABLED or NOT_FOUND (or scoped error per AC-03)
  NotificationUI --> Student: display error / keep input as permitted
end

== API-44 | markRead ==
Student -> NotificationUI: markRead()
NotificationUI -> NotificationApi: API-44 POST /api/v1/notifications/{notificationId}/read
ref over NotificationUI, NotificationApi: SEQ-00 shared HTTP checks (success path below)
NotificationApi -> NotificationService: markRead(validated input, principal)
alt SHOULD enabled; Student recipient
  NotificationService -> NotificationStore: set read_at idempotently
  NotificationStore -> DB: scoped query / transaction
  DB --> NotificationStore: result / transaction state
  NotificationStore --> NotificationService: result
  NotificationService --> NotificationApi: authorized result
  NotificationApi --> NotificationUI: 204 No Content
  NotificationUI --> Student: mark read locally after 204
else domain guard fails
  NotificationService --> NotificationApi: domain error; no unauthorized data
  NotificationApi --> NotificationUI: 404 FEATURE_DISABLED or NOT_FOUND (or scoped error per AC-03)
  NotificationUI --> Student: display error / keep input as permitted
end
@enduml
```

### SEQ-20 — Reload, device switch and session recovery

**Use case:** UC-06 / UC-01. **Trace:** FR-TAKE-07; NFR-REL-01..03; NFR-TIME-01/02; FR-AUTH-02/03; NFR-SEC-01/02.

Reference fragments expand the service calls in SEQ-01/11/12; they are not additional hidden HTTP endpoints. Offline reload is conditional on cache and trusted continuity; no full offline acceptance claim.

```plantuml
@startuml
hide footbox
autonumber
skinparam shadowing false
skinparam maxMessageSize 100
title SEQ-20 | Reload, device switch and session recovery
actor Student
boundary "ExamRoomUI [WebFrontend]" as ExamRoomUI
boundary "AttemptSyncClient [WebFrontend]" as AttemptSyncClient
database "BrowserStorage / IndexedDB [WebFrontend]" as Local
participant "Service Worker cache [WebFrontend]" as Cache
boundary "AuthUI [WebFrontend]" as AuthUI
control "AuthApi [WebApi]" as AuthApi
control "AuthService [AuthManagement]" as AuthService
control "AttemptApi [WebApi]" as AttemptApi
control "AttemptService [AttemptManagement]" as AttemptService

alt reload / leave current page
  Student -> ExamRoomUI: reload or leave
  ExamRoomUI -> AttemptSyncClient: best-effort flush on pagehide
  AttemptSyncClient -> Local: persist pending rows + original anchor metadata (no client remaining time authority)
  opt network and valid session
    AttemptSyncClient -> AttemptApi: API-29 POST /api/v1/attempts/{attemptId}/sync\nSyncInput
    ref over AttemptSyncClient,AttemptService: SEQ-12 sync, same LWW and cutoff
    opt ACK actually received
      AttemptApi --> AttemptSyncClient: 200 SyncAck
      AttemptSyncClient -> Local: reconcile acknowledged entries only
    end
  end
else other device opens assignment
  note over Student,Local: Unsynced data on old device unavailable here; server holds committed answers only.
end
Student -> ExamRoomUI: open existing Attempt
alt offline cached reload on same device
  ExamRoomUI -> Cache: load cached shell/assets
  ExamRoomUI -> Local: load scoped safe exam and draft
  alt cached snapshot exists and trusted elapsed continuity available
    ExamRoomUI --> Student: restore draft; provisional timer, never grant new time
  else cache or trusted clock unavailable
    ExamRoomUI --> Student: preserve draft if available; lock editing until reconnected
  end
  note over ExamRoomUI: Cannot guarantee offline cold-reload +/-2s with lost monotonic continuity.
else online / reconnected
  opt session expired (401 from protected request)
    ExamRoomUI -> Local: keep draft isolated by org/user/attempt
    ExamRoomUI -> AuthUI: request same-account reauthentication
    Student -> AuthUI: login credentials
    AuthUI -> AuthApi: API-02 POST /api/v1/auth/login\nLoginInput
    ref over AuthUI,AuthService: SEQ-01 login + active org membership
    AuthApi --> AuthUI: 200 AuthResult + Set-Cookie (if valid)
    alt different org/user
      AuthUI --> Student: do not expose previous user's cached data
    else same account
      AuthUI --> ExamRoomUI: authenticated; original Attempt unaffected
    end
  end
  opt current identity authorized for Attempt
    ExamRoomUI -> AttemptApi: API-28 POST /api/v1/assignments/{assignmentId}/attempts\nStartInput
    ref over ExamRoomUI,AttemptService: SEQ-11 start/resume transaction
    alt active existing Attempt
      AttemptApi --> ExamRoomUI: 200 AttemptSessionDto, same ID/startedAt/endsAt, canonical answers + fresh anchor
      ExamRoomUI -> Local: read matching scoped local pending
      Local --> ExamRoomUI: available saved data
      ExamRoomUI -> AttemptSyncClient: compare per question using latest valid update
      opt newer eligible local pending
        AttemptSyncClient -> AttemptApi: API-29 POST /api/v1/attempts/{attemptId}/sync\nSyncInput
        ref over AttemptSyncClient,AttemptService: SEQ-12 conditional upsert, ACK after commit
        AttemptApi --> AttemptSyncClient: 200 SyncAck (if accepted at request level)
        AttemptSyncClient -> Local: reconcile final canonical, preserve newer pending; report rejected
      end
      ExamRoomUI -> ExamRoomUI: reanchor countdown from serverNow/endsAt; no extension
      ExamRoomUI --> Student: restore answers + flags + remaining time (~40 min at 20:20 for 20:00 start)
    else existing Attempt expired/closed
      AttemptApi --> ExamRoomUI: 409 ATTEMPT_EXPIRED / ATTEMPT_CLOSED
      ExamRoomUI -> AttemptApi: API-31 GET /api/v1/attempts/{attemptId}/status
      ref over ExamRoomUI,AttemptService: SEQ-12 read status
      AttemptApi --> ExamRoomUI: 200 AttemptStatusView (authorized)
      note over ExamRoomUI: No edit. During grace only valid pending/submit (SEQ-12/13). Closed: purge after final status.
    else authorization or network failure
      note over ExamRoomUI: 401/404 or network uncertainty; keep isolated draft for valid same-account reauth; purge on confirmed lost authorization.
    end
  end
end
@enduml
```

## 4. Endpoint coverage — 44/44

Kiểm tra trên HTTP message trong PlantUML, không tính tên xuất hiện trong note.

| API-ID | Method / path | OperationId | Sequence | Priority |
|---|---|---|---|---|
| API-01 | `POST /api/v1/auth/register` | `register` | SEQ-01 | MUST |
| API-02 | `POST /api/v1/auth/login` | `login` | SEQ-01, SEQ-20 | MUST |
| API-03 | `POST /api/v1/auth/logout` | `logout` | SEQ-01 | MUST |
| API-04 | `POST /api/v1/classes` | `createClass` | SEQ-02 | MUST |
| API-05 | `GET /api/v1/classes` | `listClasses` | SEQ-02, SEQ-09 | MUST |
| API-06 | `GET /api/v1/classes/{classId}` | `getClass` | SEQ-02 | MUST |
| API-07 | `PATCH /api/v1/classes/{classId}` | `updateClass` | SEQ-02 | MUST |
| API-08 | `POST /api/v1/classes/{classId}/archive` | `archiveClass` | SEQ-03 | MUST |
| API-09 | `POST /api/v1/classes/{classId}/join-code` | `regenerateJoinCode` | SEQ-03 | MUST |
| API-10 | `POST /api/v1/classes/join-preview` | `previewJoin` | SEQ-04 | MUST |
| API-11 | `POST /api/v1/classes/join` | `joinClass` | SEQ-04 | MUST |
| API-12 | `GET /api/v1/classes/{classId}/students` | `listStudents` | SEQ-03 | MUST |
| API-13 | `DELETE /api/v1/classes/{classId}/students/{studentId}` | `removeStudent` | SEQ-03 | MUST |
| API-14 | `POST /api/v1/classes/{classId}/sessions` | `createSession` | SEQ-05 | MUST |
| API-15 | `GET /api/v1/class-sessions/upcoming` | `listUpcomingSessions` | SEQ-05 | MUST |
| API-16 | `PUT /api/v1/class-sessions/{sessionId}/students/{studentId}/note` | `saveSessionNote` | SEQ-06 | SHOULD |
| API-17 | `GET /api/v1/class-sessions/{sessionId}/note` | `getSessionNote` | SEQ-06 | SHOULD |
| API-18 | `POST /api/v1/exams` | `createExam` | SEQ-07 | MUST |
| API-19 | `GET /api/v1/exams` | `listExams` | SEQ-07, SEQ-09 | MUST |
| API-20 | `GET /api/v1/exams/{examId}` | `getExam` | SEQ-07 | MUST |
| API-21 | `PUT /api/v1/exams/{examId}/draft` | `saveDraft` | SEQ-08 | MUST |
| API-22 | `POST /api/v1/exams/{examId}/publish` | `publishExam` | SEQ-08 | MUST |
| API-23 | `PATCH /api/v1/exams/{examId}/title` | `updateTitle` | SEQ-08 | MUST |
| API-24 | `POST /api/v1/assignments` | `createAssignment` | SEQ-09 | MUST |
| API-25 | `GET /api/v1/assignments` | `listAssignments` | SEQ-10 | MUST |
| API-26 | `GET /api/v1/assignments/{assignmentId}` | `getAssignment` | SEQ-10 | MUST |
| API-27 | `GET /api/v1/assignments/{assignmentId}/submissions` | `listSubmissions` | SEQ-10 | MUST |
| API-28 | `POST /api/v1/assignments/{assignmentId}/attempts` | `startOrResume` | SEQ-11, SEQ-20 | MUST |
| API-29 | `POST /api/v1/attempts/{attemptId}/sync` | `syncAnswers` | SEQ-12, SEQ-20 | MUST |
| API-30 | `POST /api/v1/attempts/{attemptId}/submit` | `submitAttempt` | SEQ-13 | MUST |
| API-31 | `GET /api/v1/attempts/{attemptId}/status` | `getAttemptStatus` | SEQ-12, SEQ-20 | MUST |
| API-32 | `GET /api/v1/attempts/{attemptId}/writing-work` | `getWritingWork` | SEQ-15 | MUST |
| API-33 | `PUT /api/v1/attempts/{attemptId}/writing-grade/draft` | `saveWritingDraft` | SEQ-15 | MUST |
| API-34 | `POST /api/v1/attempts/{attemptId}/writing-grade/publish` | `publishWritingGrade` | SEQ-15 | MUST |
| API-35 | `GET /api/v1/attempts/{attemptId}/result` | `getStudentResult` | SEQ-16 | MUST |
| API-36 | `GET /api/v1/attempts/{attemptId}/reading-review` | `getReadingReview` | SEQ-16 | MUST |
| API-37 | `POST /api/v1/attempts/{attemptId}/ai-suggestions` | `requestSuggestion` | SEQ-17 | SHOULD |
| API-38 | `GET /api/v1/ai-suggestions/{jobId}` | `getSuggestionStatus` | SEQ-17 | SHOULD |
| API-39 | `GET /api/v1/dashboard/student-home` | `getStudentHome` | SEQ-18 | MUST |
| API-40 | `GET /api/v1/classes/{classId}/dashboard` | `getClassDashboard` | SEQ-18 | SHOULD |
| API-41 | `GET /api/v1/dashboard/students/{studentId}/progress` | `getStudentProgress` | SEQ-18 | SHOULD |
| API-42 | `GET /api/v1/classes/{classId}/scores.csv` | `exportClassScores` | SEQ-18 | SHOULD |
| API-43 | `GET /api/v1/notifications` | `listNotifications` | SEQ-19 | SHOULD |
| API-44 | `POST /api/v1/notifications/{notificationId}/read` | `markRead` | SEQ-19 | SHOULD |

## 5. Requirement traceability

### 5.1 Functional requirements (43/43)

| Requirement | Priority | Sequence |
|---|---|---|
| FR-ASG-01 | MUST | SEQ-09 |
| FR-ASG-02 | MUST | SEQ-10, SEQ-11 |
| FR-ASG-03 | MUST | SEQ-10 |
| FR-ASG-04 | MUST | SEQ-10 |
| FR-AUTH-01 | MUST | SEQ-01 |
| FR-AUTH-02 | MUST | SEQ-01, SEQ-20 |
| FR-AUTH-03 | MUST | SEQ-00 |
| FR-CLS-01 | MUST | SEQ-02, SEQ-03, SEQ-09 |
| FR-CLS-02 | MUST | SEQ-03 |
| FR-CLS-03 | MUST | SEQ-02, SEQ-04, SEQ-09 |
| FR-CLS-04 | MUST | SEQ-03 |
| FR-CLS-05 | MUST | SEQ-05 |
| FR-CLS-06 | MUST | SEQ-05 |
| FR-CLS-07 | SHOULD | SEQ-06 |
| FR-DSH-01 | MUST | SEQ-18 |
| FR-DSH-02 | SHOULD | SEQ-18 |
| FR-DSH-03 | SHOULD | SEQ-18 |
| FR-DSH-04 | SHOULD | SEQ-18 |
| FR-EXM-01 | MUST | SEQ-07, SEQ-08 |
| FR-EXM-02 | MUST | SEQ-07, SEQ-08 |
| FR-EXM-03 | MUST | SEQ-07, SEQ-08 |
| FR-EXM-04 | MUST | SEQ-07, SEQ-08, SEQ-09 |
| FR-EXM-05 | MUST | SEQ-08 |
| FR-EXM-06 | SHOULD | SEQ-08 |
| FR-GRD-01 | MUST | SEQ-13, SEQ-14, SEQ-16 |
| FR-GRD-02 | MUST | SEQ-15 |
| FR-GRD-03 | MUST | SEQ-15 |
| FR-GRD-04 | MUST | SEQ-15 |
| FR-GRD-05 | MUST | SEQ-15, SEQ-16 |
| FR-GRD-06 | MUST | SEQ-16 |
| FR-GRD-07 | SHOULD | SEQ-17 |
| FR-NTF-01 | SHOULD | SEQ-09, SEQ-15, SEQ-19 |
| FR-NTF-02 | SHOULD | SEQ-19 |
| FR-TAKE-01 | MUST | SEQ-11 |
| FR-TAKE-02 | MUST | SEQ-11 |
| FR-TAKE-03 | MUST | SEQ-11 |
| FR-TAKE-04 | MUST | SEQ-11, SEQ-12, SEQ-20 |
| FR-TAKE-05 | MUST | SEQ-11 |
| FR-TAKE-06 | MUST | SEQ-12, SEQ-20 |
| FR-TAKE-07 | MUST | SEQ-11, SEQ-12, SEQ-13, SEQ-20 |
| FR-TAKE-08 | MUST | SEQ-13 |
| FR-TAKE-09 | MUST | SEQ-12, SEQ-13, SEQ-14 |
| FR-TAKE-10 | MUST | SEQ-12 |

### 5.2 Non-functional requirements (18/18)

Coverage nghĩa là có tham chiếu thiết kế hoặc kế hoạch kiểm chứng, không có nghĩa đã đạt SLA.

| Requirement | Priority | Sequence / target | Verification planned |
|---|---|---|---|
| NFR-DEP-01 | MUST | SA §9 / T-API-16 | Public URL + seed (1 Teacher, 2 classes, 15 Students, 3 Exams) |
| NFR-MNT-01 | MUST | SA §9 / T-API-16 | CI, review >=1, domain coverage >=60% |
| NFR-MNT-02 | MUST | SEQ-00..20, coverage CSV | Compare OpenAPI vs deployed routes; static only |
| NFR-PERF-01 | MUST | SEQ-01/07/11/12/13; T-API-16 | p95 <500 ms at 50×20; load test |
| NFR-PERF-02 | SHOULD | SEQ-17; T-API-14 | 202 <=300 ms, <=90s overall; mock AI |
| NFR-PERF-03 | SHOULD | SEQ-11; T-API-16 | 4G load <2s |
| NFR-PERF-04 | SHOULD | SEQ-18; T-API-16 | Dashboard <1s with 50×20 |
| NFR-REL-01 | MUST | SEQ-12/20; T-API-07 | Local <=1s, connected server commit <=10s |
| NFR-REL-02 | MUST | SEQ-12/13/14/20; T-API-07 | Offline banner, continue, reconnect, auto close |
| NFR-REL-03 | MUST | SEQ-11/12/13/20; T-API-06/08/09/10 | Same Attempt/time, LWW and five answers retained; offline cold reload gap |
| NFR-SEC-01 | MUST | SEQ-00/01/20; T-API-01 | Salted hash, 24h session, no plaintext/log, revoked/expired session |
| NFR-SEC-02 | MUST | SEQ-11/12/13/14/16/18/20; T-API-12 | No keys before assignment deadline + 30s grace; safe exam never key |
| NFR-SEC-03 | MUST | SA §8/9; T-API-16 | Secret scan, environment variables |
| NFR-SEC-04 | SHOULD | SEQ-17; T-API-14 | Schema/range validation, max 2 retries invalid output |
| NFR-TIME-01 | MUST | SEQ-11/12/13/20; T-API-11 | DB clock, immutable endsAt, wall-clock manipulation test |
| NFR-TIME-02 | MUST | SEQ-12/13/14; T-API-11 | Strict pre-end edits, inclusive receipt grace, race/restart tests |
| NFR-USA-01 | MUST | SEQ-11; SA §13 | Desktop 1280×720, Reading nav, candidate and timer |
| NFR-USA-02 | SHOULD | SA §13; T-API-16 | WCAG AA and accessible labels |

## 6. Assumptions và blockers

Kế thừa SA ASM-01..26 và AC ASM-API-01..10. Không kế thừa CD cũ hoặc giả định CD của thành viên khác. Quyết định biểu diễn ở mức sequence:

| ID | Nội dung |
|---|---|
| ASM-SD-01 | 21 sơ đồ, giữ SEQ-00..19, thêm SEQ-20; shared pipeline và ref logic, không endpoint mới. |
| ASM-SD-02 | Lifeline nội bộ không nằm trong API registry là alias trách nhiệm/port theo owner component; không đặt class signature chính thức. |
| ASM-SD-03 | Mutation đa module dùng cùng transaction context; worker/submit dùng cùng lock, điều kiện receipt/cutoff. Admission/journal là dependency chưa chốt schema, không giả định bảng thứ 25. |
| ASM-SD-04 | Sơ đồ biểu diễn success và domain failure tiêu biểu; full error/status/schema theo API Contract, không thay đổi. |
| ASM-SD-05 | SEQ-20 online reauth/recovery và offline conditional restore; không tuyên bố đạt ±2s khi mất monotonic anchor hoặc chuyển máy có pending chưa sync. |

Blockers/Risks:
- **B-01** NFR-REL-03/UC-06 demo: cold reload offline giữ dữ liệu nếu có cache, khóa edit khi mất trusted elapsed continuity. Không thể đảm bảo ±2s hoặc khôi phục dữ liệu chưa đồng bộ trên máy khác. Spike trình duyệt + PO review. Signed anchor không chứng minh tuyệt đối timestamp trên client đã bị can thiệp.
- **B-02** ERD v1 thiếu durable receipt/idempotency/client identity journal và historical membership metadata. Row-level conditional upsert có sẵn; replay sau crash, drain receipt đúng biên closeAt chưa bảo đảm. Tech Lead/ERD owner phê duyệt migration trước khi triển khai. Không thêm bảng/cột như sự thật đã duyệt.
- **B-03** Cần cấu hình band_scales theo số câu thực tế; không có bảng điểm cụ thể trong description. Chặn giao đề Reading thiếu cấu hình (503). Không tự chuẩn hóa về 40 câu.
- **B-04** Worker free hosting, jitter, crash/retry và concurrent submit chưa kiểm thử; cutoff logic cố định dù worker trễ. AI budget/provider chưa kiểm chứng; không chặn MUST.
- **B-05** Reuse Exam với deadline chồng nhau có nguy cơ lộ key từ assignment hết hạn trước. Giữ per-assignment deadline rule đã duyệt; tránh overlap/chốt PO trước khi đổi rule.
- **B-06** ERD đề xuất cho Student bị remove nộp nốt, deadline extension, typo edit, post-publish correction. Giữ SA conservative assumptions: chặn remove/archive khi Attempt chưa đóng, không extension/cancel hoặc correction, locked content except title. Các đề xuất chưa là FR MVP.
- **B-07** External Class Diagram chưa được cung cấp. Chuyển handoff cho owner: startOrResume; immutable times; canonical answers + per-client update metadata; organization role; DB status/resultStatus/submitSource; grade mapping; không dùng old reset/revision/acceptedThrough. Không chỉnh file của thành viên khác.
- **B-08** UC-05 header metadata/UC-06 trace cũ trong description và ERD cutoff <= khác BR strict <; giữ SA ASM-09/26 và AC §7.2 (strict pre-end updates, inclusive admission). Không sửa description.

## 7. Acceptance scenarios (planned, not executed)

| Test | Sequence | Expected |
|---|---|---|
| T-API-01/02 | 00/01/20 | Org scope; 24h expiry; wrong role/Origin; duplicate email; reauth same user |
| T-API-03 | 02–06 | Invalid old code; same enrollment on join/rejoin; active Attempt guards; private note |
| T-API-04 | 07–09 | Incomplete draft allowed, invalid publish blocked, continuous numbering; content lock; exact scale |
| T-API-05 | 10/18 | OPEN during grace but canStartOrResume false; projected Student status |
| T-API-06 | 11/20 | Start 20:00, deadline 22:00, duration 60; reload 20:20 retains 5 answers and ~40 min (online ±2s) |
| T-API-07/08 | 12/20 | local ≤1s, online ≤10s; two clients independent seq; old packet superseded; equal timestamp keep committed; null clear & flag preserved |
| T-API-09/10 | 01/20 | 401 isolated draft; same-account login resumes; different account cannot see; offline cold reload conditional (B-01) |
| T-API-11 | 12/13/14 | clientTs < endsAt; receipt <= closeAt; no new admission after grace; race finalize once; crash replay blocked (B-02) |
| T-API-12 | 11/12/13/16 | no answer keys before assignment deadline + 30s grace; safe exam always no keys; pending Writing hidden |
| T-API-13 | 15/16 | rubric round half-up, draft remains pending; publish atomic and visible |
| T-API-14 | 17 | 200 reused success, 202 queued/running; mock invalid retry max 2, timeout 90s, manual unaffected |
| T-API-15 | 18/19 | scoped statistics, CSV escaping, dedupe notifications |
| T-API-16 | 00/11/18, SA §9/13 | runtime load, CI, UI, hosting/seed; not executed |

## 8. Review gate / handoff

Kiểm tra tĩnh: 21 sơ đồ, 57 HTTP messages, 44/44 route identities, 44/44 operation/controller/service names xuất hiện trong luồng chính; 43 FR và 18 NFR đối chiếu trực tiếp bảng SRS trong DOCX; khai báo lifeline và fragment cân bằng. Không kiểm tra method signature nội bộ theo external CD. Checklist `05-cross-document-consistency-checklist-v1.1.md` đi kèm. Các file SA, AC, CD và SD v1.0 giữ nguyên. SD-04 v1.1 chờ phê duyệt.
