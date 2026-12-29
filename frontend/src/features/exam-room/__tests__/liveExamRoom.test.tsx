import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../../../App.tsx";
import { IndexedDbDraftStore } from "../storage/localDraftStore.ts";
import { ASSIGNMENT_ID, ATTEMPT_ID, ESSAY_ID, FakeAttemptServer, OPTION_B, Q_GAP, Q_MCQ, Q_TFNG, writingExamDto } from "./liveFixtures.ts";

const USER = { id: "student-1", fullName: "Thảo", email: "thao@example.com", role: "STUDENT", organizationId: "org-1", timezone: "Asia/Ho_Chi_Minh" };
const scope = { orgId: USER.organizationId, userId: USER.id, attemptId: ATTEMPT_ID };
const EXAM_PATH = `/student/assignments/${ASSIGNMENT_ID}/exam`;

let server: FakeAttemptServer;
let online: ReturnType<typeof vi.spyOn>;

function openApp(path = EXAM_PATH) {
  window.localStorage.setItem("edtech.auth.user", JSON.stringify(USER));
  window.history.replaceState({}, "", path);
  return render(<App />);
}

async function draftRows() {
  const store = await IndexedDbDraftStore.open();
  const rows = await store.loadAttempt(scope);
  store.close();
  return rows;
}

const questionGroup = (number: number) => screen.getByRole("group", { name: new RegExp(`^${number} `) });
const editableFieldset = () => screen.getByRole("group", { name: /^1 / }).closest("fieldset.exam-question-content");

async function waitUntilEditable() {
  await waitFor(() => expect(editableFieldset()).not.toBeDisabled());
}

function expectReadingResult() {
  expect(screen.getByText(/Band Reading/)).toHaveTextContent("Band Reading 2.5 · Câu đúng 1 / 3");
  expect(screen.getByRole("link", { name: "Xem kết quả" })).toHaveAttribute("href", `/student/attempts/${ATTEMPT_ID}/result`);
}

function goOffline() {
  server.online = false;
  online.mockReturnValue(false);
  act(() => { window.dispatchEvent(new Event("offline")); });
}

function goOnline() {
  server.online = true;
  online.mockReturnValue(true);
  act(() => { window.dispatchEvent(new Event("online")); });
}

beforeEach(() => {
  server = new FakeAttemptServer();
  vi.stubGlobal("fetch", vi.fn(server.fetch));
  online = vi.spyOn(window.navigator, "onLine", "get").mockReturnValue(true);
  Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: new IDBFactory() });
  HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
  HTMLDialogElement.prototype.close ??= function () { this.open = false; };
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
  Reflect.deleteProperty(globalThis, "indexedDB");
});

describe("live exam room (T-028)", { timeout: 15_000 }, () => {
  it("[FR-TAKE-01][FR-TAKE-04][NFR-TIME-01][AC-007-01] opens the real exam from API-28 and counts down from server time, not the device clock", async () => {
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

  it("[FR-TAKE-06][NFR-REL-01][AC-007-04] saves each answer on the device first, then syncs it through API-29 with anchorToken and elapsedMs only", async () => {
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

  it("[FR-TAKE-07][NFR-REL-03][AC-007-07][AC-007-08] after a reload restores unsynced device answers plus answers committed from another device, with the server's remaining time", async () => {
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

  it("[NFR-REL-02][AC-007-05] warns that answers only count if reconnected before time runs out when offline in the last five minutes", async () => {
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

  it("[FR-TAKE-08][AC-007-09][AC-007-11] submits through API-30 with the changes still waiting to sync, then clears the device draft", async () => {
    openApp();
    await waitUntilEditable();
    fireEvent.click(within(questionGroup(2)).getByRole("radio", { name: "True" }));
    await waitFor(async () => expect(await draftRows()).toHaveLength(1));
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText(/Sau khi nộp bạn không sửa được bài làm/)).toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: "Nộp bài" }));

    expect(await screen.findByRole("heading", { name: "Đã nộp bài" })).toBeInTheDocument();
    expect(server.submitCalls).toHaveLength(1);
    expect(server.submitCalls[0].submissionType).toBe("MANUAL");
    expect(server.answers.get(Q_TFNG)?.value).toBe("TRUE");
    await waitFor(async () => expect(await draftRows()).toEqual([]));
    expect(screen.getByRole("link", { name: "Xem bài được giao" })).toHaveAttribute("href", `/student/assignments/${ASSIGNMENT_ID}`);
    expectReadingResult();
  });

  it("[FR-TAKE-08][FR-GRD-01][AC-007-11] still shows the result when the submit response was lost and the attempt is already closed", async () => {
    openApp();
    await waitUntilEditable();
    server.status = "SUBMITTED";
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Nộp bài" }));
    expect(await screen.findByRole("heading", { name: "Bài làm đã đóng" })).toBeInTheDocument();
    await screen.findByRole("link", { name: "Xem kết quả" });
    expectReadingResult();
  });

  it("[FR-TAKE-09] offers no result while the server has not closed the attempt yet", async () => {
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

  it("[FR-TAKE-08][AC-007-09] keeps the dialog open with a retry when the submit request cannot reach the server", async () => {
    openApp();
    await waitUntilEditable();
    server.failNext.submit = "network";
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Nộp bài" }));
    expect(await within(screen.getByRole("dialog")).findByRole("alert")).toHaveTextContent("Chưa nộp được vì không kết nối được máy chủ");
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Thử nộp lại" }));
    expect(await screen.findByRole("heading", { name: "Đã nộp bài" })).toBeInTheDocument();
    expect(server.submitCalls).toHaveLength(1);
  });

  it("[FR-TAKE-09][NFR-TIME-02] locks editing when the server timer reaches zero and auto-submits the last saved answers", async () => {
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

  it("[FR-TAKE-07][NFR-SEC-01][AC-007-12] keeps the draft and offers to sign in again when the session expires mid-exam", async () => {
    openApp();
    await waitUntilEditable();
    server.failNext.sync = { status: 401, code: "UNAUTHENTICATED" };
    fireEvent.click(within(questionGroup(2)).getByRole("radio", { name: "False" }));
    const alert = await screen.findByText("Phiên đăng nhập đã hết hạn", {}, { timeout: 3000 });
    expect(alert.closest("[role=alert]")).toHaveTextContent("Bài làm vẫn được lưu trên máy này");
    expect(editableFieldset()).toBeDisabled();
    expect(await draftRows()).toMatchObject([{ questionId: Q_TFNG, syncStatus: "pending" }]);

    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập lại" }));
    await waitFor(() => expect(window.location.pathname).toBe("/login"));
    expect(new URLSearchParams(window.location.search).get("next")).toBe(EXAM_PATH);
    expect(await screen.findByText(/Đăng nhập lại đúng tài khoản để tiếp tục/)).toBeInTheDocument();
    await waitFor(() => expect(window.localStorage.getItem("edtech.auth.user")).toBeNull());
    expect(screen.getByRole("heading", { name: "Đăng nhập" })).toBeInTheDocument();
    // Đăng xuất để đăng nhập lại không xóa bản nháp.
    expect(await draftRows()).toHaveLength(1);
  });

  it("[FR-TAKE-07][AC-007-11][AC-007-13] stops the room when the server reports the attempt was already submitted elsewhere", async () => {
    openApp();
    await waitUntilEditable();
    server.status = "SUBMITTED";
    fireEvent.click(within(questionGroup(2)).getByRole("radio", { name: "False" }));
    expect(await screen.findByRole("heading", { name: "Bài làm đã đóng" }, { timeout: 3000 })).toBeInTheDocument();
    await waitFor(async () => expect(await draftRows()).toEqual([]));
  });

  it("[FR-TAKE-06] applies a newer canonical essay from another device and restores the Writing task", async () => {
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

  it("[FR-AUTH-03][NFR-SEC-01] returns to the assignment page with a re-login prompt when API-28 needs a fresh session", async () => {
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
