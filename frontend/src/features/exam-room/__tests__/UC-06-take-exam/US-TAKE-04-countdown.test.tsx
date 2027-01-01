import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ExamRoomTopBar } from "../../ExamRoomTopBar.tsx";
import { candidateName, setupMockRoomTest } from "../mockRoomHelpers.ts";

setupMockRoomTest();

describe("[UC-06][US-TAKE-04][FR-TAKE-04] đồng hồ đếm ngược", () => {
  it("[TC-017][AC1-US-TAKE-04] changes to the warning colour at five minutes", () => {
    vi.useFakeTimers();
    render(
      <ExamRoomTopBar candidateName={candidateName} skill="Reading" durationSeconds={301} onSubmit={vi.fn()} />,
    );
    const timer = screen.getByRole("timer");
    expect(timer).toHaveTextContent("05:01");
    expect(timer.parentElement).not.toHaveClass("exam-timer--warning");
    act(() => vi.advanceTimersByTime(1000));
    expect(timer).toHaveTextContent("05:00");
    expect(timer.parentElement).toHaveClass("exam-timer--warning");
    expect(screen.getByRole("status")).toHaveTextContent("Sắp hết giờ");
  });

  it("[TC-170][AC1-US-TAKE-04] stops at zero and clears the timer on unmount", () => {
    vi.useFakeTimers();
    const { unmount } = render(
      <ExamRoomTopBar candidateName={candidateName} skill="Reading" durationSeconds={301} onSubmit={vi.fn()} />,
    );
    const timer = screen.getByRole("timer");
    act(() => vi.advanceTimersByTime(303_000));
    expect(timer).toHaveTextContent("00:00");
    expect(vi.getTimerCount()).toBe(0);
    unmount();
    const nextRoom = render(
      <ExamRoomTopBar candidateName={candidateName} skill="Writing" durationSeconds={2400} onSubmit={vi.fn()} />,
    );
    expect(vi.getTimerCount()).toBe(1);
    nextRoom.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
