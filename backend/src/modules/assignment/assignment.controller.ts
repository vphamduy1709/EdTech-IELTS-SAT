import type { Request, Response } from "express";
import { loadOwnedClass } from "../classroom/classroom.policy.js";
import { assertOwnedExam } from "../exam/exam.policy.js";
import { asyncHandler } from "../../shared/http/error-handler.js";
import { errors } from "../../shared/http/errors.js";
import { readIdempotencyKey, runIdempotent } from "../../shared/http/idempotency.js";
import { currentUser, parsePage, uuidParam } from "../../shared/http/request.js";
import { assignmentQuerySchema, type AssignmentInput } from "./assignment.schema.js";
import { createAssignment, getAssignment, listAssignments, listSubmissions } from "./assignment.service.js";
import type { AssignmentAttemptPort } from "./ports.js";

export function assignmentHandlers(port: AssignmentAttemptPort) {
  return {
    create: asyncHandler(async (req: Request, res: Response) => {
      const user = currentUser(req);
      const input: AssignmentInput = req.body;
      const key = readIdempotencyKey(req);
      // Recheck quyền cả khi request cũ được replay. Trạng thái được kiểm tra khi tạo lần đầu.
      await loadOwnedClass(user, input.classId);
      await assertOwnedExam(user, input.examId);
      const out = await runIdempotent(
        { user, operation: "API-24", resource: "", key, payload: input },
        async (tx) => ({ status: 201, body: { data: await createAssignment(user, input, tx) } }),
      );
      res.status(out.status).json(out.body);
    }),
    list: asyncHandler(async (req: Request, res: Response) => {
      const page = parsePage(req);
      const query = assignmentQuerySchema.safeParse(req.query);
      if (!query.success) {
        throw errors.validation([{ path: "/query/classId", code: "INVALID_QUERY", message: "classId phải là UUID." }]);
      }
      const { items, total } = await listAssignments(currentUser(req), { ...page, ...query.data }, port);
      res.status(200).json({ data: items, pagination: { ...page, total } });
    }),
    detail: asyncHandler(async (req: Request, res: Response) => {
      res.status(200).json({ data: await getAssignment(currentUser(req), uuidParam(req, "assignmentId"), port) });
    }),
    submissions: asyncHandler(async (req: Request, res: Response) => {
      const page = parsePage(req);
      const { items, total } = await listSubmissions(currentUser(req), uuidParam(req, "assignmentId"), page, port);
      res.status(200).json({ data: items, pagination: { ...page, total } });
    }),
  };
}
