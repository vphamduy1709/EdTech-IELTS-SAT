import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { activeClass, assignment, json, pageResponse, open, setupAssignmentPageTest } from "../pageHelpers.tsx";

setupAssignmentPageTest();

describe("[UC-05][US-ASG-04][FR-ASG-04] danh sách nộp", () => {
  it("[TC-014][AC1-US-ASG-04] phân trang danh sách và giữ band 0 khi đã chấm", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: string) => {
      const url = new URL(input, "http://localhost");
      if (url.pathname === "/api/v1/classes") return pageResponse([activeClass]);
      if (!url.pathname.endsWith("/submissions")) return json({ data: assignment });
      const page = Number(url.searchParams.get("page"));
      const row = page === 1
        ? { studentId: "s1", fullName: "An", status: "NOT_SUBMITTED", submittedAt: null, band: null, gradeStatus: null }
        : { studentId: "s2", fullName: "Bình", status: "SUBMITTED", submittedAt: assignment.deadline, band: 0, gradeStatus: "PUBLISHED" };
      return pageResponse([row], page, 20, 21);
    }));
    open("TEACHER", `/teacher/assignments/${assignment.id}/submissions`);
    expect(await screen.findByRole("link", { name: "← Bài đã giao" })).toBeVisible();
    const firstRow = (await screen.findByRole("rowheader", { name: "An" })).closest("tr")!;
    expect(within(firstRow).getByText("Chưa nộp")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Trang sau" }));
    const secondRow = (await screen.findByRole("rowheader", { name: "Bình" })).closest("tr")!;
    expect(within(secondRow).getByText("Đã nộp", { exact: true })).toBeVisible();
    expect(within(secondRow).getByRole("cell", { name: "0" })).toBeVisible();
    const filters = within(screen.getByRole("group", { name: "Lọc danh sách nộp trên trang này" }));
    fireEvent.click(filters.getByRole("button", { name: "Chưa nộp", exact: true }));
    expect(screen.queryByRole("rowheader", { name: "Bình" })).not.toBeInTheDocument();
    expect(screen.getByText("Không có học sinh phù hợp trên trang này.")).toBeVisible();
  });
});
