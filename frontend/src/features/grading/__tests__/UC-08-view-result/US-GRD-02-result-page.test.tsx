import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../../../../lib/api-client.ts";
import { StudentResultPage } from "../../StudentResultPage.tsx";
import * as api from "../../grading.api.ts";
import { result, setupResultPageTest } from "../resultPageHelpers.ts";

vi.mock("../../grading.api.ts", () => ({ getStudentResult: vi.fn(), getReadingReview: vi.fn() }));

const review = vi.mocked(api.getReadingReview);

setupResultPageTest();

describe("[UC-08][US-GRD-02][FR-GRD-06] trang kết quả của học sinh", () => {
  it("[TECH] shows loading and a retryable result error", async () => {
    result.mockRejectedValueOnce(new Error("Server unavailable"));
    result.mockResolvedValueOnce({ attemptId: "a", skill: "WRITING", status: "SUBMITTED" });
    render(<StudentResultPage attemptId="a" />);
    expect(screen.getByRole("status")).toHaveTextContent("Đang tải kết quả");
    expect(await screen.findByRole("alert")).toHaveTextContent("Không thể tải kết quả");
    expect(screen.queryByText("Server unavailable")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tải lại kết quả" }));
    expect(await screen.findByText("Bài Writing đang chờ chấm")).toBeInTheDocument();
  });

  it("[TC-026][AC1-US-GRD-02] shows Reading score, T-013 metadata, and immediate per-question answers with segmented filter tabs", async () => {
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
    });
    review.mockResolvedValue({
      attemptId: "a",
      questions: [
        { questionId: "q1", number: 1, studentAnswer: "A", correctAnswers: ["A"], studentAnswerLabel: "A", correctAnswerLabels: ["A"], correct: true },
        { questionId: "q2", number: 2, studentAnswer: null, correctAnswers: ["B"], studentAnswerLabel: null, correctAnswerLabels: ["B"], correct: false },
      ],
    });
    render(<StudentResultPage attemptId="a" />);
    expect(await screen.findByRole("heading", { level: 1, name: "Reading Mock 01 · Rooftop farming" })).toBeInTheDocument();
    expect(screen.getByText(/IELTS 6\.5 · Tối 2-4-6/)).toBeInTheDocument();
    expect(screen.getByText("Đạt mục tiêu")).toBeInTheDocument();
    expect(screen.getByText("73%")).toBeInTheDocument();
    expect(screen.getByText("19 / 26")).toBeInTheDocument();
    expect(screen.getByText("52 phút")).toBeInTheDocument();
    expect(screen.getByText("Đã chấm tự động")).toBeInTheDocument();
    expect(await screen.findByText("Đáp án đúng")).toBeInTheDocument();
    expect(screen.getByText("Bỏ trống")).toBeInTheDocument();
    expect(screen.queryByText("Đáp án hiện sau deadline")).not.toBeInTheDocument();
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

  it("[TC-208][AC2-US-GRD-02] shows a retryable review error without leaking answers when API-36 fails", async () => {
    result.mockResolvedValue({ attemptId: "a", skill: "READING", status: "GRADED", rawCorrect: 1, totalQuestions: 1, band: 4 });
    review.mockRejectedValueOnce(new Error("Network unavailable"));
    review.mockResolvedValueOnce({ attemptId: "a", questions: [{ questionId: "q", number: 1, studentAnswer: "A", correctAnswers: ["B"], studentAnswerLabel: "A", correctAnswerLabels: ["B"], correct: false }] });
    render(<StudentResultPage attemptId="a" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Không thể tải đáp án");
    expect(screen.queryByText("Đáp án đúng")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tải lại đáp án" }));
    expect(await screen.findByText("Đáp án đúng")).toBeInTheDocument();
  });

  it("[TC-026][AC1-US-GRD-02] shows option labels and text instead of internal ids", async () => {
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

  it("[TC-208][AC2-US-GRD-02] keeps an error response from revealing old review data", async () => {
    result.mockResolvedValue({ attemptId: "a", skill: "READING", status: "GRADED", rawCorrect: 1, totalQuestions: 1, band: 4 });
    review.mockResolvedValueOnce({ attemptId: "a", questions: [{ questionId: "q", number: 1, studentAnswer: "A", correctAnswers: ["B"], studentAnswerLabel: "A", correctAnswerLabels: ["B"], correct: false }] })
      .mockRejectedValueOnce(new ApiError(409, "ATTEMPT_NOT_SUBMITTED", "Not submitted", {}));
    render(<StudentResultPage attemptId="a" />);
    expect(await screen.findByText("Đáp án đúng")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tải lại đáp án" }));
    await waitFor(() => expect(screen.queryByText("Đáp án đúng")).not.toBeInTheDocument());
    expect(screen.getByRole("alert")).toHaveTextContent("Không thể tải đáp án");
  });
});
