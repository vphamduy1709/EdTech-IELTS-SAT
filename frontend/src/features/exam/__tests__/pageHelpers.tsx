import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import App from "../../../App.tsx";
import * as api from "../exam.api.ts";
import type { GapFillQuestion, Question, TeacherReadingExam, TeacherWritingExam } from "../exam.types.ts";

export const pagination = { page: 1, pageSize: 20, total: 2 };
export const EXAM_ID = "10000000-0000-4000-8000-000000000001";

export function gapQuestion(n: number, accepted: string[] = ["answer"]): GapFillQuestion {
  return { id: `q-${n}`, type: "GAP_FILL", number: n, content: `Sentence ${n} ___`, wordLimit: 2, acceptedAnswers: accepted };
}

export function readingExam(questions: Question[], patch: Partial<TeacherReadingExam> = {}): TeacherReadingExam {
  return {
    examId: EXAM_ID, title: "Reading Mock 02", skill: "READING", status: "DRAFT", contentLocked: false,
    passages: [{ id: "p-1", title: "Teenage sleep", content: "A  First paragraph.\n\nB  Second paragraph.",
      groups: [{ id: "g-1", instructions: "Complete the sentences.", questions }] }],
    ...patch,
  };
}

export const writingExam: TeacherWritingExam = {
  examId: EXAM_ID, title: "Writing Task 2", skill: "WRITING", status: "DRAFT", contentLocked: false, prompt: "", minWords: 250,
};

export function openAsTeacher(path: string) {
  localStorage.setItem("edtech.auth.user", JSON.stringify({ id: "t1", fullName: "Cô Lan", email: "lan@example.com", role: "TEACHER", organizationId: "org", timezone: "Asia/Ho_Chi_Minh" }));
  window.history.replaceState({}, "", path);
  return render(<App />);
}

export const questionCard = (n: number) => screen.getByRole("article", { name: `Câu ${n}` });
export const scrollIntoView = vi.fn();

/** Dữ liệu và dọn dẹp dùng chung; gọi một lần ở đầu mỗi file test. */
export function setupExamPageTest() {
  beforeEach(() => {
    Element.prototype.scrollIntoView = scrollIntoView;
    vi.mocked(api.listExams).mockResolvedValue({
      data: [
        { examId: "e1", title: "Reading Mock 01", skill: "READING", status: "PUBLISHED", contentLocked: true },
        { examId: "e2", title: "Writing Task 2 · Remote work", skill: "WRITING", status: "DRAFT", contentLocked: false },
      ],
      pagination,
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.resetAllMocks();
  });
}
