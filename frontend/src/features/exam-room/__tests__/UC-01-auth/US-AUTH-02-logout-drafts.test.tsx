import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { IndexedDbDraftStore } from "../../storage/localDraftStore.ts";
import { Q_TFNG } from "../liveFixtures.ts";
import { draftRows, openApp, scope, server, setupLiveRoomTest } from "../liveRoomHelpers.tsx";

/** Máy còn một câu trả lời chưa đồng bộ, học sinh đang ở trang chủ. */
async function openHomeWithPendingDraft() {
  const store = await IndexedDbDraftStore.open();
  await store.saveChange(scope, Q_TFNG, { kind: "reading", value: "TRUE", markedForReview: false }, { anchorToken: "anchor-1", elapsedMs: 1000 });
  store.close();
  openApp("/student");
  return screen.findByRole("button", { name: "Đăng xuất" });
}

const loggedOut = () => vi.mocked(fetch).mock.calls.some(([url]) => String(url).endsWith("/auth/logout"));

setupLiveRoomTest();

describe("[UC-01][US-AUTH-02][FR-AUTH-02][FR-TAKE-06] đăng xuất khi máy còn bài làm chưa đồng bộ", () => {
  it("[TC-077][AC4-US-AUTH-02] đồng bộ trước khi có mạng, rồi đăng xuất và xóa bản nháp mà không hỏi", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(await openHomeWithPendingDraft());
    await waitFor(() => expect(window.location.pathname).toBe("/login"));
    expect(server.answers.get(Q_TFNG)?.value).toBe("TRUE");
    expect(await draftRows()).toEqual([]);
    expect(loggedOut()).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
  });

  it("[TC-078][AC4-US-AUTH-02] hỏi xác nhận khi không đồng bộ được: Hủy thì giữ bản nháp, Đồng ý thì đăng xuất và xóa", async () => {
    server.online = false;
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const button = await openHomeWithPendingDraft();
    fireEvent.click(button);
    await waitFor(() => expect(confirm).toHaveBeenCalledWith(expect.stringContaining("Còn 1 câu trả lời chưa đồng bộ")));
    expect(await draftRows()).toMatchObject([{ questionId: Q_TFNG, syncStatus: "pending" }]);
    expect(loggedOut()).toBe(false);
    expect(window.location.pathname).toBe("/student");

    confirm.mockReturnValue(true);
    fireEvent.click(button);
    await waitFor(() => expect(window.location.pathname).toBe("/login"));
    expect(loggedOut()).toBe(true);
    expect(await draftRows()).toEqual([]);
  });
});
