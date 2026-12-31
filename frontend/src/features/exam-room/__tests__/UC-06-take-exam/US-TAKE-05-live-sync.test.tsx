import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ESSAY_ID, OPTION_B, Q_GAP, Q_MCQ, Q_TFNG, writingExamDto } from "../liveFixtures.ts";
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

describe("[UC-06][US-TAKE-05][FR-TAKE-06][NFR-REL-01][NFR-REL-02] tự lưu và đồng bộ trong phòng thi thật", { timeout: 15_000 }, () => {
  it("[AC1-US-TAKE-05] saves each answer on the device first, then syncs it through API-29 with anchorToken and elapsedMs only", async () => {
    openApp();
    await waitUntilEditable();
    fireEvent.click(within(questionGroup(1)).getByRole("radio", { name: /To improve access/ }));
    fireEvent.click(within(questionGroup(2)).getByRole("radio", { name: "True" }));
    fireEvent.change(screen.getByRole("textbox", { name: /^3 / }), { target: { value: "drip" } });

    await waitFor(async () => expect((await draftRows()).map((row) => row.questionId).sort()).toEqual([Q_MCQ, Q_TFNG, Q_GAP].sort()), { timeout: 1000 });
    await waitFor(() => expect(server.answers.size).toBe(3), { timeout: 3000 });
    expect(server.answers.get(Q_MCQ)?.value).toBe(OPTION_B);
    expect(server.answers.get(Q_TFNG)?.value).toBe("TRUE");
    expect(server.answers.get(Q_GAP)?.value).toBe("drip");
    const change = server.syncCalls[0].changes[0];
    expect(change.anchorToken).toBe("anchor-1");
    expect(change.elapsedMs).toBeGreaterThanOrEqual(0);
    // Client không gửi giờ máy (NFR-TIME-01).
    expect(Object.keys(change).sort()).toEqual(["anchorToken", "clientId", "clientSeq", "elapsedMs", "markedForReview", "questionId", "value"]);
    await waitFor(() => expect(screen.getByText("Đã lưu")).toBeInTheDocument());
  });

  it("[AC2-US-TAKE-05] warns that answers only count if reconnected before time runs out when offline in the last five minutes", async () => {
    server.endsAt = server.now + 4 * 60_000;
    openApp();
    await waitUntilEditable();
    goOffline();
    expect(screen.getByRole("alert")).toHaveTextContent("Cần kết nối lại trước khi hết giờ để bài làm được tính");
    fireEvent.click(within(questionGroup(2)).getByRole("radio", { name: "Not Given" }));
    await waitFor(async () => expect(await draftRows()).toMatchObject([{ questionId: Q_TFNG, syncStatus: "pending" }]));
    goOnline();
    await waitFor(() => expect(server.answers.get(Q_TFNG)?.value).toBe("NOT_GIVEN"), { timeout: 3000 });
    expect(screen.queryByText(/Cần kết nối lại/)).not.toBeInTheDocument();
  });

  it("applies a newer canonical essay from another device and restores the Writing task", async () => {
    server.exam = writingExamDto;
    server.answers.set(ESSAY_ID, { value: "Draft from the laptop", markedForReview: false, clientSeq: 4 });
    openApp();
    const editor = await screen.findByRole("textbox", { name: "Bài luận của bạn" });
    expect(editor).toHaveValue("Draft from the laptop");
    expect(screen.getByText("Some people think universities should teach practical skills.")).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Số từ" })).toHaveTextContent("4 / 250 từ");
    await waitFor(() => expect(editor).not.toHaveAttribute("readonly"));
    fireEvent.change(editor, { target: { value: "Draft from the laptop, continued here" } });
    await waitFor(() => expect(server.answers.get(ESSAY_ID)?.value).toBe("Draft from the laptop, continued here"), { timeout: 3000 });
  });
});
