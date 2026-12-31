import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as api from "../../classroom.api.ts";
import { cls, pagination, open, clickButton, setupClassroomPageTest } from "../pageHelpers.tsx";

vi.mock("../../classroom.api.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../classroom.api.ts")>();
  const mocked = Object.fromEntries(Object.keys(actual).map((key) => [key, vi.fn()]));
  return { ...mocked, isTeacherDetail: actual.isTeacherDetail };
});

setupClassroomPageTest();

describe("[UC-02][US-CLS-01][FR-CLS-01] trang lớp học của giáo viên", () => {
  it("[AC1-US-CLS-01] creates a class with ClassInput and an Idempotency-Key, then opens its detail", async () => {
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

  it("loads later pages of classes", async () => {
    vi.mocked(api.listClasses).mockResolvedValue({ data: [cls], pagination: { ...pagination, total: 21 } });
    open("TEACHER");
    const pages = await screen.findByRole("navigation", { name: "Phân trang lớp" });
    fireEvent.click(within(pages).getByRole("button", { name: "Trang sau" }));
    await waitFor(() => expect(api.listClasses).toHaveBeenLastCalledWith({ page: 2, pageSize: 10 }));
  });
});
