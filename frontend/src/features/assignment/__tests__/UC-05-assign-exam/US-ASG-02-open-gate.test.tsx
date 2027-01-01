import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { StudentAssignment } from "../../assignment.api.ts";
import { activeClass, assignment, json, pageResponse, open, setupAssignmentPageTest } from "../pageHelpers.tsx";

setupAssignmentPageTest();

describe("[UC-05][US-ASG-02][FR-ASG-02] cổng vào bài dựa vào API chi tiết", () => {
  it("[TC-150][AC1-US-ASG-02] kiểm tra lại khi mở bài và hiển thị quá hạn nếu server đã đóng cổng", async () => {
    const openRow: StudentAssignment = {
      ...assignment, status: "OPEN", attemptId: null, canStartOrResume: true, serverNow: assignment.opensAt,
    };
    vi.stubGlobal("fetch", vi.fn(async (input: string) => {
      if (input.startsWith("/api/v1/classes?")) return pageResponse([activeClass]);
      if (input.startsWith("/api/v1/assignments?")) return pageResponse([openRow]);
      return json({ data: { ...openRow, status: "OVERDUE", canStartOrResume: false, serverNow: "2026-12-04T11:00:01Z" } });
    }));
    open("STUDENT", "/student/assignments");
    // Học sinh vẫn thấy "Bài được giao" (wireframe T-013).
    expect(within(screen.getByRole("navigation", { name: "Điều hướng chính" })).getByRole("link", { name: "Bài được giao" })).toBeVisible();
    const row = within(await screen.findByRole("row", { name: assignment.title }));
    const start = row.getByRole("button", { name: "Bắt đầu" });
    expect(start).toBeEnabled();
    fireEvent.click(start);
    expect(await screen.findByRole("heading", { name: assignment.title })).toBeVisible();
    expect(screen.getByText("Quá hạn", { exact: true })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Bắt đầu làm bài" })).not.toBeInTheDocument();
  });
});
