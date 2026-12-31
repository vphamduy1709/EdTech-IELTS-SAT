import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ASSIGNMENT_ID } from "../liveFixtures.ts";
import { server, openApp, questionGroup, setupLiveRoomTest } from "../liveRoomHelpers.tsx";

setupLiveRoomTest();

describe("[UC-06][US-TAKE-01][FR-TAKE-01][NFR-TIME-01][NFR-SEC-01] vào phòng thi thật", { timeout: 15_000 }, () => {
  it("[AC3-US-TAKE-01] opens the real exam from API-28 and counts down from server time, not the device clock", async () => {
    openApp();
    expect(await screen.findByRole("heading", { name: "Rooftop farming" })).toBeInTheDocument();
    expect(screen.getByText("Nguyễn Thị Thảo")).toBeInTheDocument();
    // Giờ server là năm 2030 còn giờ máy là hiện tại: còn lại vẫn là endsAt − serverNow = 40 phút.
    expect(screen.getByRole("timer")).toHaveTextContent(/^(40:00|39:59)$/);
    expect(within(questionGroup(1)).getByRole("radio", { name: /To improve access to fresh food/ })).toBeInTheDocument();
    expect(within(questionGroup(2)).getByRole("radio", { name: "Not Given" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /^3 / })).toBeInTheDocument();
    expect(server.startCalls).toBe(1);
  });

  it("returns to the assignment page with a re-login prompt when API-28 needs a fresh session", async () => {
    const detail = {
      id: ASSIGNMENT_ID, classId: "class-1", examId: "exam-1", title: "Reading Mock 01", skill: "READING",
      opensAt: "2030-01-01T07:00:00.000Z", deadline: "2030-01-01T12:00:00.000Z", createdAt: "2029-12-31T00:00:00.000Z",
      durationMinutes: 60, status: "OPEN", attemptId: null, canStartOrResume: true, serverNow: "2030-01-01T08:00:00.000Z",
    };
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) === `/api/v1/assignments/${ASSIGNMENT_ID}`) return new Response(JSON.stringify({ data: detail }), { status: 200 });
      return server.fetch(input, init);
    }));
    server.failNext.start = { status: 401, code: "REAUTH_REQUIRED" };
    openApp(`/student/assignments/${ASSIGNMENT_ID}`);
    fireEvent.click(await screen.findByRole("button", { name: "Bắt đầu làm bài" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Phiên đăng nhập còn ít hơn thời lượng bài");
    expect(window.location.pathname).toBe(`/student/assignments/${ASSIGNMENT_ID}`);
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập lại" }));
    await waitFor(() => expect(window.location.pathname).toBe("/login"));
  });
});
