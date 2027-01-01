import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { authenticate } from "../../../middleware/authenticate.js";
import { requireRole } from "../../../middleware/requireRole.js";
import { asyncHandler } from "../../../shared/http/error-handler.js";
import { AppError } from "../../../shared/http/errors.js";
import { currentUser, uuidParam } from "../../../shared/http/request.js";
import { validateBody } from "../../../shared/http/validate.js";
import { type AiDeps, getSuggestionStatus, requestSuggestion } from "./ai.service.js";

const aiRequestSchema = z.strictObject({ operationKey: z.string().min(1).max(128) });

/** API-37/38 (FR-GRD-07, SHOULD). Cờ tắt → 404 FEATURE_DISABLED, sau khi xác thực (API contract §2). */
// AC: AC4-US-GRD-05
export function createAiRouter(deps: AiDeps): Router {
  const router = Router();
  const featureGate = (_req: Request, _res: Response, next: NextFunction) => {
    next(deps.enabled ? undefined : new AppError(404, "FEATURE_DISABLED", "Tính năng gợi ý AI đang tắt."));
  };
  const teacher = [authenticate, requireRole("teacher"), featureGate];

  router.post("/attempts/:attemptId/ai-suggestions", ...teacher, validateBody(aiRequestSchema),
    asyncHandler(async (req, res) => {
      const { operationKey } = req.body as z.infer<typeof aiRequestSchema>;
      const out = await requestSuggestion(currentUser(req), uuidParam(req, "attemptId"), operationKey, deps);
      res.status(out.status).json(out.body);
    }));
  router.get("/ai-suggestions/:jobId", ...teacher, asyncHandler(async (req, res) => {
    res.json({ data: await getSuggestionStatus(currentUser(req), uuidParam(req, "jobId"), deps) });
  }));
  return router;
}
