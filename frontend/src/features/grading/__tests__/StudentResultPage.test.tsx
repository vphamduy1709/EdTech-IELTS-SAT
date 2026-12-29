import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../../lib/api-client.ts";
import { StudentResultPage } from "../StudentResultPage.tsx";
import * as api from "../grading.api.ts";

vi.mock("../grading.api.ts", () => ({ getStudentResult: vi.fn(), getReadingReview: vi.fn() }));
const result = vi.mocked(api.getStudentResult);
const review = vi.mocked(api.getReadingReview);

beforeEach(() => { vi.clearAllMocks(); });

describe("[FR-GRD-01] Student result summary", () => {
  it("shows loading and a retryable result error", async () => {
    result.mockRejectedValueOnce(new Error("Server unavailable"));
    result.mockResolvedValueOnce({ attemptId: "a", skill: "WRITING", status: "SUBMITTED" });
    render(<StudentResultPage attemptId="a" />);
    expect(screen.getByRole("status")).toHaveTextContent("Đang tải kết quả");
    expect(await screen.findByRole("alert")).toHaveTextContent("Không thể tải kết quả");
    expect(screen.queryByText("Server unavailable")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tải lại kết quả" }));
    expect(await screen.findByText("Bài Writing đang chờ chấm")).toBeInTheDocument();
  });

  it("[AC-008-04] shows Reading score, T-013 metadata, and hides answers while API-36 is locked", async () => {
    result.mockResolvedValue({
      attemptId: "a",
      skill: "READING",
      status: "GRADED",
      rawCorrect: 19,
      totalQuestions: 26,
      band: 6.5,
      examTitle: "Reading Mock 01 · Rooftop farming",
      className: "IELTS 6.5 · Tối 2-4-6",
      targetBand: 6.5,
      submittedAt: "2026-11-29T13:41:00.000Z",
      elapsedMinutes: 52,
      reviewAvailableAt: "2026-12-02T17:00:00.000Z",
    });
    review.mockRejectedValue(new ApiError(409, "REVIEW_NOT_AVAILABLE", "Locked", {}));
    render(<StudentResultPage attemptId="a" />);
    expect(await screen.findByRole("heading", { level: 1, name: "Reading Mock 01 · Rooftop farming" })).toBeInTheDocument();
    expect(screen.getByText(/IELTS 6\.5 · Tối 2-4-6/)).toBeInTheDocument();
    expect(screen.getByText("Đạt mục tiêu")).toBeInTheDocument();
    expect(screen.getByText("73%")).toBeInTheDocument();
    expect(screen.getByText("19 / 26")).toBeInTheDocument();
    expect(screen.getByText("52 phút")).toBeInTheDocument();
    expect(screen.getByText("Đã chấm tự động")).toBeInTheDocument();
    expect(await screen.findByText("Đáp án hiện sau deadline")).toBeInTheDocument();
    expect(screen.queryByText("Đáp án đúng")).not.toBeInTheDocument();
    expect(screen.queryByText("Locked")).not.toBeInTheDocument();
  });
});

describe("[FR-GRD-06] Student review rendering", () => {
  it("shows a retryable review error without answers", async () => {
    result.mockResolvedValue({ attemptId: "a", skill: "READING", status: "GRADED", rawCorrect: 1, totalQuestions: 1, band: 4 });
    review.mockRejectedValueOnce(new Error("Network unavailable"));
    review.mockResolvedValueOnce({ attemptId: "a", questions: [{ questionId: "q", number: 1, studentAnswer: "A", correctAnswers: ["B"], studentAnswerLabel: "A", correctAnswerLabels: ["B"], correct: false }] });
    render(<StudentResultPage attemptId="a" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Không thể kiểm tra đáp án");
    expect(screen.queryByText("Đáp án đúng")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Kiểm tra lại đáp án" }));
    expect(await screen.findByText("Đáp án đúng")).toBeInTheDocument();
  });

  it("[AC-008-05] shows per-question answers with segmented filter tabs only after API-36 returns them", async () => {
    result.mockResolvedValue({ attemptId: "a", skill: "READING", status: "GRADED", rawCorrect: 1, totalQuestions: 2, band: 4 });
    review.mockResolvedValue({
      attemptId: "a",
      questions: [
        { questionId: "q1", number: 1, studentAnswer: "A", correctAnswers: ["A"], studentAnswerLabel: "A", correctAnswerLabels: ["A"], correct: true },
        { questionId: "q2", number: 2, studentAnswer: null, correctAnswers: ["B"], studentAnswerLabel: null, correctAnswerLabels: ["B"], correct: false },
      ],
    });
    render(<StudentResultPage attemptId="a" />);
    expect(await screen.findByText("Đáp án đúng")).toBeInTheDocument();
    expect(screen.getByText("Bỏ trống")).toBeInTheDocument();
    const allTab = screen.getByRole("button", { name: /^Tất cả\s+2$/ });
    const wrongTab = screen.getByRole("button", { name: /^Sai\s+1$/ });
    expect(allTab).toHaveAttribute("aria-pressed", "true");
    expect(wrongTab).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(wrongTab);
    expect(wrongTab).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("Câu 1")).not.toBeInTheDocument();
    expect(screen.getByText("Câu 2")).toBeInTheDocument();
    fireEvent.click(allTab);
    expect(screen.getByText("Câu 1")).toBeInTheDocument();
  });

  it("shows option labels and text instead of internal ids", async () => {
    result.mockResolvedValue({ attemptId: "a", skill: "READING", status: "GRADED", rawCorrect: 0, totalQuestions: 1, band: 4 });
    review.mockResolvedValue({
      attemptId: "a",
      questions: [{
        questionId: "q",
        number: 1,
        correct: false,
        studentAnswer: "uuid-b",
        correctAnswers: ["uuid-a"],
        studentAnswerLabel: "B. 1900",
        correctAnswerLabels: ["A. 1890"],
      }],
    });
    render(<StudentResultPage attemptId="a" />);
    expect(await screen.findByRole("cell", { name: "B. 1900" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "A. 1890" })).toBeInTheDocument();
    expect(screen.queryByText(/uuid-/)).not.toBeInTheDocument();
  });

  it("keeps an error response from revealing old review data", async () => {
    result.mockResolvedValue({ attemptId: "a", skill: "READING", status: "GRADED", rawCorrect: 1, totalQuestions: 1, band: 4 });
    review.mockResolvedValueOnce({ attemptId: "a", questions: [{ questionId: "q", number: 1, studentAnswer: "A", correctAnswers: ["B"], studentAnswerLabel: "A", correctAnswerLabels: ["B"], correct: false }] })
      .mockRejectedValueOnce(new ApiError(409, "REVIEW_NOT_AVAILABLE", "Locked", {}));
    render(<StudentResultPage attemptId="a" />);
    expect(await screen.findByText("Đáp án đúng")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Kiểm tra lại đáp án" }));
    await waitFor(() => expect(screen.queryByText("Đáp án đúng")).not.toBeInTheDocument());
    expect(screen.getByText("Đáp án hiện sau deadline")).toBeInTheDocument();
  });
});

describe("[FR-GRD-05] Writing visibility", () => {
  it("[AC-008-06] shows pending without grades and published with four criteria", async () => {
    result.mockResolvedValueOnce({ attemptId: "a", skill: "WRITING", status: "SUBMITTED" });
    const view = render(<StudentResultPage attemptId="a" />);
    expect(await screen.findByText("Bài Writing đang chờ chấm")).toBeInTheDocument();
    expect(screen.queryByText("Band Writing")).not.toBeInTheDocument();
    result.mockResolvedValueOnce({
      attemptId: "a",
      skill: "WRITING",
      status: "GRADED",
      band: 6.5,
      examTitle: "Writing Task 2",
      className: "IELTS 6.5",
      targetBand: 6.5,
      publishedCriteria: [
        { criterion: "TR", score: 6.5, comment: "TR note" },
        { criterion: "CC", score: 6.5, comment: "CC note" },
        { criterion: "LR", score: 6.5, comment: "LR note" },
        { criterion: "GRA", score: 6, comment: "GRA note" },
      ],
    });
    view.rerender(<StudentResultPage attemptId="b" />);
    expect(await screen.findByText("Band Writing")).toBeInTheDocument();
    expect(screen.getByText("TR note")).toBeInTheDocument();
  });
});
