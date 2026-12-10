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

> Chưa có thư mục `007`; số `008` giữ nguyên để không phá nhánh `feat/008-grading-results`.

## Quy ước làm việc

- Mỗi feature có 3 file cốt lõi: `spec.md`, `plan.md`, `tasks.md`.
- Khi bắt đầu code bất kỳ task `T-xxx` nào, chỉ định AI đọc đúng thư mục `specs/<NNN-feature>/` tương ứng hoặc chạy `/speckit-implement`.
