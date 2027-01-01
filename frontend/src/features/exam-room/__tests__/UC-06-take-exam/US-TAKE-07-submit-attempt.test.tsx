import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ASSIGNMENT_ID, ATTEMPT_ID, Q_TFNG } from "../liveFixtures.ts";
import {
  server,
  openApp,
  draftRows,
  questionGroup,
  waitUntilEditable,
  setupLiveRoomTest,
} from "../liveRoomHelpers.tsx";

function expectReadingResult() {
  expect(screen.getByText(/Band Reading/)).toHaveTextContent("Band Reading 2.5 · Câu đúng 1 / 3");
  expect(screen.getByRole("link", { name: "Xem kết quả" })).toHaveAttribute("href", `/student/attempts/${ATTEMPT_ID}/result`);
}

setupLiveRoomTest();

describe("[UC-06][US-TAKE-07][FR-TAKE-08] nộp bài từ phòng thi thật", { timeout: 15_000 }, () => {
  /** Trả lời câu 2, chờ bản nháp nằm trên máy rồi xác nhận nộp. */
  async function submitWithPendingChange() {
    openApp();
    await waitUntilEditable();
    fireEvent.click(within(questionGroup(2)).getByRole("radio", { name: "True" }));
    await waitFor(async () => expect(await draftRows()).toHaveLength(1));
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText(/Sau khi nộp bạn không sửa được bài làm/)).toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: "Nộp bài" }));
    expect(await screen.findByRole("heading", { name: "Đã nộp bài" })).toBeInTheDocument();
  }

  it("[TC-187][AC2-US-TAKE-07] submits through API-30 with the changes still waiting to sync and shows the Reading result", async () => {
    await submitWithPendingChange();
    expect(server.submitCalls).toHaveLength(1);
    expect(server.submitCalls[0].submissionType).toBe("MANUAL");
    expect(server.answers.get(Q_TFNG)?.value).toBe("TRUE");
    expectReadingResult();
  });

  it("[TC-192][AC5-US-TAKE-07] clears the device draft after submitting and links back to the assignment", async () => {
    await submitWithPendingChange();
    await waitFor(async () => expect(await draftRows()).toEqual([]));
    expect(screen.getByRole("link", { name: "Xem bài được giao" })).toHaveAttribute("href", `/student/assignments/${ASSIGNMENT_ID}`);
  });

  it("[TC-192][AC5-US-TAKE-07] still shows the result when the submit response was lost and the attempt is already closed", async () => {
    openApp();
    await waitUntilEditable();
    server.status = "SUBMITTED";
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Nộp bài" }));
    expect(await screen.findByRole("heading", { name: "Bài làm đã đóng" })).toBeInTheDocument();
    await screen.findByRole("link", { name: "Xem kết quả" });
    expectReadingResult();
  });

  it("[TC-193][AC6-US-TAKE-07] keeps the dialog open with a retry when the submit request cannot reach the server", async () => {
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
});
