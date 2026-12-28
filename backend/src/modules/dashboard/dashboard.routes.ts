import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { requireRole } from "../../middleware/requireRole.js";
import { asyncHandler } from "../../shared/http/error-handler.js";
import { AppError } from "../../shared/http/errors.js";
import { currentUser, uuidParam } from "../../shared/http/request.js";
import type { AssignmentAttemptPort } from "../assignment/ports.js";
import { exportClassScores, getClassDashboard, getStudentHome } from "./dashboard.service.js";

export function createDashboardRouter(attemptPort: AssignmentAttemptPort): Router {
  const router = Router();
  router.get("/student-home", authenticate, requireRole("student"), asyncHandler(async (req, res) => {
    const data = await getStudentHome(currentUser(req), attemptPort);
    res.status(200).json({ data });
  }));
  return router;
}

/** API-40/42 (SHOULD), mounted under /api/v1/classes. */
export function createClassDashboardRouter(enabled = process.env.FEATURE_CLASS_DASHBOARD === "true"): Router {
  const router = Router();
  const featureGate = (_req: Request, _res: Response, next: NextFunction) => {
    next(enabled ? undefined : new AppError(404, "FEATURE_DISABLED", "Tính năng thống kê lớp đang tắt."));
  };
  const teacher = [authenticate, requireRole("teacher"), featureGate];

  router.get("/:classId/dashboard", ...teacher, asyncHandler(async (req, res) => {
    const data = await getClassDashboard(currentUser(req), uuidParam(req, "classId"));
    res.json({ data });
  }));
  router.get("/:classId/scores.csv", ...teacher, asyncHandler(async (req, res) => {
    const classId = uuidParam(req, "classId");
    const csv = await exportClassScores(currentUser(req), classId);
    res.attachment(`class-${classId}-scores.csv`).type("text/csv").send(csv);
  }));
  return router;
}
