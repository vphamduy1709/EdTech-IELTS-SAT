import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as api from "../../classroom.api.ts";
import { session, pagination, open, clickButton, setupClassroomPageTest } from "../pageHelpers.tsx";

vi.mock("../../classroom.api.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../classroom.api.ts")>();
  const mocked = Object.fromEntries(Object.keys(actual).map((key) => [key, vi.fn()]));
  return { ...mocked, isTeacherDetail: actual.isTeacherDetail };
});

setupClassroomPageTest();

describe("[UC-03][US-CLS-06][FR-CLS-06] học sinh xem lịch học", () => {
  it("[TC-109][AC1-US-CLS-06] shows paginated upcoming sessions with the class name", async () => {
    vi.mocked(api.listUpcomingSessions).mockResolvedValue({ data: [session], pagination: { page: 1, pageSize: 10, total: 11 } });
    open("STUDENT", "/student/schedule");
    const schedule = await screen.findByRole("region", { name: "Buổi học sắp tới" });
    expect(within(schedule).getByRole("heading", { name: "IELTS A" })).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("navigation", { name: "Phân trang lịch học" })).getByRole("button", { name: "Trang sau" }));
    await waitFor(() => expect(api.listUpcomingSessions).toHaveBeenLastCalledWith({ page: 2, pageSize: 10 }));
  });

  it("[TECH] shows empty states and allows retrying a failed schedule load", async () => {
    vi.mocked(api.listClasses).mockResolvedValue({ data: [], pagination: { ...pagination, total: 0 } });
    vi.mocked(api.listUpcomingSessions).mockRejectedValueOnce(new Error("Mất kết nối lịch học."));
    open("STUDENT");
    expect(await screen.findByText(/Bạn chưa tham gia lớp nào/)).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("navigation", { name: "Điều hướng chính" })).getByRole("link", { name: "Lịch học" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Mất kết nối lịch học.");
    clickButton("Tải lại lịch học");
    expect(await screen.findByText("Chưa có buổi học sắp tới.")).toBeInTheDocument();
  });
});
