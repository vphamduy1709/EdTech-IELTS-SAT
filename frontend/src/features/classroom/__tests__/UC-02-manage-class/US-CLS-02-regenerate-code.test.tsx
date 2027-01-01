import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as api from "../../classroom.api.ts";
import { cls, open, setupClassroomPageTest } from "../pageHelpers.tsx";

vi.mock("../../classroom.api.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../classroom.api.ts")>();
  const mocked = Object.fromEntries(Object.keys(actual).map((key) => [key, vi.fn()]));
  return { ...mocked, isTeacherDetail: actual.isTeacherDetail };
});

setupClassroomPageTest();

describe("[UC-02][US-CLS-02][FR-CLS-02] tạo lại mã trên trang lớp", () => {
  it("[TC-097][AC1-US-CLS-02] refreshes a regenerated code", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(api.regenerateJoinCode).mockResolvedValue({ joinCode: "K7Q2PA" });
    open("TEACHER", "/teacher/classes/class-a");
    await screen.findByTestId("join-code");
    vi.mocked(api.getClass).mockResolvedValue({ ...cls, joinCode: "K7Q2PA" });
    fireEvent.click(screen.getByRole("button", { name: "Tạo lại mã" }));
    await waitFor(() => expect(screen.getByTestId("join-code")).toHaveTextContent("K7Q2PA"));
    expect(api.regenerateJoinCode).toHaveBeenCalledWith("class-a", expect.any(String));
  });
});
