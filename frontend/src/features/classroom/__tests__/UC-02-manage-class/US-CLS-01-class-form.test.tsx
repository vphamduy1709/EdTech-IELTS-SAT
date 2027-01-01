import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ClassForm } from "../../ClassForm.tsx";
import { ApiError } from "../../../../lib/api-client.ts";
import { setupFormTest } from "../formHelpers.ts";

setupFormTest();

describe("[UC-02][US-CLS-01][FR-CLS-01] form thông tin lớp", () => {
  it("[TC-096][AC5-US-CLS-01] requires a class name and a target band before saving", async () => {
    const save = vi.fn();
    render(<ClassForm onSave={save} />);
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    expect(await screen.findByText("Nhập tên lớp.")).toBeInTheDocument();
    expect(screen.getByText("Nhập band mục tiêu.")).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it("[TC-090][AC1-US-CLS-01] saves the edited fields through its callback", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    render(<ClassForm initialValues={{ name: "IELTS A", description: "Reading", targetBand: "6.5" }} onSave={save} />);
    fireEvent.change(screen.getByLabelText("Tên lớp"), { target: { value: "IELTS B" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ name: "IELTS B", description: "Reading", targetBand: "6.5" }));
  });

  it("[TECH] preserves input and shows an error if saving fails", async () => {
    render(<ClassForm onSave={vi.fn().mockRejectedValue(new Error("Không thể lưu lớp."))} />);
    fireEvent.change(screen.getByLabelText("Tên lớp"), { target: { value: "IELTS A" } });
    fireEvent.change(screen.getByLabelText("Band mục tiêu"), { target: { value: "7" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Không thể lưu lớp.");
    expect(screen.getByLabelText("Tên lớp")).toHaveValue("IELTS A");
  });

  it("[TECH] prevents duplicate submissions while saving", async () => {
    let finish!: () => void;
    const save = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    render(<ClassForm initialValues={{ name: "IELTS A", description: "", targetBand: "6" }} onSave={save} />);
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    expect(await screen.findByRole("button", { name: "Đang lưu…" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Đang lưu…" }));
    expect(save).toHaveBeenCalledTimes(1);
    finish();
    await waitFor(() => expect(screen.getByRole("button", { name: "Lưu lớp" })).toBeEnabled());
  });

  it.each(["6.3", "9.5", "-1", "abc", "Infinity"])("[TC-096][AC5-US-CLS-01] rejects invalid band %s", async (value) => {
    const save = vi.fn();
    render(<ClassForm initialValues={{ name: "IELTS", description: "", targetBand: value }} onSave={save} />);
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    expect(await screen.findByText("Band phải từ 0 đến 9, theo bước 0.5.")).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it("[TC-096][AC5-US-CLS-01] maps a backend validation error (details[].path) to its field and keeps the values", async () => {
    render(<ClassForm initialValues={{ name: "IELTS", description: "", targetBand: "6.5" }} onSave={vi.fn().mockRejectedValue(new ApiError(422, "VALIDATION_ERROR", "Dữ liệu không hợp lệ.", { targetBand: "Band không hợp lệ." }))} />);
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    expect(await screen.findByText("Band không hợp lệ.")).toBeInTheDocument();
    expect(screen.getByLabelText("Band mục tiêu")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Tên lớp")).toHaveValue("IELTS");
  });
});
