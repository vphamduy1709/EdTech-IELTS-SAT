import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Q_TFNG } from "../liveFixtures.ts";
import { draftRows, EXAM_PATH, openApp, questionGroup, server, setupLiveRoomTest, waitUntilEditable } from "../liveRoomHelpers.tsx";

/** Mở phòng thi với module mới, vì app chỉ xin giữ dữ liệu một lần mỗi lần tải trang. */
async function openWithPersist(persist: () => Promise<boolean>) {
  const spy = vi.fn(persist);
  Object.defineProperty(window.navigator, "storage", { configurable: true, value: { persist: spy } });
  vi.resetModules();
  const { default: FreshApp } = await import("../../../../App.tsx");
  openApp(EXAM_PATH, FreshApp);
  await waitUntilEditable();
  return spy;
}

async function expectAnswerSaved() {
  fireEvent.click(within(questionGroup(2)).getByRole("radio", { name: "True" }));
  await waitFor(async () => expect(await draftRows()).toMatchObject([{ questionId: Q_TFNG }]));
  await waitFor(() => expect(server.answers.get(Q_TFNG)?.value).toBe("TRUE"), { timeout: 3000 });
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
}

setupLiveRoomTest();

afterEach(() => { Reflect.deleteProperty(window.navigator, "storage"); });

describe("[UC-06][US-TAKE-05][FR-TAKE-06][NFR-REL-01] xin trình duyệt giữ dữ liệu bài làm", { timeout: 15_000 }, () => {
  it("[TC-176][AC6-US-TAKE-05] xin giữ dữ liệu khi vào thi; trình duyệt đồng ý thì làm bài bình thường", async () => {
    const persist = await openWithPersist(async () => true);
    expect(persist).toHaveBeenCalledTimes(1);
    await expectAnswerSaved();
  });

  it.each([
    ["từ chối", async () => false],
    ["báo lỗi", async () => { throw new Error("denied"); }],
  ])("[TC-177][AC6-US-TAKE-05] trình duyệt %s thì vẫn làm và lưu bài bình thường", async (_name, persist) => {
    expect(await openWithPersist(persist)).toHaveBeenCalledTimes(1);
    await expectAnswerSaved();
  });
});
