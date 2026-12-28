import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { requireRole } from "../../middleware/requireRole.js";
import { asyncHandler } from "../../shared/http/error-handler.js";
import { readIdempotencyKey } from "../../shared/http/idempotency.js";
import { currentUser, uuidParam } from "../../shared/http/request.js";
import { getWritingWork, publishWritingGrade, saveWritingDraft } from "./grading.service.js";

export function createWritingRouter() {
  const router = Router();
  const teacher = [authenticate, requireRole("teacher")];
  router.get("/attempts/:attemptId/writing-work", ...teacher, asyncHandler(async (req, res) => {
    res.json({ data: await getWritingWork(currentUser(req), uuidParam(req, "attemptId")) });
  }));
  router.put("/attempts/:attemptId/writing-grade/draft", ...teacher, asyncHandler(async (req, res) => {
    res.json({ data: await saveWritingDraft(currentUser(req), uuidParam(req, "attemptId"), req.body) });
  }));
  router.post("/attempts/:attemptId/writing-grade/publish", ...teacher, asyncHandler(async (req, res) => {
    const out = await publishWritingGrade(currentUser(req), uuidParam(req, "attemptId"), req.body, readIdempotencyKey(req));
    res.status(out.status).json(out.body);
  }));
  return router;
}
