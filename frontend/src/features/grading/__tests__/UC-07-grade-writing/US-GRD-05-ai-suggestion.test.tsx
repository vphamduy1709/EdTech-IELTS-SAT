import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, afterEach, expect, it, vi } from "vitest";
import { TeacherGradingPage } from "../../TeacherGradingPage.tsx";

const work = { attemptId: "a", prompt: "Discuss both views.", minWords: 250, essay: "My essay", wordCount: 2, criteria: [], gradeStatus: null, overallBand: null };
const scores = ["TR", "CC", "LR", "GRA"].map(criterion => ({ criterion, score: 7, comment: "Good " + criterion }));
const ack = { jobId: "job", status: "PENDING" };

const result = { ...ack, status: "SUCCEEDED", suggestion: {
  scores, issues: [{ type: "GRAMMAR", quote: "My essay", explanation: "Check this" }],
} };

const response = (data: unknown, status = 200) => Response.json({ data }, { status });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const tick = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

async function open(flag = "true") {
  vi.stubEnv("VITE_FEATURE_AI_SUGGEST", flag);
  const fetch = vi.fn().mockResolvedValueOnce(response(work));
  vi.stubGlobal("fetch", fetch);
  render(<MemoryRouter initialEntries={["/a"]}>
    <Link to="/b">Bài khác</Link>
    <Routes><Route path="/:attemptId" element={<TeacherGradingPage />} /></Routes>
  </MemoryRouter>);
  await screen.findByLabelText("Điểm TR");
  vi.useFakeTimers();
  return fetch;
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("[UC-07][US-GRD-05][FR-GRD-07] khung gợi ý AI", () => {
  it("[TC-219][AC4-US-GRD-05] hides AI and sends only the work request when disabled", async () => {
    const fetch = await open("false");
    expect(screen.queryByText("Gợi ý AI")).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("[TC-214][AC1-US-GRD-05] polls serially, saves manual work and applies only selected empty fields", async () => {
    const fetch = await open();
    fetch.mockResolvedValueOnce(response(ack, 202))
      .mockResolvedValueOnce(response({ status: "DRAFT", criteria: [{ ...scores[0], score: 5, comment: "" }] }))
      .mockResolvedValueOnce(response({ ...ack, status: "RUNNING" }))
      .mockResolvedValueOnce(response(result));
    click("Gợi ý AI");
    click("Gợi ý AI");
    await tick();
    expect(screen.getByText(/Đang xử lý/)).toBeVisible();
    expect(fetch.mock.calls[1][0]).toBe("/api/v1/attempts/a/ai-suggestions");
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ operationKey: expect.any(String) });
    const input = screen.getByLabelText("Điểm TR");
    fireEvent.change(input, { target: { value: "5" } });
    click("Lưu nháp");
    await tick(1999);
    expect(screen.getByText("Đã lưu nháp")).toBeVisible();
    expect(fetch).toHaveBeenCalledTimes(3);
    const note = screen.getByLabelText("Nhận xét CC");
    fireEvent.change(note, { target: { value: "Manual" } });
    await tick(2001);
    expect(fetch.mock.calls[3][0]).toBe("/api/v1/ai-suggestions/job");
    expect(screen.getByText(/Check this/)).toBeVisible();
    expect(screen.getByLabelText("Điểm CC")).toHaveValue("");
    click("Điền ô trống");
    expect(input).toHaveValue("5.0");
    expect(note).toHaveValue("Manual");
    expect(screen.getByLabelText("Điểm CC")).toHaveValue("7.0");
    expect(screen.getByLabelText("Nhận xét TR")).toHaveValue("Good TR");
    expect(screen.getByRole("button", { name: "Công bố" })).toBeEnabled();
    await tick(6000);
    expect(fetch).toHaveBeenCalledTimes(5);
  });

  it.each(["FAILED", "FEATURE_DISABLED", "AI_JOB_IN_PROGRESS"])("[TC-217][AC2-US-GRD-05] isolates %s from grading", async code => {
    const fetch = await open();
    if (code === "FAILED") {
      fetch.mockResolvedValueOnce(response(ack, 202))
        .mockResolvedValueOnce(response({ ...ack, status: code, errorCode: "AI_TIMEOUT" }));
    } else {
      fetch.mockResolvedValueOnce(Response.json({ error: { code, message: "AI unavailable" } },
        { status: code === "FEATURE_DISABLED" ? 404 : 409 }));
    }
    click("Gợi ý AI");
    await tick(8000);
    expect(screen.getByRole("alert")).toHaveTextContent(code === "FEATURE_DISABLED" ? /đang tắt/ : /AI/);
    expect(screen.getByRole("button", { name: "Lưu nháp" })).toBeEnabled();
    expect(fetch).toHaveBeenCalledTimes(code === "FAILED" ? 3 : 2);
  });

  it("[TECH] discards a late cached result after navigation", async () => {
    const fetch = await open();
    const late = Promise.withResolvers<Response>();
    fetch.mockResolvedValueOnce(response({ ...ack, status: "SUCCEEDED" }))
      .mockReturnValueOnce(late.promise)
      .mockResolvedValueOnce(response({ ...work, attemptId: "b", essay: "Other essay" }));
    click("Gợi ý AI");
    await tick();
    fireEvent.click(screen.getByText("Bài khác"));
    await tick();
    expect(screen.getByText("Other essay")).toBeVisible();
    late.resolve(response(result));
    await tick(4000);
    expect(screen.queryByText(/Check this/)).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it("[TC-214][AC1-US-GRD-05] accepts manual publication while pending and cancels polling", async () => {
    const fetch = await open();
    fetch.mockResolvedValueOnce(response(ack, 202))
      .mockResolvedValueOnce(response({ status: "PUBLISHED", criteria: scores, overallBand: 7 }));
    click("Gợi ý AI");
    await tick();
    for (const { criterion } of scores) {
      fireEvent.change(screen.getByLabelText("Điểm " + criterion), { target: { value: "7" } });
    }
    const dialog = document.querySelector("dialog")!;
    dialog.showModal = () => { dialog.open = true; };
    dialog.close = () => { dialog.open = false; };
    click("Công bố");
    expect(fetch).toHaveBeenCalledTimes(2);
    click("Xác nhận công bố");
    await tick();
    expect(screen.getByText("Đã công bố")).toBeVisible();
    await tick(6000);
    expect(fetch.mock.calls[2][0]).toBe("/api/v1/attempts/a/writing-grade/publish");
    expect(fetch).toHaveBeenCalledTimes(3);
  });
});
