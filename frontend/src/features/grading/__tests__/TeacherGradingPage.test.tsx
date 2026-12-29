import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { TeacherGradingPage } from "../TeacherGradingPage.tsx";

const work = { attemptId: "a", prompt: "Discuss both views.", minWords: 250, essay: "", wordCount: 0, criteria: [], gradeStatus: null, overallBand: null };
const response = (data: unknown) => Response.json({ data });
const button = (name: string) => screen.getByRole("button", { name });
function open(initial = response(work)) {
  const request = vi.fn().mockResolvedValueOnce(initial);
  vi.stubGlobal("fetch", request);
  render(<MemoryRouter initialEntries={["/a"]}>
    <Routes><Route path="/:attemptId" element={<TeacherGradingPage />} /></Routes>
  </MemoryRouter>);
  return request;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it.each([403, 404])("reports inaccessible submissions (%i) and retries", async status => {
  open(Response.json({}, { status })).mockResolvedValueOnce(response(work));
  expect(await screen.findByRole("alert")).toHaveTextContent("không có quyền");
  fireEvent.click(button("Thử lại"));
  expect(await screen.findByText("Học sinh nộp bài trống.")).toBeVisible();
});

it("[FR-GRD-02] shows the prompt and minimum words beside the essay", async () => {
  open(response({ ...work, essay: "One two three", wordCount: 3 }));
  const left = await screen.findByRole("region", { name: "Bài làm" });
  for (const text of ["Discuss both views.", "Tối thiểu 250 từ", "One two three", "3 từ"]) {
    expect(left).toHaveTextContent(text);
  }
});

it("[AC-008-08][AC-008-10] keeps partial feedback on failure and retries the full draft", async () => {
  const request = open();
  request.mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(response({ status: "DRAFT", overallBand: null,
      criteria: [{ criterion: "TR", score: 0, comment: "Note" }] }));
  const input = await screen.findByLabelText("Điểm TR");
  for (const value of ["-1", "9.5", "6.25", "abc"]) {
    fireEvent.change(input, { target: { value } });
    expect(screen.getByRole("alert")).toHaveTextContent("bước 0,5");
    expect(button("Lưu nháp")).toBeDisabled();
  }
  fireEvent.change(input, { target: { value: "0" } });
  const note = screen.getByLabelText("Nhận xét TR");
  fireEvent.change(note, { target: { value: "Note" } });
  expect(button("Công bố")).toBeDisabled();
  fireEvent.click(button("Lưu nháp"));
  expect(await screen.findByRole("alert")).toHaveTextContent("thử lại");
  expect(note).toHaveValue("Note");
  expect(input).toHaveValue("0");
  fireEvent.click(button("Lưu nháp"));
  expect(await screen.findByText("Đã lưu nháp")).toBeVisible();
  expect(JSON.parse(request.mock.calls.at(-1)![1].body).scores).toEqual([
    { criterion: "TR", score: 0, comment: "Note" },
    ...["CC", "LR", "GRA"].map(criterion => ({ criterion, score: null, comment: "" })),
  ]);
});

it("[AC-008-09] requires confirmation, blocks repeated requests and locks only after server confirmation", async () => {
  const criteria = ["TR", "CC", "LR", "GRA"].map(criterion => ({ criterion, score: 9, comment: "" }));
  const pending = Promise.withResolvers<Response>();
  const request = open(response({ ...work, criteria })).mockReturnValueOnce(pending.promise);
  await screen.findByLabelText("Điểm GRA");
  const dialog = document.querySelector("dialog")!;
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  fireEvent.click(button("Công bố"));
  fireEvent.click(button("Hủy"));
  expect(request).toHaveBeenCalledTimes(1);
  fireEvent.click(button("Công bố"));
  const confirm = button("Xác nhận công bố");
  fireEvent.click(confirm);
  fireEvent.click(confirm);
  expect(request).toHaveBeenCalledTimes(2);
  expect(button("Công bố")).toBeDisabled();
  expect(screen.queryByText("Đã công bố")).toBeNull();
  pending.resolve(response({ status: "PUBLISHED", overallBand: 9, criteria }));
  expect(await screen.findByText("Đã công bố")).toBeVisible();
  expect(screen.getByLabelText("Nhận xét TR")).toBeDisabled();
  expect(screen.queryByText("Lưu nháp")).toBeNull();
});
