import { apiFetch } from "../../lib/api-client.ts";
import type { StudentAssignment } from "../assignment/assignment.api.ts";
import type { SessionView } from "../classroom/classroom.api.ts";

interface StudentHome {
  dueAssignments: StudentAssignment[];
  upcomingSessions: SessionView[];
}

export async function getStudentHome(): Promise<StudentHome> {
  const data = await apiFetch<StudentHome>("/dashboard/student-home");
  if (!Array.isArray(data?.dueAssignments) || !Array.isArray(data?.upcomingSessions)) {
    throw new Error("Phản hồi trang chủ không hợp lệ.");
  }
  return data;
}
