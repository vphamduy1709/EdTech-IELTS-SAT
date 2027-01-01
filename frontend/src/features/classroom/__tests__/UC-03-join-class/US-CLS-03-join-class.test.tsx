import { act, fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as api from "../../classroom.api.ts";
import { ApiError } from "../../../../lib/api-client.ts";
import { cls, pagination, open, clickButton, setupClassroomPageTest } from "../pageHelpers.tsx";

vi.mock("../../classroom.api.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../classroom.api.ts")>();
  const mocked = Object.fromEntries(Object.keys(actual).map((key) => [key, vi.fn()]));
  return { ...mocked, isTeacherDetail: actual.isTeacherDetail };
});

const studentCls: api.StudentClass = { id: "class-a", teacherId: "t1", name: "IELTS A", description: "Reading", targetBand: 6.5, archivedAt: null };

setupClassroomPageTest();

describe("[UC-03][US-CLS-03][FR-CLS-03] học sinh tham gia lớp", () => {
  it("[TC-006][AC1-US-CLS-03] requires a valid-length code, previews teacher, and only joins after confirmation", async () => {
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

  it("[TC-102][AC3-US-CLS-03] reports an existing membership from the join result and opens the class (UC-03 2b)", async () => {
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

  it("[TC-100][AC2-US-CLS-03] invalidates confirmation if a code changes and shows a 404 from the join race", async () => {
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

  it("[TECH] ignores a stale detail response when navigating to another class", async () => {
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
