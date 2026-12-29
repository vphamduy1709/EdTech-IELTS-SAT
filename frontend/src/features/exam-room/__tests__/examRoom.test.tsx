import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { ExamRoomTopBar } from "../ExamRoomTopBar.tsx";
import { ReadingExamRoom } from "../ReadingExamRoom.tsx";
import { WritingExamRoom } from "../WritingExamRoom.tsx";
import { readingExam, writingExam } from "../mockData.ts";

const candidateName = "Nguyễn Thị Thảo";

beforeEach(() => {
  // jsdom lacks the native dialog methods; Playwright exercises the real dialog.
  HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
  HTMLDialogElement.prototype.close ??= function () { this.open = false; };
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("mock exam room", () => {
  it("[FR-TAKE-04][AC-005-04] warns at five minutes, stops at zero and clears the timer on unmount", () => {
    vi.useFakeTimers();
    const { unmount } = render(
      <ExamRoomTopBar candidateName={candidateName} skill="Reading" durationSeconds={301} onSubmit={vi.fn()} />,
    );
    const timer = screen.getByRole("timer");
    expect(timer).toHaveTextContent("05:01");
    expect(timer.parentElement).not.toHaveClass("exam-timer--warning");
    act(() => vi.advanceTimersByTime(1000));
    expect(timer).toHaveTextContent("05:00");
    expect(timer.parentElement).toHaveClass("exam-timer--warning");
    expect(screen.getByRole("status")).toHaveTextContent("Sắp hết giờ");
    act(() => vi.advanceTimersByTime(302_000));
    expect(timer).toHaveTextContent("00:00");
    expect(vi.getTimerCount()).toBe(0);
    unmount();
    const nextRoom = render(
      <ExamRoomTopBar candidateName={candidateName} skill="Writing" durationSeconds={2400} onSubmit={vi.fn()} />,
    );
    expect(vi.getTimerCount()).toBe(1);
    nextRoom.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("[FR-TAKE-03][FR-TAKE-08][FR-TAKE-10][AC-005-03][AC-005-06] renders the Reading question types, preserves answers and toggles review", () => {
    render(<MemoryRouter><ReadingExamRoom candidateName={candidateName} /></MemoryRouter>);
    fireEvent.click(within(screen.getByRole("group", { name: /^1 / })).getAllByRole("radio")[0]);
    fireEvent.click(within(screen.getByRole("group", { name: /^3 / })).getByRole("radio", { name: "Not Given" }));
    fireEvent.change(screen.getByRole("textbox", { name: /^5 / }), { target: { value: " herbs " } });
    const nav = screen.getByRole("navigation", { name: "Điều hướng câu hỏi" });
    fireEvent.click(screen.getByRole("button", { name: "Đánh dấu xem lại câu 1", exact: true }));
    expect(within(nav).getByRole("button", { name: "Câu 1, đã trả lời, đánh dấu xem lại" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Bỏ đánh dấu xem lại câu 1", exact: true }));
    expect(within(nav).getByRole("button", { name: "Câu 1, đã trả lời" })).toBeInTheDocument();
    const secondPart = screen.getByRole("tab", { name: /Part 2/ });
    fireEvent.click(secondPart);
    expect(secondPart).toHaveAttribute("aria-selected", "true");
    expect(within(nav).getByRole("button", { name: "Câu 7, chưa trả lời" })).toHaveAttribute("aria-current", "true");
    expect(within(screen.getByRole("group", { name: /^7 / })).getByRole("radio", { name: "Yes" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Part 1/ }));
    fireEvent.click(within(nav).getByRole("button", { name: "Câu 5, đã trả lời" }));
    expect(screen.getByRole("textbox", { name: /^5 / })).toHaveValue(" herbs ");
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("9 câu chưa trả lời");
    fireEvent.click(screen.getByRole("button", { name: "Làm tiếp" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("[FR-TAKE-05][FR-TAKE-08][AC-005-05] counts words, warns below the minimum and confirms mock submission", () => {
    render(<MemoryRouter><WritingExamRoom candidateName={candidateName} /></MemoryRouter>);
    const editor = screen.getByRole("textbox", { name: "Bài luận của bạn" });
    const count = screen.getByRole("status", { name: "Số từ" });
    expect(count).toHaveTextContent("0 / 250 từ");
    fireEvent.change(editor, { target: { value: "  one\n two\tthree " } });
    expect(count).toHaveTextContent("3 / 250 từ");
    expect(count).toHaveTextContent("Còn thiếu 247 từ");
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "3");
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("3 / 250 từ");
    expect(screen.getByRole("dialog")).toHaveTextContent("chưa đạt số từ tối thiểu");
    fireEvent.click(screen.getByRole("button", { name: "Làm tiếp" }));
    expect(editor).toHaveValue("  one\n two\tthree ");
    fireEvent.change(editor, { target: { value: " \n\t " } });
    expect(count).toHaveTextContent("0 / 250 từ");
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Nộp bài" }));
    expect(screen.getByRole("heading", { name: "Đã nộp bài mô phỏng" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("[NFR-REL-02] shows the offline banner only while the browser reports an offline connection", () => {
    const online = vi.spyOn(window.navigator, "onLine", "get").mockReturnValue(true);
    render(<MemoryRouter><ReadingExamRoom candidateName={candidateName} /></MemoryRouter>);
    expect(screen.queryByText("Đang offline")).not.toBeInTheDocument();
    online.mockReturnValue(false);
    fireEvent(window, new Event("offline"));
    expect(screen.getByText("Đang offline").parentElement).toHaveTextContent("Bài làm được giữ trong phiên này");
    online.mockReturnValue(true);
    fireEvent(window, new Event("online"));
    expect(screen.queryByText("Đang offline")).not.toBeInTheDocument();
  });

  it("[NFR-SEC-02] exposes only student-facing question fields in the mock data", () => {
    expect(readingExam.passages).toHaveLength(2);
    expect(writingExam.minWords).toBe(250);
    for (const passage of readingExam.passages) {
      for (const group of passage.groups) {
        for (const question of group.questions) {
          const fields = ["number", "prompt", "type"];
          if (question.type === "mcq_single") fields.push("options");
          if (question.type === "tfng") fields.push("variant");
          expect(Object.keys(question).sort()).toEqual(fields.sort());
        }
      }
    }
  });
});
