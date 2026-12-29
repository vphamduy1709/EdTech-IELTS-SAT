import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { assignReading, mutate, signIn } from "../fixtures/reading-assignment";

test.setTimeout(90_000);

test("[FR-GRD-01][FR-GRD-06][NFR-SEC-02][TC-026][AC-008-04][AC-008-05] Reading chỉ mở đáp án sau deadline và 30 giây ân hạn", async ({ browser, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const teacher = await signIn(browser, origin, "TEACHER");
  const student = await signIn(browser, origin, "STUDENT");
  try {
    const assignment = await assignReading(teacher.context, student.context, origin, 20_000);
    const opened = await mutate<{ attemptId: string; anchorToken: string }>(
      student.context, origin, `/assignments/${assignment.id}/attempts`, { operationKey: randomUUID() }, 201,
    );
    expect(JSON.stringify(opened)).not.toMatch(/"(?:acceptedAnswers|correctAnswers?|isCorrect|answerKey|key)"\s*:/);
    await mutate(student.context, origin, `/attempts/${opened.attemptId}/submit`, {
      operationKey: randomUUID(), submissionType: "MANUAL",
      changes: [{ clientId: randomUUID(), clientSeq: 1, anchorToken: opened.anchorToken, elapsedMs: 0,
        questionId: assignment.questionIds[0], value: "bridge", markedForReview: false }],
    }, 200);
    const url = `/student/attempts/${opened.attemptId}/result`;
    await student.page.goto(url);
    await expect(student.page.getByRole("heading", { level: 1, name: "Reading E2E" })).toBeVisible();
    await expect(student.page.getByText(/Lớp Reading E2E/)).toBeVisible();
    await expect(student.page.getByRole("region", { name: "Điểm Reading" })).toContainText("1 / 13");
    await expect(student.page.getByRole("region", { name: "Điểm Reading" })).toContainText("8%");
    await expect(student.page.getByRole("region", { name: "Xem đáp án Reading" })).toContainText("Đáp án hiện sau deadline");
    await expect(student.page.getByRole("table")).toHaveCount(0);
    const review = await student.context.request.get(`/api/v1/attempts/${opened.attemptId}/reading-review`);
    expect(review.status()).toBe(409);
    expect((await review.json()).error.code).toBe("REVIEW_NOT_AVAILABLE");
    await expect.poll(async () => {
      const response = await student.context.request.get(`/api/v1/attempts/${opened.attemptId}/reading-review`);
      return response.status();
    }, { timeout: 55_000, intervals: [1_000] }).toBe(200);
    await student.page.getByRole("button", { name: "Kiểm tra lại đáp án" }).click();
    const answers = student.page.getByRole("table");
    await expect(answers.getByRole("row")).toHaveCount(14);
    const first = answers.getByRole("row", { name: /^Câu 1\b/ });
    await expect(first.getByRole("cell")).toHaveText(["bridge", "bridge", "Đúng"]);
    await student.page.getByRole("button", { name: /^Sai\s+12$/ }).click();
    await expect(answers.getByRole("row")).toHaveCount(13);
  } finally {
    await teacher.context.close();
    await student.context.close();
  }
});
