# Feature Specifications (`specs/`)

Thư mục này chứa các đặc tả triển khai theo từng Feature theo quy trình **GitHub Spec Kit** (`/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`), được trích xuất và đồng bộ trực tiếp từ nguồn sự thật tại [`docs/`](../docs/README.md).

## Sprint 1 Specifications

| Folder | Feature | Sprint Tasks | Owner |
| --- | --- | --- | --- |
| [`001-auth/`](001-auth/spec.md) | Authentication, Session 24h & Server-Side RBAC (`F01`) | `T-014`, `T-015`, `T-024` | Quang, Vũ |
| [`002-classroom/`](002-classroom/spec.md) | Class Management, 6-Char Join Code & Sessions (`F02`) | `T-016`, `T-017`, `T-024` | Vũ, Quân |
| [`003-exam-authoring/`](003-exam-authoring/spec.md) | Reading & Writing Task 2 Exam Authoring (`F03`) | `T-018`, `T-019`, `T-024` | Quang, Quân |
| [`004-assignment/`](004-assignment/spec.md) | Assignments, Deadlines & 5 Statuses (`F04`) | `T-020`, `T-021`, `T-024` | Quang, Quân |
| [`005-exam-room-ui/`](005-exam-room-ui/spec.md) | Exam Room UI (Mock Data) & Autosave Spike (`F05` — Sprint 1) | `T-013`, `T-022`, `T-023` | Khánh, Quân, Vũ |

## Sprint 2 Specifications

| Folder | Feature | Sprint Tasks | Owner |
| --- | --- | --- | --- |
| [009-student-home-demo-e2e](009-student-home-demo-e2e/spec.md) | Trang chủ học sinh, staging, dữ liệu demo và E2E | T-032, T-036, T-038, T-043. SHOULD gồm T-041 và T-042 | Quân (cụm D, T-026) |
| [`006-attempt-engine/`](006-attempt-engine/spec.md) | Attempt Engine, Server Timer & Answer Sync (`F05` — Sprint 2, Stream A) | `T-027`, `T-029` *(SHOULD: `T-039`)* | Quang |
| [`008-grading-results/`](008-grading-results/spec.md) | Grading & Results (`F06`, Cluster C) — Draft for PO review | `T-030`, `T-031`, `T-033`, `T-034`, `T-037`, `T-040` (SHOULD) | Khánh (đề xuất T-026; baseline xem `sprint-plan.md`) |

> Phòng thi thật (T-028) nằm ở [`007-exam-room-live/`](007-exam-room-live/spec.md); số `008` giữ nguyên để không phá nhánh `feat/008-grading-results`.

## Sprint 3 (mới) Specifications

Phạm vi đã duyệt theo CR-10 ngày 27/12/2026, mã sprint `S3M`, lịch nằm trong `docs/planning/sprint-plan.md`. Mọi task do Vũ phụ trách. Các thư mục dưới đây **chưa được tạo**: khi chuẩn bị làm feature nào thì chạy `/speckit-specify` → `/speckit-plan` → `/speckit-tasks` cho feature đó, và PO duyệt `spec.md` trước khi code (xem `docs/planning/development-process.md`, Bước 1).

| Folder dự kiến | Feature | Sprint Tasks | Ưu tiên |
| --- | --- | --- | --- |
| `010-skill-media-foundation/` | Tách kỹ năng, lưu file riêng tư, sửa hiển thị đáp án | `T-057`, `T-058`, `T-059` | MUST |
| `011-listening/` | Soạn, giao, làm, chấm, xem lại Listening | `T-061` đến `T-065` | MUST |
| `012-speaking/` | Soạn, giao, thu âm, chấm, công bố Speaking | `T-060`, `T-066` đến `T-072` | MUST |
| `013-writing-two-tasks/` | Writing Task 1 có hình và đề hai task | `T-074`, `T-075` | MUST |
| `014-question-types-review/` | Dạng câu mới, bảng band, xem lại có giải thích | `T-052`, `T-076` đến `T-080` | SHOULD |

Ngoài danh sách trên, CR-12 (31/12/2026) thêm một feature đã có đặc tả:

| Folder | Feature | Sprint Tasks | Owner |
| --- | --- | --- | --- |
| [`015-landing-login/`](015-landing-login/spec.md) | Trang giới thiệu và đăng nhập (`F01`) | `T-082` (SHOULD) | Vũ |

## Quy ước làm việc

- Mỗi feature có 3 file cốt lõi: `spec.md`, `plan.md`, `tasks.md`.
- Khi bắt đầu code bất kỳ task `T-xxx` nào, chỉ định AI đọc đúng thư mục `specs/<NNN-feature>/` tương ứng hoặc chạy `/speckit-implement`.
- Mã AC trong `spec.md` lấy từ [`docs/requirements/user-stories.md`](../docs/requirements/user-stories.md), dạng `AC<n>-<US>` (ví dụ `AC2-US-CLS-01`). Spec chỉ bổ sung chi tiết kỹ thuật cho tiêu chí đó. Cần tiêu chí mới thì thêm vào `user-stories.md` trước.
- Tiêu đề User Story trong spec ghi kèm mã US thật: `### User Story 1 (US-CLS-01, US-CLS-02) - ...`. Số 1, 2, 3 chỉ là thứ tự trong spec, dùng để `plan.md` và `tasks.md` tham chiếu.
- `plan.md`, `tasks.md`, `research.md` viết trước 31/12/2026 còn mã cũ `AC-<spec>-<số>`; tra [`ac-code-mapping.md`](../docs/planning/ac-code-mapping.md).
