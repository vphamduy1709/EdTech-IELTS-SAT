import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../../../../App.tsx";

const attemptId = "10000000-0000-4000-8000-000000000001";
const assignmentId = "20000000-0000-4000-8000-000000000001";
const resultPath = `/student/attempts/${attemptId}/result`;
const result = { attemptId, skill: "READING", status: "GRADED", rawCorrect: 19, totalQuestions: 26, band: 6.5 };
const review = { attemptId, questions: [{ questionId: "30000000-0000-4000-8000-000000000001", number: 1, studentAnswer: "A", correctAnswers: ["B"], studentAnswerLabel: "A", correctAnswerLabels: ["B"], correct: false }] };

const assignment = {
  id: assignmentId, classId: "40000000-0000-4000-8000-000000000001", examId: "50000000-0000-4000-8000-000000000001",
  title: "Reading Mock 01", skill: "READING", opensAt: "2026-12-04T10:00:00Z", deadline: "2026-12-04T11:00:00Z",
  createdAt: "2026-12-03T00:00:00Z", durationMinutes: 45, status: "GRADED", attemptId,
  canStartOrResume: false, serverNow: "2026-12-04T11:00:31Z",
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function open(path: string, role: "STUDENT" | "TEACHER" | null = "STUDENT") {
  if (role) window.localStorage.setItem("edtech.auth.user", JSON.stringify({
    id: "user", fullName: "Demo", email: "demo@example.com", role, organizationId: "org", timezone: "Asia/Ho_Chi_Minh",
  }));
  window.history.replaceState({}, "", path);
  render(<App />);
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

describe("[UC-08][US-GRD-02][FR-GRD-06] đường dẫn tới trang kết quả", () => {
  it("[TC-026][AC1-US-GRD-02] opens the direct URL with the route attemptId and renders immediate API-36 review (with retry on transient error)", async () => {
    let reviewCalls = 0;
    const fetchMock = vi.fn(async (path: string) => {
      if (path === `/api/v1/attempts/${attemptId}/result`) return json({ data: result });
      if (path === `/api/v1/attempts/${attemptId}/reading-review`) {
        reviewCalls += 1;
        return reviewCalls === 1
          ? json({ error: { code: "SERVICE_UNAVAILABLE", message: "Temporary error", details: [] } }, 503)
          : json({ data: review });
      }
      throw new Error(`Unexpected request: ${path}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    open(resultPath);
    expect(await screen.findByText("19 / 26")).toBeVisible();
    expect(await screen.findByRole("alert")).toHaveTextContent("Không thể tải đáp án");
    expect(screen.queryByText("Đáp án đúng")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tải lại đáp án" }));
    expect(await screen.findByText("Đáp án đúng")).toBeVisible();
    expect(screen.getByText("B")).toBeVisible();
    expect(reviewCalls).toBe(2);
  });

  it("[TC-209][AC2-US-GRD-02] uses the existing student route guard on direct access", async () => {
    const fetchMock = vi.fn(async () => json({ data: [] }));
    vi.stubGlobal("fetch", fetchMock);
    open(resultPath, null);
    expect(await screen.findByRole("heading", { name: "Đăng nhập" })).toBeVisible();
    expect(window.location.pathname).toBe("/login");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("[TC-207][AC1-US-GRD-02] opens results from a submitted assignment row with its real attemptId", async () => {
    vi.stubGlobal("fetch", vi.fn(async (path: string) => {
      if (path.startsWith("/api/v1/classes?")) return json({ data: [], pagination: { page: 1, pageSize: 100, total: 0 } });
      if (path.startsWith("/api/v1/assignments?")) return json({ data: [assignment], pagination: { page: 1, pageSize: 10, total: 1 } });
      if (path === `/api/v1/attempts/${attemptId}/result`) return json({ data: result });
      if (path === `/api/v1/attempts/${attemptId}/reading-review`) return json({ data: review });
      throw new Error(`Unexpected request: ${path}`);
    }));
    open("/student/assignments");
    const row = within(await screen.findByRole("row", { name: assignment.title }));
    fireEvent.click(row.getByRole("link", { name: "Xem kết quả" }));
    expect(window.location.pathname).toBe(resultPath);
    expect(await screen.findByText("19 / 26")).toBeVisible();
    expect(await screen.findByText("Đáp án đúng")).toBeVisible();
  });

  it("[TC-207][AC1-US-GRD-02] offers a result link in the submitted assignment detail", async () => {
    vi.stubGlobal("fetch", vi.fn(async (path: string) => {
      if (path === `/api/v1/assignments/${assignmentId}`) return json({ data: { ...assignment, status: "SUBMITTED" } });
      if (path === `/api/v1/attempts/${attemptId}/result`) return json({ data: result });
      if (path === `/api/v1/attempts/${attemptId}/reading-review`) return json({ data: review });
      throw new Error(`Unexpected request: ${path}`);
    }));
    open(`/student/assignments/${assignmentId}`);
    fireEvent.click(await screen.findByRole("link", { name: "Xem kết quả" }));
    expect(window.location.pathname).toBe(resultPath);
    expect(await screen.findByText("19 / 26")).toBeVisible();
    expect(await screen.findByText("Đáp án đúng")).toBeVisible();
  });
});
