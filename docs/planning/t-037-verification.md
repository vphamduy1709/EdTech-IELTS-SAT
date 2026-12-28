# T-037 | Biên bản kiểm thử local ngày 18/12/2026

**TC-031 phương án A đạt 3/3 lượt hoàn chỉnh trên local. T-037 chưa Done.** SHA đo tải `e83a5246a2383a51d115c25f7ba75212e3b9f25f`.
Merge #40 (ea8adbe) cung cấp API-35/36 trong grading.routes.ts.
Merge #41 (e83a524) cung cấp API-32/33/34 trong writing.routes.ts.
Không phụ thuộc T-034. Chỉ thay đổi kiểm thử, cấu hình test, registry và báo cáo.

| Yêu cầu | Local | Staging |
|---|---|---|
| NFR-PERF-01 / TC-031 | PASS 3/3 lớp học, hash mặc định. Stress đăng nhập đồng thời FAIL | CHƯA CHẠY |
| NFR-SEC-01 / TC-004 | PASS | CHƯA CHẠY |
| NFR-SEC-02 / FR-GRD-06 / TC-026 | PASS | CHƯA CHẠY |
| NFR-SEC-03 / TC-032 | PASS | CHƯA CHẠY |

Chưa có bằng chứng backend, DB staging tách biệt và quyền chạy tải. Không gửi request lên preview, staging hay production. Sprint 2 yêu cầu nghiệm thu staging.

## Bàn giao trên nền main a44840d

Fast-forward đến `a44840d25a827676ae368b83a49eb6ef79997307` (#42).
Diff từ e83a524 chỉ bổ sung giao diện giáo viên, test frontend/E2E và truy vết.
Không thay đổi backend, DB hoặc bộ phát tải qua API. Quy trình không bắt buộc
đo lại khi đồng bộ này. Dùng lại số đo Mac ở e83a524 cho cả hai kịch bản.

**Cần PO/reviewer xác nhận nhịp login 120 giây** và khoảng đọc đề 6,25 giây.
A đạt trên local với trung vị p95 login 76,11 ms. Stress FAIL với p95
2.768,34 ms. Không dùng A để xóa kết quả stress hoặc xác nhận Railway.

Trên nền a44840d với PostgreSQL 16 riêng cho test và E2E, Prisma validate,
generate, deploy, lint và build hai phía đều đạt. Vitest backend 217/217
(98,10% dòng), frontend 146/146 (94,69% dòng). Playwright Chromium và
Firefox 32/32. ESLint và TypeScript riêng cho perf đạt. Truy vết 37 TC.
Gitleaks v8.30.1 local kiểm tra lịch sử, diff, log test và bundle frontend.
CI của PR cần được kiểm tra riêng sau khi push.

### Nội dung đề xuất cho Sheet 09 sau review

| TC | Test Status đề xuất | Actual Result |
|---|---|---|
| TC-004 | Pass local | Argon2id có salt, TTL 24 giờ, phiên hết hạn bị từ chối, log kiểm tra sạch. |
| TC-026 | Pass local | API-35 tổng hợp, API-36 trả 409/409/200 ở −1/0/+1 ms, chặn người khác, ẩn Writing nháp. |
| TC-031 | Chờ quyết định | A 3/3, 0 lỗi trên 12.150 request, stress FAIL login. Xem p95 từng thao tác bên dưới. |
| TC-032 | Giữ trạng thái hiện có | Bổ sung link Secret scan đúng SHA nếu xanh. Quét local không thay thế CI. |

Đính kèm PR và SHA khi cập nhật. Giữ Acceptance Status Pending cho T-037.
Không thay đổi Sheet trong đợt kiểm tra này.

## TC-031 — phương án A, lớp học vào thi

Ngày 18/12/2026, người dùng chọn phương án A cho bộ đo T-037. Giữ nguyên
SRS, Spec 008, ngưỡng p95 < 500 ms cho từng thao tác bắt buộc và thuật toán
tính hạng ceil(0,95 × n). API-35 đo riêng. Không dùng kết quả P4-D.
Không suy ra hiệu năng Railway từ kết quả local.

### Cách phát tải và đo

- 50 tài khoản học sinh giả, mỗi người có 20 assignment Reading. Lập 50
  lịch độc lập tại 0, 2,4, …, 117,6 giây trong cửa sổ 120 giây, không đợi
  login trước hoàn tất. Ghi thời điểm gửi header HTTP bằng Undici. Mỗi học
  sinh dùng chính cookie vừa nhận, mở bài, đọc 6,25 giây, lưu một đáp án,
  nộp và đọc kết quả API-35, lặp tuần tự 20 lần. Đo từ trước fetch tới khi
  đọc và kiểm tra JSON, gồm cả xếp hàng. Không tính thời gian đọc đề vào HTTP.
- Apple M2 8 lõi, RAM 16 GiB, Node 22.23.5. Express createApp và client
  chung tiến trình Vitest qua loopback. Docker VM 8 CPU, 7,75 GiB, PostgreSQL
  16.16 riêng t037_test. Không đổi worker libuv (mặc định 4), không proxy,
  không chuẩn bị trước pool, không tách Argon2. Mỗi lượt xác minh 52 tài khoản
  gồm 50 học sinh đo tải và 2 fixture hỗ trợ, 52 salt khác nhau, Argon2id v19
  m=65536 KiB, t=3, p=4.
- Mỗi lượt có smoke 1 × 1 trước full. Lần khởi chạy đầu tiên bị gián đoạn
  khi Mac ngủ lúc 22:53 và thức lúc 23:05. Vitest báo timeout 600 giây,
  DB chỉ có 48 bài đã chấm. Không đủ dữ liệu tính p95 hay tỷ lệ lỗi cho
  lượt này. Ghi riêng là INCOMPLETE. Chạy bù một lượt, không đổi ngưỡng,
  timeout hay lịch tải. Bảng dưới gồm cả ba lượt hoàn chỉnh theo thứ tự,
  không tính lượt thử nghiệm bổ sung trước khi chọn A.

### P95 HTTP (ms)

| Lượt | Login | Mở | Lưu | Nộp | API-35 | Đạt |
|---|---:|---:|---:|---:|---:|---|
| 1 | 96,21 | 25,85 | 50,05 | 52,58 | 17,03 | 4/4 |
| 2 | 72,57 | 29,53 | 59,02 | 63,45 | 20,16 | 4/4 |
| 3 (bù) | 76,11 | 24,63 | 48,25 | 52,88 | 16,11 | 4/4 |
| Trung vị của ba p95 | 76,11 | 25,85 | 50,05 | 52,88 | 17,03 | — |
| Stress cũ, mặc định | 2768,34 | 211,10 | 286,22 | 331,08 | 175,04 | 3/4 |

Mỗi lượt hoàn chỉnh có 50 mẫu login, 1.000 mẫu cho mỗi thao tác còn lại,
0 lỗi từng thao tác (0/4.050). Tổng 0/12.150 lỗi ngoài smoke và lượt gián đoạn.
Đối chiếu DB từng lượt đều có 1.000 bài graded của đúng 50 học sinh trên
20 assignment, 50/50 học sinh hoàn tất cả 20 vòng kể cả đọc API-35.

| Lượt | Nhịp gửi trung bình (ms) | Login cuối (s) | Phiên đỉnh | Thời gian tại đỉnh (s) | Request đỉnh |
|---|---:|---:|---:|---:|---:|
| 1 | 2399,65 | 117,602 | 50 | 10,56 | 13 |
| 2 | 2399,87 | 117,601 | 50 | 9,97 | 5 |
| 3 | 2399,77 | 117,602 | 50 | 9,70 | 4 |

Phiên hoạt động tính từ lần mở đầu tới kết quả cuối, gồm cả lúc đọc.
Request đang xử lý tính theo khoảng fetch tới khi kiểm tra xong JSON.
Stress cũ phát 50 login cùng lúc và không nghỉ đọc đề. Không quy toàn bộ
khác biệt cho lịch login. Stress vẫn FAIL và là bằng chứng rủi ro khi cả lớp
vào cùng lúc, được theo dõi riêng. Chưa chạy lại stress trong đợt này.

### Chạy lại

Từ backend với DB trống dùng một lần trên 127.0.0.1:54737/t037_test,
DATABASE_URL và DIRECT_URL trùng nhau, đã chạy prisma:deploy. Fixture
TRUNCATE dữ liệu. Không dùng biến tùy chỉnh T037_* hoặc UV_THREADPOOL_SIZE.
Chạy từng lượt riêng, giữ máy thức và không chạy build/E2E song song.

```sh
T037_LOAD=smoke npx vitest run --config perf/vitest.config.ts &&
  T037_LOAD=classroom npx vitest run --config perf/vitest.config.ts
```

T037_LOAD=full là tên tương thích cho classroom. Dùng T037_LOAD=stress
để chạy riêng tải đồng thời. Không trộn hai loại kết quả.

## Lịch sử thử nghiệm trước phương án A

Các kết luận TC-031 cũ bên dưới phản ánh kịch bản đồng thời ở thời điểm đo.
Lệnh tái hiện cập nhật sang tên stress. Giữ số liệu và điều kiện thử gốc.

## Đo tải Reading lần đầu (có tác vụ khác chạy cùng)

Theo [TC-031](testing-and-quality.md), [Spec 008](../../specs/008-grading-results/spec.md) và T021a,
50 học sinh, mỗi người được giao 20 bài. Tài liệu không ấn định nhịp gửi hay ramp-up.
Chọn 50 luồng học sinh bắt đầu cùng lúc, mỗi luồng đăng nhập một lần rồi tuần tự làm 20 bài,
tối đa 50 request đang xử lý. Dùng 20 assignment riêng trong một lớp cùng đề Reading 3 câu,
mỗi bài lưu một đáp án MCQ, kiểm tra APPLIED, nộp và đọc điểm 1/3, band 0,5.
Không có thời gian nghỉ. Smoke riêng 1 × 1 đạt 5/5 trước khi chạy đầy tải.

Express createApp từ checkout trên, clock mặc định, HTTP loopback cổng động, PostgreSQL 16.16
Docker arm64 trên 127.0.0.1:54737, Prisma kiểm tra current_database() = t037_test.
Client và server chung tiến trình Node. Đo performance.now từ trước fetch tới khi đọc và kiểm tra JSON.
p95 theo thứ hạng ceil(0,95 × n), tính riêng từng thao tác, không tính tạo fixture.
Tải đầy đủ có 0/4.050 lỗi (0%). Lỗi gồm lỗi kết nối, HTTP hoặc kiểm tra nội dung trong script.

| Thao tác | Mẫu | Lỗi | p95 (ms) | So với yêu cầu |
|---|---:|---:|---:|---|
| Đăng nhập | 50 | 0 | 3815,26 | FAIL ≥ 500 |
| Mở đề | 1000 | 0 | 1141,29 | FAIL ≥ 500 |
| Lưu | 1000 | 0 | 1860,32 | FAIL ≥ 500 |
| Nộp | 1000 | 0 | 1792,07 | FAIL ≥ 500 |
| API-35 | 1000 | 0 | 799,87 | Chỉ đo, chưa có ngưỡng riêng |

Bốn thao tác chính phải có p95 **< 500 ms**. Kết quả chỉ phản ánh máy local.
Có chạy chuẩn bị E2E (migration/seed DB khác và build) trong phần cuối phép đo.
Không suy luận nguyên nhân chậm từ số liệu này.

## Cách chạy lại

Dùng checkout sạch, không dùng file môi trường triển khai. Tạo PostgreSQL 16 dùng một lần
với DB trống t037_test và t037_e2e. Chỉ bind loopback như trên. Trong backend,
đặt DATABASE_URL và DIRECT_URL giống nhau theo mẫu
`postgresql://<user>:<password>@127.0.0.1:54737/t037_test` với thông tin test tự tạo.
Fixture **TRUNCATE** DB. Không chạy song song suite trên cùng DB.

```sh
npm ci
npm run prisma:validate && npm run prisma:generate && npm run prisma:deploy
npx vitest run --config perf/vitest.config.ts &&
  T037_LOAD=stress npx vitest run --config perf/vitest.config.ts
npm run lint && npm run build && npm run test:coverage
npx eslint perf
npx tsc --noEmit --target ES2022 --module NodeNext --strict --skipLibCheck --esModuleInterop perf/*.ts src/types/*.d.ts
```

Vitest tải là lệnh riêng, trả mã lỗi khi thiếu mẫu, có lỗi hoặc vượt ngưỡng.
Từ gốc repo chạy kiểm tra frontend và E2E theo [CI](../../.github/workflows/ci.yml)
với hai URL chuyển sang t037_e2e trước deploy và seed E2E. Bỏ PLAYWRIGHT_BASE_URL,
dùng Vite preview 127.0.0.1:4173 và proxy /api tới localhost:4000.
Chạy `node scripts/check-traceability.mjs`, `git diff --check` và Gitleaks v8.30.1
theo [workflow](../../.github/workflows/secret-scan.yml) với `git --redact` trên lịch sử
baseline và `dir --redact` trên thay đổi, frontend/dist và log test.

## Bằng chứng bảo mật và gate trước đồng bộ (e83a524)

- TC-004 dùng lại kiểm tra Argon2id, hash token, TTL 24 giờ và phiên hết hạn trong auth.test.ts.
  Hai tài khoản cùng mật khẩu fixture có hash khác nhau. attempt.start.test.ts từ chối khi còn
  40 phút 29 giây cho bài 40 phút. grading-security.integration.test.ts cho bắt đầu ở 40 phút 30 giây,
  kiểm tra API-35 từ 200 sang 401 khi phiên hết hạn và rà console, body đăng nhập lỗi, nộp và kết quả
  để tìm mật khẩu, hash, token phiên và anchor của fixture.
- TC-026 dùng clock của result-security.integration.test.ts ở mốc deadline + 30 giây lệch −1/0/+1 ms.
  API-36 trả 409/409/200 với chủ bài, 404 với học sinh khác sau mốc. API-35 chỉ trả tổng điểm và band
  Reading ở cả ba thời điểm. Rà thêm alias và body nộp. Writing nháp chỉ hiện SUBMITTED,
  sau công bố mới có rubric. Bộ writing-publication của #41 đạt 6/6 qua API thật.
- TC-032 Gitleaks v8.30.1 không phát hiện bí mật trong lịch sử đến SHA baseline
  (công cụ báo 65 commit, 8,83 MB), thay đổi, bundle và log local. GitHub Actions Secret scan
  và CI của head #41 (29e2314) thành công. CI cho thay đổi T-037 CHƯA CHẠY.
- PASS Prisma validate/generate/deploy, lint/build/coverage hai phía, ESLint và TypeScript riêng cho perf.
  Vitest backend 217/217, frontend 142/142. Coverage dòng backend 98,10%, grading 95,56%,
  frontend 94,65% (mục tiêu nghiệp vụ ≥ 60%). Playwright Chromium và Firefox 30/30.
  Traceability 37 TC hợp lệ, git diff --check sạch. Registry implemented chỉ phản ánh đã có test.
- Ở lần đo stress ban đầu, TC-031 FAIL nên giữ thay đổi tại worktree, chưa commit/push. Cần xử lý hiệu năng ở phạm vi riêng,
  chạy lại sau khi xử lý và xác nhận staging trước khi nghiệm thu. Không cập nhật tracker.

## TC-031 chạy lại riêng ngày 18/12/2026 — kết quả dùng để đánh giá local

**FAIL duy nhất ở đăng nhập.** Giữ nguyên SHA, script và cách tính p95.
Không chạy build, E2E hay suite khác trong lượt đo. Dùng container PostgreSQL mới,
DB t037_test trống đã migrate, không dùng lại DB lần đầu. Smoke 1 × 1 đạt 5/5.
Lượt đầy tải ghi nhận 1.000 attempt, 0/4.050 lỗi (0%), Vitest trả mã 1 do p95 login.
Không gộp mẫu smoke hoặc mẫu lần đầu.

| Thao tác | n | Lỗi | Smoke 1 mẫu (ms) | p95 lần đầu (ms) | p95 chạy riêng (ms) | Kết luận |
|---|---:|---:|---:|---:|---:|---|
| Đăng nhập | 50 | 0 | 73,90 | 3815,26 | 4676,05 | FAIL |
| Mở đề | 1000 | 0 | 38,53 | 1141,29 | 253,10 | PASS |
| Lưu | 1000 | 0 | 35,66 | 1860,32 | 396,36 | PASS |
| Nộp | 1000 | 0 | 39,98 | 1792,07 | 410,07 | PASS |
| API-35 | 1000 | 0 | 12,09 | 799,87 | 184,03 | Chỉ đo |

### Phân tích nguyên nhân

- **Môi trường.** Máy 8 lõi, RAM 16 GiB, Node 22.23.5, Docker VM 8 CPU và 7,75 GiB.
  Client và Express dùng chung tiến trình Vitest. Cô lập DB và tác vụ dự án, không độc quyền
  máy hay Docker VM. Ba thao tác sau đăng nhập giảm p95 khoảng 77–79% so với lần đầu.
  Điều này cho thấy kết quả nhạy với điều kiện chạy. Chỉ có một lượt mỗi điều kiện,
  DB mới và có thêm đo thống kê nên chưa thể quy toàn bộ chênh lệch cho build/E2E.
  Đăng nhập xảy ra đầu lượt, trước tác vụ E2E cuối lượt cũ.
- **Bằng chứng về nút thắt đăng nhập.** auth.service.ts gọi verifyPassword sau tra cứu user,
  trước đọc membership và ghi phiên. Sau khi dừng tải, đo riêng hàm thật trong
  backend/src/modules/auth/password.ts với mật khẩu UUID giả và hash tạo bằng hashPassword,
  chờ DUMMY_HASH hoàn tất. Argon2id m=65536 KiB, t=3, p=4, UV_THREADPOOL_SIZE mặc định.
  Một lần verify mất 45 ms. Khởi chạy 50 verify cùng lúc bằng Promise.all, đo từ lúc phát
  đến từng lần hoàn tất bằng performance.now, cả 50 hợp lệ, p95 (hạng 48) 2219 ms,
  cuối cùng 2313 ms, CPU process.cpuUsage cộng user và system 11,97 giây.
  Bốn lần đầu xong trong 102–113 ms, bốn lần kế tiếp 239–270 ms. Các đợt hoàn tất
  phù hợp với việc phải chờ worker và tranh chấp CPU khi có 50 đăng nhập đồng loạt.
  Riêng bước xác minh đã vượt 500 ms trên máy này dù bỏ HTTP, Prisma và DB.
  Đây là giới hạn năng lực xử lý của đường đăng nhập trên cấu hình đã đo.
  Phép đo riêng không cho phép trừ hai p95 để suy ra thời gian các bước còn lại.
- **PostgreSQL và backend.** Trên container test bật shared_preload_libraries=pg_stat_statements
  và track_io_timing=on. Reset thống kê sau smoke. Trong lượt đầy tải, lấy pg_stat_activity
  mỗi 200 ms, loại phiên quan sát. Trong 110 mẫu có 17 kết nối, trung bình 12,17 phiên
  idle in transaction, 1,18 active, không mẫu nào chờ Lock. Docker stats ghi nhận đỉnh
  CPU DB khoảng 155% (xấp xỉ 1,55 lõi). pg_stat_statements lọc DB test và bỏ truy vấn
  quan sát cho 84.640 lượt thực thi kể cả setup, tổng thời gian thực thi 4,85 giây,
  tối đa 56,18 ms một lệnh, không ghi block tạm. Không thấy dấu hiệu SQL đơn lẻ kéo dài
  hàng giây hay DB hết CPU. Các mẫu không loại trừ chờ ngắn hoặc chờ lấy kết nối phía Prisma.
- **Phần chưa tách được.** Middleware xác thực đọc session và membership. Sync và submit
  kiểm tra quyền trước runIdempotent rồi đọc lại dữ liệu trong transaction.
  Nhiều lượt trao đổi tuần tự có thể tăng thời gian giữ kết nối khi Node bận.
  Chưa đo trực tiếp thời gian xếp hàng Prisma, độ trễ event loop hoặc từng đoạn login
  trong cùng request. Muốn định lượng phần này cần đo theo request và tách máy phát tải
  khỏi backend trên môi trường được phép. Chưa có cơ sở thay đổi tham số băm hoặc bỏ kiểm tra quyền.

Lượt này chỉ chạy lại TC-031 và đo chẩn đoán. Các kết quả bảo mật và gate khác ở trên
thuộc lượt trước. Staging vẫn CHƯA CHẠY.

## Chẩn đoán riêng API đăng nhập — 50 học sinh đồng thời

**Kết luận.** Trong hai lượt đo được bên trong worker, riêng thời gian chờ worker
Argon2id của request hạng 48 đã vượt 1 giây. Mở sẵn kết nối giảm mạnh chi phí
lấy kết nối, nhưng cả hai lượt mở sẵn vẫn trượt mục tiêu. Không dùng các lượt
chẩn đoán này thay kết quả TC-031 toàn luồng.

### Thiết kế đo

Cùng SHA, máy và phiên bản phần mềm như lượt chạy riêng. Container PostgreSQL 16 mới,
DB t037_test, chỉ dùng 50 tài khoản fixture có hash riêng. Sau smoke 1/1, mỗi lượt
dùng tiến trình Node mới chạy createApp, chờ DUMMY_HASH, gửi cùng lúc 50 POST
/api/v1/auth/login qua loopback, không gọi API làm bài, không chạy build hoặc E2E.
Các lượt chạy tuần tự theo thứ tự bảng. Kiểm tra HTTP 200, data và cookie.
Mỗi lượt đạt 50/50 về chức năng, cả bốn đều FAIL p95 < 500 ms.

- Thư viện gốc là binary đi kèm dependency. Bản đo tạm ngoài repo biên dịch từ
  cùng mã nguồn argon2 (clang -O3, ref.c trên arm64), chỉ thêm đồng hồ steady_clock
  khi tạo HashWorker ngay trước Queue, vào/ra Execute và đầu OnOK. Khoảng đầu
  gồm một phần rất nhỏ chi phí đưa việc vào hàng đợi. Execute là thời gian thực
  trên worker, bao gồm tranh chấp CPU. OnOK đo độ trễ trả kết quả về JS.
  Giữ Argon2id m=65536 KiB, t=3, p=4 và libuv mặc định. Binary và chi phí đo
  có thể ảnh hưởng kết quả, nên có đối chứng với bản gốc.
- AsyncLocalStorage nối từng request với thời gian verify và các span Prisma.
  Mỗi lượt ghi nhận 200 span prisma:engine:connection và 350 db_query,
  tương ứng 4 và 7 trên mỗi request. Cộng theo request trước khi tính p95.
  Connection đo thời gian lấy kết nối, gồm cả mở kết nối nếu cần, không tách được
  phần chờ hàng thuần túy khi pool chưa đầy. DB query gồm cả trao đổi với DB.
- Mặc định đã có kết nối kiểm tra DB. Lượt mở sẵn chạy trước 17 truy vấn
  SELECT 1 FROM pg_sleep(0.2) đồng thời, đợi hoàn tất, xác nhận 17 kết nối
  qua pg_stat_activity trước khi đo. Không thay đổi giới hạn pool.
- monitorEventLoopDelay ở độ phân giải 1 ms đo chu kỳ trễ toàn tiến trình,
  có cả client tạo tải. Đây là phân phối theo thời gian, không phải thời gian
  từng request chờ JS. Không cộng chỉ số này vào các pha.
- Mỗi ô dưới đây tính bằng ms. p95 request là hạng 48/50. Một lượt mỗi cấu hình,
  chưa kiểm soát nhiệt độ, tần số CPU và tải hệ điều hành. Không suy ra mở sẵn
  làm tăng latency từ thứ tự các lượt.

| Thư viện và pool | HTTP p95 | verify p95 | Lấy kết nối p95 | DB query p95 | Event loop p95 / max |
|---|---:|---:|---:|---:|---:|
| Gốc, mặc định | 1476,06 | 1267,95 | 190,00 | 62,83 | 9,41 / 160,69 |
| Đo, mặc định | 1544,89 | 1355,24 | 60,69 | 164,25 | 12,50 / 135,79 |
| Đo, mở sẵn | 2913,26 | 2742,99 | 1,24 | 96,26 | 23,28 / 218,63 |
| Gốc, mở sẵn | 2492,15 | 2387,67 | 3,27 | 64,47 | 26,92 / 119,14 |

| Bên trong verify | Chờ worker p50 / p95 | Execute p50 / p95 | Chờ callback p50 / p95 |
|---|---:|---:|---:|
| Đo, mặc định | 681,05 / 1234,64 | 116,82 / 139,22 | 1,44 / 96,82 |
| Đo, mở sẵn | 1121,43 / 2501,83 | 233,11 / 334,70 | 8,44 / 126,66 |

**Cùng request hạng 48, lượt đo mặc định.** Tổng 1544,9 ms gồm 46,4 ms ngoài
handler HTTP, 146,7 ms từ đầu server đến verify, 1327,3 ms verify và 24,5 ms
sau verify đến khi server phát finish. Trong verify có 1234,6 ms chờ worker
(~80% toàn request), 92,2 ms Execute, 0,4 ms chờ callback và phần còn lại là
chi phí bao quanh. Tổng 60,7 ms lấy kết nối và 17,0 ms DB đã nằm trong các pha
trước/sau verify. Với pool mở sẵn, request hạng 48 mất 2913,3 ms, trong đó
2501,8 ms chờ worker, 239,1 ms Execute, 2,0 ms chờ callback và 0,1 ms lấy kết nối.
Không cộng các p95 độc lập. Chưa đo được từng lần JS chờ chạy sau I/O Prisma.

### Phương án đạt mục tiêu, chưa triển khai

1. **Ưu tiên năng lực xác minh mật khẩu.** Cần hoàn thành ít nhất 48/50 request
   trước 500 ms. Dùng ngân sách thử nghiệm 350 ms cho verify và 150 ms cho phần
   còn lại, vẫn chấm theo HTTP < 500 ms. Với 11,97 CPU-giây/50 verify ở phép đo
   riêng, ước lượng tuyến tính 48 × (11,97/50) / 0,35 ≈ 33 lõi tương đương chỉ
   cho verify. Đây là dự toán thử tải, chưa phải cấu hình bảo đảm. Đo thử các
   replica backend có tài nguyên CPU và băng thông RAM độc lập, đã khởi động trước
   giờ thi, chia đều burst. Ví dụ thử 6 rồi 8 replica loại 8 lõi, vẫn chỉ 50 yêu cầu
   tổng cộng, giữ chung kho phiên và kiểm soát tổng kết nối DB. Mỗi worker băm
   đồng thời cần khoảng 64 MiB riêng cho Argon2id và có 4 lane.
2. **Giữ event loop và DB có dư địa.** Tách máy phát tải để đo lại.
   So sánh số worker có giới hạn trên từng replica với mặc định theo CPU/RAM thực,
   tránh tăng UV_THREADPOOL_SIZE đồng loạt trên máy 8 lõi. Mở sẵn kết nối trong
   ngân sách DB, kiểm tra lại p95 lấy kết nối và callback. Nếu CPU băm còn gây
   chậm JS, thử cô lập tiến trình xác minh bằng quota CPU riêng trong cùng vùng tin cậy.
3. **Giữ nguyên bảo mật.** Không giảm m/t/p, không cache mật khẩu hoặc kết quả verify.
   Giữ bước verify giả cho tài khoản không tồn tại, kiểm tra membership, tạo phiên
   và hash token. Bảo đảm cơ chế giới hạn đăng nhập áp dụng nhất quán giữa replica.
4. **Nghiệm thu lại.** Trên môi trường được phép, lặp nhiều lượt cùng mức tải,
   kiểm tra từng lượt cả khởi động và mở sẵn, báo riêng lỗi, p95 và CPU/RAM.
   Sau đó chạy lại TC-031 đầy đủ và hồi quy bảo mật. Chưa xác minh cấu hình nào
   đạt 500 ms. Không dùng giãn thời điểm đăng nhập để thay thế bài đo đồng thời.

## P0 — thử nhiều replica trên một máy local

**Đã triển khai và đo local. TC-031 vẫn FAIL.** SHA ứng dụng e83a524,
không sửa backend hay cấu hình triển khai. Mỗi replica là một tiến trình Node
riêng chạy createApp thật trên loopback, có pool Prisma và worker riêng.
Proxy HTTP trong bộ test phân phối round-robin từng request, không retry.
Các replica dùng chung DB t037_test và khóa anchor ngẫu nhiên chỉ tồn tại trong
lần chạy. Chờ kết nối DB và DUMMY_HASH sẵn sàng trước khi nhận tải.
Không chạy job auto-close trong test. Giữ nguyên Argon2id và xác thực phiên.
Tổng trần kết nối cho backend là 48, tương ứng 48, 8 và 6 mỗi tiến trình.
DB giới hạn 100 kết nối, fixture runner dùng pool riêng.

### Kết quả từng lượt, p95 theo ms

| Replica | Login | Mở | Lưu | Nộp | API-35 | Kết luận |
|---:|---:|---:|---:|---:|---:|---|
| 1 | 3542,32 | 499,73 | 546,10 | 684,73 | 240,44 | FAIL login, lưu, nộp |
| 6 | 3968,27 | 532,05 | 569,35 | 649,39 | 294,59 | FAIL cả 4 thao tác chính |
| 8 | 3632,68 | 354,77 | 482,12 | 585,61 | 250,60 | FAIL login, nộp |

Mỗi cấu hình qua smoke 1 × 1 rồi chạy một lượt riêng 50 × 20, không build hay
E2E song song. Mỗi lượt đầy tải có 50 mẫu login và 1.000 mẫu mỗi thao tác còn lại,
0/4.050 lỗi chức năng (0%). Cả ba lệnh full trả mã 1 do p95. API-35 chỉ đo.
Sáu replica nhận 675 request mỗi tiến trình, trong đó 8–9 login. Tám replica
nhận 506–507 request, trong đó 6–7 login. Smoke nhiều replica chuyển 5 bước qua
5 tiến trình riêng, kiểm tra gián tiếp cookie phiên và anchor qua đồng bộ thành công.

Chia tiến trình trên cùng 8 lõi không bổ sung CPU hay băng thông bộ nhớ.
Không cấu hình nào giảm p95 login so với đối chứng 1 replica qua cùng proxy.
Không so trực tiếp với lượt cũ chạy chung tiến trình không proxy.
Mỗi cấu hình chỉ có một lượt, chưa đủ để xếp hạng ổn định. Chưa kiểm chứng
replica có CPU độc lập. Không khuyến nghị tăng số tiến trình trên máy này
để đạt NFR-PERF-01.

### Chạy lại

Dùng DB test riêng như hướng dẫn trên, từ backend. Chọn lần lượt 1, 6, 8
và chờ lệnh full kết thúc trước khi đổi cấu hình. Bỏ T037_REPLICAS để dùng
chế độ cũ đã kiểm tra lại bằng smoke.

```sh
export T037_REPLICAS=6
T037_LOAD=smoke npx vitest run --config perf/vitest.config.ts &&
  T037_LOAD=stress npx vitest run --config perf/vitest.config.ts
unset T037_REPLICAS
```

## P1 — giới hạn worker và số lượt xác minh Argon2id đồng thời trên local

**TC-031 FAIL.** Cả ba lượt mới vượt 500 ms ở đăng nhập. Hai chế độ P1 đạt
3/4 thao tác chính nhưng chưa có bằng chứng để đổi cấu hình mặc định.

### Thiết kế và bảo mật

Giữ SHA ứng dụng e83a524, proxy round-robin, một replica thật và trần 48 kết nối
backend như P0 một replica. Docker PostgreSQL 16 riêng, DB t037_test, loopback.
Máy có 4 lõi hiệu năng cao và 4 lõi tiết kiệm điện, Node availableParallelism() = 8.
Mỗi lượt Argon2id dùng một worker libuv, với tối đa 4 luồng tính toán bên trong.
Chỉ đặt UV_THREADPOOL_SIZE khi khởi động tiến trình backend test. Chế độ auto
chọn max(1, floor(số CPU khả dụng / 4)) = 2 worker, serial chọn 1.
Giới hạn này áp dụng chung cho công việc dùng libuv, kể cả tác vụ khác ngoài
Argon2id. Đây là trần đồng thời, không phải số tác vụ thực thi tại mọi thời điểm.
Không thay đổi p=4 của từng hash. Test kiểm tra tiền tố hash tài khoản fixture
là Argon2id v19, m=65536 KiB, t=3, p=4. Không cache kết quả hay thay luồng auth.

### So sánh p95 HTTP (ms)

| Cấu hình theo thứ tự chạy | Đăng nhập | Mở đề | Lưu | Nộp | API-35 | Đạt dưới 500 ms |
|---|---:|---:|---:|---:|---:|---|
| P0 lịch sử, 1 replica, 4 worker | 3542,32 | 499,73 | 546,10 | 684,73 | 240,44 | 1/4 |
| P0 đối chứng chạy lại, 4 worker | 3212,16 | 827,70 | 1143,40 | 1369,55 | 409,53 | 0/4 |
| P1 auto, 2 worker | 3810,72 | 274,05 | 356,67 | 405,66 | 137,49 | 3/4 |
| P1 serial, 1 worker | 5322,63 | 254,24 | 374,72 | 454,09 | 133,97 | 3/4 |

Ba lượt mới chạy tuần tự, không chạy song song build hay E2E. Mỗi lượt qua
smoke 1 × 1 trước tải 50 × 20, 50 mẫu đăng nhập và 1.000 mẫu mỗi bước còn lại.
Lỗi chức năng từng lượt 0/4.050 (0%), tổng 0/12.150, không tính smoke và P0 cũ.
Ba lệnh full đều trả mã 1 do vi phạm p95. API-35 chỉ đo.

So với P0 đối chứng cùng đợt, p95 đăng nhập tăng 18,6% với 2 worker và 65,7%
với 1 worker. So với P0 lịch sử một replica, 2 worker chậm hơn 7,6% khi
đăng nhập. Cả hai mức cũng chậm hơn P0 lịch sử 8 replica (3632,68 ms).
Giới hạn đồng thời có thể làm hàng đợi xác minh dài hơn và giãn thời điểm
học sinh đi vào các bước tiếp theo. Mô hình tuần tự từng học sinh khiến tải
tức thời sau đăng nhập thay đổi dù tổng số mẫu bằng nhau. Không thể quy toàn bộ
cải thiện ở các bước sau cho CPU. Chỉ một lượt mỗi cấu hình trong đợt này,
hai lượt P0 một replica dao động đáng kể. Không áp dụng P1 làm mặc định.
Staging chưa chạy.

### Chạy lại P1 từ backend

Chuẩn bị DB test như trên. Dùng một replica để giới hạn có hiệu lực cho toàn bộ
backend. Để chạy đối chứng, bỏ T037_WORKERS. Để đo 1 worker, đổi auto thành serial.
Chờ mỗi lượt kết thúc trước khi chuyển cấu hình.

```sh
export T037_REPLICAS=1 T037_WORKERS=auto
T037_LOAD=smoke npx vitest run --config perf/vitest.config.ts &&
  T037_LOAD=stress npx vitest run --config perf/vitest.config.ts
unset T037_REPLICAS T037_WORKERS
```

## P2 — tách tiến trình phát tải và xác minh Argon2id

**FAIL TC-031.** P2 đầy đủ đạt 1/4 thao tác chính. Không thay mặc định.
Chỉ thay bộ kiểm thử trên baseline e83a524, giữ nguyên ứng dụng và triển khai.
Môi trường local 8 lõi, cùng PostgreSQL 16 Docker riêng trên loopback, t037_test,
proxy round-robin, một backend, trần pool 48 kết nối. Không chạy build hoặc E2E
song song. Tất cả tiến trình dùng chung CPU và băng thông bộ nhớ, không có CPU
dành riêng hay máy phát tải vật lý riêng.

### Thiết kế

- Đối chứng P1 auto chạy lại với 2 worker, Vitest vừa phát tải vừa chạy proxy.
- T037_P2=client chuyển phát tải sang tiến trình Node riêng. Proxy ở Vitest,
  Express ở tiến trình replica. Argon2id vẫn chạy qua pool libuv của replica.
- T037_P2=isolated giữ client riêng và thêm một tiến trình Node có pool libuv
  riêng 2 worker cho Argon2id. Trong replica test, trước khi import password.ts,
  chuyển hash và verify qua IPC tới thư viện argon2 thật, gồm cả DUMMY_HASH.
  Hash fixture được kiểm tra Argon2id v19, m=65536 KiB, t=3, p=4.
  Trước P2 phép tính native vốn đã chạy trên worker. P2 tách thêm tiến trình
  và hàng đợi libuv, không tăng số worker băm.
- Peer chỉ nhận dữ liệu test qua IPC, không mở cổng, không được cấp URL DB
  hay khóa anchor. Ghép phản hồi theo ID, tối đa 50 tác vụ đang chờ, timeout
  30 giây, lỗi không được chuyển thành xác thực thành công. Client chỉ gửi HTTP
  tới proxy loopback, đo từ trước fetch đến khi kiểm tra JSON, gồm cả thời gian
  chờ và IPC. Không ghi mật khẩu, hash hay token vào số liệu.

### p95 HTTP (ms)

| Cấu hình | Đăng nhập | Mở | Lưu | Nộp | API-35 | Đạt < 500 ms |
|---|---:|---:|---:|---:|---:|---:|
| P0 lịch sử, 1 replica, 4 worker | 3542,32 | 499,73 | 546,10 | 684,73 | 240,44 | 1/4 |
| P1 auto lịch sử | 3810,72 | 274,05 | 356,67 | 405,66 | 137,49 | 3/4 |
| P1 auto cùng đợt | 4233,04 | 614,50 | 838,94 | 975,63 | 343,42 | 0/4 |
| P2 client | 3699,23 | 336,68 | 494,65 | 596,53 | 174,71 | 2/4 |
| P2 isolated | 3959,89 | 398,62 | 644,83 | 749,64 | 247,76 | 1/4 |

Ba dòng cuối chạy tuần tự, mỗi cấu hình smoke 1 × 1 đạt trước khi chạy
50 × 20. Mỗi lượt đầy tải 50 login, 1.000 mẫu mỗi bước sau, 0/4.050 lỗi
chức năng. Tổng 0/12.150 lỗi trong đợt mới. Cả ba lệnh full trả mã 1 vì p95.
API-35 chỉ đo. P2 isolated xác nhận 50/50 verify trả về từ peer và 1.000 attempt.

| Độ trễ event loop backend khi đăng nhập | p95 (ms) | Max (ms) |
|---|---:|---:|
| P2 client | 32,36 | 118,29 |
| P2 isolated | 20,51 | 154,14 |

Dùng monitorEventLoopDelay độ phân giải 1 ms từ request login đầu đến khi
backend hoàn thành response login thứ 50. Đây là mẫu theo thời gian, có thể
bao gồm các thao tác tiếp theo của học sinh đăng nhập sớm. Khi tách Argon2id
so với client, p95 event loop giảm 36,6% nhưng max tăng. p95 đăng nhập tăng
7,0% so với client và thấp hơn 6,5% so với P1 cùng đợt. Tách tiến trình chưa
giải quyết được giới hạn 500 ms. Mỗi cấu hình một lượt, P1 dao động lớn giữa
các đợt, chưa thể tách riêng chi phí IPC khỏi tranh chấp CPU và tải nền.

Kiểm tra ngoài tải trên P2 isolated với fixture sai mật khẩu và email không tồn
tại đều trả 401, không có data hay Set-Cookie, xác nhận 2 lượt verify qua peer.
Smoke tương thích P0 6 replica đạt. Các suite auth, grading-security và
result-security chạy trực tiếp đạt 22/22. Không chạy staging.

### Chạy lại P2

Chuẩn bị DB test trống như phần đầu, chạy từ backend. Thay isolated bằng
client để đo riêng việc tách phát tải hoặc bỏ T037_P2 để chạy P1 đối chứng.

```sh
export T037_REPLICAS=1 T037_WORKERS=auto T037_P2=isolated
T037_LOAD=smoke npx vitest run --config perf/vitest.config.ts &&
  T037_LOAD=stress npx vitest run --config perf/vitest.config.ts
unset T037_REPLICAS T037_WORKERS T037_P2
```

## TC-031 — kết hợp P0, P1 và P2 trên hai replica

**FAIL cả A và B.** Giữ baseline ứng dụng e83a524, môi trường local 8 lõi và DB
Docker riêng t037_test. Đề xuất chia 2 worker của P1 auto sang 2 tiến trình
Express để giảm tải từng event loop, tránh nhân số worker theo số replica như
P0. Proxy round-robin và client phát tải chạy riêng. Mỗi replica có trần 24
kết nối, tổng 48. Giữ Argon2id v19, m=65536 KiB, t=3, p=4, kiểm tra hash fixture.
Không thay auth, cấu hình triển khai hoặc ngưỡng. Không chạy staging.

- **A** có 1 worker libuv mỗi replica, gọi Argon2id trong tiến trình backend.
- **B** như A, chuyển Argon2id sang tiến trình con riêng của mỗi replica, mỗi
  tiến trình con có 1 worker. Tổng khả năng băm đồng thời vẫn là 2 tác vụ.
- Đối chứng P2 một replica chạy lại cùng đợt với 2 worker, trần 48 kết nối.
  Số liệu P0/P1 phía trên là lịch sử, khác thời điểm chạy.

### Thứ tự thực đo và p95 HTTP (ms)

| Lượt | Đăng nhập | Mở | Lưu | Nộp | API-35 | Đạt < 500 ms |
|---|---:|---:|---:|---:|---:|---:|
| A lần 1 | 4001,18 | 549,52 | 750,95 | 930,93 | 329,51 | 0/4 |
| B lần 1 | 7595,47 | 496,90 | 653,31 | 749,04 | 282,71 | 1/4 |
| P2 isolated | 3980,42 | 459,09 | 607,62 | 690,82 | 233,48 | 1/4 |
| P2 client | 4921,39 | 515,15 | 598,30 | 720,94 | 231,99 | 0/4 |
| B lần 2 | 5690,10 | 600,41 | 869,02 | 1038,85 | 283,04 | 0/4 |
| A lần 2 | 3836,62 | 450,88 | 606,58 | 671,18 | 219,47 | 1/4 |

Chạy tuần tự, không build/E2E song song. Mỗi lượt qua smoke 1 × 1 trước tải
50 × 20, gồm 50 login và 1.000 mẫu mỗi thao tác còn lại. Lỗi chức năng 0/4.050
mỗi lượt, tổng 0/24.300 (0%) ngoài smoke. Sáu lệnh full đều trả mã 1 vì p95.
API-35 chỉ đo. Mỗi replica A/B nhận 2.025 request, 25 login. Cả hai lượt B
đều xác nhận 25 verify qua IPC mỗi replica. Sau lượt cuối DB có 1.000 attempt,
không còn kết nối ứng dụng.

A đăng nhập nhanh hơn B trong cả hai thứ tự, nhưng vẫn mất ít nhất 3.836 ms.
So với P2 client cùng đợt, A giảm p95 login khoảng 19–22%, còn lưu đều chậm hơn.
B chậm hơn P2 isolated ở cả bốn thao tác chính trong cả hai lượt.
P0 một replica lịch sử đạt 3.542 ms login, P1 auto lịch sử 3.811 ms và 3/4
thao tác chính. Chưa có căn cứ thay mặc định. Số lượt ít, tải nền và nhiệt độ
máy không kiểm soát, không kết luận quan hệ nhân quả hay ngoại suy sang staging.

### Tái hiện

Từ backend sau khi chuẩn bị DB test dùng một lần. Chọn client cho A, isolated
cho B. Đặt T037_REPLICAS=1 cho các lượt P2 đối chứng. Chạy từng cấu hình riêng.

```sh
export T037_REPLICAS=2 T037_WORKERS=auto T037_P2=client
T037_LOAD=smoke npx vitest run --config perf/vitest.config.ts &&
  T037_LOAD=stress npx vitest run --config perf/vitest.config.ts
unset T037_REPLICAS T037_WORKERS T037_P2
```

## P3 — thay tham số Argon2id riêng cho Student fixture

**TC-004 PASS từng cấu hình. TC-031 FAIL cả ba.** SHA ứng dụng e83a524.
Chỉ thay hàm tạo Student trong bộ test khi Vitest chọn T037_P3 và trỏ đúng
DB local t037_test. Không đổi đường đăng ký, verify, DUMMY_HASH, cấu hình ứng dụng
hay dữ liệu người dùng. Mỗi lần tạo lại fixture với salt riêng, kiểm tra chuỗi
tham số trong DB và số salt phân biệt trước khi gửi tải. Hash giáo viên giữ
64 MiB, t=3, p=4 và đăng nhập thành công trong setup cùng các Student P3.

### Phương pháp và kết quả

Dùng P2 client, một Express replica với giới hạn 48 kết nối, client tách tiến
trình, proxy loopback, PostgreSQL 16 Docker riêng. Máy 8 lõi. Với p=1 dùng 6
worker libuv, dự trù 2 lõi cho phần còn lại, không ghim CPU. Đối chứng p=4
dùng 2 worker theo P1 auto. So sánh bao gồm cả thay đổi worker và tham số hash.
Không build hay E2E trong lúc tải. Thứ tự A, B, C, đối chứng, lặp C.

| Lượt | MiB / t / p | Worker | TC-004 | Login | Mở | Lưu | Nộp | API-35 | Đạt |
|---|---|---:|---|---:|---:|---:|---:|---:|---:|
| P3-A | 64 / 3 / 1 | 6 | 3/3 | 2307,03 | 305,41 | 445,58 | 548,03 | 195,78 | 2/4 |
| P3-B | 32 / 3 / 1 | 6 | 3/3 | 1261,40 | 204,27 | 292,70 | 373,19 | 133,49 | 3/4 |
| P3-C lần 1 | 19 / 2 / 1 | 6 | 3/3 | 654,87 | 208,93 | 308,66 | 407,94 | 130,09 | 3/4 |
| P2 client đối chứng | 64 / 3 / 4 | 2 | 3/3 | 5494,56 | 415,88 | 541,99 | 564,81 | 179,14 | 1/4 |
| P3-C lần 2 | 19 / 2 / 1 | 6 | 3/3 | 1138,22 | 209,91 | 309,61 | 379,09 | 125,39 | 3/4 |

Các cột độ trễ là p95 HTTP (ms), ngưỡng < 500 ms cho bốn thao tác chính.
API-35 chỉ đo. Mỗi lượt smoke đạt 1 × 1 trước full 50 × 20, 50 mẫu login
và 1.000 mẫu mỗi thao tác sau. Lỗi chức năng 0/4.050 từng lượt, cộng 0/20.250
ngoài smoke. Cả năm lượt full trả mã 1. Không gộp p95 của hai lần C.

P3-A/B/C đều có login nhanh hơn các lượt lịch sử P0 1 replica (3542,32 ms),
P1 auto (3810,72 ms), P2 isolated (3959,89 ms) và hai cấu hình 2 replica
(3836,62–7595,47 ms). P3-B và C bằng P1 auto lịch sử về số thao tác đạt.
Cả hai lượt C trượt login, chênh nhau 483,35 ms. Không suy ra SLA ổn định
từ một máy và số lượt ít. Không đề xuất áp dụng P3 vào ứng dụng.

### Phạm vi bảo mật

Hai ca TC-004 trong auth.test.ts tiếp tục kiểm tra đăng ký thật với hash mặc định,
thời hạn phiên 24 giờ và token lưu dạng băm. Ca grading-security dùng Student
P3, kiểm tra hash, salt khác nhau, token băm, TTL, log, phản hồi đăng nhập sai
không cấp cookie, quyền xem kết quả khi phiên còn hạn và hết hạn. Chạy lọc
TC-004 nên 15 ca khác trong hai file nằm ngoài bộ lọc.

Đạt TC-004 không chứng minh sức chống dò ngoại tuyến tương đương. B và C giảm
chi phí bộ nhớ, C còn giảm số vòng. Hash hiện hữu giữ tham số cũ. Việc dùng
nhiều cấu hình đồng thời với DUMMY_HASH mặc định có thể tạo khác biệt thời gian
giữa tài khoản có thật và không tồn tại, chưa đánh giá trong TC-004. Không
dùng dữ liệu này để xác nhận an toàn triển khai hay nghiệm thu staging.

### Chạy lại P3

Từ backend, chuẩn bị DB test riêng như đầu báo cáo. Chọn A, B hoặc C. Bỏ
T037_P3 để chạy lại đối chứng. Mỗi lượt chạy riêng, không chạy song song.

```sh
export T037_REPLICAS=1 T037_WORKERS=auto T037_P2=client T037_P3=A
npx vitest run src/modules/auth/__tests__/auth.test.ts src/modules/grading/__tests__/grading-security.integration.test.ts -t TC-004 &&
  T037_LOAD=smoke npx vitest run --config perf/vitest.config.ts &&
  T037_LOAD=stress npx vitest run --config perf/vitest.config.ts
unset T037_REPLICAS T037_WORKERS T037_P2 T037_P3
```

## P3-C — độ ổn định với 4, 6 và 8 worker

**TC-031 FAIL 9/9 lượt vì đăng nhập.** 6 worker ổn định nhất ở ba thao tác
sau đăng nhập. 8 worker có p95 đăng nhập thấp và ít dao động nhất trong đợt này.

Giữ nguyên Argon2id v19, m=19456 KiB (19 MiB), t=2, p=1 trên Student fixture,
kiểm tra tham số cả 50 hash và salt phân biệt trước mỗi lượt. Không đổi thiết
lập ứng dụng. Cùng SHA e83a524, máy 8 lõi, PostgreSQL 16.16 Docker riêng,
DB t037_test, một backend, proxy loopback, client riêng, pool Prisma tối đa
48 kết nối. Chỉ thay UV_THREADPOOL_SIZE của backend test, gồm cả tác vụ
libuv khác. Mỗi cấu hình xuất hiện một lần ở mỗi vị trí trong ba vòng.
Không chạy song song build/E2E. Chín smoke 1 × 1 đều đạt trước chín lượt full.

### Số liệu từng lượt

Mỗi hàng là p95 HTTP (ms) theo thứ hạng ceil(0,95 × n) trên 50 lượt đăng nhập
và 1.000 mẫu mỗi bước sau, đúng 50 học sinh × 20 bài. Mỗi lượt 0/4.050 lỗi
chức năng, tổng 0/36.450 ngoài smoke. Cả chín lệnh full trả mã 1 do ngưỡng.
API-35 không có ngưỡng riêng. Đạt tính trên bốn thao tác chính với p95 < 500 ms.

| Lượt | Worker | Login | Mở | Lưu | Nộp | API-35 | Đạt |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | 4 | 807,35 | 230,10 | 319,49 | 418,66 | 140,60 | 3 /4 |
| 2 | 6 | 756,31 | 211,57 | 305,45 | 406,66 | 147,59 | 3 /4 |
| 3 | 8 | 648,97 | 233,45 | 313,87 | 401,57 | 145,71 | 3 /4 |
| 4 | 6 | 879,02 | 220,93 | 332,80 | 409,99 | 144,04 | 3 /4 |
| 5 | 8 | 745,31 | 316,85 | 464,12 | 560,77 | 186,86 | 2 /4 |
| 6 | 4 | 734,96 | 334,04 | 474,63 | 594,84 | 176,78 | 2 /4 |
| 7 | 8 | 678,79 | 234,28 | 340,13 | 445,15 | 142,21 | 3 /4 |
| 8 | 4 | 926,57 | 337,38 | 458,44 | 637,07 | 195,87 | 2 /4 |
| 9 | 6 | 771,02 | 217,04 | 309,41 | 398,23 | 134,15 | 3 /4 |

### So sánh giữa ba lần chạy

Mỗi ô là trung vị của ba p95, kèm khoảng nhỏ nhất–lớn nhất (ms).
Không gộp dữ liệu từ các lượt P3-C cũ hoặc tính p95 trên các trung vị.

| Worker | Login | Mở | Lưu | Nộp | API-35 |
|---|---|---|---|---|---|
| 4 | 807,35 (734,96–926,57) | 334,04 (230,10–337,38) | 458,44 (319,49–474,63) | 594,84 (418,66–637,07) | 176,78 (140,60–195,87) |
| 6 | 771,02 (756,31–879,02) | 217,04 (211,57–220,93) | 309,41 (305,45–332,80) | 406,66 (398,23–409,99) | 144,04 (134,15–147,59) |
| 8 | 678,79 (648,97–745,31) | 234,28 (233,45–316,85) | 340,13 (313,87–464,12) | 445,15 (401,57–560,77) | 145,71 (142,21–186,86) |

- 8 worker giảm trung vị p95 login khoảng 12% so với 6 worker, biên độ
  96,34 ms so với 122,71 ms. Lượt nhanh nhất vẫn vượt ngưỡng 148,97 ms.
- 6 worker là cấu hình duy nhất đạt cả mở, lưu và nộp ở cả 3 lần. Nộp có
  biên độ chỉ 11,76 ms so với 159,19 ms (8) và 218,42 ms (4). 8 worker đạt
  nộp 2/3 lần, 4 worker đạt 1/3 lần. Mở và lưu đạt trong mọi lượt.
- Giữ 6 worker làm mốc so sánh cho luồng đầy đủ trên máy này. Ba lượt mỗi
  cấu hình chỉ mô tả độ dao động quan sát được, không chứng minh SLA.
  Không áp dụng P3-C vào ứng dụng. Không chạy staging trong đợt này.

### Tái hiện từ backend với DB test dùng một lần

Chỉ chấp nhận số worker tường minh cho P3-C một replica. Không bỏ qua lỗi
smoke. Ghi mã thoát full từng lần để tiếp tục so sánh khi p95 trượt.

```sh
export T037_REPLICAS=1 T037_P2=client T037_P3=C
for w in 4 6 8 6 8 4 8 4 6; do
  export T037_WORKERS=$w
  T037_LOAD=smoke npx vitest run --config perf/vitest.config.ts || break
  rc=0
  T037_LOAD=stress npx vitest run --config perf/vitest.config.ts || rc=$?
  echo "workers=$w exit=$rc"
done
unset T037_REPLICAS T037_P2 T037_P3 T037_WORKERS
```

## P4 — 6 worker backend và 8 worker Argon2id, pool DB mở sẵn

**TC-031 đạt 1/12 lượt local.** Chỉ lượt D trực tiếp thứ hai đạt đủ 4/4,
p95 login 493,85 ms. Chưa có cấu hình nào đạt ổn định. Không thay đổi
ứng dụng hoặc cấu hình triển khai. Staging chưa chạy.

### Thiết kế

Cùng SHA e83a524, 8 lõi, 1 replica Express, PostgreSQL 16.16 Docker t037_test,
client riêng. Đặt UV_THREADPOOL_SIZE=6 cho backend và 8 cho tiến trình Argon2id
qua IPC. Hai tiến trình vẫn dùng chung CPU. Tất cả 50 lượt xác minh thật đều
được tính thời gian trong request, không cache hay giãn login. Trước mỗi lượt
dùng 48 truy vấn đồng thời SELECT pg_backend_pid() FROM pg_sleep(0.5) trên DB
test, yêu cầu 48 PID phân biệt, chờ hoàn tất trước khi phục vụ HTTP. Không có
đăng nhập khởi động trên backend đo. P4 thay cả pool DB và cách chạy worker,
không thể quy cải thiện riêng cho một yếu tố.

So sánh các cấu hình [Argon2id của OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#argon2id)
với p=1. C dùng 19 MiB và 2 vòng, D dùng 12 MiB và 3 vòng, E dùng 7 MiB và
5 vòng. Đây là các lựa chọn đánh đổi RAM và CPU. Chỉ thay Student fixture,
không suy ra bảo vệ tương đương cấu hình ứng dụng 64 MiB, t=3, p=4.
Giữ DUMMY_HASH và hash tài khoản giáo viên mặc định. TC-004 không đánh giá
khả năng dò mật khẩu ngoại tuyến hay chênh lệch thời gian giữa các loại hash.

### Kết quả p95 HTTP (ms)

Thứ tự qua proxy C1 D1 E1 D2 E2 C2 E3 C3 D3. Sau đó thử D trực tiếp 3 lượt
tới cổng loopback của cùng loại backend, bỏ qua proxy test duy nhất, giữ nguyên
cách tính từ trước fetch đến sau kiểm tra JSON. Chạy tuần tự, không build/E2E
song song. Mỗi lượt qua TC-004 (3/3) và smoke 1 × 1 rồi full 50 × 20.
Mỗi lượt có 50 login, 1.000 mẫu mỗi thao tác khác, 0/4.050 lỗi chức năng.
Tổng 0/48.600 lỗi ngoài smoke. Ngưỡng < 500 ms, tính trên số chưa làm tròn.
API-35 chỉ đo. Mỗi trung vị tính trên ba p95 riêng cùng cấu hình.

| Lượt | Login | Mở | Lưu | Nộp | API-35 | Đạt |
|---|---:|---:|---:|---:|---:|---:|
| C 1 | 536,04 | 199,41 | 284,06 | 370,89 | 131,35 | 3/4 |
| C 2 | 552,33 | 345,26 | 437,59 | 559,05 | 188,65 | 2/4 |
| C 3 | 687,17 | 306,97 | 454,27 | 542,25 | 177,14 | 2/4 |
| **Trung vị** | 552,33 | 306,97 | 437,59 | 542,25 | 177,14 | — |
| D 1 | 500,35 | 185,21 | 260,02 | 337,13 | 114,78 | 3/4 |
| D 2 | 500,27 | 191,67 | 286,81 | 337,17 | 117,77 | 3/4 |
| D 3 | 517,53 | 217,50 | 319,50 | 400,32 | 142,45 | 3/4 |
| **Trung vị** | 500,35 | 191,67 | 286,81 | 337,17 | 117,77 | — |
| E 1 | 513,39 | 206,39 | 318,88 | 394,35 | 128,18 | 3/4 |
| E 2 | 502,85 | 180,06 | 254,22 | 320,05 | 109,57 | 3/4 |
| E 3 | 580,05 | 245,21 | 339,30 | 420,66 | 141,23 | 3/4 |
| **Trung vị** | 513,39 | 206,39 | 318,88 | 394,35 | 128,18 | — |
| D trực tiếp 1 | 721,74 | 216,94 | 319,59 | 418,11 | 149,03 | 3/4 |
| D trực tiếp 2 | 493,85 | 232,88 | 373,50 | 434,96 | 147,95 | 4/4 |
| D trực tiếp 3 | 562,32 | 226,35 | 350,94 | 417,13 | 145,04 | 3/4 |
| **Trung vị** | 562,32 | 226,35 | 350,94 | 418,11 | 147,95 | — |

### Diễn giải và cách tái hiện

Trung vị login của D qua proxy giảm khoảng 35% so với P3-C 6 worker (771,02)
và 26% so với P3-C 8 worker (678,79). D dao động 500,27–517,53 ms qua proxy
và 493,85–721,74 ms trực tiếp. Bỏ proxy có một lần đạt nhưng trung vị cao hơn.
Mở, lưu, nộp đạt cả 6 lượt D. D qua proxy là mốc thử tiếp phù hợp nhất về
độ ổn định. Chưa đủ bằng chứng để thay tham số bảo mật của ứng dụng.

Từ backend trên DB test riêng đã migrate như đầu báo cáo, chạy từng lượt.
Đổi T037_P3 thành C, D hoặc E. Chỉ đặt T037_DIRECT=1 cho nhóm D trực tiếp.

```sh
export T037_REPLICAS=1 T037_P2=hybrid T037_WORKERS=6 T037_P3=D
unset T037_DIRECT
npx vitest run src/modules/auth/__tests__/auth.test.ts src/modules/grading/__tests__/grading-security.integration.test.ts -t TC-004 &&
  T037_LOAD=smoke npx vitest run --config perf/vitest.config.ts &&
  T037_LOAD=stress npx vitest run --config perf/vitest.config.ts
unset T037_REPLICAS T037_P2 T037_WORKERS T037_P3 T037_DIRECT
```

Sau benchmark, hai ca sai mật khẩu và email không tồn tại trên D trực tiếp
đều đi qua IPC, trả 401, không cấp cookie và không có data. Build backend
và bộ hồi quy mặc định đạt khi tắt P4.

## P4-D — khởi tạo HTTP và chuẩn bị truy vấn trên local

**TC-031 PASS 5/5 lượt liên tiếp trong cấu hình trực tiếp đã chuẩn bị.**
Trung vị p95 đăng nhập 424,03 ms, chậm nhất 462,86 ms, còn 37,14 ms so với
ngưỡng 500 ms. Không đổi cấu hình ứng dụng. Đây là thử nghiệm với hash
Student riêng, không chứng nhận hiệu năng cấu hình triển khai.

### Thiết kế

- Giữ e83a524, PostgreSQL 16.16 Docker cục bộ, t037_test, synchronous_commit
  bật, máy 8 lõi. Một backend 6 worker, tiến trình Argon2id 8 worker và
  client riêng. Giữ P4-D 12 MiB, t=3, p=1, salt riêng. Mở sẵn 48 kết nối
  như P4-D trước. Không thay câu truy vấn ứng dụng, không cache kết quả,
  không bỏ xác minh, kiểm tra membership hoặc ghi phiên.
- base dùng proxy và chỉ mở pool như trước. warm thêm 48 transaction
  chỉ đọc để Prisma chạy trước ba dạng truy vấn User, Organization và
  OrgMember với ID ngẫu nhiên không tồn tại. Client gọi /health một lần
  để khởi tạo fetch và đường HTTP. direct dùng cùng bước chuẩn bị và gửi
  thẳng tới cổng loopback của Express. Proxy test không phục vụ request direct.
- Đo riêng chi phí bổ sung trước lượt direct, 37,36–63,35 ms cho DB và
  47,83–48,33 ms cho HTTP. Không tính bước chuẩn bị, tạo fixture và smoke
  vào p95. Không đăng nhập trước trên backend đo. Tất cả 50 đăng nhập bắt đầu
  cùng đợt, thời gian tính từ trước fetch tới khi đọc và kiểm tra JSON.
- Mỗi lượt chạy riêng, không build/E2E cùng lúc. 10/10 smoke 1 × 1 đạt.
  Mỗi lượt full có 50 login và 1.000 mẫu mỗi thao tác còn lại, 0/4.050
  lỗi chức năng. Nhóm direct 0/20.250, toàn đợt 0/40.500, không tính /health
  hay smoke. Kiểm tra đủ 50 verify qua IPC mỗi lượt. Lượt cuối có 1.000 attempt.

### p95 HTTP (ms) theo thứ tự thực đo

| Lượt | Login | Mở | Lưu | Nộp | API-35 | TC-031 |
|---|---:|---:|---:|---:|---:|---|
| base1 | 565,26 | 230,30 | 319,49 | 419,87 | 134,03 | FAIL |
| warm1 | 779,92 | 308,96 | 431,35 | 498,54 | 160,48 | FAIL |
| warm2 | 452,59 | 163,07 | 237,73 | 297,53 | 101,37 | PASS |
| base2 | 460,12 | 164,03 | 236,94 | 297,29 | 103,69 | PASS |
| warm3 | 446,50 | 215,04 | 381,76 | 424,45 | 131,89 | PASS |
| direct1 | 462,86 | 189,67 | 282,96 | 353,97 | 120,72 | PASS |
| direct2 | 425,21 | 202,47 | 317,01 | 343,35 | 114,96 | PASS |
| direct3 | 421,94 | 150,94 | 232,10 | 294,53 | 94,95 | PASS |
| direct4 | 412,72 | 157,29 | 223,92 | 269,14 | 92,27 | PASS |
| direct5 | 424,03 | 149,90 | 217,63 | 271,50 | 91,40 | PASS |

Bốn thao tác chính phải đồng thời đạt p95 < 500 ms. API-35 chỉ đo.
Hai lần FAIL do login. Tỷ lệ đạt base 1/2, warm 2/3, direct 5/5.
Trung vị p95 login lần lượt là 512,69 / 452,59 / 424,03 ms. Nhóm direct
P4-D trước đây đạt 1/3, trung vị 562,32 ms. Trung vị mới thấp hơn 24,6%.
Các nhóm chạy ở thời điểm khác nhau, không khẳng định quan hệ nhân quả.

### Phân tích request và bảo mật

Đo thời gian trên Express tới sự kiện finish, tách bước trước verify, chờ
và xử lý verify qua IPC, phần sau verify. Mỗi lượt lấy cùng request đứng
thứ 48 theo thời gian server. Trung vị ba pha của 5 lượt direct tương ứng
13,34 / 315,51 / 52,03 ms. Đây là thống kê riêng từng pha, không cộng để
suy ra p95 phía client. Hai pha ngoài verify gồm cả xử lý JS và truy vấn DB.
Ở lượt warm1, riêng verify của request này mất 588,70 ms. Chuẩn bị kết nối
không bảo đảm vượt qua mọi đợt tranh chấp CPU.

28/28 ca auth, grading-security, result-security và writing-publication đạt
trên fixture D, bao gồm TC-004, TC-026 và TC-029. Kiểm tra bổ sung trên
backend hybrid trực tiếp với mật khẩu sai và email không tồn tại đều trả
401, không có data hay Set-Cookie, xác nhận cả hai qua IPC.

### Tái hiện 5 lượt direct từ backend

Dùng DB test riêng một lần như phần đầu. Bỏ T037_DIRECT để chạy warm qua
proxy, bỏ cả T037_READY và T037_DIRECT để chạy base. Đặt lại fixture mỗi lượt.

```sh
export T037_REPLICAS=1 T037_P2=hybrid T037_WORKERS=6 T037_P3=D
export T037_READY=1 T037_DIRECT=1
for i in 1 2 3 4 5; do
  T037_LOAD=smoke npx vitest run --config perf/vitest.config.ts || break
  rc=0
  T037_LOAD=stress npx vitest run --config perf/vitest.config.ts || rc=$?
  echo "run=$i exit=$rc"
done
unset T037_REPLICAS T037_P2 T037_WORKERS T037_P3 T037_READY T037_DIRECT
```

### Điều kiện còn thiếu

P4-D dùng tham số và tiến trình riêng của bộ test. Hash mặc định vẫn là
64 MiB, t=3, p=4. Chưa chứng minh đạt trên hash mặc định hoặc tài khoản cũ.
Chưa thực hiện CI cho thay đổi T-037 và chưa xác nhận môi trường staging được
phép chạy tải. Không đánh dấu Done hoặc cập nhật tracker.
