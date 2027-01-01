import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Q_TFNG } from "../liveFixtures.ts";
import {
  EXAM_PATH,
  server,
  openApp,
  draftRows,
  questionGroup,
  editableFieldset,
  waitUntilEditable,
  setupLiveRoomTest,
} from "../liveRoomHelpers.tsx";

setupLiveRoomTest();

describe("[UC-01][US-AUTH-02][FR-AUTH-02][NFR-SEC-01] hết phiên khi đang thi", { timeout: 15_000 }, () => {
  it("[TC-076][AC3-US-AUTH-02] keeps the draft and offers to sign in again when the session expires mid-exam", async () => {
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
});
