import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ASSIGNMENT_ID } from "../liveFixtures.ts";
import { server, openApp, questionGroup, setupLiveRoomTest } from "../liveRoomHelpers.tsx";

/** Trang bài được giao cũng cần API-25, server giả của phòng thi không có API này. */
function serveAssignmentPage() {
  const detail = {
    id: ASSIGNMENT_ID, classId: "class-1", examId: "exam-1", title: "Reading Mock 01", skill: "READING",
    opensAt: "2030-01-01T07:00:00.000Z", deadline: "2030-01-01T12:00:00.000Z", createdAt: "2029-12-31T00:00:00.000Z",
    durationMinutes: 60, status: "OPEN", attemptId: null, canStartOrResume: true, serverNow: "2030-01-01T08:00:00.000Z",
  };
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input) === `/api/v1/assignments/${ASSIGNMENT_ID}`) return new Response(JSON.stringify({ data: detail }), { status: 200 });
    return server.fetch(input, init);
  }));
}

/** Mở thẳng phòng thi khi API-28 từ chối; phải về trang bài và báo đúng lý do. */
async function expectBackToAssignment(code: string, reason: string) {
  serveAssignmentPage();
  server.failNext.start = { status: 409, code };
  openApp();
  expect(await screen.findByRole("alert")).toHaveTextContent(reason);
  expect(window.location.pathname).toBe(`/student/assignments/${ASSIGNMENT_ID}`);
  expect(server.startCalls).toBe(0);
}

setupLiveRoomTest();

describe("[UC-06][US-TAKE-01][FR-TAKE-01][NFR-TIME-01][NFR-SEC-01] vào phòng thi thật", { timeout: 15_000 }, () => {
  it("[TC-158][AC3-US-TAKE-01] opens the real exam from API-28 and counts down from server time, not the device clock", async () => {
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

  it("[TC-166][AC6-US-TAKE-01] returns to the assignment page with a re-login prompt when API-28 needs a fresh session", async () => {
    serveAssignmentPage();
    server.failNext.start = { status: 401, code: "REAUTH_REQUIRED" };
    openApp(`/student/assignments/${ASSIGNMENT_ID}`);
    fireEvent.click(await screen.findByRole("button", { name: "Bắt đầu làm bài" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Phiên đăng nhập còn ít hơn thời lượng bài");
    expect(window.location.pathname).toBe(`/student/assignments/${ASSIGNMENT_ID}`);
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập lại" }));
    await waitFor(() => expect(window.location.pathname).toBe("/login"));
  });

  it("[TC-162][AC6-US-TAKE-01] returns to the assignment page when the assignment is not open or is overdue", async () => {
    await expectBackToAssignment("ASSIGNMENT_NOT_OPEN", "Bài chưa mở hoặc đã quá hạn");
  });

  it("[TC-163][AC6-US-TAKE-01] returns to the assignment page when the attempt is already submitted", async () => {
    await expectBackToAssignment("ATTEMPT_CLOSED", "Bạn đã nộp bài này.");
  });

  it("[TC-164][AC6-US-TAKE-01] returns to the assignment page when the attempt has run out of time", async () => {
    await expectBackToAssignment("ATTEMPT_EXPIRED", "Bài làm đã hết giờ.");
  });

  it("[TC-165][AC6-US-TAKE-01] returns to the assignment page when the class is archived", async () => {
    await expectBackToAssignment("CLASS_ARCHIVED", "Lớp đã lưu trữ");
  });

  it.each([
    ["the network is down", "network" as const],
    ["the server answers 503", { status: 503, code: "SERVICE_UNAVAILABLE" }],
  ])("[TC-167][AC7-US-TAKE-01] opens the exam on retry with the same operation key when %s", async (_name, failure) => {
    server.failNext.start = failure;
    openApp();
    expect(await screen.findByRole("heading", { name: "Chưa kết nối được máy chủ" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByRole("heading", { name: "Rooftop farming" })).toBeInTheDocument();
    // Cùng operationKey nên server nhận ra một lần bấm Bắt đầu, không tạo lượt thứ hai.
    const keys = vi.mocked(fetch).mock.calls.filter(([url]) => String(url).endsWith("/attempts"))
      .map(([, init]) => JSON.parse(String(init?.body)).operationKey);
    expect(keys).toHaveLength(2);
    expect(new Set(keys).size).toBe(1);
  });
});
