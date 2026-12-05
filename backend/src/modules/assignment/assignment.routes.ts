import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { requireRole } from "../../middleware/requireRole.js";
import { validateBody } from "../../shared/http/validate.js";
import { assignmentHandlers } from "./assignment.controller.js";
import { assignmentErrorCode, createAssignmentSchema } from "./assignment.schema.js";
import type { AssignmentAttemptPort } from "./ports.js";

/** API-24..27, gắn tại /api/v1/assignments. */
export function createAssignmentRouter(port: AssignmentAttemptPort): Router {
  const router = Router();
  const handlers = assignmentHandlers(port);
  const teacher = requireRole("teacher");
  router.use(authenticate, requireRole("teacher", "student"));
  router.post("/", teacher, validateBody(createAssignmentSchema, assignmentErrorCode), handlers.create);
  router.get("/", handlers.list);
  router.get("/:assignmentId", handlers.detail);
  router.get("/:assignmentId/submissions", teacher, handlers.submissions);
  return router;
}
