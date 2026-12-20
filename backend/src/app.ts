import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { createAuthRouter } from "./modules/auth/auth.routes.js";
import {
  createClassroomRouter,
  createClassSessionRouter,
} from "./modules/classroom/classroom.routes.js";
import { createExamRouter } from "./modules/exam/exam.routes.js";
import { createAssignmentRouter } from "./modules/assignment/assignment.routes.js";
import { createClassDashboardRouter, createDashboardRouter } from "./modules/dashboard/dashboard.routes.js";
import { hasOpenAssignment } from "./modules/assignment/assignment.service.js";
import type { AssignmentAttemptPort } from "./modules/assignment/ports.js";
import { createWritingRouter } from "./modules/grading/writing.routes.js";
import { createAttemptRouter } from "./modules/attempt/attempt.routes.js";
import { prismaAttemptPort } from "./modules/attempt/attempt.port-adapter.js";
import { type AttemptDeps, withDefaults } from "./modules/attempt/attempt.ports.js";
import { createAiRouter } from "./modules/grading/ai/ai.routes.js";
import { type AiDeps, defaultAiDeps } from "./modules/grading/ai/ai.service.js";
import { createGradingRouter } from "./modules/grading/grading.routes.js";
import { originCheck } from "./middleware/originCheck.js";
import { errorHandler } from "./shared/http/error-handler.js";

export function createApp(
  attemptPort: AssignmentAttemptPort = prismaAttemptPort,
  attemptDeps: Partial<AttemptDeps> = {},
  aiDeps: AiDeps = defaultAiDeps(),
) {
  const app = express();
  const corsOrigin = process.env.CORS_ORIGIN ?? "http://localhost:5173";

  app.use(
    cors({
      origin: corsOrigin,
      credentials: true,
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: "4mb" })); // API contract v1.1 §2: body tối đa 4 MiB, vượt → 413
  app.use(originCheck);

  // API contract v1.1 §2: mọi response API là Cache-Control: no-store.
  app.use("/api", (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      service: "edtech-ielts-backend",
    });
  });

  app.use("/api/v1/auth", createAuthRouter());
  app.use("/api/v1/class-sessions", createClassSessionRouter());
  app.use("/api/v1/classes", createClassDashboardRouter());
  app.use("/api/v1/classes", createClassroomRouter({
    hasOpenWork: async (classId, db) => await hasOpenAssignment(classId, db) || await attemptPort.hasOpenAttempt(classId, undefined, db),
    hasOpenAttempt: (classId, studentId, db) => attemptPort.hasOpenAttempt(classId, studentId, db),
  }));
  app.use("/api/v1/exams", createExamRouter());
  // API-28 nằm dưới /assignments nên router Attempt phải đứng trước router Assignment.
  app.use("/api/v1", createWritingRouter());
  app.use("/api/v1", createAiRouter(aiDeps));
  app.use("/api/v1", createAttemptRouter(withDefaults(attemptDeps)));
  app.use("/api/v1", createGradingRouter(withDefaults(attemptDeps).clock));
  app.use("/api/v1/assignments", createAssignmentRouter(attemptPort));
  app.use("/api/v1/dashboard", createDashboardRouter(attemptPort));

  app.use(errorHandler);

  return app;
}
