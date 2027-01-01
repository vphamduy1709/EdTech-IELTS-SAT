import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { mutate, signIn } from "../fixtures/reading-assignment";

test.describe("[UC-07][US-GRD-09][FR-GRD-12] đề bài cạnh bài làm khi chấm", () => {
  test("[TC-056][AC1-US-GRD-09] giáo viên thấy đề bài và số từ tối thiểu cạnh bài làm", async ({ browser, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    const teacher = await signIn(browser, origin, "TEACHER");
    const student = await signIn(browser, origin, "STUDENT");
    try {
      const cls = await mutate<{ id: string; joinCode: string }>(teacher.context, origin, "/classes",
        { name: "Lớp Writing", description: "", targetBand: 6 }, 201);
      await mutate(student.context, origin, "/classes/join", { code: cls.joinCode }, 200);
      const { examId } = await mutate<{ examId: string }>(teacher.context, origin, "/exams", { title: "Writing", skill: "WRITING" }, 201);
      await mutate(teacher.context, origin, `/exams/${examId}/draft`, { prompt: "Discuss both views.", minWords: 260 }, 200, "PUT");
      await mutate(teacher.context, origin, `/exams/${examId}/publish`, undefined, 200);
      const assignment = await mutate<{ id: string }>(teacher.context, origin, "/assignments", {
        classId: cls.id, examId, opensAt: new Date(Date.now() - 60_000).toISOString(),
        deadline: new Date(Date.now() + 3_600_000).toISOString(), durationMinutes: 40,
      }, 201);
      const { attemptId } = await mutate<{ attemptId: string }>(student.context, origin,
        `/assignments/${assignment.id}/attempts`, { operationKey: randomUUID() }, 201);
      await mutate(student.context, origin, `/attempts/${attemptId}/submit`,
        { operationKey: randomUUID(), changes: [], submissionType: "MANUAL" }, 200);

      await teacher.page.goto(`/teacher/assignments/${assignment.id}/submissions`);
      await teacher.page.getByRole("link", { name: "Chấm bài" }).click();
      const left = teacher.page.getByRole("region", { name: "Bài làm" });
      await expect(left).toContainText("Discuss both views.");
      await expect(left).toContainText("Tối thiểu 260 từ");
      await expect(left).toContainText("Học sinh nộp bài trống.");
    } finally {
      await teacher.context.close();
      await student.context.close();
    }
  });
});
