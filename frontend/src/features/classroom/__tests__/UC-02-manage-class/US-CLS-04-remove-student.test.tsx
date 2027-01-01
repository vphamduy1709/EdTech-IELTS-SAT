import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as api from "../../classroom.api.ts";
import { ApiError } from "../../../../lib/api-client.ts";
import { pagination, open, setupClassroomPageTest } from "../pageHelpers.tsx";

vi.mock("../../classroom.api.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../classroom.api.ts")>();
  const mocked = Object.fromEntries(Object.keys(actual).map((key) => [key, vi.fn()]));
  return { ...mocked, isTeacherDetail: actual.isTeacherDetail };
});

setupClassroomPageTest();

describe("[UC-02][US-CLS-04][FR-CLS-04] xóa học sinh trên trang lớp", () => {
  it("[TC-106][AC2-US-CLS-04] preserves the roster when the student still has an open attempt", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(api.removeStudent).mockRejectedValueOnce(new ApiError(409, "ACTIVE_ATTEMPT_EXISTS", "Học sinh còn bài làm chưa đóng.", {}));
    open("TEACHER", "/teacher/classes/class-a");
    fireEvent.click(await screen.findByRole("button", { name: "Xóa An" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Học sinh còn bài làm chưa đóng.");
    expect(screen.getByText("An")).toBeInTheDocument();
  });

  it("[TC-103][AC1-US-CLS-04] requires confirmation to remove, then refreshes the roster after success", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    vi.mocked(api.removeStudent).mockResolvedValue(undefined);
    open("TEACHER", "/teacher/classes/class-a");
    fireEvent.click(await screen.findByRole("button", { name: "Xóa An" }));
    expect(api.removeStudent).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    vi.mocked(api.listStudents).mockResolvedValue({ data: [], pagination: { ...pagination, total: 0 } });
    fireEvent.click(screen.getByRole("button", { name: "Xóa An" }));
    expect(await screen.findByText("Lớp chưa có học sinh.")).toBeInTheDocument();
  });
});
