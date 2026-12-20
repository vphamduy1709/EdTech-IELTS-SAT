import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../../../App.tsx";
import * as api from "../classroom.api.ts";
import { ApiError } from "../../../lib/api-client.ts";

vi.mock("../classroom.api.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../classroom.api.ts")>();
  const mocked = Object.fromEntries(Object.keys(actual).map((key) => [key, vi.fn()]));
  return { ...mocked, isTeacherDetail: actual.isTeacherDetail };
});

const session: api.SessionView = { id: "s1", classId: "class-a", className: "IELTS A", startsAt: "2026-12-08T11:00:00Z", endsAt: "2026-12-08T12:00:00Z", meetingUrl: "https://zoom.us/j/1" };
const cls: api.TeacherClassDetail = { id: "class-a", teacherId: "t1", name: "IELTS A", description: "Reading", targetBand: 6.5, archivedAt: null, joinCode: "AB2CD3", sessions: [session] };
const studentCls: api.StudentClass = { id: "class-a", teacherId: "t1", name: "IELTS A", description: "Reading", targetBand: 6.5, archivedAt: null };
const roster: api.StudentRosterItem = { studentId: "s1", fullName: "An", joinedAt: "2026-11-30T00:00:00Z" };
const pagination = { page: 1, pageSize: 10, total: 1 };
function open(role: "TEACHER" | "STUDENT", path = `/${role.toLowerCase()}/classes`) {
  localStorage.setItem("edtech.auth.user", JSON.stringify({ id: "user", fullName: "User", email: "user@example.com", role, organizationId: "org", timezone: "Asia/Ho_Chi_Minh" }));
  window.history.replaceState({}, "", path);
  return render(<App />);
}
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
  vi.mocked(api.listClasses).mockResolvedValue({ data: [cls], pagination });
  vi.mocked(api.getClass).mockImplementation((id) => id === cls.id ? Promise.resolve(cls) : Promise.reject(new ApiError(404, "NOT_FOUND", "Không tìm thấy lớp.", {})));
  vi.mocked(api.listStudents).mockResolvedValue({ data: [roster], pagination });
  vi.mocked(api.listUpcomingSessions).mockResolvedValue({ data: [], pagination: { ...pagination, total: 0 } });
  vi.mocked(api.previewJoin).mockResolvedValue({ className: "IELTS B", teacherName: "Cô Lan" });
});
afterEach(() => { cleanup(); localStorage.clear(); vi.resetAllMocks(); vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

function clickButton(name: string) {
  fireEvent.click(screen.getByRole("button", { name, exact: true }));
}

describe("[FR-DSH-02][FR-DSH-04] Class dashboard integration", () => {
  it("omits the dashboard tab when the frontend flag is off", async () => {
    vi.stubEnv("VITE_FEATURE_CLASS_DASHBOARD", "false");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    open("TEACHER", "/teacher/classes/class-a");
    await screen.findByRole("heading", { name: "IELTS A" });
    expect(screen.queryByRole("button", { name: "Thống kê", exact: true })).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("retries dashboard loading, shows an empty class and reports CSV errors", async () => {
    vi.stubEnv("VITE_FEATURE_CLASS_DASHBOARD", "true");
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ error: { message: "Không tải được thống kê." } }, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ data: { classId: "class-a", assignments: [] } }))
      .mockResolvedValueOnce(Response.json({ error: { message: "Bạn không còn quyền tải CSV." } }, { status: 403 }));
    vi.stubGlobal("fetch", fetch);
    open("TEACHER", "/teacher/classes/class-a");
    fireEvent.click(await screen.findByRole("button", { name: "Thống kê", exact: true }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Không tải được thống kê.");
    expect(screen.getByRole("button", { name: "Xuất CSV" })).toBeDisabled();
    clickButton("Tải lại");
    expect(await screen.findByText("Lớp chưa có bài được giao.")).toBeVisible();
    clickButton("Xuất CSV");
    expect(await screen.findByRole("alert")).toHaveTextContent("Bạn không còn quyền tải CSV.");
    expect(screen.getByRole("button", { name: "Xuất CSV" })).toBeEnabled();
    expect(fetch).toHaveBeenLastCalledWith("/api/v1/classes/class-a/scores.csv", expect.objectContaining({
      credentials: "include", headers: { Accept: "text/csv" },
    }));
  });
});

describe("[FR-CLS-01][FR-CLS-02][FR-CLS-04][FR-CLS-05] Teacher page integration", () => {
  it("creates a class with ClassInput and an Idempotency-Key, then opens its detail", async () => {
    vi.mocked(api.createClass).mockResolvedValue(cls);
    open("TEACHER");
    clickButton("Tạo lớp");
    fireEvent.change(screen.getByLabelText("Tên lớp"), { target: { value: "IELTS A" } });
    fireEvent.change(screen.getByLabelText("Band mục tiêu"), { target: { value: "6.5" } });
    fireEvent.click(within(screen.getByRole("dialog", { name: "Tạo lớp mới" })).getByRole("button", { name: "Tạo lớp" }));
    await waitFor(() => expect(api.createClass).toHaveBeenCalledWith({ name: "IELTS A", description: "", targetBand: 6.5 }, expect.any(String)));
    expect(await screen.findByTestId("join-code")).toHaveTextContent("AB2CD3");
    expect(window.location.pathname).toBe("/teacher/classes/class-a");
  });

  it("reuses the same Idempotency-Key when the network fails before an answer", async () => {
    vi.mocked(api.createClass).mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValueOnce(cls);
    open("TEACHER");
    clickButton("Tạo lớp");
    fireEvent.change(screen.getByLabelText("Tên lớp"), { target: { value: "IELTS A" } });
    fireEvent.change(screen.getByLabelText("Band mục tiêu"), { target: { value: "6.5" } });
    const dialog = within(screen.getByRole("dialog", { name: "Tạo lớp mới" }));
    fireEvent.click(dialog.getByRole("button", { name: "Tạo lớp" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Failed to fetch");
    fireEvent.click(dialog.getByRole("button", { name: "Tạo lớp" }));
    await screen.findByTestId("join-code");
    const [first, second] = vi.mocked(api.createClass).mock.calls;
    expect(second[1]).toBe(first[1]);
  });

  it("shows the class schedule from API-06, saves edits and creates a session", async () => {
    vi.mocked(api.updateClass).mockResolvedValue(cls);
    vi.mocked(api.createSession).mockResolvedValue(session);
    open("TEACHER", "/teacher/classes/class-a");
    await screen.findByTestId("join-code");
    clickButton("Buổi học");
    const schedule = screen.getByRole("region", { name: "Lịch buổi học của lớp" });
    expect(within(schedule).getByRole("link")).toHaveAttribute("href", session.meetingUrl);
    clickButton("Sửa lớp");
    fireEvent.change(screen.getByLabelText("Tên lớp"), { target: { value: "IELTS sửa" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    await waitFor(() => expect(api.updateClass).toHaveBeenCalledWith("class-a", { name: "IELTS sửa", description: "Reading", targetBand: 6.5 }));
    await screen.findByTestId("join-code");
    clickButton("Thêm buổi học");
    fireEvent.change(screen.getByLabelText("Bắt đầu"), { target: { value: "2026-12-01T18:00" } });
    fireEvent.change(screen.getByLabelText("Kết thúc"), { target: { value: "2026-12-01T19:00" } });
    fireEvent.change(screen.getByLabelText("Link phòng học"), { target: { value: "https://zoom.us/j/123" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo buổi học" }));
    await waitFor(() => expect(api.createSession).toHaveBeenCalledWith("class-a", { startsAt: new Date("2026-12-01T18:00").toISOString(), endsAt: new Date("2026-12-01T19:00").toISOString(), meetingUrl: "https://zoom.us/j/123" }, expect.any(String)));
  });

  it("requires confirmation to remove, preserves roster on 409, then refreshes after success", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    vi.mocked(api.removeStudent).mockRejectedValueOnce(new ApiError(409, "ACTIVE_ATTEMPT_EXISTS", "Học sinh còn bài làm chưa đóng.", {}));
    open("TEACHER", "/teacher/classes/class-a");
    const button = await screen.findByRole("button", { name: "Xóa An" });
    fireEvent.click(button);
    expect(api.removeStudent).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    fireEvent.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent("Học sinh còn bài làm chưa đóng.");
    expect(screen.getByText("An")).toBeInTheDocument();
    vi.mocked(api.removeStudent).mockResolvedValue(undefined);
    vi.mocked(api.listStudents).mockResolvedValue({ data: [], pagination: { ...pagination, total: 0 } });
    fireEvent.click(screen.getByRole("button", { name: "Xóa An" }));
    expect(await screen.findByText("Lớp chưa có học sinh.")).toBeInTheDocument();
  });

  it("refreshes a regenerated code and makes archived classes read-only", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(api.regenerateJoinCode).mockResolvedValue({ joinCode: "K7Q2PA" });
    vi.mocked(api.archiveClass).mockResolvedValue(undefined);
    open("TEACHER", "/teacher/classes/class-a");
    await screen.findByTestId("join-code");
    vi.mocked(api.getClass).mockResolvedValue({ ...cls, joinCode: "K7Q2PA" });
    fireEvent.click(screen.getByRole("button", { name: "Tạo lại mã" }));
    await waitFor(() => expect(screen.getByTestId("join-code")).toHaveTextContent("K7Q2PA"));
    expect(api.regenerateJoinCode).toHaveBeenCalledWith("class-a", expect.any(String));
    vi.mocked(api.getClass).mockResolvedValue({ ...cls, joinCode: "K7Q2PA", archivedAt: "2026-12-01T00:00:00Z" });
    fireEvent.click(screen.getByText("Thêm thao tác"));
    clickButton("Lưu trữ lớp");
    expect(await screen.findByText("Lớp đã lưu trữ: chỉ xem lại, không sửa thông tin hay tạo buổi học mới.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tạo lại mã" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Tạo buổi học" })).not.toBeInTheDocument();
  });

  it("loads later pages of classes", async () => {
    vi.mocked(api.listClasses).mockResolvedValue({ data: [cls], pagination: { ...pagination, total: 21 } });
    open("TEACHER");
    const pages = await screen.findByRole("navigation", { name: "Phân trang lớp" });
    fireEvent.click(within(pages).getByRole("button", { name: "Trang sau" }));
    await waitFor(() => expect(api.listClasses).toHaveBeenLastCalledWith({ page: 2, pageSize: 10 }));
  });
});

describe("[FR-CLS-03][FR-CLS-06] Student page integration", () => {
  it("requires a valid-length code, previews teacher, and only joins after confirmation", async () => {
    vi.mocked(api.joinClass).mockImplementation(async () => {
      vi.mocked(api.getClass).mockResolvedValue({ ...studentCls, id: "class-b", name: "IELTS B" });
      return { class: { ...studentCls, id: "class-b", name: "IELTS B" }, enrollmentId: "e1", alreadyJoined: false };
    });
    open("STUDENT");
    clickButton("Tham gia lớp");
    fireEvent.click(screen.getByRole("button", { name: "Xem trước lớp" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Nhập mã lớp gồm 6 ký tự.");
    expect(api.previewJoin).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Mã lớp 6 ký tự"), { target: { value: "ab2cd3" } });
    fireEvent.click(screen.getByRole("button", { name: "Xem trước lớp" }));
    expect(await screen.findByText("Giáo viên: Cô Lan")).toBeInTheDocument();
    expect(api.joinClass).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận tham gia" }));
    expect(await screen.findByText("Đã tham gia lớp thành công.")).toBeInTheDocument();
    expect(api.joinClass).toHaveBeenCalledWith("AB2CD3");
    expect(window.location.pathname).toBe("/student/classes/class-b");
  });

  it("reports an existing membership from the join result and opens the class (UC-03 2b)", async () => {
    vi.mocked(api.getClass).mockResolvedValue(studentCls);
    vi.mocked(api.previewJoin).mockResolvedValue({ className: cls.name, teacherName: "Cô Lan" });
    vi.mocked(api.joinClass).mockResolvedValue({ class: studentCls, enrollmentId: "e1", alreadyJoined: true });
    open("STUDENT");
    clickButton("Tham gia lớp");
    fireEvent.change(screen.getByLabelText("Mã lớp 6 ký tự"), { target: { value: "AB2CD3" } });
    fireEvent.click(screen.getByRole("button", { name: "Xem trước lớp" }));
    fireEvent.click(await screen.findByRole("button", { name: "Xác nhận tham gia" }));
    expect(await screen.findByText("Bạn đã tham gia lớp này.")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/student/classes/class-a");
  });

  it("invalidates confirmation if a code changes and shows a 404 from the join race", async () => {
    vi.mocked(api.joinClass).mockRejectedValue(new ApiError(404, "INVALID_JOIN_CODE", "Mã lớp không hợp lệ.", {}));
    open("STUDENT");
    clickButton("Tham gia lớp");
    fireEvent.change(screen.getByLabelText("Mã lớp 6 ký tự"), { target: { value: "AB2CD3" } });
    fireEvent.click(screen.getByRole("button", { name: "Xem trước lớp" }));
    await screen.findByText("Giáo viên: Cô Lan");
    fireEvent.change(screen.getByLabelText("Mã lớp 6 ký tự"), { target: { value: "K7Q2PA" } });
    expect(screen.queryByRole("button", { name: "Xác nhận tham gia" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Xem trước lớp" }));
    await screen.findByText("Giáo viên: Cô Lan");
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận tham gia" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Mã lớp không hợp lệ.");
    expect(screen.queryByRole("button", { name: "Xác nhận tham gia" })).not.toBeInTheDocument();
  });

  it("shows paginated upcoming sessions with the class name", async () => {
    vi.mocked(api.listUpcomingSessions).mockResolvedValue({ data: [session], pagination: { page: 1, pageSize: 10, total: 11 } });
    open("STUDENT", "/student/schedule");
    const schedule = await screen.findByRole("region", { name: "Buổi học sắp tới" });
    expect(within(schedule).getByRole("heading", { name: "IELTS A" })).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("navigation", { name: "Phân trang lịch học" })).getByRole("button", { name: "Trang sau" }));
    await waitFor(() => expect(api.listUpcomingSessions).toHaveBeenLastCalledWith({ page: 2, pageSize: 10 }));
  });

  it("shows empty states and allows retrying a failed schedule load", async () => {
    vi.mocked(api.listClasses).mockResolvedValue({ data: [], pagination: { ...pagination, total: 0 } });
    vi.mocked(api.listUpcomingSessions).mockRejectedValueOnce(new Error("Mất kết nối lịch học."));
    open("STUDENT");
    expect(await screen.findByText(/Bạn chưa tham gia lớp nào/)).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("navigation", { name: "Điều hướng chính" })).getByRole("link", { name: "Lịch học" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Mất kết nối lịch học.");
    clickButton("Tải lại lịch học");
    expect(await screen.findByText("Chưa có buổi học sắp tới.")).toBeInTheDocument();
  });

  it("ignores a stale detail response when navigating to another class", async () => {
    let resolveFirst!: (value: api.StudentClass) => void;
    vi.mocked(api.getClass).mockImplementation((id) => id === "class-a" ? new Promise((resolve) => { resolveFirst = resolve; }) : Promise.resolve({ ...studentCls, id, name: "IELTS B" }));
    vi.mocked(api.listClasses).mockResolvedValue({ data: [studentCls, { ...studentCls, id: "class-b", name: "IELTS B" }], pagination: { ...pagination, total: 2 } });
    open("STUDENT", "/student/classes/class-a");
    fireEvent.click(await screen.findByRole("link", { name: "IELTS B" }));
    const detail = await screen.findByRole("region", { name: "Chi tiết lớp" });
    expect(await within(detail).findByRole("heading", { name: "IELTS B" })).toBeInTheDocument();
    await act(async () => resolveFirst(studentCls));
    expect(within(detail).queryByRole("heading", { name: "IELTS A" })).not.toBeInTheDocument();
  });
});
