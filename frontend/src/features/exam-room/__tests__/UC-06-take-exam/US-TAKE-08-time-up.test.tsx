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
  setupLiveRoomTest,
} from "../liveRoomHelpers.tsx";

setupLiveRoomTest();

describe("[UC-06][US-TAKE-08][FR-TAKE-09][NFR-TIME-02] hết giờ và bài đã đóng", { timeout: 15_000 }, () => {
  it("offers no result while the server has not closed the attempt yet", async () => {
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

  it("locks editing when the server timer reaches zero and auto-submits the last saved answers", async () => {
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

  it("[AC7-US-TAKE-08][AC5-US-TAKE-07] stops the room when the server reports the attempt was already submitted elsewhere", async () => {
    openApp();
    await waitUntilEditable();
    server.status = "SUBMITTED";
    fireEvent.click(within(questionGroup(2)).getByRole("radio", { name: "False" }));
    expect(await screen.findByRole("heading", { name: "Bài làm đã đóng" }, { timeout: 3000 })).toBeInTheDocument();
    await waitFor(async () => expect(await draftRows()).toEqual([]));
  });
});
