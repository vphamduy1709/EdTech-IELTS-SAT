import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { requireRole } from "../../middleware/requireRole.js";
import { asyncHandler } from "../../shared/http/error-handler.js";
import { currentUser } from "../../shared/http/request.js";
import type { AssignmentAttemptPort } from "../assignment/ports.js";
import { getStudentHome } from "./dashboard.service.js";

export function createDashboardRouter(attemptPort: AssignmentAttemptPort): Router {
  const router = Router();
  router.get("/student-home", authenticate, requireRole("student"), asyncHandler(async (req, res) => {
    const data = await getStudentHome(currentUser(req), attemptPort);
    res.status(200).json({ data });
  }));
  return router;
}
