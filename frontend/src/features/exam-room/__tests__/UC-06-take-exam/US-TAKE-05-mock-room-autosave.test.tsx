import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { AuthContext } from "../../../auth/auth-context.ts";
import { MockExamRoomPage } from "../../MockExamRoomPage.tsx";
import { ReadingExamRoom } from "../../ReadingExamRoom.tsx";
import { WritingExamRoom } from "../../WritingExamRoom.tsx";
import { readingQuestionId, WRITING_QUESTION_ID } from "../../mockData.ts";
import { IndexedDbDraftStore } from "../../storage/localDraftStore.ts";
import { MockSyncTransport } from "../../storage/mockSyncTransport.ts";
import { useAutosave } from "../../storage/useAutosave.ts";

const scope = { orgId: "org-1", userId: "student-1", attemptId: "attempt-1" };

function Room({ skill, transport }: { skill: "reading" | "writing"; transport: MockSyncTransport }) {
  const autosave = useAutosave({ scope, transport, writingSaveIntervalMs: 50 });
  if (autosave.status === "loading") return <p>Đang khôi phục</p>;
  return skill === "reading"
    ? <ReadingExamRoom candidateName="Thảo" autosave={autosave} />
    : <WritingExamRoom candidateName="Thảo" autosave={autosave} />;
}

const renderRoom = (skill: "reading" | "writing", transport: MockSyncTransport) =>
  render(<MemoryRouter><Room skill={skill} transport={transport} /></MemoryRouter>);

async function waitUntilEditable() {
  await waitFor(() => expect(screen.getByRole("group", { name: /^1 / }).closest("fieldset.exam-question-content")).not.toBeDisabled());
}

async function pendingRows() {
  const store = await IndexedDbDraftStore.open();
  const rows = await store.loadAttempt(scope);
  store.close();
  return rows;
}

beforeEach(() => {
  // Mỗi test một IndexedDB sạch; hook mở `globalThis.indexedDB` như trên trình duyệt thật.
  Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: new IDBFactory() });
  HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
  HTMLDialogElement.prototype.close ??= function () { this.open = false; };
});

afterEach(() => {
  Reflect.deleteProperty(globalThis, "indexedDB");
});

describe("[UC-06][US-TAKE-05][FR-TAKE-06][NFR-REL-01][NFR-REL-03][NFR-REL-02] tự lưu trên máy trong phòng thi mẫu (T-023)", { timeout: 15_000 }, () => {
  it("[TC-019][AC1-US-TAKE-05] saves Reading answers and review flags on the device and restores them after a reload", async () => {
    const transport = new MockSyncTransport();
    const first = renderRoom("reading", transport);
    await waitUntilEditable();

    fireEvent.click(within(screen.getByRole("group", { name: /^1 / })).getAllByRole("radio")[1]);
    fireEvent.change(screen.getByRole("textbox", { name: /^5 / }), { target: { value: "herbs" } });
    fireEvent.click(screen.getByRole("button", { name: "Đánh dấu xem lại câu 2", exact: true }));

    await waitFor(async () => expect((await pendingRows()).map((row) => row.questionId).sort())
      .toEqual([readingQuestionId(1), readingQuestionId(2), readingQuestionId(5)]));
    await waitFor(() => expect(transport.committed(scope.attemptId)).toHaveLength(3), { timeout: 3000 });
    await waitFor(() => expect(screen.getByText("Đã lưu")).toBeInTheDocument());
    first.unmount();

    renderRoom("reading", transport);
    await waitUntilEditable();
    expect(within(screen.getByRole("group", { name: /^1 / })).getAllByRole("radio")[1]).toBeChecked();
    expect(screen.getByRole("textbox", { name: /^5 / })).toHaveValue("herbs");
    expect(screen.getByRole("button", { name: "Bỏ đánh dấu xem lại câu 2", exact: true })).toHaveAttribute("aria-pressed", "true");
  });

  it("[TC-020][AC2-US-TAKE-05] keeps saving on the device while offline and shows the approved offline banner", async () => {
    const transport = new MockSyncTransport();
    renderRoom("reading", transport);
    await waitUntilEditable();

    transport.online = false;
    act(() => { window.dispatchEvent(new Event("offline")); });
    expect(screen.getByText("Đang offline – bài vẫn được lưu trên máy")).toBeInTheDocument();
    expect(screen.getByText("Lưu trên máy")).toBeInTheDocument();

    fireEvent.click(within(screen.getByRole("group", { name: /^3 / })).getByRole("radio", { name: "Not Given" }));
    await waitFor(async () => expect(await pendingRows()).toMatchObject([{ questionId: readingQuestionId(3), syncStatus: "pending" }]));
    expect(transport.committed(scope.attemptId)).toEqual([]);

    transport.online = true;
    act(() => { window.dispatchEvent(new Event("online")); });
    await waitFor(() => expect(transport.committed(scope.attemptId)).toMatchObject([{ value: "NOT_GIVEN" }]));
    expect(screen.queryByText("Đang offline – bài vẫn được lưu trên máy")).not.toBeInTheDocument();
  });

  it("[TC-020][AC2-US-TAKE-05] restores the draft but locks editing after an offline reload until the server re-anchors the timer", async () => {
    const transport = new MockSyncTransport();
    const first = renderRoom("writing", transport);
    const editor = await screen.findByRole("textbox", { name: "Bài luận của bạn" });
    await waitFor(() => expect(editor).not.toHaveAttribute("readonly"));
    fireEvent.change(editor, { target: { value: "Universities should" } });
    await waitFor(async () => expect(await pendingRows()).toMatchObject([{ questionId: WRITING_QUESTION_ID }]));
    first.unmount();

    transport.online = false;
    renderRoom("writing", transport);
    const restored = await screen.findByRole("textbox", { name: "Bài luận của bạn" });
    expect(restored).toHaveValue("Universities should");
    expect(restored).toHaveAttribute("readonly");
    expect(await screen.findByText("Đang kết nối lại")).toBeInTheDocument();

    transport.online = true;
    act(() => { window.dispatchEvent(new Event("online")); });
    await waitFor(() => expect(restored).not.toHaveAttribute("readonly"));
    await waitFor(() => expect(transport.committed(scope.attemptId)).toMatchObject([{ value: "Universities should" }]));
  });

  it("[TC-019][AC1-US-TAKE-05] keeps writing the essay to the device while the student types without pausing", async () => {
    const transport = new MockSyncTransport();
    renderRoom("writing", transport);
    const editor = await screen.findByRole("textbox", { name: "Bài luận của bạn" });
    await waitFor(() => expect(editor).not.toHaveAttribute("readonly"));

    let text = "";
    for (let i = 0; i < 12; i += 1) {
      text += `word${i} `;
      fireEvent.change(editor, { target: { value: text } });
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    // Vẫn đang gõ liên tục (mỗi 20 ms) mà bản trên máy đã có nội dung, không đợi ngừng gõ mới ghi.
    const midway = await pendingRows();
    expect(midway).toHaveLength(1);
    expect(midway[0].answer).toMatchObject({ kind: "writing" });
    await waitFor(async () => expect((await pendingRows())[0]?.answer).toEqual({ kind: "writing", essay: text }));
  });

  it("[TECH] clears the local draft after the mock submission", async () => {
    const transport = new MockSyncTransport();
    renderRoom("writing", transport);
    const editor = await screen.findByRole("textbox", { name: "Bài luận của bạn" });
    await waitFor(() => expect(editor).not.toHaveAttribute("readonly"));
    fireEvent.change(editor, { target: { value: "Short essay" } });
    await waitFor(async () => expect(await pendingRows()).toHaveLength(1));

    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Nộp bài/ }));
    await waitFor(async () => expect(await pendingRows()).toEqual([]));
  });

  it("[TECH] cancels a pending throttled Writing save when the student submits immediately", async () => {
    const transport = new MockSyncTransport();
    renderRoom("writing", transport);
    const editor = await screen.findByRole("textbox", { name: "Bài luận của bạn" });
    await waitFor(() => expect(editor).not.toHaveAttribute("readonly"));

    fireEvent.change(editor, { target: { value: "Last second edit" } });
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Nộp bài/ }));

    await new Promise((resolve) => setTimeout(resolve, 120));
    expect(await pendingRows()).toEqual([]);
  });

  it("[TC-179][AC8-US-TAKE-05] warns in the top bar when writing to IndexedDB fails and recovers on the next save", async () => {
    const transport = new MockSyncTransport();
    renderRoom("reading", transport);
    await waitUntilEditable();

    const saveSpy = vi.spyOn(IndexedDbDraftStore.prototype, "saveChange")
      .mockRejectedValueOnce(new DOMException("Quota exceeded", "QuotaExceededError"));
    fireEvent.click(within(screen.getByRole("group", { name: /^1 / })).getAllByRole("radio")[0]);
    expect(await screen.findByText("Chưa lưu được trên máy")).toBeInTheDocument();

    saveSpy.mockRestore();
    fireEvent.click(within(screen.getByRole("group", { name: /^1 / })).getAllByRole("radio")[1]);
    await waitFor(() => expect(screen.getByText("Đã lưu")).toBeInTheDocument(), { timeout: 3000 });
  });

  it("[TECH] shows the spike measurement panel on the mock exam room page with ?debug=autosave", async () => {
    const user = { id: "student-1", fullName: "Thảo", email: "t@example.com", role: "STUDENT" as const, organizationId: "org-1", timezone: "Asia/Saigon" };
    render(
      <AuthContext.Provider value={{ user, setSession: () => {}, signOut: async () => {} }}>
        <MemoryRouter initialEntries={["/student/exam-room/reading?debug=autosave"]}>
          <MockExamRoomPage skill="reading" />
        </MemoryRouter>
      </AuthContext.Provider>,
    );
    const panel = await screen.findByRole("complementary", { name: "Đo tự lưu (spike T-023)" });
    await waitUntilEditable();
    fireEvent.click(within(screen.getByRole("group", { name: /^1 / })).getAllByRole("radio")[0]);
    await waitFor(() => expect(panel).toHaveTextContent(/Ghi xuống máy\d+ ms/));

    fireEvent.click(within(panel).getByRole("button", { name: "Ngắt mạng (giả lập)" }));
    expect(screen.getByText("Đang offline – bài vẫn được lưu trên máy")).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole("button", { name: "Bật lại mạng (giả lập)" }));
    await waitFor(() => expect(panel).toHaveTextContent("Server đã nhận1 câu"), { timeout: 3000 });
  });
});
