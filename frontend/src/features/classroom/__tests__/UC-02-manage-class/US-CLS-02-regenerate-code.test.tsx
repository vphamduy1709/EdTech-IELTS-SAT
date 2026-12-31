import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as api from "../../classroom.api.ts";
import { cls, open, clickButton, setupClassroomPageTest } from "../pageHelpers.tsx";

vi.mock("../../classroom.api.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../classroom.api.ts")>();
  const mocked = Object.fromEntries(Object.keys(actual).map((key) => [key, vi.fn()]));
  return { ...mocked, isTeacherDetail: actual.isTeacherDetail };
});

setupClassroomPageTest();

describe("[UC-02][US-CLS-02][FR-CLS-02] tạo lại mã trên trang lớp", () => {
  it("[AC1-US-CLS-02][AC2-US-CLS-01] refreshes a regenerated code and makes archived classes read-only", async () => {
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
});
