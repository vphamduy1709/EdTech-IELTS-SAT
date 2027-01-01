import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { assignReading, mutate, signIn } from "../fixtures/reading-assignment";

test.setTimeout(90_000);

test.describe("[UC-08][US-GRD-02][FR-GRD-01][FR-GRD-06][NFR-SEC-02] xem kết quả Reading", () => {
  test("[TC-026][TC-208][AC1-US-GRD-02][AC2-US-GRD-02] Reading chặn đáp án khi in_progress và mở đáp án ngay sau khi nộp trước deadline (CR-11)", async ({ browser, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    const teacher = await signIn(browser, origin, "TEACHER");
    const student = await signIn(browser, origin, "STUDENT");
    try {
      const assignment = await assignReading(teacher.context, student.context, origin, 3_600_000);
      const opened = await mutate<{ attemptId: string; anchorToken: string }>(
        student.context, origin, `/assignments/${assignment.id}/attempts`, { operationKey: randomUUID() }, 201,
      );
      // [AC2-US-GRD-02]: Không lộ đáp án khi đang làm bài (in_progress) và chặn gọi API-36 sớm.
      expect(JSON.stringify(opened)).not.toMatch(/"(?:acceptedAnswers|correctAnswers?|isCorrect|answerKey|key)"\s*:/);
      const earlyReview = await student.context.request.get(`/api/v1/attempts/${opened.attemptId}/reading-review`);
      expect(earlyReview.status()).toBe(409);
      expect((await earlyReview.json()).error.code).toBe("ATTEMPT_NOT_SUBMITTED");

      await mutate(student.context, origin, `/attempts/${opened.attemptId}/submit`, {
        operationKey: randomUUID(), submissionType: "MANUAL",
        changes: [{ clientId: randomUUID(), clientSeq: 1, anchorToken: opened.anchorToken, elapsedMs: 0,
          questionId: assignment.questionIds[0], value: "bridge", markedForReview: false }],
      }, 200);

      // [AC1-US-GRD-02]: Nộp xong (vẫn trước deadline 1 giờ) -> thấy điểm và bảng đáp án từng câu ngay.
      const url = `/student/attempts/${opened.attemptId}/result`;
      await student.page.goto(url);
      await expect(student.page.getByRole("heading", { level: 1, name: "Reading E2E" })).toBeVisible();
      await expect(student.page.getByText(/Lớp Reading E2E/)).toBeVisible();
      await expect(student.page.getByRole("region", { name: "Điểm Reading" })).toContainText("1 / 13");
      await expect(student.page.getByRole("region", { name: "Điểm Reading" })).toContainText("8%");
      const answers = student.page.getByRole("table");
      await expect(answers).toBeVisible();
      await expect(answers.getByRole("row")).toHaveCount(14);
      const first = answers.getByRole("row", { name: /^Câu 1\b/ });
      await expect(first.getByRole("cell")).toHaveText(["bridge", "bridge", "Đúng"]);
      await student.page.getByRole("button", { name: /^Sai\s+12$/ }).click();
      await expect(answers.getByRole("row")).toHaveCount(13);

      // [AC2-US-GRD-02]: Giáo viên / người không phải chủ bài vẫn bị từ chối ở API-36.
      const teacherReview = await teacher.context.request.get(`/api/v1/attempts/${opened.attemptId}/reading-review`);
      expect(teacherReview.status()).toBe(403);
    } finally {
      await teacher.context.close();
      await student.context.close();
    }
  });
});
