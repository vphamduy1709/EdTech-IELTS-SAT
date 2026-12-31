import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import * as audit from "../../../../shared/audit.js";
import { prisma } from "../../../../shared/db/prisma.js";
import { createUser, loginCookie } from "../../../../test/db.js";
import { baseTime, essayChange, ORIGIN, setupAssignment, start, status, submit } from "../../../attempt/__tests__/fixtures.js";

const scores = ["TR", "CC", "LR", "GRA"].map((criterion, i) => ({
  criterion, score: i < 2 ? 6.5 : 6, comment: "private feedback",
}));

async function fixture(skill: "reading" | "writing" = "writing", submitted = true) {
  const s = await setupAssignment({ skill, t0: baseTime() });
  const { attemptId, anchorToken } = (await start(s)).body.data;
  if (submitted) {
    const changes = s.questionIds.essay ? [essayChange(anchorToken, s.questionIds.essay, 0, "One two three")] : [];
    expect((await submit(s, attemptId, { changes })).status).toBe(200);
  }
  const path = "/api/v1/attempts/" + attemptId;
  const api = (cookie = s.teacherCookie) => ({
    work: () => request(s.app).get(path + "/writing-work").set("Cookie", cookie),
    draft: () => request(s.app).put(path + "/writing-grade/draft").set("Cookie", cookie).set("Origin", ORIGIN),
    publish: () => request(s.app).post(path + "/writing-grade/publish").set("Cookie", cookie)
      .set("Origin", ORIGIN).set("Idempotency-Key", "publish"),
  });
  return { s, attemptId, api, ...api() };
}

describe("[UC-07][US-GRD-04][FR-GRD-05] lưu nháp và công bố điểm Writing", () => {
  it("[TC-029][AC1-US-GRD-04][AC2-US-GRD-03] reads the frozen essay and replaces even complete drafts without exposing scores", async () => {
    const { s, attemptId, work, draft } = await fixture();
    expect((await work().expect(200)).body.data).toEqual({
      attemptId, prompt: "Discuss both views.", minWords: 250, essay: "One two three", wordCount: 3, gradeStatus: null, overallBand: null, criteria: [],
    });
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

  it("[TC-029] requires owner even on replay and denies students", async () => {
    const { s, api, publish } = await fixture();
    const other = await createUser({ role: "teacher", email: "another@demo.com" });
    const foreign = await loginCookie(s.app, other.email);
    for (const [cookie, code] of [[foreign, 404], [s.cookie, 403]] as const) {
      await api(cookie).work().expect(code);
      await api(cookie).draft().send({ scores }).expect(code);
      await api(cookie).publish().send({ scores }).expect(code);
    }
    await publish().send({ scores }).expect(200);
    await prisma.class.update({ where: { id: s.classId }, data: { ownerId: other.id } });
    await publish().send({ scores }).expect(404);
  });

  it("[TC-029] rejects wrong skill and open attempts", async () => {
    expect((await (await fixture("reading", false)).work().expect(422)).body.error.code).toBe("WRONG_EXAM_SKILL");
    expect((await (await fixture("writing", false)).work().expect(409)).body.error.code).toBe("ATTEMPT_NOT_SUBMITTED");
  });

  it("[TC-029][AC2-US-GRD-04] checks Origin, key and four distinct valid scores", async () => {
    const { publish, draft } = await fixture();
    await draft().unset("Origin").send({ scores }).expect(403);
    await publish().set("Origin", "null").send({ scores }).expect(403);
    await publish().unset("Idempotency-Key").send({ scores }).expect(422);
    for (const invalid of [scores.slice(1), [...scores.slice(1), scores[1]],
      ...[null, 6.25, 10].map(score => [{ ...scores[0], score }, ...scores.slice(1)])]) {
      expect((await publish().send({ scores: invalid }).expect(422)).body.error.code).toBe("INVALID_RUBRIC");
    }
    expect(await prisma.grade.count()).toBe(0);
  });

  it("[TC-029][AC1-US-GRD-04] publishes once under concurrent retries and freezes the rubric", async () => {
    const { publish, draft, attemptId, work } = await fixture();
    await draft().send({ scores: [] }).expect(200);
    const [a, b] = await Promise.all([publish().send({ scores }).expect(200), publish().send({ scores }).expect(200)]);
    expect(a.body).toEqual(b.body);
    const grade = a.body.data;
    expect(grade).toMatchObject({ status: "PUBLISHED", overallBand: 6.5, criteria: scores, publishedAt: expect.any(String) });
    expect((await work()).body.data).toMatchObject({ gradeStatus: "PUBLISHED", criteria: scores });
    const attempt = await prisma.attempt.findUniqueOrThrow({ where: { id: attemptId } });
    expect([attempt.resultStatus, Number(attempt.band)]).toEqual(["graded", 6.5]);
    expect(await prisma.auditLog.count({ where: { entityId: grade.id } })).toBe(1);
    const changed = scores.map(item => ({ ...item, score: 9 }));
    expect((await publish().send({ scores: changed }).expect(409)).body.error.code).toBe("IDEMPOTENCY_CONFLICT");
    await publish().set("Idempotency-Key", "different").send({ scores }).expect(409);
    expect((await draft().send({ scores: [] }).expect(409)).body.error.code).toBe("GRADE_ALREADY_PUBLISHED");
  });

  it("[TC-029] rolls back rubric, band and key if audit fails", async () => {
    const { publish, draft, work } = await fixture();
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
