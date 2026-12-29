import { ApiError, apiFetch } from "../../lib/api-client.ts";

export const labels = {
  TR: "Task Response",
  CC: "Coherence & Cohesion",
  LR: "Lexical Resource",
  GRA: "Grammatical Range & Accuracy",
};

export interface Score {
  criterion: keyof typeof labels;
  score: number | null;
  comment: string;
}

interface Grade {
  criteria: Score[];
  overallBand: number | null;
  status: "DRAFT" | "PUBLISHED";
}

export interface Work extends Omit<Grade, "status"> {
  attemptId: string;
  prompt: string;
  minWords: number;
  essay: string;
  wordCount: number;
  gradeStatus: Grade["status"] | null;
}

export function message(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 403) return "Bạn không có quyền chấm bài này.";
    if (error.status === 404) return "Không tìm thấy bài hoặc bạn không có quyền xem.";
    return error.message;
  }
  return "Không thể kết nối. Vui lòng thử lại.";
}

export async function loadWork(id: string) {
  try {
    const work = await apiFetch<Work>(`/attempts/${encodeURIComponent(id)}/writing-work`);
    if (work?.attemptId === id) return work;
  } catch (error) {
    throw new Error(message(error));
  }
  throw new Error("Không tìm thấy bài làm.");
}

export async function saveGrade(id: string, scores: Score[], key?: string) {
  const action = key ? "publish" : "draft";
  const grade = await apiFetch<Grade>(`/attempts/${encodeURIComponent(id)}/writing-grade/${action}`, {
    method: key ? "POST" : "PUT",
    headers: key ? { "Idempotency-Key": key } : {},
    body: { scores },
  });
  if (grade?.status !== (key ? "PUBLISHED" : "DRAFT")) throw new Error("Missing grade confirmation");
  return grade;
}
