import { apiFetch } from "../../lib/api-client.ts";

export interface ResultMetadata {
  examTitle?: string;
  className?: string;
  targetBand?: number | null;
  submittedAt?: string | null;
  elapsedMinutes?: number | null;
}

export type StudentResult =
  | ({
      attemptId: string;
      skill: "READING";
      status: "GRADED";
      rawCorrect: number;
      totalQuestions: number;
      band: number;
      reviewAvailableAt?: string;
    } & ResultMetadata)
  | { attemptId: string; skill: "WRITING"; status: "SUBMITTED" }
  | ({
      attemptId: string;
      skill: "WRITING";
      status: "GRADED";
      band: number;
      publishedCriteria: Array<{ criterion: "TR" | "CC" | "LR" | "GRA"; score: number; comment: string }>;
    } & ResultMetadata);

export interface ReadingReview {
  attemptId: string;
  questions: Array<{
    questionId: string; number: number; studentAnswer: string | null; correctAnswers: string[]; correct: boolean;
    /** Dạng hiển thị, ví dụ "B. nội dung lựa chọn"; null khi bỏ trống. studentAnswer của trắc nghiệm là UUID, không hiện cho học sinh. */
    studentAnswerLabel: string | null; correctAnswerLabels: string[];
  }>;
}

async function required<T>(value: Promise<T | undefined>): Promise<T> {
  const data = await value;
  if (data === undefined) throw new Error("Không nhận được dữ liệu kết quả.");
  return data;
}

export function getStudentResult(attemptId: string): Promise<StudentResult> {
  return required(apiFetch<StudentResult>(`/attempts/${encodeURIComponent(attemptId)}/result`));
}

export function getReadingReview(attemptId: string): Promise<ReadingReview> {
  return required(apiFetch<ReadingReview>(`/attempts/${encodeURIComponent(attemptId)}/reading-review`));
}
