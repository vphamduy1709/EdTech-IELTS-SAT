import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UpcomingSessionsList } from "../../UpcomingSessionsList.tsx";
import { setupFormTest } from "../formHelpers.ts";

const sessionA = { id: "first", classId: "a", className: "IELTS A", startsAt: "2026-12-01T11:00:00Z", endsAt: "2026-12-01T12:00:00Z", meetingUrl: "https://meet.google.com/abc" };

setupFormTest();

describe("[UC-03][US-CLS-06][FR-CLS-06] danh sách buổi học sắp tới", () => {
  it("shows an empty schedule", () => {
    render(<UpcomingSessionsList sessions={[]} />);
    expect(screen.getByText("Chưa có buổi học sắp tới.")).toBeInTheDocument();
  });

  it("orders sessions across classes, shows the class name and opens valid links safely", () => {
    const sessions = [
      { id: "later", classId: "b", className: "IELTS B", startsAt: "2026-12-02T11:00:00Z", endsAt: "2026-12-02T12:00:00Z", meetingUrl: "https://zoom.us/j/123" },
      sessionA,
    ];
    render(<UpcomingSessionsList sessions={sessions} />);
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("IELTS A");
    expect(items[1]).toHaveTextContent("IELTS B");
    expect(sessions[0].id).toBe("later");
    const link = screen.getAllByRole("link")[0];
    expect(link).toHaveAccessibleName(/^Vào phòng học IELTS A lúc /);
    expect(link).toHaveAttribute("href", "https://meet.google.com/abc");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("does not make an executable link from invalid server data", () => {
    render(<UpcomingSessionsList sessions={[{ ...sessionA, meetingUrl: "javascript:alert(1)" }]} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("Link phòng học không hợp lệ.")).toBeInTheDocument();
  });

  it("supports a custom heading for a class schedule", () => {
    render(<UpcomingSessionsList sessions={[]} heading="Lịch buổi học của lớp" emptyText="Lớp chưa có buổi học." />);
    expect(screen.getByRole("heading", { name: "Lịch buổi học của lớp" })).toBeInTheDocument();
    expect(screen.getByText("Lớp chưa có buổi học.")).toBeInTheDocument();
  });
});
