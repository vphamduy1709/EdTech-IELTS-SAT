import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { requireRole } from "../../middleware/requireRole.js";
import { asyncHandler } from "../../shared/http/error-handler.js";
import { runIdempotent } from "../../shared/http/idempotency.js";
import { currentUser, uuidParam } from "../../shared/http/request.js";
import { validateBody } from "../../shared/http/validate.js";
import type { AttemptDeps } from "./attempt.ports.js";
import { startInputSchema, submitInputSchema, syncInputSchema, type SubmitInput, type SyncInput } from "./attempt.schema.js";
import {
  assertAttemptAccess, getAttemptStatus, refreshSyncAck, startOrResume, submitAttempt, syncAnswers,
} from "./attempt.service.js";

/**
 * API-28..31, gắn tại /api/v1 (trước router /assignments). Middleware gắn theo route để
 * request không thuộc module này không bị xác thực hai lần.
 * Origin cho POST đã được originCheck toàn cục kiểm tra.
 */
export function createAttemptRouter(deps: AttemptDeps): Router {
  const router = Router();
  const student = [authenticate, requireRole("student")];

  router.post("/assignments/:assignmentId/attempts", ...student, validateBody(startInputSchema),
    asyncHandler(async (req, res) => {
      const out = await startOrResume(currentUser(req), uuidParam(req, "assignmentId"), deps);
      res.status(out.status).json(out.body);
    }));

  router.post("/attempts/:attemptId/sync", ...student, validateBody(syncInputSchema),
    asyncHandler(async (req, res) => {
      const user = currentUser(req);
      const attemptId = uuidParam(req, "attemptId");
      const input: SyncInput = req.body;
      await assertAttemptAccess(user, attemptId);
      const out = await runIdempotent(
        { user, operation: "API-29", resource: attemptId, key: input.operationKey, payload: input },
        async (tx) => ({ status: 200, body: { data: await syncAnswers(user, attemptId, input, deps, tx) } }),
      );
      if (!out.replayed) {
        res.status(out.status).json(out.body);
        return;
      }
      const stored = (out.body as { data: Parameters<typeof refreshSyncAck>[2] }).data;
      res.status(out.status).json({ data: await refreshSyncAck(user, attemptId, stored, deps) });
    }));

  // AC: AC3-US-TAKE-07
  router.post("/attempts/:attemptId/submit", ...student, validateBody(submitInputSchema),
    asyncHandler(async (req, res) => {
      const user = currentUser(req);
      const attemptId = uuidParam(req, "attemptId");
      const input: SubmitInput = req.body;
      // Recheck quyền cả khi replay kết quả đã lưu (API contract: "only if still authorized").
      await assertAttemptAccess(user, attemptId);
      const out = await runIdempotent(
        { user, operation: "API-30", resource: attemptId, key: input.operationKey, payload: input },
        async (tx) => ({ status: 200, body: { data: await submitAttempt(user, attemptId, input, deps, tx) } }),
      );
      res.status(out.status).json(out.body);
    }));

  router.get("/attempts/:attemptId/status", ...student, asyncHandler(async (req, res) => {
    res.status(200).json({ data: await getAttemptStatus(currentUser(req), uuidParam(req, "attemptId"), deps) });
  }));

  return router;
}
