import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../classroom.api.ts";
import { ApiError } from "../../../lib/api-client.ts";

const response = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
beforeEach(() => { vi.stubGlobal("fetch", vi.fn()); });
afterEach(() => { vi.unstubAllGlobals(); });

describe("[FR-CLS-01][FR-CLS-04] paginated classroom API (API contract v1.1)", () => {
  it("retains pagination and forwards only page/pageSize", async () => {
    const page = { data: [{ id: "class-2" }], pagination: { page: 2, pageSize: 10, total: 11 } };
    vi.mocked(fetch).mockResolvedValueOnce(response(200, page));
    await expect(api.listClasses({ page: 2, pageSize: 10 })).resolves.toEqual(page);
    expect(fetch).toHaveBeenCalledWith("/api/v1/classes?page=2&pageSize=10", expect.objectContaining({ credentials: "include" }));
    vi.mocked(fetch).mockResolvedValueOnce(response(200, { data: [], pagination: page.pagination }));
    await expect(api.listStudents("class-2", { page: 2 })).resolves.toMatchObject({ pagination: page.pagination });
  });

  it("reports a malformed list response instead of inventing pagination", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(response(200, { data: [] }));
    await expect(api.listClasses()).rejects.toThrow("thiếu thông tin phân trang");
  });

  it("sends ClassInput with a numeric band and the Idempotency-Key header", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(response(201, { data: { id: "class" } }));
    await api.createClass({ name: "IELTS", description: "", targetBand: 6.5 }, "same-request-key");
    expect(fetch).toHaveBeenCalledWith("/api/v1/classes", expect.objectContaining({
      method: "POST", body: JSON.stringify({ name: "IELTS", description: "", targetBand: 6.5 }),
      headers: { "Content-Type": "application/json", "Idempotency-Key": "same-request-key" },
    }));
  });

  it("accepts empty 204 responses for archive/removal and preserves 409 business errors", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(api.archiveClass("class")).resolves.toBeUndefined();
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(api.removeStudent("class", "student")).resolves.toBeUndefined();
    vi.mocked(fetch).mockResolvedValueOnce(response(409, { error: { code: "ACTIVE_ATTEMPT_EXISTS", message: "Học sinh còn bài làm chưa đóng.", details: [] } }));
    await expect(api.removeStudent("class", "student")).rejects.toMatchObject({ status: 409, code: "ACTIVE_ATTEMPT_EXISTS" });
  });
});

describe("[FR-CLS-03][FR-CLS-06] join and schedule shapes (API contract v1.1.1)", () => {
  it("sends { code } normalized and reads JoinPreview / JoinResult", async () => {
    const preview = { className: "IELTS", teacherName: "Cô Lan" };
    vi.mocked(fetch).mockResolvedValueOnce(response(200, { data: preview }));
    await expect(api.previewJoin(" ab2cd3 ")).resolves.toEqual(preview);
    expect(fetch).toHaveBeenLastCalledWith("/api/v1/classes/join-preview", expect.objectContaining({ body: '{"code":"AB2CD3"}' }));
    const joined = { class: { id: "class" }, enrollmentId: "e1", alreadyJoined: true };
    vi.mocked(fetch).mockResolvedValueOnce(response(200, { data: joined }));
    await expect(api.joinClass("ab2cd3")).resolves.toEqual(joined);
  });

  it("reads paginated API-15 sessions with className", async () => {
    const page = { data: [{ id: "s", classId: "c", className: "IELTS", startsAt: "2020-01-01T00:00:00Z", endsAt: "2099-01-01T00:00:00Z", meetingUrl: "https://zoom.us/j/1" }], pagination: { page: 1, pageSize: 10, total: 1 } };
    vi.mocked(fetch).mockResolvedValueOnce(response(200, page));
    await expect(api.listUpcomingSessions({ page: 1, pageSize: 10 })).resolves.toEqual(page);
    expect(fetch).toHaveBeenLastCalledWith("/api/v1/class-sessions/upcoming?page=1&pageSize=10", expect.anything());
  });

  it("returns { joinCode } from regeneration with the Idempotency-Key header", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(response(200, { data: { joinCode: "K7Q2PA" } }));
    await expect(api.regenerateJoinCode("class", "k1")).resolves.toEqual({ joinCode: "K7Q2PA" });
    expect(fetch).toHaveBeenLastCalledWith("/api/v1/classes/class/join-code", expect.objectContaining({ headers: { "Idempotency-Key": "k1" } }));
  });

  it("surfaces invalid code errors and rejects a missing success body", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(response(404, { error: { code: "INVALID_JOIN_CODE", message: "Mã lớp không hợp lệ.", details: [] } }));
    await expect(api.previewJoin("ZZZZZZ")).rejects.toBeInstanceOf(ApiError);
    vi.mocked(fetch).mockResolvedValueOnce(response(200, {}));
    await expect(api.getClass("class")).rejects.toThrow("thiếu dữ liệu");
  });
});
