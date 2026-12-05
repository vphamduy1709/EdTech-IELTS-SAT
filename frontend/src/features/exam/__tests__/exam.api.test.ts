import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../exam.api.ts";
import { ApiError } from "../../../lib/api-client.ts";

const response = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const exam = { examId: "e-1", title: "Reading", skill: "READING", status: "DRAFT", contentLocked: false, passages: [] };

beforeEach(() => { vi.stubGlobal("fetch", vi.fn()); });
afterEach(() => { vi.unstubAllGlobals(); });

describe("[FR-EXM-01][FR-EXM-04] Exam API client (API-18..23)", () => {
  it("creates an exam with the Idempotency-Key header (API-18)", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(response(201, { data: exam }));
    await expect(api.createExam({ title: "Reading", skill: "READING" }, "key-1")).resolves.toEqual(exam);
    expect(fetch).toHaveBeenCalledWith("/api/v1/exams", expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ title: "Reading", skill: "READING" }),
      headers: { "Content-Type": "application/json", "Idempotency-Key": "key-1" },
    }));
  });

  it("lists exams with only the given filters and keeps pagination (API-19)", async () => {
    const page = { data: [exam], pagination: { page: 2, pageSize: 20, total: 21 } };
    vi.mocked(fetch).mockResolvedValueOnce(response(200, page));
    await expect(api.listExams({ status: "PUBLISHED", page: 2, pageSize: 20 })).resolves.toEqual(page);
    expect(fetch).toHaveBeenCalledWith("/api/v1/exams?status=PUBLISHED&page=2&pageSize=20", expect.anything());
    vi.mocked(fetch).mockResolvedValueOnce(response(200, page));
    await api.listExams();
    expect(fetch).toHaveBeenLastCalledWith("/api/v1/exams", expect.anything());
    vi.mocked(fetch).mockResolvedValueOnce(response(200, { data: [] }));
    await expect(api.listExams()).rejects.toThrow("thiếu thông tin phân trang");
  });

  it("reads, saves, publishes and renames with the contract methods (API-20..23)", async () => {
    vi.mocked(fetch).mockImplementation(async () => response(200, { data: exam }));
    await api.getExam("e/1");
    expect(fetch).toHaveBeenLastCalledWith("/api/v1/exams/e%2F1", expect.objectContaining({ method: "GET" }));
    await api.saveDraft("e-1", { passages: [] });
    expect(fetch).toHaveBeenLastCalledWith("/api/v1/exams/e-1/draft", expect.objectContaining({ method: "PUT", body: JSON.stringify({ passages: [] }) }));
    await api.publishExam("e-1");
    expect(fetch).toHaveBeenLastCalledWith("/api/v1/exams/e-1/publish", expect.objectContaining({ method: "POST", body: undefined }));
    await api.updateTitle("e-1", "New");
    expect(fetch).toHaveBeenLastCalledWith("/api/v1/exams/e-1/title", expect.objectContaining({ method: "PATCH", body: JSON.stringify({ title: "New" }) }));
  });

  it("surfaces EXAM_INVALID details keyed by JSON Pointer for the editor", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(response(422, {
      error: { code: "EXAM_INVALID", message: "Đề chưa đủ điều kiện xuất bản.", details: [
        { path: "/passages/0/groups/0/questions/8/acceptedAnswers", code: "REQUIRED", message: "Câu 9: thiếu đáp án được chấp nhận." },
      ] },
    }));
    const error = await api.publishExam("e-1").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 422,
      code: "EXAM_INVALID",
      fieldErrors: { "passages/0/groups/0/questions/8/acceptedAnswers": "Câu 9: thiếu đáp án được chấp nhận." },
    });
  });

  it("reports a missing data envelope", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(response(200, {}));
    await expect(api.getExam("e-1")).rejects.toThrow("thiếu dữ liệu");
  });
});
