import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SessionForm } from "../../SessionForm.tsx";
import { ApiError } from "../../../../lib/api-client.ts";
import { setupFormTest } from "../formHelpers.ts";

function fillSession() {
  fireEvent.change(screen.getByLabelText("Bắt đầu"), { target: { value: "2026-12-01T18:00" } });
  fireEvent.change(screen.getByLabelText("Kết thúc"), { target: { value: "2026-12-01T19:00" } });
  fireEvent.change(screen.getByLabelText("Link phòng học"), { target: { value: "https://meet.google.com/abc-defg-hij" } });
}

setupFormTest();

describe("[UC-02][US-CLS-05][FR-CLS-05] form buổi học", () => {
  it("[TECH] has no session title field on the wire", () => {
    render(<SessionForm onSave={vi.fn()} />);
    expect(screen.queryByLabelText("Tên buổi học")).not.toBeInTheDocument();
  });

  it("[TC-007][AC2-US-CLS-05] rejects an end time equal to or before the start time", async () => {
    const save = vi.fn();
    render(<SessionForm onSave={save} />);
    fillSession();
    for (const end of ["2026-12-01T18:00", "2026-12-01T17:00"]) {
      fireEvent.change(screen.getByLabelText("Kết thúc"), { target: { value: end } });
      fireEvent.click(screen.getByRole("button", { name: "Tạo buổi học" }));
      expect(await screen.findByText("Giờ kết thúc phải sau giờ bắt đầu.")).toBeInTheDocument();
    }
    expect(save).not.toHaveBeenCalled();
  });

  it.each(["javascript:alert(1)", "ftp://example.com/room", "not a URL"])("[TC-108][AC2-US-CLS-05] rejects unsupported meeting URL %s", async (url) => {
    const save = vi.fn();
    render(<SessionForm onSave={save} />);
    fillSession();
    fireEvent.change(screen.getByLabelText("Link phòng học"), { target: { value: url } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo buổi học" }));
    expect(await screen.findByText("Nhập link phòng học bắt đầu bằng http:// hoặc https://.")).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it("[TECH] converts local times to UTC before passing them to the caller", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    render(<SessionForm onSave={save} />);
    fillSession();
    fireEvent.click(screen.getByRole("button", { name: "Tạo buổi học" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ startsAt: new Date("2026-12-01T18:00").toISOString(), endsAt: new Date("2026-12-01T19:00").toISOString(), meetingUrl: "https://meet.google.com/abc-defg-hij" }));
  });

  it("[TC-007][AC2-US-CLS-05] keeps the form and maps server time validation to endsAt", async () => {
    render(<SessionForm onSave={vi.fn().mockRejectedValue(new ApiError(422, "INVALID_SESSION_TIME", "Dữ liệu không hợp lệ.", { endsAt: "Giờ kết thúc phải sau giờ bắt đầu." }))} />);
    fillSession();
    fireEvent.click(screen.getByRole("button", { name: "Tạo buổi học" }));
    expect(await screen.findByText("Giờ kết thúc phải sau giờ bắt đầu.")).toBeInTheDocument();
    expect(screen.getByLabelText("Kết thúc")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Link phòng học")).toHaveValue("https://meet.google.com/abc-defg-hij");
  });
});
