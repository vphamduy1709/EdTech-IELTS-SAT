# Implementation Plan: Trang giới thiệu và đăng nhập

**Branch**: `feat/landing-login` | **Date**: 2026-12-31 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/015-landing-login/spec.md`

## Summary

Thay trang chủ công khai và hai trang đăng nhập, đăng ký bằng một trang giới thiệu dùng chung cho `/`, `/login` và `/register`. Hai địa chỉ sau mở form trong hộp thoại trên cùng trang. Chỉ sửa frontend; form giữ nguyên logic gọi API, kiểm tra dữ liệu và điều hướng.

Đã có một bản code nháp làm trước đặc tả này, chưa merge. Khi làm T-082, rà bản nháp theo `tasks.md`; task nào chưa đúng spec thì sửa, không giữ bản nháp vì nó đã có sẵn.

## Technical Context

**Language/Version**: TypeScript 5.8, React 19

**Primary Dependencies**: Vite 6, `react-router-dom` 7, `react-hook-form`, `zod`, `lucide-react`, `@fontsource/be-vietnam-pro`. Tất cả đã có trong `frontend/package.json`, không thêm gói mới.

**Storage**: N/A

**Testing**: Vitest + Testing Library, Playwright, `scripts/check-traceability.mjs`

**Target Platform**: Chrome, Edge, Firefox bản mới nhất; bề ngang từ 375 px. Phòng thi vẫn chỉ hỗ trợ từ 1280 × 720.

**Project Type**: Web application, chỉ phần `frontend/`

**Performance Goals**: Ảnh dưới màn hình đầu tải khi cần. Trang giới thiệu tách thành gói JavaScript riêng để người đã đăng nhập không phải tải (xem [research.md](research.md), R5).

**Constraints**: Không đổi API contract v1.1.1, database, backend. CSS thuần với token ở `frontend/src/styles/tokens.css`; CSS của trang giới thiệu không ảnh hưởng tới màn trong app.

**Scale/Scope**: 1 trang, 2 form, 11 tiêu chí nghiệm thu

## Constitution Check

| Principle | Pre-design | Post-design |
| --- | --- | --- |
| I. Spec-driven | Đạt: `FR-AUTH-04`, `UC-01`, `US-AUTH-04`, `CR-12` có trong `docs/` | Đạt: không thêm schema hoặc endpoint |
| II. Feature boundaries | Đạt: `features/landing` và `features/auth` tách riêng | Đạt: `landing` chỉ dùng `auth` qua hộp thoại, link và trạng thái đăng nhập |
| III. Server authority | Đạt: không đổi xác thực, phiên, phân quyền | Đạt: trang giới thiệu chỉ có dữ liệu mẫu |
| IV. Offline resilience | Đạt: giữ đường về phòng thi khi đăng nhập lại | Đạt: `AC-015-06`, `AC-015-07` có test |
| V. Testing & traceability | Đạt: `TC-067..069`, `AC-015-01..11` đã khai | Đạt khi PR code gỡ hết `acStatus` của 015 |
| Governance | Đạt: hai PR riêng, tài liệu trước | Đạt: đủ 2 tầng History |

## Project Structure

### Documentation (this feature)

```text
specs/015-landing-login/
├── spec.md
├── plan.md
├── research.md
├── quickstart.md
├── tasks.md
└── checklists/requirements.md
```

Không có `data-model.md` vì không có dữ liệu mới. Không có `contracts/` vì không đổi API; địa chỉ và tham số của trang ghi ở bảng dưới.

### Source Code (repository root)

```text
frontend/
├── index.html                          # tiêu đề tab, mô tả trang
└── src/
    ├── App.tsx                         # ba địa chỉ dùng chung một trang
    ├── components/
    │   ├── AppLayout.tsx               # tên sản phẩm trong menu
    │   └── FormField.tsx               # nhận className
    ├── features/auth/
    │   ├── AuthDialog.tsx              # mới
    │   ├── PasswordInput.tsx           # mới, nút Hiện/Ẩn
    │   ├── authLink.ts                 # mới, giữ tham số giữa các link
    │   ├── auth.css                    # mới
    │   ├── LoginPage.tsx, RegisterPage.tsx
    │   └── __tests__/auth.test.tsx
    ├── features/landing/               # mới
    │   ├── LandingPage.tsx, FeatureTabs.tsx, StepsArc.tsx
    │   ├── ExamRoomDemo.tsx, GradingDemo.tsx
    │   ├── landing.css, images/
    │   └── __tests__/landing.test.tsx
    └── test/setup.ts                   # hàm giả cho <dialog>
e2e/tests/auth.spec.ts, smoke.spec.ts
```

**Structure Decision**: Giữ cấu trúc theo feature của `frontend/`. Hộp thoại nằm ở `features/auth` vì thuộc phần đăng nhập; nội dung giới thiệu nằm ở `features/landing`.

## Địa chỉ và tham số

| Địa chỉ | Hiển thị | Tham số |
| --- | --- | --- |
| `/` | Trang giới thiệu; đã đăng nhập thì chuyển tới trang chủ theo vai trò | Giữ `reauth`, `next` nếu có |
| `/login` | Trang giới thiệu, form đăng nhập mở sẵn | `reauth=1`, `next` do phòng thi tạo (`T-028`) |
| `/register` | Trang giới thiệu, form đăng ký mở sẵn | `role=TEACHER` chọn sẵn vai trò; giữ `reauth`, `next` |

`next` chỉ nhận đường dẫn nội bộ, dùng lại hàm `safeNextPath` hiện có.

## Complexity Tracking

Không có vi phạm cần giải trình.
