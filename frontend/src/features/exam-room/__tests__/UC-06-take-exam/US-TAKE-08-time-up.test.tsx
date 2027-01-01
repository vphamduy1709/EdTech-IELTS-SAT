import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Q_GAP } from "../liveFixtures.ts";
import {
  server,
  openApp,
  draftRows,
  questionGroup,
  editableFieldset,
  waitUntilEditable,
  goOffline,
  setupLiveRoomTest,
} from "../liveRoomHelpers.tsx";

setupLiveRoomTest();

describe("[UC-06][US-TAKE-08][FR-TAKE-09][NFR-TIME-02] hết giờ và bài đã đóng", { timeout: 15_000 }, () => {
  it("[TECH] offers no result while the server has not closed the attempt yet", async () => {
    openApp();
    await waitUntilEditable();
    server.failNext.sync = { status: 409, code: "GRACE_EXPIRED" };
    fireEvent.click(within(questionGroup(2)).getByRole("radio", { name: "False" }));
    expect(await screen.findByRole("heading", { name: "Bài làm đã đóng" }, { timeout: 3000 })).toBeInTheDocument();
    await waitFor(() => expect(vi.mocked(fetch).mock.calls.some(([url]) => String(url).endsWith("/status"))).toBe(true));
    await act(async () => { await Promise.resolve(); });
    expect(screen.queryByRole("link", { name: "Xem kết quả" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Xem bài được giao" })).toHaveClass("exam-button--primary");
  });

  it("[TC-199][AC6-US-TAKE-08] locks editing when the server timer reaches zero and auto-submits the last saved answers", async () => {
    server.endsAt = server.now + 1500;
    openApp();
    await waitUntilEditable();
    fireEvent.change(screen.getByRole("textbox", { name: /^3 / }), { target: { value: "drip" } });
    expect(await screen.findByText("Đã hết giờ làm bài", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(editableFieldset()).toBeDisabled();
    expect(screen.getByRole("timer")).toHaveTextContent("00:00");
    expect(await screen.findByRole("heading", { name: "Đã nộp bài" }, { timeout: 5000 })).toBeInTheDocument();
    expect(server.submitCalls.at(-1)?.submissionType).toBe("AUTO");
    expect(server.answers.get(Q_GAP)?.value).toBe("drip");
    expect(screen.getByText(/Hết giờ, bài Reading đã được tự nộp/)).toBeInTheDocument();
  });

  it("[TC-202][AC7-US-TAKE-08] stops the room when the server reports the attempt was already submitted elsewhere", async () => {
    openApp();
    await waitUntilEditable();
    server.status = "SUBMITTED";
    fireEvent.click(within(questionGroup(2)).getByRole("radio", { name: "False" }));
    expect(await screen.findByRole("heading", { name: "Bài làm đã đóng" }, { timeout: 3000 })).toBeInTheDocument();
    await waitFor(async () => expect(await draftRows()).toEqual([]));
  });

  it("[TC-200][AC6-US-TAKE-08] keeps retrying the automatic submission during the grace period", async () => {
    server.endsAt = server.now + 1500;
    server.failNext.submit = "network";
    openApp();
    await waitUntilEditable();
    fireEvent.change(screen.getByRole("textbox", { name: /^3 / }), { target: { value: "drip" } });
    await waitFor(() => expect(server.failNext.submit).toBeUndefined(), { timeout: 6000 });
    expect(server.submitCalls).toHaveLength(0);
    expect(screen.getByText("Đã hết giờ làm bài")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Đã nộp bài" }, { timeout: 6000 })).toBeInTheDocument();
    expect(server.submitCalls).toHaveLength(1);
    expect(server.submitCalls[0].submissionType).toBe("AUTO");
    expect(server.answers.get(Q_GAP)?.value).toBe("drip");
  });

  it("[TC-201][AC6-US-TAKE-08] shows the time-up screen when the grace period ends before the submission gets through", async () => {
    server.endsAt = server.now + 1500;
    openApp();
    await waitUntilEditable();
    goOffline();
    expect(await screen.findByText("Đã hết giờ làm bài", {}, { timeout: 3000 })).toBeInTheDocument();
    // Cho đồng hồ của trình duyệt nhảy qua 30 giây ân hạn thay vì chờ thật.
    const realNow = performance.now.bind(performance);
    vi.spyOn(performance, "now").mockImplementation(() => realNow() + 31_000);
    expect(await screen.findByRole("heading", { name: "Đã hết giờ làm bài" }, { timeout: 6000 })).toBeInTheDocument();
    expect(screen.getByText(/bản đã đồng bộ cuối cùng trước giờ kết thúc/)).toBeInTheDocument();
    expect(server.submitCalls).toHaveLength(0);
  });
});
