import { Router } from "express";
import type { Request, Response } from "express";
import { z } from "zod";
import { authenticate } from "../../middleware/authenticate.js";
import { requireRole } from "../../middleware/requireRole.js";
import { asyncHandler } from "../../shared/http/error-handler.js";
import { errors } from "../../shared/http/errors.js";
import { isUuid } from "../../shared/http/uuid.js";
import { paginationQuery } from "../../shared/http/pagination.js";
import { validateBody } from "../../shared/http/validate.js";
import type { AuthUser } from "../auth/auth.types.js";
import {
  type ClassroomPorts,
  defaultClassroomPorts,
} from "./ports.js";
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
import {
  createClassSchema,
  createSessionSchema,
  joinCodeBody,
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

const listQuery = paginationQuery.extend({
  status: z.enum(["active", "archived"]).optional(),
});

export function createClassroomRouter(ports: ClassroomPorts = defaultClassroomPorts): Router {
  const router = Router();
  const teacher = requireRole("teacher");
  const student = requireRole("student");

  router.use(authenticate);

  // API-04 Tạo lớp (T)
  router.post(
    "/classes",
    teacher,
    validateBody(createClassSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const data = await createClass(currentUser(req), req.body);
      res.status(201).json({ data });
    }),
  );

  // API-05 Danh sách lớp (T/S)
  router.get(
    "/classes",
    asyncHandler(async (req: Request, res: Response) => {
      const parsed = listQuery.safeParse(req.query);
      if (!parsed.success) throw errors.validation([{ pointer: "/query", message: "Tham số không hợp lệ." }]);
      const { items, total } = await listClasses(currentUser(req), parsed.data);
      res.status(200).json({
        data: items,
        pagination: { page: parsed.data.page, pageSize: parsed.data.pageSize, total },
      });
    }),
  );

  // API-10 Xem trước lớp theo mã (S). Khai báo trước /classes/:classId để không bị bắt nhầm.
  router.post(
    "/classes/join-preview",
    student,
    validateBody(joinCodeBody),
    asyncHandler(async (req: Request, res: Response) => {
      const data = await previewJoin(currentUser(req), req.body.joinCode);
      res.status(200).json({ data });
    }),
  );

  // API-11 Tham gia lớp (S)
  router.post(
    "/classes/join",
    student,
    validateBody(joinCodeBody),
    asyncHandler(async (req: Request, res: Response) => {
      const result = await joinClass(currentUser(req), req.body.joinCode);
      res.status(result.created ? 201 : 200).json({ data: result });
    }),
  );

  // API-06 Chi tiết lớp (T/S)
  router.get(
    "/classes/:classId",
    asyncHandler(async (req: Request, res: Response) => {
      const data = await getClass(currentUser(req), uuidParam(req, "classId"));
      res.status(200).json({ data });
    }),
  );

  // API-07 Sửa lớp (T)
  router.patch(
    "/classes/:classId",
    teacher,
    validateBody(updateClassSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const data = await updateClass(currentUser(req), uuidParam(req, "classId"), req.body);
      res.status(200).json({ data });
    }),
  );

  // API-08 Lưu trữ lớp (T)
  router.post(
    "/classes/:classId/archive",
    teacher,
    asyncHandler(async (req: Request, res: Response) => {
      const data = await archiveClass(currentUser(req), uuidParam(req, "classId"), ports);
      res.status(200).json({ data });
    }),
  );

  // API-09 Tạo lại mã tham gia (T)
  router.post(
    "/classes/:classId/join-code",
    teacher,
    asyncHandler(async (req: Request, res: Response) => {
      const data = await regenerateJoinCode(currentUser(req), uuidParam(req, "classId"));
      res.status(200).json({ data });
    }),
  );

  // API-12 Danh sách học sinh (T)
  router.get(
    "/classes/:classId/students",
    teacher,
    asyncHandler(async (req: Request, res: Response) => {
      const parsed = paginationQuery.safeParse(req.query);
      if (!parsed.success) throw errors.validation([{ pointer: "/query", message: "Tham số không hợp lệ." }]);
      const { items, total } = await listStudents(
        currentUser(req),
        uuidParam(req, "classId"),
        parsed.data,
      );
      res.status(200).json({
        data: items,
        pagination: { page: parsed.data.page, pageSize: parsed.data.pageSize, total },
      });
    }),
  );

  // API-13 Xóa học sinh khỏi lớp (T)
  router.delete(
    "/classes/:classId/students/:studentId",
    teacher,
    asyncHandler(async (req: Request, res: Response) => {
      await removeStudent(
        currentUser(req),
        uuidParam(req, "classId"),
        uuidParam(req, "studentId"),
        ports,
      );
      res.status(204).end();
    }),
  );

  // API-14 Tạo buổi học (T)
  router.post(
    "/classes/:classId/sessions",
    teacher,
    validateBody(createSessionSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const data = await createSession(currentUser(req), uuidParam(req, "classId"), req.body);
      res.status(201).json({ data });
    }),
  );

  return router;
}

/** API-15 nằm ngoài /classes nên được mount riêng dưới /class-sessions. */
export function createClassSessionRouter(): Router {
  const router = Router();
  router.use(authenticate, requireRole("student"));

  router.get(
    "/upcoming",
    asyncHandler(async (req: Request, res: Response) => {
      const data = await listUpcomingSessions(currentUser(req));
      res.status(200).json({ data });
    }),
  );

  return router;
}
