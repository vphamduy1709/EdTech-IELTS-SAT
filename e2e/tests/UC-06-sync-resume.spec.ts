import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { assignReading, login, mutate, signIn } from "../fixtures/reading-assignment";

interface AttemptView {
  attemptId: string;
  startedAt: string;
  endsAt: string;
  closeAt: string;
  serverNow: string;
  anchorToken: string;
  resumed: boolean;
  answers: unknown[];
}

interface SyncAck {
  anchorToken: string;
  outcomes: unknown[];
}

test.describe("[UC-06][FR-TAKE-01][FR-TAKE-06][FR-TAKE-07] lưu và đọc lại bài qua API thật", () => {
  test("[TECH] UC-06 lưu và đọc lại Attempt Reading qua API thật", async ({ browser, baseURL }) => {
    test.setTimeout(60_000);
    const origin = new URL(baseURL!).origin;
    const teacher = await signIn(browser, origin, "TEACHER");
    const student = await signIn(browser, origin, "STUDENT");
    const secondDevice = await browser.newContext({ baseURL: origin });

    try {
      const assignment = await assignReading(teacher.context, student.context, origin);
      const startPath = `/assignments/${assignment.id}/attempts`;
      const original = await mutate<AttemptView>(student.context, origin, startPath, { operationKey: randomUUID() }, 201);
      expect(original.resumed).toBe(false);
      expect(Date.parse(original.endsAt)).toBe(Date.parse(assignment.deadline));
      expect(Date.parse(original.closeAt) - Date.parse(original.endsAt)).toBe(30_000);
      expect(original.answers).toEqual([]);

      const syncPath = `/attempts/${original.attemptId}/sync`;
      const clientId = randomUUID();
      const answers = assignment.questionIds.slice(0, 10).map((questionId, index) => ({
        questionId, value: index % 2 === 0 ? "bridge" : "road", markedForReview: index === 2,
      }));
      let anchorToken = original.anchorToken;
      for (const offset of [0, 5]) {
        const batch = answers.slice(offset, offset + 5);
        const ack = await mutate<SyncAck>(student.context, origin, syncPath, {
          operationKey: randomUUID(),
          changes: batch.map((answer, index) => ({
            ...answer, clientId, clientSeq: offset + index + 1, elapsedMs: 0, anchorToken,
          })),
        }, 200);
        expect(ack.outcomes).toMatchObject(batch.map(answer => ({
          questionId: answer.questionId, status: "APPLIED", canonical: answer,
        })));
        anchorToken = ack.anchorToken;
      }

      const page = await secondDevice.newPage();
      await login(page, student.email, student.password);
      await expect(page).toHaveURL(/\/student$/);
      const resumed = await mutate<AttemptView>(secondDevice, origin, startPath, { operationKey: randomUUID() }, 200);
      expect(resumed).toMatchObject({
        attemptId: original.attemptId, startedAt: original.startedAt, endsAt: original.endsAt,
        closeAt: original.closeAt, resumed: true,
      });
      expect(Date.parse(resumed.serverNow)).toBeGreaterThan(Date.parse(original.serverNow));
      expect(resumed.answers).toHaveLength(answers.length);
      expect(resumed.answers).toEqual(expect.arrayContaining(answers.map(answer => expect.objectContaining(answer))));

      const response = await secondDevice.request.get(`/api/v1/attempts/${original.attemptId}/status`);
      expect(response.status()).toBe(200);
      expect((await response.json()).data).toMatchObject({
        status: "IN_PROGRESS", canEdit: true, endsAt: original.endsAt,
        answers: resumed.answers,
      });
    } finally {
      await secondDevice.close();
      await student.context.close();
      await teacher.context.close();
    }
  });
});
