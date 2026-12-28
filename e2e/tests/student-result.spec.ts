import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { assignReading, mutate, signIn } from "../fixtures/reading-assignment";

test.setTimeout(90_000);

test("[FR-GRD-01][FR-GRD-06] submitted Reading shows a real result and keeps review locked before the server deadline", async ({ browser, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const teacher = await signIn(browser, origin, "TEACHER");
  const student = await signIn(browser, origin, "STUDENT");
  try {
    const assignment = await assignReading(teacher.context, student.context, origin);
    const opened = await mutate<{ attemptId: string }>(
      student.context, origin, `/assignments/${assignment.id}/attempts`, { operationKey: randomUUID() }, 201,
    );
    expect(JSON.stringify(opened)).not.toMatch(/"(?:correctAnswers|isCorrect|answerKey|key)"\s*:/);
    await mutate(student.context, origin, `/attempts/${opened.attemptId}/submit`, {
      operationKey: randomUUID(), changes: [], submissionType: "MANUAL",
    }, 200);
    const url = `/student/attempts/${opened.attemptId}/result`;
    await student.page.goto(url);
    await expect(student.page.getByRole("heading", { name: "Kết quả bài làm" })).toBeVisible();
    await expect(student.page.getByRole("region", { name: "Điểm Reading" })).toContainText("0 / 13");
    await expect(student.page.getByRole("region", { name: "Xem đáp án Reading" })).toContainText("Đáp án hiện sau deadline");
    await expect(student.page.getByRole("table")).toHaveCount(0);
    const review = await student.context.request.get(`/api/v1/attempts/${opened.attemptId}/reading-review`);
    expect(review.status()).toBe(409);
    expect((await review.json()).error.code).toBe("REVIEW_NOT_AVAILABLE");
  } finally {
    await teacher.context.close();
    await student.context.close();
  }
});
