import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OPTION_B, Q_MCQ, Q_TFNG } from "../liveFixtures.ts";
import {
  server,
  openApp,
  draftRows,
  questionGroup,
  waitUntilEditable,
  goOffline,
  goOnline,
  setupLiveRoomTest,
} from "../liveRoomHelpers.tsx";

setupLiveRoomTest();

describe("[UC-06][US-TAKE-06][FR-TAKE-07][NFR-REL-03] khôi phục sau khi tải lại trang", { timeout: 15_000 }, () => {
  it("[AC1-US-TAKE-06] after a reload restores unsynced device answers plus answers committed from another device, with the server's remaining time", async () => {
    const first = openApp();
    await waitUntilEditable();
    goOffline();
    expect(screen.getByText("Đang offline – bài vẫn được lưu trên máy")).toBeInTheDocument();
    fireEvent.click(within(questionGroup(1)).getByRole("radio", { name: /To improve access/ }));
    await waitFor(async () => expect(await draftRows()).toMatchObject([{ questionId: Q_MCQ, syncStatus: "pending" }]));
    first.unmount();

    // Trong lúc đó, học sinh trả lời câu 2 ở máy khác và 5 phút trôi qua theo giờ server.
    server.answers.set(Q_TFNG, { value: "FALSE", markedForReview: true, clientSeq: 1 });
    server.now += 5 * 60_000;
    goOnline();
    openApp();
    await waitUntilEditable();
    expect(within(questionGroup(1)).getByRole("radio", { name: /To improve access/ })).toBeChecked();
    expect(within(questionGroup(2)).getByRole("radio", { name: "False" })).toBeChecked();
    expect(screen.getByRole("button", { name: "Bỏ đánh dấu xem lại câu 2", exact: true })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("timer")).toHaveTextContent(/^(35:00|34:59)$/);
    expect(server.startCalls).toBe(2);
    // Change làm khi offline được đồng bộ ngay khi mở lại.
    await waitFor(() => expect(server.answers.get(Q_MCQ)?.value).toBe(OPTION_B), { timeout: 3000 });
  });
});
