import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClassForm } from "../ClassForm.tsx";
import { SessionForm } from "../SessionForm.tsx";
import { UpcomingSessionsList } from "../UpcomingSessionsList.tsx";
import { ApiError } from "../../../lib/api-client.ts";

afterEach(cleanup);

describe("[FR-CLS-01] Class details form", () => {
  it("requires a class name before saving", async () => {
    const save = vi.fn();
    render(<ClassForm onSave={save} />);
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    expect(await screen.findByText("Nhập tên lớp." )).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it("saves the edited fields through its callback", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    render(<ClassForm initialValues={{ name: "IELTS A", description: "Reading", targetBand: "6.5" }} onSave={save} />);
    fireEvent.change(screen.getByLabelText("Tên lớp"), { target: { value: "IELTS B" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ name: "IELTS B", description: "Reading", targetBand: "6.5" }));
  });

  it("preserves input and shows an error if saving fails", async () => {
    render(<ClassForm onSave={vi.fn().mockRejectedValue(new Error("Không thể lưu lớp."))} />);
    fireEvent.change(screen.getByLabelText("Tên lớp"), { target: { value: "IELTS A" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Không thể lưu lớp.");
    expect(screen.getByLabelText("Tên lớp")).toHaveValue("IELTS A");
  });

  it("prevents duplicate submissions while saving", async () => {
    let finish!: () => void;
    const save = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    render(<ClassForm initialValues={{ name: "IELTS A", description: "", targetBand: "" }} onSave={save} />);
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    expect(await screen.findByRole("button", { name: "Đang lưu…" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Đang lưu…" }));
    expect(save).toHaveBeenCalledTimes(1);
    finish();
    await waitFor(() => expect(screen.getByRole("button", { name: "Lưu lớp" })).toBeEnabled());
  });

  it.each(["6.3", "9.5", "-1", "abc", "Infinity"])("rejects invalid band %s", async (value) => {
    const save = vi.fn();
    render(<ClassForm initialValues={{ name: "IELTS", description: "", targetBand: value }} onSave={save} />);
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    expect(await screen.findByText("Band phải từ 0 đến 9, theo bước 0.5.")).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it("maps a backend validation error to its field and keeps the values", async () => {
    render(<ClassForm initialValues={{ name: "IELTS", description: "", targetBand: "6.5" }} onSave={vi.fn().mockRejectedValue(new ApiError(422, "VALIDATION_FAILED", "Dữ liệu không hợp lệ.", { targetBand: "Band không hợp lệ." }))} />);
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    expect(await screen.findByText("Band không hợp lệ.")).toBeInTheDocument();
    expect(screen.getByLabelText("Band mục tiêu")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Tên lớp")).toHaveValue("IELTS");
  });
});

function fillSession() {
  fireEvent.change(screen.getByLabelText("Tên buổi học"), { target: { value: "Reading practice" } });
  fireEvent.change(screen.getByLabelText("Bắt đầu"), { target: { value: "2026-12-01T18:00" } });
  fireEvent.change(screen.getByLabelText("Kết thúc"), { target: { value: "2026-12-01T19:00" } });
  fireEvent.change(screen.getByLabelText("Link phòng học"), { target: { value: "https://meet.google.com/abc-defg-hij" } });
}

describe("[FR-CLS-05] Session form validation per BR-CLS-07", () => {
  it("rejects an end time equal to the start time", async () => {
    const save = vi.fn();
    render(<SessionForm onSave={save} />);
    fillSession();
    fireEvent.change(screen.getByLabelText("Kết thúc"), { target: { value: "2026-12-01T18:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo buổi học" }));
    expect(await screen.findByText("Giờ kết thúc phải sau giờ bắt đầu.")).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it("rejects an end time before the start time", async () => {
    const save = vi.fn();
    render(<SessionForm onSave={save} />);
    fillSession();
    fireEvent.change(screen.getByLabelText("Kết thúc"), { target: { value: "2026-12-01T17:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo buổi học" }));
    expect(await screen.findByText("Giờ kết thúc phải sau giờ bắt đầu.")).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it.each(["javascript:alert(1)", "ftp://example.com/room", "not a URL"])("rejects unsupported meeting URL %s", async (url) => {
    const save = vi.fn();
    render(<SessionForm onSave={save} />);
    fillSession();
    fireEvent.change(screen.getByLabelText("Link phòng học"), { target: { value: url } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo buổi học" }));
    expect(await screen.findByText("Nhập link phòng học bắt đầu bằng http:// hoặc https://.")).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it("converts local times to UTC before passing them to the caller", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    render(<SessionForm onSave={save} />);
    fillSession();
    fireEvent.click(screen.getByRole("button", { name: "Tạo buổi học" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ title: "Reading practice", startsAt: new Date("2026-12-01T18:00").toISOString(), endsAt: new Date("2026-12-01T19:00").toISOString(), meetingUrl: "https://meet.google.com/abc-defg-hij" }));
  });

  it("keeps the form when the backend rejects the session", async () => {
    render(<SessionForm onSave={vi.fn().mockRejectedValue(new Error("Bạn không có quyền quản lý lớp này."))} />);
    fillSession();
    fireEvent.click(screen.getByRole("button", { name: "Tạo buổi học" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Bạn không có quyền quản lý lớp này.");
    expect(screen.getByLabelText("Tên buổi học")).toHaveValue("Reading practice");
  });

  it("allows an untitled session and maps server time validation to endsAt", async () => {
    const save = vi.fn().mockRejectedValue(new ApiError(422, "VALIDATION_FAILED", "Dữ liệu không hợp lệ.", { endsAt: "Giờ kết thúc không hợp lệ." }));
    render(<SessionForm onSave={save} />);
    fillSession();
    fireEvent.change(screen.getByLabelText("Tên buổi học"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo buổi học" }));
    expect(await screen.findByText("Giờ kết thúc không hợp lệ.")).toBeInTheDocument();
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ title: "" }));
    expect(screen.getByLabelText("Kết thúc")).toHaveAttribute("aria-invalid", "true");
  });
});

describe("[FR-CLS-06] Upcoming sessions display per BR-CLS-08", () => {
  it("shows an empty schedule", () => {
    render(<UpcomingSessionsList sessions={[]} />);
    expect(screen.getByText("Chưa có buổi học sắp tới.")).toBeInTheDocument();
  });

  it("orders sessions across classes and opens valid meeting links safely", () => {
    const sessions = [
      { id: "later", className: "IELTS B", title: "Writing", startsAt: "2026-12-02T11:00:00Z", endsAt: "2026-12-02T12:00:00Z", meetingUrl: "https://zoom.us/j/123" },
      { id: "first", className: "IELTS A", title: "Reading", startsAt: "2026-12-01T11:00:00Z", endsAt: "2026-12-01T12:00:00Z", meetingUrl: "https://meet.google.com/abc" },
    ];
    render(<UpcomingSessionsList sessions={sessions} />);
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("IELTS A");
    expect(items[1]).toHaveTextContent("IELTS B");
    expect(sessions[0].id).toBe("later");
    const link = screen.getByRole("link", { name: "Vào buổi học Reading" });
    expect(link).toHaveAttribute("href", "https://meet.google.com/abc");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("does not make an executable link from invalid server data", () => {
    render(<UpcomingSessionsList sessions={[{ id: "bad", className: "IELTS A", title: "Reading", startsAt: "2026-12-01T11:00:00Z", endsAt: "2026-12-01T12:00:00Z", meetingUrl: "javascript:alert(1)" }]} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("Link phòng học không hợp lệ.")).toBeInTheDocument();
  });

  it("renders a readable fallback for a null session title", () => {
    render(<UpcomingSessionsList sessions={[{ id: "untitled", className: "IELTS", title: null, startsAt: "2026-12-01T11:00:00Z", endsAt: "2026-12-01T12:00:00Z", meetingUrl: "https://zoom.us/j/123" }]} />);
    expect(screen.getByRole("heading", { name: "Buổi học" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Vào buổi học Buổi học" })).toBeInTheDocument();
  });
});
