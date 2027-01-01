import "@testing-library/jest-dom/vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, expect, vi } from "vitest";
import App from "../../../App.tsx";
import { IndexedDbDraftStore } from "../storage/localDraftStore.ts";
import { ASSIGNMENT_ID, ATTEMPT_ID, FakeAttemptServer } from "./liveFixtures.ts";

export const USER = { id: "student-1", fullName: "Thảo", email: "thao@example.com", role: "STUDENT", organizationId: "org-1", timezone: "Asia/Ho_Chi_Minh" };
export const scope = { orgId: USER.organizationId, userId: USER.id, attemptId: ATTEMPT_ID };
export const EXAM_PATH = `/student/assignments/${ASSIGNMENT_ID}/exam`;
export let server: FakeAttemptServer;
export let online: ReturnType<typeof vi.spyOn>;

/** `Root` chỉ cần truyền khi test nạp lại module để có trạng thái mới. */
export function openApp(path = EXAM_PATH, Root = App) {
  window.localStorage.setItem("edtech.auth.user", JSON.stringify(USER));
  window.history.replaceState({}, "", path);
  return render(<Root />);
}

export async function draftRows() {
  const store = await IndexedDbDraftStore.open();
  const rows = await store.loadAttempt(scope);
  store.close();
  return rows;
}

export const questionGroup = (number: number) => screen.getByRole("group", { name: new RegExp(`^${number} `) });
export const editableFieldset = () => screen.getByRole("group", { name: /^1 / }).closest("fieldset.exam-question-content");

export async function waitUntilEditable() {
  await waitFor(() => expect(editableFieldset()).not.toBeDisabled());
}

export function goOffline() {
  server.online = false;
  online.mockReturnValue(false);
  act(() => { window.dispatchEvent(new Event("offline")); });
}

export function goOnline() {
  server.online = true;
  online.mockReturnValue(true);
  act(() => { window.dispatchEvent(new Event("online")); });
}

/** Dữ liệu và dọn dẹp dùng chung; gọi một lần ở đầu mỗi file test. */
export function setupLiveRoomTest() {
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
}
