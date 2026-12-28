import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { requireRole } from "../../middleware/requireRole.js";
import { asyncHandler } from "../../shared/http/error-handler.js";
import { currentUser, uuidParam } from "../../shared/http/request.js";
import type { AttemptClock } from "../attempt/attempt.clock.js";
import { getReadingReview, getStudentResult } from "./result.service.js";

/** API-35/36: Student only; ownership and enrollment are checked again in the service. */
export function createGradingRouter(clock: AttemptClock): Router {
  const router = Router();
  const student = [authenticate, requireRole("student")];
  router.get("/attempts/:attemptId/result", ...student, asyncHandler(async (req, res) => {
    res.status(200).json({ data: await getStudentResult(currentUser(req), uuidParam(req, "attemptId")) });
  }));
  router.get("/attempts/:attemptId/reading-review", ...student, asyncHandler(async (req, res) => {
    res.status(200).json({ data: await getReadingReview(currentUser(req), uuidParam(req, "attemptId"), clock) });
  }));
  return router;
}
