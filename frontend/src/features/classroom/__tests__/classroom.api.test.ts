import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../classroom.api.ts";
import { ApiError } from "../../../lib/api-client.ts";

const response = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
beforeEach(() => { vi.stubGlobal("fetch", vi.fn()); });
afterEach(() => { vi.unstubAllGlobals(); });

describe("[FR-CLS-01][FR-CLS-04] paginated classroom API", () => {
  it("retains pagination and forwards page/status instead of silently losing later rows", async () => {
    const page = { data: [{ id: "class-2" }], pagination: { page: 2, pageSize: 10, total: 11 } };
    vi.mocked(fetch).mockResolvedValueOnce(response(200, page));
    await expect(api.listClasses({ page: 2, pageSize: 10, status: "active" })).resolves.toEqual(page);
    expect(fetch).toHaveBeenCalledWith("/api/v1/classes?page=2&pageSize=10&status=active", expect.objectContaining({ credentials: "include" }));
    vi.mocked(fetch).mockResolvedValueOnce(response(200, { data: [], pagination: page.pagination }));
    await expect(api.listStudents("class-2", { page: 2 })).resolves.toMatchObject({ pagination: page.pagination });
  });

  it("reports a malformed list response instead of inventing pagination", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(response(200, { data: [] }));
    await expect(api.listClasses()).rejects.toThrow("thiếu thông tin phân trang");
  });

  it("sends numeric band/null and an explicit idempotency key on create", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(response(201, { data: { id: "class" } }));
    await api.createClass({ name: "IELTS", targetBand: 6.5 }, "same-request-key");
    expect(fetch).toHaveBeenCalledWith("/api/v1/classes", expect.objectContaining({
      method: "POST", body: JSON.stringify({ name: "IELTS", targetBand: 6.5 }),
      headers: { "Content-Type": "application/json", "Idempotency-Key": "same-request-key" },
    }));
  });

  it("accepts an empty 204 removal and preserves 409 business errors", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(api.removeStudent("class", "student")).resolves.toBeUndefined();
    vi.mocked(fetch).mockResolvedValueOnce(response(409, { error: { code: "STUDENT_HAS_OPEN_ATTEMPT", message: "Học sinh còn bài làm chưa đóng.", details: [] } }));
    await expect(api.removeStudent("class", "student")).rejects.toMatchObject({ status: 409, code: "STUDENT_HAS_OPEN_ATTEMPT" });
  });
});

describe("[FR-CLS-03][FR-CLS-06] backend T-016 response shapes", () => {
  it("normalizes the code and reads flat preview and alreadyJoined results", async () => {
    const preview = { classId: "class", className: "IELTS", teacherName: "Cô Lan" };
    vi.mocked(fetch).mockResolvedValueOnce(response(200, { data: preview }));
    await expect(api.previewJoin(" ab2cd3 ")).resolves.toEqual(preview);
    expect(fetch).toHaveBeenLastCalledWith("/api/v1/classes/join-preview", expect.objectContaining({ body: '{"joinCode":"AB2CD3"}' }));
    vi.mocked(fetch).mockResolvedValueOnce(response(200, { data: { created: false, alreadyJoined: true, classId: "class" } }));
    await expect(api.joinClass("ab2cd3")).resolves.toMatchObject({ alreadyJoined: true, classId: "class" });
  });

  it("keeps ongoing sessions and nullable titles from the non-paginated API-15", async () => {
    const sessions = [{ className: "IELTS", title: null, startsAt: "2020-01-01T00:00:00Z", endsAt: "2099-01-01T00:00:00Z" }];
    vi.mocked(fetch).mockResolvedValueOnce(response(200, { data: sessions }));
    await expect(api.listUpcomingSessions()).resolves.toEqual(sessions);
  });

  it("surfaces invalid code errors and rejects a missing success body", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(response(404, { error: { code: "INVALID_JOIN_CODE", message: "Mã lớp không hợp lệ.", details: [] } }));
    await expect(api.previewJoin("ZZZZZZ")).rejects.toBeInstanceOf(ApiError);
    vi.mocked(fetch).mockResolvedValueOnce(response(200, {}));
    await expect(api.getClass("class")).rejects.toThrow("thiếu dữ liệu");
  });
});
