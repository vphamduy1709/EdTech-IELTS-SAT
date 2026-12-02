import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { requireRole } from "../../middleware/requireRole.js";
import { validateBody } from "../../shared/http/validate.js";
import {
  createExamHandler,
  getExamHandler,
  listExamsHandler,
  publishExamHandler,
  saveDraftHandler,
  updateTitleHandler,
} from "./exam.controller.js";
import { createExamSchema, titleSchema } from "./exam.schema.js";

/** Router gắn tại /api/v1/exams (API-18..23). Mọi endpoint chỉ dành cho Teacher; service kiểm tra owner. */
export function createExamRouter(): Router {
  const router = Router();
  router.use(authenticate, requireRole("teacher"));

  router.post("/", validateBody(createExamSchema), createExamHandler); // API-18, cần Idempotency-Key
  router.get("/", listExamsHandler); // API-19
  router.get("/:examId", getExamHandler); // API-20
  router.put("/:examId/draft", saveDraftHandler); // API-21
  router.post("/:examId/publish", publishExamHandler); // API-22
  router.patch("/:examId/title", validateBody(titleSchema), updateTitleHandler); // API-23

  return router;
}
