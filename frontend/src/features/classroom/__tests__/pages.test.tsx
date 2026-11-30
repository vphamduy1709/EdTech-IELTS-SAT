import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../../../App.tsx";
import * as api from "../classroom.api.ts";
import { ApiError } from "../../../lib/api-client.ts";

vi.mock("../classroom.api.ts");
const cls: api.Classroom = { id: "class-a", name: "IELTS A", description: "Reading", targetBand: 6.5, status: "active", archivedAt: null, createdAt: "2026-11-30T00:00:00Z", updatedAt: "2026-11-30T00:00:00Z", joinCode: "AB2CD3" };
const roster: api.StudentRosterItem = { studentId: "s1", fullName: "An", email: "an@example.com", joinedAt: "2026-11-30T00:00:00Z" };
const pagination = { page: 1, pageSize: 10, total: 1 };
function open(role: "teacher" | "student", path = `/${role}/classes`) {
  localStorage.setItem("edtech.auth.user", JSON.stringify({ id: "user", fullName: "User", email: "user@example.com", role }));
  window.history.replaceState({}, "", path);
  return render(<App />);
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.listClasses).mockResolvedValue({ data: [cls], pagination });
  vi.mocked(api.getClass).mockImplementation((id) => id === cls.id ? Promise.resolve(cls) : Promise.reject(new ApiError(404, "NOT_FOUND", "Không tìm thấy lớp.", {})));
  vi.mocked(api.listStudents).mockResolvedValue({ data: [roster], pagination });
  vi.mocked(api.listUpcomingSessions).mockResolvedValue([]);
  vi.mocked(api.previewJoin).mockResolvedValue({ classId: "class-b", className: "IELTS B", teacherName: "Cô Lan" });
});
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); });

describe("[FR-CLS-01][FR-CLS-02][FR-CLS-04][FR-CLS-05] Teacher page integration", () => {
  it("creates a class with numeric band, then opens its detail", async () => {
    vi.mocked(api.createClass).mockResolvedValue(cls);
    open("teacher");
    fireEvent.change(screen.getByLabelText("Tên lớp"), { target: { value: "IELTS A" } });
    fireEvent.change(screen.getByLabelText("Band mục tiêu"), { target: { value: "6.5" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    await waitFor(() => expect(api.createClass).toHaveBeenCalledWith({ name: "IELTS A", description: "", targetBand: 6.5 }));
    expect(await screen.findByTestId("join-code")).toHaveTextContent("AB2CD3");
    expect(window.location.pathname).toBe("/teacher/classes/class-a");
  });

  it("saves edits and creates an untitled session with UTC times", async () => {
    vi.mocked(api.updateClass).mockResolvedValue(cls);
    vi.mocked(api.createSession).mockResolvedValue({} as api.ClassSession);
    open("teacher", "/teacher/classes/class-a");
    await screen.findByTestId("join-code");
    fireEvent.change(screen.getByLabelText("Tên lớp"), { target: { value: "IELTS sửa" } });
    fireEvent.change(screen.getByLabelText("Band mục tiêu"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    await waitFor(() => expect(api.updateClass).toHaveBeenCalledWith("class-a", { name: "IELTS sửa", description: "Reading", targetBand: null }));
    await screen.findByTestId("join-code");
    fireEvent.change(screen.getByLabelText("Bắt đầu"), { target: { value: "2026-12-01T18:00" } });
    fireEvent.change(screen.getByLabelText("Kết thúc"), { target: { value: "2026-12-01T19:00" } });
    fireEvent.change(screen.getByLabelText("Link phòng học"), { target: { value: "https://zoom.us/j/123" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo buổi học" }));
    await waitFor(() => expect(api.createSession).toHaveBeenCalledWith("class-a", { title: undefined, startsAt: new Date("2026-12-01T18:00").toISOString(), endsAt: new Date("2026-12-01T19:00").toISOString(), meetingUrl: "https://zoom.us/j/123" }));
  });

  it("requires confirmation to remove, preserves roster on 409, then refreshes after success", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    vi.mocked(api.removeStudent).mockRejectedValueOnce(new ApiError(409, "STUDENT_HAS_OPEN_ATTEMPT", "Học sinh còn bài làm chưa đóng.", {}));
    open("teacher", "/teacher/classes/class-a");
    const button = await screen.findByRole("button", { name: "Xóa An" });
    fireEvent.click(button);
    expect(api.removeStudent).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    fireEvent.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent("Học sinh còn bài làm chưa đóng.");
    expect(screen.getByText(roster.email)).toBeInTheDocument();
    vi.mocked(api.removeStudent).mockResolvedValue(undefined);
    vi.mocked(api.listStudents).mockResolvedValue({ data: [], pagination: { ...pagination, total: 0 } });
    fireEvent.click(screen.getByRole("button", { name: "Xóa An" }));
    expect(await screen.findByText("Lớp chưa có học sinh.")).toBeInTheDocument();
  });

  it("refreshes a regenerated code and disables actions on archived classes", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(api.regenerateJoinCode).mockResolvedValue({ ...cls, joinCode: "K7Q2PA" });
    vi.mocked(api.archiveClass).mockResolvedValue({ ...cls, status: "archived" });
    open("teacher", "/teacher/classes/class-a");
    await screen.findByTestId("join-code");
    vi.mocked(api.getClass).mockResolvedValue({ ...cls, joinCode: "K7Q2PA" });
    fireEvent.click(screen.getByRole("button", { name: "Tạo lại mã" }));
    await waitFor(() => expect(screen.getByTestId("join-code")).toHaveTextContent("K7Q2PA"));
    vi.mocked(api.getClass).mockResolvedValue({ ...cls, joinCode: "K7Q2PA", status: "archived" });
    fireEvent.click(screen.getByRole("button", { name: "Lưu trữ lớp" }));
    expect(await screen.findByText("Lớp đã lưu trữ, không thể tạo buổi học mới.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tạo lại mã" })).toBeDisabled();
  });

  it("loads later pages and resets pagination on status filter changes", async () => {
    vi.mocked(api.listClasses).mockResolvedValue({ data: [cls], pagination: { ...pagination, total: 21 } });
    open("teacher");
    const pages = await screen.findByRole("navigation", { name: "Phân trang lớp" });
    fireEvent.click(within(pages).getByRole("button", { name: "Trang sau" }));
    await waitFor(() => expect(api.listClasses).toHaveBeenLastCalledWith({ page: 2, pageSize: 10, status: undefined }));
    fireEvent.change(screen.getByLabelText("Trạng thái lớp"), { target: { value: "archived" } });
    await waitFor(() => expect(api.listClasses).toHaveBeenLastCalledWith({ page: 1, pageSize: 10, status: "archived" }));
  });
});

describe("[FR-CLS-03][FR-CLS-06] Student page integration", () => {
  it("requires a valid-length code, previews teacher, and only joins after confirmation", async () => {
    vi.mocked(api.joinClass).mockImplementation(async () => {
      vi.mocked(api.getClass).mockResolvedValue({ ...cls, id: "class-b", name: "IELTS B" });
      return { classId: "class-b", created: true, alreadyJoined: false };
    });
    open("student");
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

  it("opens an existing membership without submitting another join", async () => {
    vi.mocked(api.previewJoin).mockResolvedValue({ classId: cls.id, className: cls.name, teacherName: "Cô Lan" });
    open("student");
    await screen.findByRole("link", { name: cls.name });
    fireEvent.change(screen.getByLabelText("Mã lớp 6 ký tự"), { target: { value: "AB2CD3" } });
    fireEvent.click(screen.getByRole("button", { name: "Xem trước lớp" }));
    expect(await screen.findByText("Bạn đã tham gia lớp này.")).toBeInTheDocument();
    expect(api.joinClass).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe("/student/classes/class-a");
  });

  it("invalidates confirmation if a code changes and shows a 404 from the join race", async () => {
    vi.mocked(api.joinClass).mockRejectedValue(new ApiError(404, "INVALID_JOIN_CODE", "Mã lớp không hợp lệ.", {}));
    open("student");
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

  it("recognizes an existing class even when it is outside the current list page", async () => {
    vi.mocked(api.listClasses).mockResolvedValue({ data: [], pagination: { ...pagination, total: 0 } });
    vi.mocked(api.previewJoin).mockResolvedValue({ classId: cls.id, className: cls.name, teacherName: "Cô Lan" });
    open("student");
    fireEvent.change(screen.getByLabelText("Mã lớp 6 ký tự"), { target: { value: "AB2CD3" } });
    fireEvent.click(screen.getByRole("button", { name: "Xem trước lớp" }));
    expect(await screen.findByText("Bạn đã tham gia lớp này.")).toBeInTheDocument();
    expect(api.getClass).toHaveBeenCalledWith(cls.id);
    expect(api.joinClass).not.toHaveBeenCalled();
  });

  it("shows empty states and allows retrying a failed schedule load", async () => {
    vi.mocked(api.listClasses).mockResolvedValue({ data: [], pagination: { ...pagination, total: 0 } });
    vi.mocked(api.listUpcomingSessions).mockRejectedValueOnce(new Error("Mất kết nối lịch học."));
    open("student");
    expect(await screen.findByText("Bạn chưa tham gia lớp nào trên trang này.")).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent("Mất kết nối lịch học.");
    fireEvent.click(screen.getByRole("button", { name: "Tải lại lớp và lịch" }));
    expect(await screen.findByText("Chưa có buổi học sắp tới.")).toBeInTheDocument();
  });

  it("ignores a stale detail response when navigating to another class", async () => {
    let resolveFirst!: (value: api.Classroom) => void;
    vi.mocked(api.getClass).mockImplementation((id) => id === "class-a" ? new Promise((resolve) => { resolveFirst = resolve; }) : Promise.resolve({ ...cls, id, name: "IELTS B" }));
    vi.mocked(api.listClasses).mockResolvedValue({ data: [cls, { ...cls, id: "class-b", name: "IELTS B" }], pagination: { ...pagination, total: 2 } });
    open("student", "/student/classes/class-a");
    fireEvent.click(await screen.findByRole("link", { name: "IELTS B" }));
    const detail = await screen.findByRole("region", { name: "Chi tiết lớp" });
    expect(await within(detail).findByRole("heading", { name: "IELTS B" })).toBeInTheDocument();
    await act(async () => resolveFirst(cls));
    expect(within(detail).queryByRole("heading", { name: "IELTS A" })).not.toBeInTheDocument();
  });
});
