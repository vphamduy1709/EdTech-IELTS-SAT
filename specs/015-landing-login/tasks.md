---
description: "Task list for the landing page and auth dialog (T-082)"
---

# Tasks: Trang giới thiệu và đăng nhập

**Input**: `specs/015-landing-login/spec.md`, `plan.md`, `research.md`, `quickstart.md`

**Sprint Mapping**: `T-082` (Vũ) — SHOULD, sprint `S3M`

**Tests**: Bắt buộc theo `AGENTS.md` và constitution §V. Tên test gắn `[FR-AUTH-04][TC-xxx][AC-015-xx]`; không dùng `.skip`, `.only`, `.fixme`.

**Trạng thái**: Chưa có code nào của feature này trên `main`. Bản code nháp đã có sẵn cho phần lớn T003–T020; chỉ đánh dấu xong sau khi đối chiếu với spec trong PR code.

**Format**: `- [ ] [ID] [P?] [Story?] Mô tả` — `[P]` làm song song được

## Phase 1: Setup

- [ ] T001 PO duyệt `specs/015-landing-login/spec.md` và merge PR tài liệu CR-12 vào `main`
- [ ] T002 Tạo nhánh `feat/landing-login` từ `main` mới nhất, đưa bản code nháp vào, chạy `npm --prefix frontend run lint` và `npm --prefix frontend run build`

## Phase 2: Foundational (chặn mọi user story)

- [ ] T003 [P] Cho `frontend/src/components/FormField.tsx` nhận `className`, không đổi các form khác đang dùng
- [ ] T004 [P] Viết `frontend/src/features/auth/authLink.ts`: tạo link giữa `/`, `/login`, `/register`, giữ `reauth` và `next`, đặt hoặc bỏ `role`
- [ ] T005 [P] Thêm hàm giả `showModal`, `close` của `<dialog>` vào `frontend/src/test/setup.ts`
- [ ] T006 Dựng `frontend/src/features/auth/AuthDialog.tsx` và `auth.css`: tiêu đề, hai tab, nút đóng, Esc, focus vào ô đầu tiên

## Phase 3: User Story 1 — Xem trang rồi đăng ký hoặc đăng nhập (P1)

**Goal**: Guest vào `/` và mở được cả hai form. **Independent test**: bước 1–4 của `quickstart.md`.

- [ ] T007 [P] [US1] Viết test `[TC-067]` cho `AC-015-01` đến `AC-015-04` trong `frontend/src/features/landing/__tests__/landing.test.tsx`
- [ ] T008 [P] [US1] Viết test `[TC-067][AC-015-05]`: đã đăng nhập mở `/` thì tới trang chủ của Teacher và của Student, trong `frontend/src/features/landing/__tests__/landing.test.tsx`
- [ ] T009 [US1] Dựng `frontend/src/features/landing/LandingPage.tsx`, `landing.css` và ảnh trong `images/` theo `docs/design/design-2/landing/index.html`
- [ ] T010 [P] [US1] Dựng `frontend/src/features/landing/FeatureTabs.tsx`, `ExamRoomDemo.tsx`, `GradingDemo.tsx` bằng dữ liệu mẫu, không gọi API
- [ ] T011 [P] [US1] Dựng `frontend/src/features/landing/StepsArc.tsx`, có chế độ giảm chuyển động
- [ ] T012 [US1] Đổi trình bày `frontend/src/features/auth/LoginPage.tsx`, `RegisterPage.tsx` và thêm `PasswordInput.tsx`; nút đăng ký tên "Tạo tài khoản"; giữ nguyên logic gọi API và báo lỗi
- [ ] T013 [US1] Nối ba địa chỉ trong `frontend/src/App.tsx`, tải trang giới thiệu bằng `lazy` (research R5)
- [ ] T014 [US1] Sửa tên nút và tiêu đề trong `frontend/src/features/auth/__tests__/auth.test.tsx`, `frontend/src/App.test.tsx`, `e2e/tests/auth.spec.ts`, `e2e/tests/smoke.spec.ts`; giữ nguyên các mã AC-001 đang có

**Checkpoint**: Guest đăng ký, đăng nhập được từ `/`; mọi test `AC-001-xx` vẫn đạt.

## Phase 4: User Story 2 — Đăng nhập lại giữa giờ thi (P1)

**Goal**: Không hỏng luồng của `T-028`. **Independent test**: bước 5 của `quickstart.md`.

- [ ] T015 [US2] Viết test `[TC-068][AC-015-06]` cho việc đổi form, đóng rồi mở lại, trong `frontend/src/features/landing/__tests__/landing.test.tsx`
- [ ] T016 [US2] Viết test `[TC-068][AC-015-07]`: đăng nhập xong vào đúng `next`, và `next` trỏ ra ngoài thì bị bỏ qua, trong `frontend/src/features/auth/__tests__/auth.test.tsx`
- [ ] T017 [US2] Dùng `authLink` cho mọi link trong `LandingPage.tsx`, `AuthDialog.tsx`, `LoginPage.tsx`, `RegisterPage.tsx`

## Phase 5: User Story 3 — Trang chỉ hứa những gì làm được (P2)

**Goal**: Đúng `D-19`. **Independent test**: bước 6 của `quickstart.md`.

- [ ] T018 [US3] Viết test `[TC-069]` cho `AC-015-08` (ảnh đầu trang, tab Theo dõi từng học sinh) và `AC-015-09` trong `frontend/src/features/landing/__tests__/landing.test.tsx`
- [ ] T019 [US3] Viết test `[TC-069][AC-015-10]`: menu trong app ghi "IELTS Prep", trong `frontend/src/App.test.tsx`
- [ ] T020 [US3] Gắn nhãn "Sắp có" vào ảnh đầu trang ở `frontend/src/features/landing/LandingPage.tsx`; giữ nhãn ở tab Theo dõi trong `FeatureTabs.tsx`
- [ ] T021 [US3] Bỏ mục hỏi đáp "AI có tự chấm Writing không?" trong `LandingPage.tsx` và dòng gợi ý AI ở tab Chấm Writing trong `FeatureTabs.tsx`
- [ ] T022 [US3] Đổi "IELTS & SAT" thành "IELTS Prep" ở hai chỗ trong `frontend/src/components/AppLayout.tsx`; kiểm tra tiêu đề trong `frontend/index.html`

## Phase 6: User Story 4 — Xem trên điện thoại (P3)

**Goal**: Đọc và mở form được ở 375 px. **Independent test**: bước 7 của `quickstart.md`.

- [ ] T023 [US4] Viết test Playwright `[AC-015-11]` ở bề ngang 375 px trong `e2e/tests/auth.spec.ts`: không cuộn ngang, mở và điền được form
- [ ] T024 [US4] Chỉnh `frontend/src/features/landing/landing.css` và `frontend/src/features/auth/auth.css` ở 375 và 768 px nếu test hoặc đối chiếu với bản mẫu phát hiện lệch

## Phase 7: Hoàn tất

- [ ] T025 Cập nhật `docs/planning/traceability.json`: `TC-067`, `TC-068`, `TC-069` thành `implemented` kèm file test; gỡ mọi `acStatus` của `AC-015-xx`
- [ ] T026 [P] Cập nhật `frontend/README.md` và `docs/planning/testing-guide.md` theo trang mới
- [ ] T027 Chạy đủ `quickstart.md` trên Chrome, Edge, Firefox và đối chiếu với bản mẫu ở 375, 768, 1280 px
- [ ] T028 Đổi `CR-12`, `D-19` thành Implemented trong `docs/planning/change-decision-log.md`, `T-082` thành Done trong `docs/planning/sprint-plan.md`, và thêm dòng History cho `spec.md` theo trạng thái mới

## Dependencies

- T001 → T002 → Phase 2 → Phase 3.
- Phase 4 và 5 cần trang và hộp thoại của Phase 3; hai phase này làm song song được.
- Phase 6 sau Phase 5, vì nhãn mới làm thay đổi bố cục đầu trang.
- Phase 7 sau cùng.

## Parallel Example

Trong Phase 2: T003, T004, T005 cùng lúc. Trong Phase 3: T010 và T011 cùng lúc với T007, T008.

## Implementation Strategy

Phase 1–4 là phần nhỏ nhất chạy được mà không hỏng luồng thi. Phase 5 phải xong trước khi đưa trang cho khách xem. Merge một lần khi xong Phase 7, trước cuối ngày 05/01/2027 hoặc từ 08/01/2027 (`D-17`).
