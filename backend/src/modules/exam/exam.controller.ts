import type { Request, Response } from "express";
import { asyncHandler } from "../../shared/http/error-handler.js";
import { errors } from "../../shared/http/errors.js";
import { readIdempotencyKey, runIdempotent } from "../../shared/http/idempotency.js";
import { currentUser, parsePage, uuidParam } from "../../shared/http/request.js";
import { examStatusQuery, parseDraft } from "./exam.schema.js";
import { createExam, getExam, listExams, publishExam, saveDraft, updateTitle } from "./exam.service.js";

export const createExamHandler = asyncHandler(async (req: Request, res: Response) => {
  const user = currentUser(req);
  const key = readIdempotencyKey(req);
  const out = await runIdempotent(
    { user, operation: "API-18", resource: "", key, payload: req.body },
    async (tx) => ({ status: 201, body: { data: await createExam(user, req.body, tx) } }),
  );
  res.status(out.status).json(out.body);
});

export const listExamsHandler = asyncHandler(async (req: Request, res: Response) => {
  const page = parsePage(req);
  const query = examStatusQuery.safeParse(req.query);
  if (!query.success) {
    throw errors.validation([
      { path: "/query/status", code: "INVALID_QUERY", message: "status chỉ nhận DRAFT hoặc PUBLISHED." },
    ]);
  }
  const { items, total } = await listExams(currentUser(req), { ...page, ...query.data });
  res.status(200).json({ data: items, pagination: { page: page.page, pageSize: page.pageSize, total } });
});

export const getExamHandler = asyncHandler(async (req: Request, res: Response) => {
  res.status(200).json({ data: await getExam(currentUser(req), uuidParam(req, "examId")) });
});

export const saveDraftHandler = asyncHandler(async (req: Request, res: Response) => {
  const examId = uuidParam(req, "examId");
  res.status(200).json({ data: await saveDraft(currentUser(req), examId, parseDraft(req.body)) });
});

export const publishExamHandler = asyncHandler(async (req: Request, res: Response) => {
  res.status(200).json({ data: await publishExam(currentUser(req), uuidParam(req, "examId")) });
});

export const updateTitleHandler = asyncHandler(async (req: Request, res: Response) => {
  res.status(200).json({ data: await updateTitle(currentUser(req), uuidParam(req, "examId"), req.body.title) });
});
