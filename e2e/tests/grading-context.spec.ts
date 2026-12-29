import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { mutate, signIn } from "../fixtures/reading-assignment";

// Kịch bản của TC-056 (Sprint 3 mới). Gắn thẻ TC khi tài liệu Sprint 3 có trên main.
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-/i;

test("[FR-GRD-02] giáo viên thấy đề bài và số từ tối thiểu cạnh bài làm", async ({ browser, baseURL }) => {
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

test("[FR-GRD-06] học sinh xem lại câu trắc nghiệm bằng nhãn và nội dung lựa chọn", async ({ browser, baseURL }) => {
  test.setTimeout(100_000); // Chờ thật qua deadline + 30 giây ân hạn.
  const origin = new URL(baseURL!).origin;
  const teacher = await signIn(browser, origin, "TEACHER");
  const student = await signIn(browser, origin, "STUDENT");
  try {
    const cls = await mutate<{ id: string; joinCode: string }>(teacher.context, origin, "/classes",
      { name: "Lớp Reading", description: "", targetBand: 6 }, 201);
    await mutate(student.context, origin, "/classes/join", { code: cls.joinCode }, 200);
    const { examId } = await mutate<{ examId: string }>(teacher.context, origin, "/exams", { title: "Reading", skill: "READING" }, 201);
    const questions = Array.from({ length: 13 }, (_, i) => {
      const options = ["1890", "1900", "1910"].map(text => ({ id: randomUUID(), text }));
      return { id: randomUUID(), type: "MULTIPLE_CHOICE", content: `Question ${i + 1}: When did it open?`,
        options, correctOptionId: options[0].id };
    });
    await mutate(teacher.context, origin, `/exams/${examId}/draft`, { passages: [{
      id: randomUUID(), title: "Passage", content: "The bridge opened in 1890.",
      groups: [{ id: randomUUID(), instructions: "Choose one.", questions }],
    }] }, 200, "PUT");
    await mutate(teacher.context, origin, `/exams/${examId}/publish`, undefined, 200);
    const deadline = Date.now() + 10_000;
    const assignment = await mutate<{ id: string }>(teacher.context, origin, "/assignments", {
      classId: cls.id, examId, opensAt: new Date(Date.now() - 60_000).toISOString(),
      deadline: new Date(deadline).toISOString(), durationMinutes: 15,
    }, 201);
    const { attemptId, anchorToken } = await mutate<{ attemptId: string; anchorToken: string }>(student.context, origin,
      `/assignments/${assignment.id}/attempts`, { operationKey: randomUUID() }, 201);
    await mutate(student.context, origin, `/attempts/${attemptId}/submit`, {
      operationKey: randomUUID(), submissionType: "MANUAL",
      changes: [{ clientId: randomUUID(), clientSeq: 1, anchorToken, elapsedMs: 0,
        questionId: questions[0].id, value: questions[0].options[1].id, markedForReview: false }],
    }, 200);

    await student.page.goto(`/student/attempts/${attemptId}/result`);
    const review = student.page.getByRole("region", { name: "Xem đáp án Reading" });
    await expect(review).toContainText("Đáp án hiện sau deadline");
    await expect(review).not.toContainText("A. 1890");
    await expect(async () => {
      await review.getByRole("button", { name: "Kiểm tra lại đáp án" }).click();
      await expect(review.getByRole("table")).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 60_000, intervals: [3_000] });
    expect(Date.now()).toBeGreaterThan(deadline + 29_000);
    const first = review.getByRole("row").nth(1);
    await expect(first.getByRole("cell", { name: "B. 1900" })).toBeVisible();
    await expect(first.getByRole("cell", { name: "A. 1890" })).toBeVisible();
    await expect(review.getByRole("row").nth(2)).toContainText("Bỏ trống");
    await expect(review).not.toContainText(UUID);
  } finally {
    await teacher.context.close();
    await student.context.close();
  }
});
