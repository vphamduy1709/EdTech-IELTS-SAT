import { describe, expect, it, vi } from "vitest";
import * as audit from "../../../../shared/audit.js";
import { prisma } from "../../../../shared/db/prisma.js";
import { status } from "../../../attempt/__tests__/fixtures.js";
import { gradingFixture, scores } from "../writing-helpers.js";

describe("[UC-07][US-GRD-04][FR-GRD-05] lưu nháp và công bố điểm Writing", () => {
  it("[TC-029][AC1-US-GRD-04] replaces even complete drafts without exposing scores to the student", async () => {
    const { s, attemptId, work, draft } = await gradingFixture();
    expect((await draft().send({ scores }).expect(200)).body.data).toMatchObject({
      overallBand: 6.5, status: "DRAFT", publishedAt: null, graderId: s.teacher.id,
    });
    expect((await status(s, attemptId)).body.data.result).toEqual({ attemptId, skill: "WRITING", status: "SUBMITTED" });
    expect(await prisma.attempt.findUniqueOrThrow({ where: { id: attemptId } })).toMatchObject({ band: null, resultStatus: "pending" });
    const partial = { criterion: "TR", comment: "unfinished" };
    await draft().send({ scores: [partial] }).expect(200);
    expect((await work()).body.data).toMatchObject({ gradeStatus: "DRAFT", criteria: [{ ...partial, score: null }], overallBand: null });
    await draft().send({ scores: [] }).expect(200);
    expect(await prisma.gradeItem.count()).toBe(0);
  });

  it("[TECH] rejects wrong skill and open attempts", async () => {
    expect((await (await gradingFixture("reading", false)).work().expect(422)).body.error.code).toBe("WRONG_EXAM_SKILL");
    expect((await (await gradingFixture("writing", false)).work().expect(409)).body.error.code).toBe("ATTEMPT_NOT_SUBMITTED");
  });

  it("[TC-212][AC2-US-GRD-04] checks Origin, key and four distinct valid scores", async () => {
    const { publish, draft } = await gradingFixture();
    await draft().unset("Origin").send({ scores }).expect(403);
    await publish().set("Origin", "null").send({ scores }).expect(403);
    await publish().unset("Idempotency-Key").send({ scores }).expect(422);
    for (const invalid of [scores.slice(1), [...scores.slice(1), scores[1]],
      ...[null, 6.25, 10].map(score => [{ ...scores[0], score }, ...scores.slice(1)])]) {
      expect((await publish().send({ scores: invalid }).expect(422)).body.error.code).toBe("INVALID_RUBRIC");
    }
    expect(await prisma.grade.count()).toBe(0);
  });

  it("[TC-211][AC1-US-GRD-04] publishes once under concurrent retries", async () => {
    const { publish, draft, attemptId, work } = await gradingFixture();
    await draft().send({ scores: [] }).expect(200);
    const [a, b] = await Promise.all([publish().send({ scores }).expect(200), publish().send({ scores }).expect(200)]);
    expect(a.body).toEqual(b.body);
    const grade = a.body.data;
    expect(grade).toMatchObject({ status: "PUBLISHED", overallBand: 6.5, criteria: scores, publishedAt: expect.any(String) });
    expect((await work()).body.data).toMatchObject({ gradeStatus: "PUBLISHED", criteria: scores });
    const attempt = await prisma.attempt.findUniqueOrThrow({ where: { id: attemptId } });
    expect([attempt.resultStatus, Number(attempt.band)]).toEqual(["graded", 6.5]);
    expect(await prisma.auditLog.count({ where: { entityId: grade.id } })).toBe(1);
  });

  it("[TC-213][AC3-US-GRD-04] rejects every change after publication and keeps the published rubric", async () => {
    const { publish, draft, work } = await gradingFixture();
    await publish().send({ scores }).expect(200);
    const changed = scores.map(item => ({ ...item, score: 9 }));
    expect((await publish().send({ scores: changed }).expect(409)).body.error.code).toBe("IDEMPOTENCY_CONFLICT");
    await publish().set("Idempotency-Key", "different").send({ scores }).expect(409);
    expect((await draft().send({ scores: [] }).expect(409)).body.error.code).toBe("GRADE_ALREADY_PUBLISHED");
    expect((await work()).body.data).toMatchObject({ gradeStatus: "PUBLISHED", overallBand: 6.5, criteria: scores });
  });

  it("[TECH] rolls back rubric, band and key if audit fails", async () => {
    const { publish, draft, work } = await gradingFixture();
    await draft().send({ scores: scores.slice(1) }).expect(200);
    const before = (await work()).body;
    const spy = vi.spyOn(audit, "writeAudit").mockRejectedValueOnce(new Error("audit unavailable"));
    try {
      await publish().send({ scores }).expect(500);
    } finally {
      spy.mockRestore();
    }
    expect((await work()).body).toEqual(before);
    expect(await prisma.attempt.findFirst()).toMatchObject({ resultStatus: "pending", band: null });
    await publish().send({ scores }).expect(200);
  });
});
