# Implementation Plan: Authentication, Session & Server-Side RBAC (F01)

**Branch**: `001-auth` | **Date**: 2026-11-29 | **Spec**: [spec.md](spec.md)

**Input**: `specs/001-auth/spec.md`, `docs/architecture/overall-design.md` (§2.1, §3.1–3.2), `docs/architecture/database-design.md` (§4)

## Summary

Triển khai xác thực và phân quyền phía server (`T-014`) theo mô hình opaque session token 24 giờ lưu SHA-256 hash trong bảng `auth_sessions` kết hợp cookie `HttpOnly`, băm mật khẩu bằng Argon2/bcrypt, và xây dựng giao diện `/register`, `/login`, `ProtectedRoute` điều hướng theo vai trò ở Frontend (`T-015`).

## Technical Context

- **Language/Version**: TypeScript 5.8+, Node.js 22 (Railway), React 19 + Vite 6 (Vercel)
- **Primary Dependencies**: Express 4, Prisma 6, `argon2` (hoặc `bcryptjs`), `zod`, `cookie-parser` (Backend); `react-router-dom`, `react-hook-form` + `zod` (Frontend)
- **Storage**: PostgreSQL (Docker Compose local / Supabase cloud) via Prisma (`organizations`, `users`, `org_members`, `auth_sessions`)
- **Testing**: Vitest + Supertest (Backend), Vitest + Testing Library (Frontend), Playwright (E2E `TC-002`)
- **Target Platform**: Linux container (Railway) + Desktop browsers (`>= 1280x720`) on Vercel
- **Constraints**: `p95 < 500ms` (`NFR-PERF-01`); `Cache-Control: no-store` cho auth endpoints; Origin check trên mutation; không log password.

## Constitution Check

- [x] Khớp tech stack đã chốt trong `.specify/memory/constitution.md`.
- [x] Bám sát `overall-design.md` (`API-01..03`, base path `/api/v1`) và `database-design.md` (`organizations`, `users`, `org_members`, `auth_sessions`).
- [x] Đảm bảo kiểm tra quyền phía server (`authenticate`, `requireRole`, ownership helpers).

## Project Structure

### Source Code (repository root)

```text
backend/
├── prisma/
│   ├── schema.prisma          # Organization, User, OrgMember, AuthSession (đã khởi tạo)
│   └── seed.ts                # Seed default organization + demo Teacher/Student
└── src/
    ├── middleware/
    │   ├── authenticate.ts    # Đọc cookie session, verify token_hash, check expires_at & revoked_at
    │   ├── requireRole.ts     # Chặn 403 nếu role ngoài danh sách cho phép
    │   └── originCheck.ts     # Kiểm tra Origin header cho mutation
    └── modules/auth/
        ├── auth.routes.ts     # POST /api/v1/auth/{register,login,logout} (+ session context)
        ├── auth.controller.ts
        ├── auth.service.ts
        ├── auth.schema.ts     # Zod validation (email, password >= 8, role)
        └── __tests__/
            └── auth.test.ts   # Unit & Integration tests (TC-001, TC-003)

frontend/
└── src/
    ├── components/
    │   └── ProtectedRoute.tsx # Chặn chưa login -> /login; sai role -> redirect dashboard đúng role
    └── features/auth/
        ├── AuthContext.tsx
        ├── auth.api.ts
        ├── LoginPage.tsx
        ├── RegisterPage.tsx
        └── __tests__/
            └── auth.test.tsx

e2e/tests/
└── auth.spec.ts               # Playwright E2E (TC-002)
```

## API Contract Mapping (`overall-design.md` §3.2)

- `API-01` `POST /api/v1/auth/register` (Guest): `{ fullName, email, password, role }` → `201 { data: { user, role } }` + Set-Cookie; `409` duplicate email; `422` validation details theo JSON Pointer.
- `API-02` `POST /api/v1/auth/login` (Guest): `{ email, password }` → `200 { data: { user, role } }` + Set-Cookie; `401` invalid credentials (generic message).
- `API-03` `POST /api/v1/auth/logout` (Teacher/Student): revoke `auth_sessions` (`revoked_at = now()`), clear cookie → `204`.
- *(Frontend session hydration)*: Có thể trả user session hiện tại qua `GET /api/v1/auth/session` (hoặc lưu thông tin hiển thị an toàn kết hợp xử lý `401` khi gọi API; lưu ý `overall-design.md` ghi chú ưu tiên không lộ thông tin nhạy cảm và giữ `Cache-Control: no-store`).
