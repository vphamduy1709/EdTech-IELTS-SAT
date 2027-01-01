import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { SyncInput } from "../../storage/syncTypes.ts";
import { ESSAY_ID, OPTION_B, Q_MCQ, Q_TFNG, writingExamDto } from "../liveFixtures.ts";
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

/** Giữ lần đồng bộ đầu tiên; khi thả ra, server trả SUPERSEDED kèm bản mới hơn của máy khác. */
function supersedeFirstSync(newer: string) {
  let release = () => undefined as void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let held = false;
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    if (held || !String(input).endsWith("/sync")) return server.fetch(input, init);
    held = true;
    await gate;
    server.answers.set(ESSAY_ID, { value: newer, markedForReview: false, clientSeq: 9 });
    const [canonical] = server.snapshots();
    const { changes } = JSON.parse(String(init?.body)) as SyncInput;
    const outcomes = changes.map(({ clientId, clientSeq, questionId }) => ({ clientId, clientSeq, questionId, status: "SUPERSEDED", code: null, canonical }));
    return new Response(JSON.stringify({ data: { ...server.timing(), outcomes } }), { status: 200 });
  }));
  return { isHeld: () => held, release };
}

async function openEditor() {
  server.exam = writingExamDto;
  openApp();
  const editor = await screen.findByRole("textbox", { name: "Bài luận của bạn" });
  await waitFor(() => expect(editor).not.toHaveAttribute("readonly"));
  return editor;
}

setupLiveRoomTest();

describe("[UC-06][US-TAKE-06][FR-TAKE-07][NFR-REL-03] khôi phục sau khi tải lại trang", { timeout: 15_000 }, () => {
  it("[TC-021][AC1-US-TAKE-06] after a reload restores unsynced device answers plus answers committed from another device, with the server's remaining time", async () => {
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

  it("[TC-183][AC4-US-TAKE-06] applies a newer canonical essay from another device and restores the Writing task", async () => {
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

  it("[TC-183][AC4-US-TAKE-06] shows the newer version saved by another device when the server supersedes this one", async () => {
    const sync = supersedeFirstSync("Newer text from the laptop");
    const editor = await openEditor();
    fireEvent.change(editor, { target: { value: "Older text" } });
    await waitFor(() => expect(sync.isHeld()).toBe(true), { timeout: 5000 });
    sync.release();
    await waitFor(() => expect(editor).toHaveValue("Newer text from the laptop"));
  });

  it("[TC-184][AC4-US-TAKE-06] does not overwrite the answer the student is still typing", async () => {
    const sync = supersedeFirstSync("Newer text from the laptop");
    const editor = await openEditor();
    fireEvent.change(editor, { target: { value: "Older text" } });
    await waitFor(() => expect(sync.isHeld()).toBe(true), { timeout: 5000 });
    fireEvent.change(editor, { target: { value: "Older text, still typing" } });
    sync.release();
    await waitFor(() => expect(server.answers.get(ESSAY_ID)?.value).toBe("Older text, still typing"), { timeout: 5000 });
    expect(editor).toHaveValue("Older text, still typing");
    expect(server.syncCalls.length).toBeGreaterThan(0);
  });
});
