---
description: "Task list for F01 Authentication, Session & Server-Side RBAC"
---

# Tasks: Authentication, Session & Server-Side RBAC (F01)

**Input**: `specs/001-auth/spec.md`, `specs/001-auth/plan.md`
**Sprint Mapping**: `T-014` (Quang), `T-015` (Vũ), `T-024` (Vũ)

## Phase 1: Database & Middleware Foundation (`T-014`)

- [x] T001 Tạo migration ban đầu cho `organizations`, `users`, `org_members`, `auth_sessions` (kèm unique index trên `lower(email)`) trong `backend/prisma/migrations/`
- [x] T002 Tạo `backend/prisma/seed.ts` khởi tạo 1 organization mặc định cho MVP (`Asia/Ho_Chi_Minh`)
- [x] T003 [P] Cài `cookie-parser`, `zod`, `bcryptjs` (hoặc `argon2`) và cấu hình `Cache-Control: no-store` cho route auth trong `backend/src/app.ts`
- [x] T004 [P] Tạo middleware `originCheck` trong `backend/src/middleware/originCheck.ts` cho mutation requests

## Phase 2: Backend Auth & RBAC (`T-014` — Quang)

- [x] T005 [US1] Tạo Zod schemas (`registerSchema`, `loginSchema`) trong `backend/src/modules/auth/auth.schema.ts`
- [x] T006 [US1] Implement `register` (`POST /api/v1/auth/register`): hash mật khẩu có salt, tạo `users` + `org_members` + `auth_sessions` (24h), set `HttpOnly` cookie, xử lý `409`/`422`
- [x] T007 [US2] Implement `login` (`POST /api/v1/auth/login`): kiểm tra mật khẩu, trả lỗi chung `401`, tạo `auth_sessions` (24h), set cookie
- [x] T008 [US2] Implement `logout` (`POST /api/v1/auth/logout`): set `revoked_at = now()`, clear cookie, trả `204`
- [x] T009 [US3] Implement `authenticate` và `requireRole` middleware trong `backend/src/middleware/authenticate.ts` & `requireRole.ts` (kiểm tra session chưa hết hạn và chưa bị revoke)
- [x] T010 [P] [US1][US2][US3] Viết Vitest unit & integration tests trong `backend/src/modules/auth/__tests__/auth.test.ts` (bao phủ `TC-001`, `TC-003`, kiểm tra password không lưu plain text, phiên 24h)

## Phase 3: Frontend Auth Pages & Role Routing (`T-015` — Vũ)

- [x] T011 [US2] Tạo `frontend/src/features/auth/auth.api.ts` và `AuthContext.tsx` (gửi cookie `credentials: 'include'`, xử lý logout & 401)
- [x] T012 [US1] Xây dựng `frontend/src/features/auth/RegisterPage.tsx` (họ tên, email, mật khẩu `>= 8` ký tự, chọn `Teacher`/`Student`, hiện lỗi tại từng ô và giữ giá trị đã nhập trừ mật khẩu)
- [x] T013 [US2] Xây dựng `frontend/src/features/auth/LoginPage.tsx` (báo lỗi chung khi sai thông tin)
- [x] T014 [US3] Xây dựng `frontend/src/components/ProtectedRoute.tsx` và cấu hình routes (`/login`, `/register`, `/teacher/*`, `/student/*`) trong `frontend/src/App.tsx`
- [x] T015 [P] [US1][US2] Viết Vitest tests cho form & điều hướng trong `frontend/src/features/auth/__tests__/auth.test.tsx`

## Phase 4: E2E & Verification (`T-024`)

- [ ] T016 Viết Playwright E2E test cho đăng ký, đăng nhập theo role, đăng xuất và chặn truy cập sau logout (`TC-002`) trong `e2e/tests/auth.spec.ts`
- [ ] T017 Chạy toàn bộ `lint`, `build`, `test:coverage` (`>= 60%`) và `e2e` trước khi mở PR
