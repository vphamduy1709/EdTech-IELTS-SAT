import { Router } from "express";
import type { Request, Response } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { requireRole } from "../../middleware/requireRole.js";
import { asyncHandler } from "../../shared/http/error-handler.js";
import { errors } from "../../shared/http/errors.js";
import { readIdempotencyKey, runIdempotent } from "../../shared/http/idempotency.js";
import { isUuid } from "../../shared/http/uuid.js";
import { paginationQuery } from "../../shared/http/pagination.js";
import { validateBody } from "../../shared/http/validate.js";
import type { AuthUser } from "../auth/auth.types.js";
import { type ClassroomPorts, defaultClassroomPorts } from "./ports.js";
import {
  archiveClass,
  createClass,
  createSession,
  getClass,
  joinClass,
  listClasses,
  listStudents,
  listUpcomingSessions,
  previewJoin,
  regenerateJoinCode,
  removeStudent,
  updateClass,
} from "./classroom.service.js";
import { loadOwnedClass } from "./classroom.policy.js";
import {
  createClassSchema,
  createSessionSchema,
  joinCodeBody,
  sessionErrorCode,
  updateClassSchema,
} from "./classroom.schema.js";

/** Lấy id từ path; sai định dạng UUID được coi như không tìm thấy (404). */
function uuidParam(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value !== "string" || !isUuid(value)) throw errors.notFound();
  return value;
}

function currentUser(req: Request): AuthUser {
  if (!req.user) throw errors.unauthenticated();
  return req.user;
}

function parsePage(req: Request) {
  const parsed = paginationQuery.safeParse(req.query);
  if (!parsed.success) {
    throw errors.validation([{ path: "/query", code: "INVALID_QUERY", message: "Tham số phân trang không hợp lệ." }]);
  }
  return parsed.data;
}

/** Router gắn tại /api/v1/classes (API-04..14). */
export function createClassroomRouter(ports: ClassroomPorts = defaultClassroomPorts): Router {
  const router = Router();
  const teacher = requireRole("teacher");
  const student = requireRole("student");

  router.use(authenticate);

  // API-04 Tạo lớp (T) — Idempotency-Key bắt buộc
  router.post(
    "/",
    teacher,
    validateBody(createClassSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const user = currentUser(req);
      const key = readIdempotencyKey(req);
      const out = await runIdempotent(
        { user, operation: "API-04", resource: "", key, payload: req.body },
        async (tx) => ({ status: 201, body: { data: await createClass(user, req.body, tx) } }),
      );
      res.status(out.status).json(out.body);
    }),
  );

  // API-05 Danh sách lớp (T/S)
  router.get(
    "/",
    asyncHandler(async (req: Request, res: Response) => {
      const page = parsePage(req);
      const { items, total } = await listClasses(currentUser(req), page);
      res.status(200).json({ data: items, pagination: { page: page.page, pageSize: page.pageSize, total } });
    }),
  );

  // API-10 Xem trước lớp theo mã (S). Khai báo trước /:classId để không bị bắt nhầm.
  router.post(
    "/join-preview",
    student,
    validateBody(joinCodeBody),
    asyncHandler(async (req: Request, res: Response) => {
      res.status(200).json({ data: await previewJoin(currentUser(req), req.body.code) });
    }),
  );

  // API-11 Tham gia lớp (S)
  router.post(
    "/join",
    student,
    validateBody(joinCodeBody),
    asyncHandler(async (req: Request, res: Response) => {
      res.status(200).json({ data: await joinClass(currentUser(req), req.body.code) });
    }),
  );

  // API-06 Chi tiết lớp (T/S)
  router.get(
    "/:classId",
    asyncHandler(async (req: Request, res: Response) => {
      res.status(200).json({ data: await getClass(currentUser(req), uuidParam(req, "classId")) });
    }),
  );

  // API-07 Sửa lớp (T)
  router.patch(
    "/:classId",
    teacher,
    validateBody(updateClassSchema),
    asyncHandler(async (req: Request, res: Response) => {
      res.status(200).json({ data: await updateClass(currentUser(req), uuidParam(req, "classId"), req.body) });
    }),
  );

  // API-08 Lưu trữ lớp (T) — 204
  router.post(
    "/:classId/archive",
    teacher,
    asyncHandler(async (req: Request, res: Response) => {
      await archiveClass(currentUser(req), uuidParam(req, "classId"), ports);
      res.status(204).end();
    }),
  );

  // API-09 Tạo lại mã tham gia (T) — Idempotency-Key bắt buộc
  router.post(
    "/:classId/join-code",
    teacher,
    asyncHandler(async (req: Request, res: Response) => {
      const user = currentUser(req);
      const classId = uuidParam(req, "classId");
      const key = readIdempotencyKey(req);
      await loadOwnedClass(user, classId); // kiểm tra lại quyền trước khi replay
      const out = await runIdempotent(
        { user, operation: "API-09", resource: classId, key, payload: {} },
        async (tx) => ({ status: 200, body: { data: await regenerateJoinCode(user, classId, tx) } }),
      );
      res.status(out.status).json(out.body);
    }),
  );

  // API-12 Danh sách học sinh (T)
  router.get(
    "/:classId/students",
    teacher,
    asyncHandler(async (req: Request, res: Response) => {
      const page = parsePage(req);
      const { items, total } = await listStudents(currentUser(req), uuidParam(req, "classId"), page);
      res.status(200).json({ data: items, pagination: { page: page.page, pageSize: page.pageSize, total } });
    }),
  );

  // API-13 Xóa học sinh khỏi lớp (T) — 204
  router.delete(
    "/:classId/students/:studentId",
    teacher,
    asyncHandler(async (req: Request, res: Response) => {
      await removeStudent(currentUser(req), uuidParam(req, "classId"), uuidParam(req, "studentId"), ports);
      res.status(204).end();
    }),
  );

  // API-14 Tạo buổi học (T) — Idempotency-Key bắt buộc
  router.post(
    "/:classId/sessions",
    teacher,
    validateBody(createSessionSchema, sessionErrorCode),
    asyncHandler(async (req: Request, res: Response) => {
      const user = currentUser(req);
      const classId = uuidParam(req, "classId");
      const key = readIdempotencyKey(req);
      await loadOwnedClass(user, classId); // kiểm tra lại quyền trước khi replay
      const out = await runIdempotent(
        { user, operation: "API-14", resource: classId, key, payload: req.body },
        async (tx) => ({ status: 201, body: { data: await createSession(user, classId, req.body, tx) } }),
      );
      res.status(out.status).json(out.body);
    }),
  );

  return router;
}

/** API-15 nằm ngoài /classes nên được mount riêng dưới /api/v1/class-sessions. */
export function createClassSessionRouter(): Router {
  const router = Router();
  router.use(authenticate);

  router.get(
    "/upcoming",
    requireRole("student"),
    asyncHandler(async (req: Request, res: Response) => {
      const page = parsePage(req);
      const { items, total } = await listUpcomingSessions(currentUser(req), page);
      res.status(200).json({ data: items, pagination: { page: page.page, pageSize: page.pageSize, total } });
    }),
  );

  return router;
}
