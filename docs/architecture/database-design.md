# **Database Design – ERD v1**

> **Sprint 3 (mới), CR-10, PO duyệt ngày 27/12/2026:** các dòng ghi "S3M" dưới đây và [mục 12](#12-mở-rộng-sprint-3-mới) là thiết kế đã duyệt, **chưa có migration**. Tổng số bảng sau khi triển khai: 26 (24 bảng v1, `idempotency_keys`, `attempt_playbacks`). Các hình ERD vẫn là bản v1.

## **1. Tổng quan**

**Nguyên tắc thiết kế**

- **PostgreSQL** : JSONB cho câu hỏi nhiều dạng, ràng buộc quan hệ chặt, có nhiều gói managed miễn phí.
- **Khóa chính UUID** (gen\_random\_uuid()): không lộ số đếm trên URL, sinh được ở client khi cần.
- **Thời gian timestamptz lưu UTC**, hiển thị theo organizations.timezone (mặc định Asia/Ho\_Chi\_Minh). Giờ của DB (now()) là nguồn giờ duy nhất cho đồng hồ thi.
- **Enum = text + CHECK** thay vì kiểu ENUM của Postgres: thêm giá trị mới chỉ cần sửa CHECK, migration đơn giản.
- **Band = numeric(2,1)** + CHECK 0–9, bước 0,5.
- **Không xóa cứng dữ liệu nghiệp vụ:** dùng status = archived, removed\_at, deleted\_at.
- **Quy ước:** snake\_case, tên bảng số nhiều, khóa ngoại <entity>\_id; mọi bảng có created\_at, bảng sửa được có updated\_at.

**Ánh xạ 12 khái niệm SRS sang bảng**

| Khái niệm SRS | Bảng v1 | Ghi chú |
| --- | --- | --- |
| User | users, org\_members | Vai trò gắn theo tenant, không gắn cứng vào user |
| Class | classes |  |
| Enrollment | enrollments | Xóa mềm bằng removed\_at |
| ClassSession | class\_sessions |  |
| SessionNote | session\_notes | SHOULD |
| Exam | exams | Đề bài Writing nằm ở exam\_sections |
| Passage | exam\_sections (kind = reading\_passage) | Dùng chung cho writing task, listening part, SAT module |
| QuestionGroup | question\_groups |  |
| Question | questions, question\_keys | Đáp án tách bảng riêng |
| Assignment | assignments |  |
| Attempt | attempts, attempt\_answers | Câu trả lời 1 dòng / câu hỏi |
| WritingGrade | grades, grade\_items | Tiêu chí lưu dạng dòng |
| *(bổ sung)* | organizations, auth\_sessions, band\_scales, notifications, ai\_jobs, audit\_logs, media\_files, grade\_annotations | Hạ tầng tenant, phiên, quy đổi band, AI, audit |
| *(bổ sung 01/12/2026, ngoài 24 bảng v1)* | idempotency\_keys | Lưu Idempotency-Key / operationKey theo API contract v1.1.1 §2 (xem §9) |

Tab DDL (PostgreSQL) chứa script tạo bảng đầy đủ; tab này giải thích lý do thiết kế.

## **2. Multi-tenant & Phân Quyền**

MVP chạy 1 tenant, nhưng mọi bảng gốc đã có org\_id. Bật multi-tenant sau này là việc thêm dữ liệu và policy, không phải migration cấu trúc.

- **organizations = tenant:** một trung tâm, hoặc một giáo viên độc lập (org 1 người).
- **users là toàn cục** vì email duy nhất trên toàn hệ thống (BR-AUTH-01). Một người thuộc nhiều org qua org\_members(org\_id, user\_id, role).
- **MVP:** seed 1 org mặc định. Đăng ký = tạo users + 1 dòng org\_members với vai trò người dùng chọn.
- **org\_id nằm ở bảng gốc:** org\_members, classes, exams, assignments, attempts, band\_scales, notifications, ai\_jobs, audit\_logs, media\_files. Bảng con (exam\_sections, questions, attempt\_answers, grade\_items…) kế thừa qua bảng cha.
- **Một lớp kiểm tra quyền duy nhất ở backend:** gom vào các hàm như canManageClass(), canViewAttempt(); không rải owner\_id = me khắp code. Integration test bắt buộc: Student lớp A gọi API lớp B phải nhận lỗi (BR-AUTH-07).
- **Phase sau:** bật Row Level Security của Postgres trên bảng gốc theo current\_setting('app.org\_id'), làm lớp phòng thủ thứ hai. Thêm class\_teachers khi trung tâm cần trợ giảng cùng chấm bài.

**Ma trận quyền (BR-AUTH) quy về điều kiện dữ liệu**

| Hành động | Điều kiện kiểm tra ở server |
| --- | --- |
| Teacher sửa lớp, tạo buổi học, giao bài, xem nộp bài, xuất CSV | classes.owner\_id = me |
| Teacher soạn, xuất bản đề | exams.owner\_id = me |
| Teacher chấm, công bố điểm | attempt → assignment → class.owner\_id = me |
| Student xem lớp, lịch học, bài được giao | Có enrollments(class\_id, me) với removed\_at IS NULL |
| Student bắt đầu làm bài | Như trên, opens\_at ≤ now() ≤ due\_at, assignment active |
| Student xem kết quả Reading | attempts.student\_id = me; đúng/sai từng câu và đáp án chỉ khi now() > due\_at + 30s |
| Student xem điểm Writing | attempts.student\_id = me và grades.status = published |
| Student xem nhận xét buổi học | session\_notes.student\_id = me |

## **3. Sơ đồ ERD tổng thể**

![ERD v1 · 24 bảng, 6 domain](../assets/database-design-26-kix-mrlaoooze243.png)

![ERD v1 · 24 bảng, 6 domain](../assets/database-design-03-kix-qm0nb4fcq8zl.png)

ERD v1 · 24 bảng, 6 domain

## **4. Domain Identity & Tenancy**

Bốn bảng nền tảng: tenant, người dùng, vai trò theo tenant và phiên đăng nhập.

| Bảng | Cột chính | Ràng buộc & index |
| --- | --- | --- |
| organizations | id, name, slug, timezone (mặc định Asia/Ho\_Chi\_Minh), status, created\_at | UNIQUE(slug) |
| users | id, email, password\_hash, full\_name, last\_login\_at, created\_at, updated\_at | UNIQUE(lower(email)) |
| org\_members | org\_id, user\_id, role (teacher / student / admin), status, joined\_at | PK(org\_id, user\_id); index(user\_id) |
| auth\_sessions | id, user\_id, token\_hash, expires\_at, revoked\_at, user\_agent, created\_at | UNIQUE(token\_hash); index(user\_id) |

![ERD domain Identity & Tenancy · 4 bảng](../assets/database-design-18-kix-2w6bolwxdlkg.png)

![ERD domain Identity & Tenancy · 4 bảng](../assets/database-design-17-kix-rj8jbpkdv4ic.png)

ERD domain Identity & Tenancy · 4 bảng

org\_members là bảng nối N–N giữa organizations và users, nên cùng một người có thể có vai trò khác nhau ở mỗi trung tâm.

- **Email không phân biệt hoa thường:** để A@x.com và a@x.com không thành 2 tài khoản. MVP chuẩn hóa email về chữ thường ở tầng ứng dụng trước khi lưu và tra cứu, kèm UNIQUE(email); unique index trên lower(email) ở DB là không bắt buộc.
- **Mật khẩu:** chỉ lưu hash bcrypt/argon2 có salt; cấm log request body ở route đăng ký/đăng nhập (BR-AUTH-04).
- **auth\_sessions** dành cho session cookie lưu server, expires\_at = created\_at + 24h. Đăng xuất set revoked\_at, có hiệu lực ngay (BR-AUTH-05). Chỉ lưu SHA-256 của token. Nếu nhóm chọn JWT thì bỏ bảng này, nhưng đăng xuất tức thời sẽ khó hơn.
- **Vai trò thuộc org\_members, không thuộc users:** cùng một người có thể là Teacher ở trung tâm A và Student ở nơi khác. Phase 2 thêm parent vào CHECK.

## **5. Domain Classroom**

Lớp, ghi danh, buổi học và nhận xét sau buổi; xóa học sinh và lưu trữ lớp đều là thao tác mềm.

| Bảng | Cột chính | Ràng buộc & index |
| --- | --- | --- |
| classes | id, org\_id, owner\_id, name, description, target\_band, join\_code, status (active / archived), archived\_at, created\_at, updated\_at | UNIQUE(join\_code); index(owner\_id, status) |
| enrollments | id, class\_id, student\_id, joined\_at, removed\_at, removed\_by | UNIQUE(class\_id, student\_id); index(student\_id) (điều kiện WHERE removed\_at IS NULL là không bắt buộc) |
| class\_sessions | id, class\_id, starts\_at, ends\_at, meeting\_url, created\_by, created\_at, updated\_at | CHECK(ends\_at > starts\_at); index(class\_id, starts\_at) |
| session\_notes | id, session\_id, student\_id, author\_id, content, created\_at, updated\_at | UNIQUE(session\_id, student\_id) |

ERD domain Classroom · 4 bảng

enrollments nối lớp với học sinh, class\_sessions chứa lịch học; nhận xét sau buổi gắn vào từng buổi học chứ không gắn vào lớp.

- **Mã tham gia 6 ký tự:** sinh từ bảng chữ bỏ ký tự dễ nhầm (0/O, 1/I/L), lưu chữ hoa, so khớp không phân biệt hoa thường. Tạo lại mã = ghi đè cột, mã cũ mất hiệu lực ngay (BR-CLS-03). Đụng UNIQUE thì sinh lại.
- **Xóa học sinh = set removed\_at**, không DELETE: bài làm và điểm cũ còn nguyên cho thống kê của Teacher; học sinh không còn thấy lớp; không xóa được khi còn Attempt chưa đóng (đã chốt ngày 28/11/2026, FRD §10.2 \#2, BR-CLS-06).
- **Tham gia lại** sau khi bị xóa: set removed\_at = NULL trên đúng dòng cũ. UNIQUE(class\_id, student\_id) chặn bản ghi ghi danh thứ hai (BR-CLS-05).
- **Lớp archived:** chặn tham gia bằng mã (mã hết hiệu lực), lớp ẩn khỏi danh sách lớp đang học; Student vẫn xem lại bài và điểm cũ ở chế độ chỉ đọc (đã chốt ngày 28/11/2026, FRD §10.2 \#1, BR-CLS-02).
- **Buổi học lưu starts\_at / ends\_at kiểu timestamptz** thay vì tách ngày + giờ: tránh lỗi buổi qua nửa đêm và lệch múi giờ.
- **"Chỉ viết nhận xét sau khi buổi kết thúc"** (BR-CLS-09) kiểm tra ở app bằng now() > ends\_at, không đặt trong DB.

![6. Domain Content – ngân hàng đề](../assets/database-design-11-kix-14ml2se4xkuw.png)

![6. Domain Content – ngân hàng đề](../assets/database-design-08-kix-zc841txm1tc0.png)

## **6. Domain Content – ngân hàng đề**

Đề thi là cây 4 tầng exams → exam\_sections → question\_groups → questions, nội dung từng câu lưu JSONB theo type. Đáp án nằm ở bảng question\_keys riêng. Thêm dạng câu mới (Matching Headings, SAT SPR…) không cần đổi bảng.

![database-design-16-kix-m39cnfoyfukz.png](../assets/database-design-16-kix-m39cnfoyfukz.png)

| Bảng | Cột chính | Ràng buộc & index |
| --- | --- | --- |
| exams | id, org\_id, owner\_id, title, skill (reading / writing; S3M: listening / speaking), status (draft / published), band\_scale\_id, published\_at, locked\_at, deleted\_at, created\_at, updated\_at | index(owner\_id, status) |
| exam\_sections | id, exam\_id, kind (reading\_passage / writing\_task; S3M: listening\_part / speaking\_part), position, title, body, settings jsonb; S3M: media\_id, transcript | UNIQUE(exam\_id, position) DEFERRABLE |
| question\_groups | id, section\_id, position, instructions, shared\_content jsonb | UNIQUE(section\_id, position) DEFERRABLE |
| questions | id, exam\_id, group\_id, position, number, type, content jsonb, points, created\_at, updated\_at | UNIQUE(group\_id, position) DEFERRABLE; index(exam\_id, number) |
| question\_keys | question\_id (PK, FK), answer jsonb, explanation, updated\_at | 1–1 với questions |
| band\_scales | id, org\_id (NULL = mặc định hệ thống), code, skill, total\_questions, mapping jsonb, is\_default | UNIQUE(org\_id, code) |

![ERD domain Content · 6 bảng](../assets/database-design-36-kix-i3fwhu8c9n9p.png)

ERD domain Content · 6 bảng

Đọc theo mũi tên: exams → exam\_sections → question\_groups → questions → question\_keys. Viền vàng đánh dấu bảng đáp án, bảng duy nhất API phía Student không được đọc.

**Vì sao thiết kế như vậy**

- **Writing Task 2 = 1 section + 1 câu essay.** exam\_sections.body chứa đề bài; câu essay giữ min\_words (mặc định 250). Nhờ đó mọi câu trả lời, kể cả bài luận, đều nằm trong attempt\_answers. Đề có Task 1 + Task 2 (S3M) là 2 section, mỗi section 1 câu essay.
- **exam\_sections là khái niệm chung:** passage Reading hôm nay; listening part, speaking part ở S3M; SAT module ở Phase 2 (thêm giá trị kind).
- **content JSONB theo type:** thêm dạng mới = thêm 1 giá trị type + 1 schema validate + 1 hàm chấm. Các dạng cũ không bị động tới (BR-EXM-04).
- **Validate JSON ở app** bằng Zod/JSON Schema cho từng type, khi lưu nháp (lỏng) và khi xuất bản (chặt). DB chỉ CHECK type hợp lệ và content là object.
- **question\_keys tách bảng để chống lộ đáp án (BR-TAKE-07):** API phía Student chỉ đọc questions. Không JOIN question\_keys thì không thể vô tình trả đáp án, kể cả khi ai đó viết SELECT \*.
- **questions.exam\_id lặp lại có chủ đích:** lấy toàn bộ câu của đề và chấm bài bằng 1 query, không JOIN 3 tầng.
- **number = số câu toàn đề** (BR-EXM-02), tính lại trong cùng transaction mỗi lần thêm, xóa, đổi thứ tự. Đề ≤ 40 câu nên rất rẻ. position UNIQUE DEFERRABLE để hoán đổi thứ tự không vướng ràng buộc giữa chừng.

**Hình dạng JSON theo dạng câu**

| type | questions.content (Student thấy) | question\_keys.answer |
| --- | --- | --- |
| mcq\_single | {"stem": "…", "options": \[{"id": "<uuid>", "key": "A", "text": "…"}, …\]} (2–6 lựa chọn; `id` ổn định là định danh trên wire, `key` là nhãn hiển thị, theo API contract v1.1 §7.1) | {"correct": "B"} |
| tfng | {"statement": "…", "variant": "TFNG"} (hoặc YNNG) | {"correct": "NOT\_GIVEN"} |
| gap\_fill | {"text": "The \_\_\_ was built in 1890", "max\_words": 2} | {"accepted": \["bridge", "the bridge"\]} |
| matching\_heading *(SHOULD)* | {"paragraph": "B"}; danh sách heading nằm ở question\_groups.shared\_content | {"correct": "iv"} |
| essay | {"min\_words": 250}; S3M: Task 1 mặc định 150 | (không có) |
| speaking\_response *(S3M)* | {"text": "…", "prep\_seconds": 0, "max\_answer\_seconds": 45}; Part 2 có thêm "cue\_card": {"topic": "…", "prompts": \["…"\]} | (không có) |

**Xuất bản và khóa đề**

1. Xuất bản: validate toàn đề (Reading: 1–3 passage, mọi câu đủ trường và có question\_keys; Writing: đề bài không rỗng), rồi set status = published (BR-EXM-06).
1. Khi tạo assignment đầu tiên: set exams.locked\_at = now(). Từ đó app chặn sửa mọi nội dung ảnh hưởng tới hiển thị và chấm điểm (passage, nhóm câu, câu hỏi, thứ tự, question\_keys, type, đề bài, số từ tối thiểu); chỉ cho sửa tiêu đề (BR-EXM-07, ASM-04).
1. Xóa đề = deleted\_at. Đề đã giao không bao giờ bị xóa cứng.
1. Phase 2: nếu trung tâm cần sửa đề đã giao, thay cơ chế khóa bằng snapshot exam\_versions (mỗi assignment trỏ vào 1 phiên bản bất biến).

**Quy đổi band (band\_scales):** mapping dạng \[{"min": 39, "max": 40, "band": 9.0}, …\], dòng org\_id = NULL là bảng Academic mặc định. Bảng Academic chỉ đúng cho đề 40 câu; đề có số câu khác dùng bảng riêng theo total\_questions do nhóm xác nhận, không quy đổi tuyến tính (BR-GRD-01).

## **7. Domain Assignment & Attempt**

attempts là bảng trung tâm của hệ thống: mỗi học sinh tối đa 1 dòng cho mỗi assignment, giờ kết thúc do DB tính. Câu trả lời lưu 1 dòng / câu hỏi, upsert có điều kiện nên gói autosave đến muộn không ghi đè bản mới.

| Bảng | Cột chính | Ràng buộc & index |
| --- | --- | --- |
| assignments | id, org\_id, class\_id, exam\_id, assigned\_by, opens\_at, due\_at, duration\_minutes, status (active / cancelled), created\_at, updated\_at | CHECK(due\_at > opens\_at); CHECK(duration\_minutes > 0); index(class\_id, due\_at) |
| attempts | id, org\_id, assignment\_id, student\_id, status (in\_progress / submitted), submit\_source (manual / client\_timeout / server\_close), started\_at, ends\_at, submitted\_at, last\_synced\_at, raw\_score, max\_score, band, result\_status (pending / graded), created\_at, updated\_at | UNIQUE(assignment\_id, student\_id); index(ends\_at) WHERE status = 'in\_progress'; index(student\_id, submitted\_at) |
| attempt\_answers | attempt\_id, question\_id, response jsonb, flagged, client\_ts, client\_seq, server\_updated\_at, is\_correct, score | PK(attempt\_id, question\_id) |
| attempt\_playbacks *(S3M)* | attempt\_id, section\_id, position\_ms, completed, updated\_at | PK(attempt\_id, section\_id); CHECK(position\_ms >= 0) |

![ERD domain Assignment & Attempt · 3 bảng](../assets/database-design-25-kix-4fw7pch48kaw.png)

![ERD domain Assignment & Attempt · 3 bảng](../assets/database-design-27-kix-thsh31cx3o8w.png)

ERD domain Assignment & Attempt · 3 bảng

attempts (viền xanh) là bảng trung tâm: UNIQUE(assignment\_id, student\_id) chặn lượt thứ hai, còn khóa chính kép của attempt\_answers bảo đảm mỗi câu chỉ có 1 dòng trả lời.

**response theo dạng câu:** {"choice": "B"}, {"choice": "NOT\_GIVEN"}, {"text": "bridge"}, {"text": "<bài luận>", "word\_count": 263}; S3M: {"media\_id": "<uuid>"} cho câu Speaking. flagged lưu đánh dấu "Xem lại" (FR-TAKE-10) để khôi phục cả trạng thái thanh điều hướng.

**Luồng thời gian và tự lưu**

1. **Bắt đầu:** INSERT … ON CONFLICT (assignment\_id, student\_id) DO NOTHING. Bấm 2 lần, mở 2 tab hay đăng nhập máy khác vẫn chỉ có 1 attempt; nếu đã có và còn in\_progress thì trả về chính nó (BR-ASG-03, FR-TAKE-07).
1. **Tính giờ:** started\_at = now(), ends\_at = least(started\_at + duration, due\_at) (BR-ASG-05). Server trả ends\_at kèm server\_now; client tính độ lệch rồi đếm bằng performance.now(), nên đổi giờ máy không có tác dụng (BR-TAKE-02).
1. **Autosave:** client ghi IndexedDB trong ≤ 1 giây, gửi batch ≤ 10 giây (API-29). Mỗi change gồm clientId, clientSeq, anchorToken do server ký, elapsedMs (đồng hồ đơn điệu của trình duyệt), questionId, câu trả lời và cờ xem lại. **Client không gửi thời gian**: server tính client\_ts = mốc giờ DB trong anchorToken + elapsedMs, từ chối mốc tương lai so với giờ DB lúc nhận (NFR-TIME-01, API contract v1.1 §7.2).
1. **Ghi có điều kiện:** ON CONFLICT (attempt\_id, question\_id) DO UPDATE … WHERE excluded.client\_ts > attempt\_answers.client\_ts. Gói đến sai thứ tự hay từ máy cũ không ghi đè bản mới hơn, đúng quy tắc "bản cập nhật sau cùng thắng" (NFR-REL-03).
1. **Ân hạn 30 giây:** server từ chối mọi thay đổi khi now() > ends\_at + 30s. Trong ân hạn chỉ nhận thay đổi có client\_ts < ends\_at (BR-TAKE-06, ASM-09).
1. **Tự đóng bài:** job nền mỗi 15–30 giây chọn attempt in\_progress có ends\_at + 30s < now() (partial index) bằng FOR UPDATE SKIP LOCKED, đóng với submit\_source = server\_close rồi chấm.
1. **Nộp và chấm Reading trong 1 transaction:** khóa attempt (SELECT … FOR UPDATE), chấm từng câu (is\_correct, score), ghi raw\_score, max\_score, band, result\_status = graded. Nộp lần 2 trả lại kết quả cũ (idempotent).

**5 trạng thái phía Student (BR-ASG-06) được tính, không lưu**

| Trạng thái | Điều kiện |
| --- | --- |
| Chưa mở | now() < opens\_at |
| Đang mở | opens\_at ≤ now() ≤ due\_at và chưa có attempt hoặc attempt in\_progress |
| Đã nộp | attempt submitted và result\_status = pending |
| Đã chấm | result\_status = graded |
| Quá hạn | now() > due\_at và không có attempt |

Lưu trạng thái hiển thị vào DB sẽ cần job cập nhật theo giờ và dễ lệch; tính từ 3 mốc thời gian là đủ và luôn đúng.

**Chống lộ đáp án: trước due\_at + 30s (hết ân hạn), API chỉ trả raw\_score và band. is\_correct từng câu cũng là lộ đáp án, nên chỉ trả sau mốc này (BR-GRD-02).**

**Quyết định cho BR-TAKE-04 (CR-08):** đã chốt theo baseline SRS (khôi phục bài làm và thời gian còn lại theo giờ server). Schema trên hỗ trợ sẵn quy tắc này mà không cần logic reset.

## **8. Domain Grading**

Mỗi bài luận có 1 grades (nháp hoặc công bố) và các tiêu chí lưu dạng dòng trong grade\_items. Speaking và Writing Task 1 (S3M) dùng lại cấu trúc này.

| Bảng | Cột chính | Ràng buộc & index |
| --- | --- | --- |
| grades | id, attempt\_id, question\_id, grader\_id, status (draft / published), overall\_band, general\_comment, ai\_job\_id, version, published\_at, created\_at, updated\_at | UNIQUE(attempt\_id, question\_id); S3M: question\_id cho phép NULL với Speaking, UNIQUE(attempt\_id) WHERE question\_id IS NULL |
| grade\_items | grade\_id, criterion (TR / CC / LR / GRA; S3M: TA, FC, P), band, comment, ai\_band, ai\_comment | PK(grade\_id, criterion); CHECK band 0–9 bước 0,5 |
| grade\_annotations *(SHOULD)* | id, grade\_id, start\_offset, end\_offset, quoted\_text, comment, category, source (teacher / ai), created\_by, created\_at | CHECK(end\_offset > start\_offset); index(grade\_id) |

![ERD domain Grading · 3 bảng](../assets/database-design-35-kix-vrnhhi8twypf.png)

![ERD domain Grading · 3 bảng](../assets/database-design-10-kix-gyp0r55u4bik.png)

ERD domain Grading · 3 bảng

Mỗi grades có 4 dòng grade\_items (mỗi tiêu chí 1 dòng) và có thể có nhiều grade\_annotations; gợi ý AI nằm cạnh điểm thật trong cùng dòng nhưng ở cột riêng.

- **Tiêu chí lưu dạng dòng thay vì 4 cột cố định:** Task 1 dùng TA thay TR, Speaking dùng FC/LR/GRA/P, chỉ cần nới CHECK của criterion. Radar chart là GROUP BY criterion.
- **grades gắn với (attempt, câu essay)**, không chỉ attempt: MVP là 1–1, đề có Task 1 + Task 2 có 2 bản chấm.
- **Band tổng tính ở app** theo BR-GRD-04 (đã có 4 ví dụ kiểm thử chuẩn) rồi lưu vào overall\_band. Khi công bố, sao sang attempts.band để dashboard chỉ đọc 1 bảng.
- **Đề Writing hai task (S3M):** band chung tính từ điểm từng tiêu chí của hai bản chấm theo BR-GRD-12, làm tròn một lần, rồi ghi vào attempts.band. Không tính từ overall\_band đã làm tròn.
- **Công bố trong 1 transaction:** kiểm tra đủ 4 tiêu chí có band (BR-GRD-05), set status = published, attempts.result\_status = graded, tạo thông báo cho Student.
- **Sửa điểm sau công bố** (câu hỏi mở 10.3 \#4): đã chốt theo API contract v1.1 — không hỗ trợ trong MVP (API-33/34 trả 409 GRADE\_ALREADY\_PUBLISHED). Cột version giữ cho Phase 2.
- **AI chỉ ghi vào ai\_band / ai\_comment**, không bao giờ ghi band hay status (BR-AUTH-08). Teacher bấm "Chấp nhận" thì app mới sao sang band.
- **Nhận xét inline:** offset tính trên bài đã nộp, vốn bất biến sau submit, nên không bị trôi. Chuẩn hóa xuống dòng (\r\n → \n) lúc nộp và lưu quoted\_text để đối chiếu.

## **9. Domain Platform: AI jobs, thông báo, audit, media**

Postgres kiêm luôn hàng đợi job nền cho MVP; không cần Redis hay message broker.

| Bảng | Cột chính | Ràng buộc & index |
| --- | --- | --- |
| ai\_jobs *(SHOULD)* | id, org\_id, type (grade\_writing; sau: parse\_exam, score\_speaking), status (queued / running / succeeded / failed / timeout), target\_type, target\_id, requested\_by, input\_hash, model, prompt\_version, result jsonb, error, retry\_count, tokens\_in, tokens\_out, cost\_usd, queued\_at, started\_at, finished\_at | index(status, queued\_at); index(target\_type, target\_id) |
| notifications *(SHOULD)* | id, org\_id, user\_id, type, payload jsonb, dedupe\_key, read\_at, created\_at | UNIQUE(user\_id, dedupe\_key); index(user\_id, created\_at DESC) |
| audit\_logs | id, org\_id, actor\_id, action, entity\_type, entity\_id, diff jsonb, created\_at | index(entity\_type, entity\_id) |
| idempotency\_keys *(bổ sung 01/12/2026)* | id, org\_id, user\_id, operation (API-ID), resource, key varchar(128), request\_hash, status\_code, response jsonb, created\_at | UNIQUE(org\_id, user\_id, operation, resource, key) |
| media\_files *(S3M)* | id, org\_id, owner\_id, kind, exam\_id, attempt\_id, client\_recording\_id, storage\_key, mime\_type, size\_bytes, duration\_ms, checksum, status, created\_at, ready\_at | UNIQUE(storage\_key); UNIQUE(attempt\_id, client\_recording\_id); index(status, created\_at) |

![ERD domain Platform · 4 bảng](../assets/database-design-09-kix-fjxzz2iaupsi.png)

![ERD domain Platform · 4 bảng](../assets/database-design-13-kix-2r7hylaa25sd.png)

ERD domain Platform · 4 bảng

Bốn bảng này không có khóa ngoại với nhau. ai\_jobs và audit\_logs trỏ tới đối tượng nghiệp vụ bằng cặp \*\_type + \*\_id (khóa đa hình), nên một bảng phục vụ được nhiều loại đối tượng. Đổi lại, DB không tự kiểm tra được target\_id có tồn tại hay không.

- **"Gợi ý AI" không chặn UI:** request chỉ INSERT 1 dòng ai\_jobs rồi trả 202 (≤ 300 ms). Worker lấy job bằng FOR UPDATE SKIP LOCKED, gọi AI, validate JSON (band 0–9 bước 0,5), thử lại tối đa 2 lần, quá 90 giây tính từ lúc tiếp nhận (gồm cả các lần thử lại) thì timeout (BR-GRD-06).
- **input\_hash** = hash(prompt\_version + bài làm). Bấm lại khi bài không đổi thì trả kết quả cũ, không tốn tiền.
- **tokens\_\*****, cost\_usd** để theo dõi ngân sách AI dưới 10 USD của dự án; Phase 2 dùng để tính quota AI theo gói của từng tenant.
- **dedupe\_key** ví dụ due24h:<assignment\_id>: job nhắc hạn chạy nhiều lần cũng không gửi trùng (BR-NTF-01).
- **idempotency\_keys** (bổ sung ngoài 24 bảng v1 theo quyết định nhóm 01/12/2026): ghi trong cùng transaction với mutation; cùng key + cùng payload trả lại response đã lưu, cùng key + khác payload trả 409 IDEMPOTENCY\_CONFLICT (API contract v1.1.1 §2). Chính sách dọn dẹp chưa chốt. Journal sequence/receipt từng change của API-29/30 vẫn chưa có bảng.
- **audit\_logs** ghi các thao tác nhạy cảm: công bố điểm, xóa học sinh, tạo lại mã lớp. MVP không gia hạn deadline, không hủy bài đã giao và không sửa điểm Writing sau khi công bố (FRD §10.2 \#3, \#4).
- **media\_files chỉ lưu metadata;** file nằm trên object storage. S3M dùng cho audio Listening, bản ghi Speaking và hình Writing Task 1, do MediaManagement sở hữu; file .docx nhập đề để Phase 2.

## **10. Đường mở rộng Phase 2**

Mọi tính năng Phase 2 đều là **thêm bảng hoặc thêm giá trị enum**; không tính năng nào buộc đổi cấu trúc 24 bảng v1.

| Tính năng | Thay đổi schema | Ghi chú kỹ thuật |
| --- | --- | --- |
| Multi-tenant thật | Bật RLS; thêm class\_teachers(class\_id, user\_id, role), org\_invitations(org\_id, email, role, token\_hash, expires\_at) | Đã có org\_id ở bảng gốc |
| AI Smart Parser (BYOC) | exam\_imports(id, org\_id, owner\_id, source, raw\_text, media\_id, ai\_job\_id, status, parsed\_draft jsonb, exam\_id) | LLM chỉ sinh bản nháp; Teacher duyệt rồi app mới ghi exams / questions. Không bao giờ ghi thẳng đề đã xuất bản |
| IELTS Listening / Speaking | Đã chuyển vào Sprint 3 (mới), xem mục 12 | |
| Đề nhiều phần tính giờ riêng, SAT module | attempt\_sections(attempt\_id, section\_id, started\_at, ends\_at, submitted\_at, route) | SAT adaptive: module 2 dễ/khó chọn theo kết quả module 1 |
| Dạng câu Digital SAT | questions.type thêm sat\_mcq, sat\_spr; SPR: answer = {"accepted": \["3/4", ".75", "0.75"\]} | Desmos và Reference Sheet là UI, không cần bảng |
| Công cụ phòng thi | attempt\_answers.ui\_state jsonb (đáp án bị gạch loại); attempt\_annotations(attempt\_id, section\_id, range, color, note) | Highlight / note trên passage, khôi phục được khi tải lại trang |
| Daily practice & streak | practice\_sessions(user\_id, local\_date, items jsonb, score), user\_streaks(user\_id, current, longest, last\_active\_local\_date) | Streak tính theo ngày địa phương của user, không theo UTC |
| Từ vựng & flashcard | vocab\_entries(user\_id, term, meaning, context, source\_question\_id), flashcard\_reviews(entry\_id, due\_at, interval\_days, ease, reps) | Lịch ôn theo thuật toán SM-2 |
| Phân tích năng lực | grade\_annotations.category + nhãn lỗi từ AI; bảng tổng hợp student\_skill\_stats cập nhật bằng job | Radar chart đọc bảng tổng hợp, không quét bài làm thô |
| Phụ huynh | org\_members.role thêm parent; parent\_links(parent\_id, student\_id, verified\_at); parent\_reports(student\_id, period, snapshot jsonb, sent\_at) | Báo cáo là snapshot, không truy vấn trực tiếp dữ liệu thi |
| Thanh toán | plans, subscriptions(org\_id, plan\_id, status, period\_end), usage\_counters(org\_id, metric, period, value) | Giới hạn số học sinh, số lượt chấm AI theo gói |

## **11. Index, hiệu năng & lưu trữ**

Tải mẫu của SRS (50 học sinh × 20 bài = 1.000 attempt, khoảng 40.000 dòng câu trả lời) rất nhỏ với Postgres. Đạt p95 < 500 ms và dashboard < 1 giây chỉ cần đúng index dưới đây, chưa cần cache hay materialized view.

| Truy vấn | Index phục vụ |
| --- | --- |
| Trang chủ Student: bài sắp hạn của mọi lớp | enrollments(student\_id) WHERE removed\_at IS NULL + assignments(class\_id, due\_at) |
| Lịch buổi học sắp tới | class\_sessions(class\_id, starts\_at) |
| Danh sách nộp bài, dashboard lớp | UNIQUE attempts(assignment\_id, student\_id) |
| Biểu đồ tiến bộ cá nhân | attempts(student\_id, submitted\_at) |
| Job đóng bài hết giờ | attempts(ends\_at) WHERE status = 'in\_progress' |
| Tải đề và chấm bài | questions(exam\_id, number) |
| Hàng đợi AI | ai\_jobs(status, queued\_at) |
| Chuông thông báo | notifications(user\_id, created\_at DESC) |

- **Phi chuẩn hóa có chủ đích:** attempts.raw\_score / band (không tính lại từ câu trả lời), questions.exam\_id, attempts.org\_id.
- **Tải autosave:** 50 học sinh × 1 request / 10 giây ≈ 5 request/giây, mỗi request 1 upsert batch. Dùng connection pool (PgBouncer hoặc driver serverless của nhà cung cấp).
- **Khi lớn (nhiều trung tâm):** bảng tổng hợp cập nhật lúc chấm; partition attempt\_answers theo thời gian khi vượt vài chục triệu dòng. Chưa làm ở v1.
- **Dọn dẹp định kỳ:** xóa auth\_sessions hết hạn, notifications đã đọc quá 90 ngày. Bài làm, điểm và audit\_logs giữ vĩnh viễn trong MVP. S3M: file chưa xác nhận xóa sau 24 giờ; bản ghi Speaking xóa 90 ngày sau khi công bố điểm, điểm và nhận xét vẫn giữ.

## 12. Mở rộng Sprint 3 (mới)

Nguồn: CR-10, ADR-11 đến ADR-15 trong [System Architecture v1.3](<Overall Design/system architecture/01-system-architecture-v1.3.md>), [API contract v1.2](<Overall Design/API contract/03-api-contract-v1.2.md>).

### 12.1. Thay đổi schema

| Bảng | Thay đổi | Task |
| --- | --- | --- |
| `media_files` | Tạo bảng theo mục 9. So với bản dành cho Phase 2 có thêm `exam_id`, `attempt_id`, `client_recording_id`, `ready_at` để kiểm tra quyền, chống gửi trùng và dọn file | T-059 |
| `exam_sections` | Thêm `media_id` (FK, có thể trống) và `transcript`. Task 1 dùng `media_id` cho hình | T-061, T-074 |
| `attempt_playbacks` | Bảng mới: vị trí xa nhất đã nghe của từng part | T-062 |
| `exams.skill` | CHECK thêm `listening`, `speaking` | T-061, T-066 |
| `exam_sections.kind` | CHECK thêm `listening_part`, `speaking_part` | T-061, T-066 |
| `questions.type` | CHECK thêm `speaking_response` | T-066 |
| `grade_items.criterion` | CHECK thêm `TA`, `FC`, `P` | T-074, T-071 |
| `grades` | `question_id` cho phép trống; thêm unique một dòng trống cho mỗi lượt làm | T-071 |
| `band_scales` | Thêm dữ liệu bảng Listening 40 câu, không đổi cấu trúc | T-063 |

Migration không sửa dữ liệu cũ. Bốn ràng buộc CHECK được thay bằng bản rộng hơn, nên đề, bài làm và điểm Reading, Writing đang có vẫn hợp lệ.

### 12.2. Giá trị của media_files

| Cột | Giá trị |
| --- | --- |
| `kind` | `exam_audio`, `exam_image`, `recording` |
| `status` | `pending_upload`, `ready`, `rejected`, `deleted` |
| `exam_id` / `attempt_id` | Đúng một trong hai cột có giá trị, có CHECK |
| `client_recording_id` | Chỉ có với bản ghi |

### 12.3. Quy tắc dữ liệu

- **Vị trí nghe chỉ tiến:** `ON CONFLICT DO UPDATE SET position_ms = greatest(attempt_playbacks.position_ms, excluded.position_ms)`.
- **Transcript:** câu truy vấn đề cho Student không đọc cột `transcript`, giống `question_keys`. Chỉ API-36 đọc sau deadline + 30 giây.
- **Bản ghi:** đăng ký tạo `media_files` và `attempt_answers` trong một transaction, khi `now() <= ends_at + 30s`. Xác nhận file bị từ chối khi `now() > ends_at + 15 phút`.
- **Trạng thái Không có bản ghi được tính, không lưu:** câu chưa có `attempt_answers`, hoặc file chưa `ready` khi đã quá 15 phút.
- **Xóa bản ghi:** đổi `status` thành `deleted` và xóa file trong kho; dòng `attempt_answers` và điểm giữ nguyên.
- **Bảng band Listening:** mapping hiện thiếu khoảng 0–10 câu đúng (BR-GRD-07). Seed của T-063 phải chờ PO chốt khoảng này.
