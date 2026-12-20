import { apiFetch, apiFetchBlob } from "../../lib/api-client.ts";

interface AssignmentStats {
  assignmentId: string;
  title: string;
  eligibleCount: number;
  submittedCount: number;
  submissionRate: number | null;
  meanBand: number | null;
}

interface ClassDashboard {
  classId: string;
  assignments: AssignmentStats[];
}

const classPath = (classId: string) => `/classes/${encodeURIComponent(classId)}`;

export async function getClassDashboard(classId: string) {
  const data = await apiFetch<ClassDashboard>(`${classPath(classId)}/dashboard`);
  if (data?.classId !== classId || !Array.isArray(data.assignments)) {
    throw new Error("Không nhận được thống kê của lớp.");
  }
  return data;
}

export async function downloadClassScores(classId: string, signal: AbortSignal) {
  const csv = await apiFetchBlob(`${classPath(classId)}/scores.csv`, { signal, headers: { Accept: "text/csv" } });
  if (csv.type.split(";")[0] !== "text/csv") throw new Error("Máy chủ chưa trả về tệp CSV.");
  if (signal.aborted) return;

  const url = URL.createObjectURL(csv);
  const link = document.createElement("a");
  link.href = url;
  link.download = `class-${classId}-scores.csv`;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
  }
}
