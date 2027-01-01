# Documentation Index (Spec-Driven Development)

Thư mục `docs/` là **Single Source of Truth** cho toàn bộ nền tảng luyện thi IELTS (MVP), được đồng bộ và chuyển sang Markdown từ tài liệu Google Docs & Google Sheets chính thức của nhóm.

## Tech Stack đã chốt

- **Backend:** Node.js + Express + TypeScript (deploy trên **Railway**)
- **Frontend:** Vite + React + TypeScript (deploy trên **Vercel**)
- **Database:** Supabase + PostgreSQL + Prisma ORM
- **Testing:** Vitest (unit/integration) + Playwright (E2E)
- **DevOps:** Docker + Docker Compose + GitHub Actions

## 1. Product & Discovery (`docs/product/`)

| Tài liệu | Nội dung chính |
|---|---|
| [product-description.md](product/product-description.md) | Mô tả sản phẩm, phạm vi MVP (P0), vấn đề giải quyết và giá trị cốt lõi |
| [stakeholder-analysis.md](product/stakeholder-analysis.md) | Phân tích các bên liên quan (Teacher, Student, AI service, nhóm phát triển) |
| [feasibility-report.md](product/feasibility-report.md) | Đánh giá tính khả thi kỹ thuật, chi phí, tiến độ và rủi ro |

## 2. Requirements & Specifications (`docs/requirements/`)

| Tài liệu | Nội dung chính |
|---|---|
| [srs.md](requirements/srs.md) | Đặc tả yêu cầu hệ thống (SRS), mô hình khái niệm và vòng đời Attempt |
| [functional-requirements.md](requirements/functional-requirements.md) | Danh sách Functional Requirements theo module (`FR-AUTH`, `FR-CLS`, `FR-EXM`, `FR-ASG`, `FR-TAKE`, `FR-GRD`, `FR-DSH`, `FR-NTF`) |
| [non-functional-requirements.md](requirements/non-functional-requirements.md) | Yêu cầu phi chức năng (`NFR-REL`, `NFR-TIME`, `NFR-SEC`, `NFR-PERF`, `NFR-USA`, `NFR-MNT`) |
| [business-rules.md](requirements/business-rules.md) | Quy tắc nghiệp vụ (`BR-*`), phân quyền, ân hạn 30s, làm tròn band IELTS |
| [use-case-specification.md](requirements/use-case-specification.md) | Đặc tả chi tiết 8 Use Cases (`UC-01` đến `UC-08`) và kịch bản nghiệm thu |
| [user-stories.md](requirements/user-stories.md) | User Stories chi tiết theo vai trò và tiêu chí chấp nhận |

## 3. Architecture & Design (`docs/architecture/`)

| Tài liệu | Nội dung chính |
|---|---|
| [overall-design.md](architecture/overall-design.md) | Kiến trúc tổng thể, component responsibilities, cơ chế recovery và Sequence Diagrams |
| [API contract v1.1](<architecture/Overall Design/API contract/03-api-contract-v1.1.md>) | Hợp đồng của bản đang chạy (v1.1.1, 44 endpoint), kèm [OpenAPI YAML](<architecture/Overall Design/API contract/03-api-contract-v1.1.openapi.yaml>) |
| [API contract v1.2](<architecture/Overall Design/API contract/03-api-contract-v1.2.md>) | Hợp đồng đích của Sprint 3 (mới) (52 endpoint), kèm [OpenAPI YAML](<architecture/Overall Design/API contract/03-api-contract-v1.2.openapi.yaml>) |
| [System Architecture v1.3](<architecture/Overall Design/system architecture/01-system-architecture-v1.3.md>) | Kiến trúc chi tiết: component, ADR, luồng, bảo mật, triển khai, rủi ro |
| [database-design.md](architecture/database-design.md) | Thiết kế CSDL PostgreSQL (ERD v1: 24 bảng, 6 domain, multi-tenant & quyền sở hữu; bổ sung bảng `idempotency_keys` ngày 01/12/2026; mục 12 là phần mở rộng của Sprint 3 (mới), tổng 26 bảng) |
| [design/README.md](design/README.md) | Thiết kế giao diện đã chốt (T-013): wireframe 17 màn ứng dụng (Phương án B · Inset · Vivid · Xanh biển) và phòng thi Reading/Writing (Phương án B · Luyện tập (Ấm)); trang giới thiệu, đăng nhập và đăng ký theo Design 2 (CR-12) |
| [class-diagram.md](architecture/class-diagram.md) | Sơ đồ lớp (Class Diagram) cho các module nghiệp vụ |

## 4. Planning, Traceability & QA (`docs/planning/`)

| Tài liệu | Nội dung chính |
|---|---|
| [sprint-plan.md](planning/sprint-plan.md) | Phân công nhân sự, Sprint Goals, DoD và danh sách Task (`T-001`..`T-083`) |
| [traceability-matrix.md](planning/traceability-matrix.md) | Ma trận truy vết `FR/NFR ↔ Use Case ↔ Task ↔ Test Case` và hai bảng `UC → BR`, `BR → UC` |
| [testing-and-quality.md](planning/testing-and-quality.md) | Kế hoạch kiểm thử và danh sách Test Cases (212 TC, mã `TC-001`..`TC-273`) |
| [testing-guide.md](planning/testing-guide.md) | Hướng dẫn viết, chạy và truy vết test (Vitest, Playwright, CI) |
| [traceability.json](planning/traceability.json) | Registry ánh xạ 212 TC với AC và code test thật |
| [ac-tc-table.md](planning/ac-tc-table.md) | Bảng tra `US → AC → TC → file test`, sinh tự động |
| [ac-code-mapping.md](planning/ac-code-mapping.md) | Bảng tra mã AC cũ (`AC-002-01`) sang mã mới (`AC1-US-CLS-01`), theo CR-13 |
| [change-decision-log.md](planning/change-decision-log.md) | Nhật ký thay đổi phạm vi và các quyết định kỹ thuật (`CR-*`) |
| [development-process.md](planning/development-process.md) | Quy trình phát triển 5 bước (Spec Kit → Code → Test → CI/PR → Nghiệm thu) |
| [how-to-use-planning.md](planning/how-to-use-planning.md) | Hướng dẫn đọc và cập nhật bộ tài liệu lập kế hoạch |

## 5. Assets (`docs/assets/`)

Chứa các sơ đồ hình ảnh (`.png`) được trích xuất trực tiếp từ tài liệu thiết kế gốc và nhúng tương đối vào các file Markdown tương ứng.
