import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../shared/db/prisma.js";
import { dbClock } from "../attempt.clock.js";
import { prismaAttemptPort } from "../attempt.port-adapter.js";
import { at, baseTime, setupAssignment, start, submit } from "./fixtures.js";

describe("[FR-ASG-02] Attempt data seen by AssignmentManagement through the real port", () => {
  it("student assignment, teacher submissions and class guards reflect attempts", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const session = (await start(s)).body.data;
    const detail = async () => (await request(s.app).get(`/api/v1/assignments/${s.assignmentId}`).set("Cookie", s.cookie)).body.data;
    const submissions = async () => (await request(s.app).get(`/api/v1/assignments/${s.assignmentId}/submissions`)
      .set("Cookie", s.teacherCookie)).body.data;
    expect(await prismaAttemptPort.hasOpenAttempt(s.classId)).toBe(true);
    expect(await prismaAttemptPort.hasOpenAttempt(s.classId, s.outsider.id)).toBe(false);
    expect((await submissions())[0]).toMatchObject({ studentId: s.student.id, status: "NOT_SUBMITTED" });

    s.time.set(at(t0, 10));
    await submit(s, session.attemptId);
    expect(await prismaAttemptPort.hasOpenAttempt(s.classId)).toBe(false);
    expect((await detail()).status).toBe("SUBMITTED");
    expect((await submissions())[0]).toMatchObject({
      attemptId: session.attemptId, status: "SUBMITTED", submittedAt: at(t0, 10).toISOString(), band: null, gradeStatus: null,
    });

    await prisma.grade.create({
      data: { attemptId: session.attemptId, questionId: s.questionIds.essay, graderId: s.teacher.id, overallBand: 6.5 },
    });
    expect((await submissions())[0]).toMatchObject({ band: 6.5, gradeStatus: "DRAFT" });
    // Student không thấy điểm nháp.
    expect(JSON.stringify(await detail())).not.toContain("6.5");
  });

  it("the default clock reads PostgreSQL time", async () => {
    const now = await dbClock.now(prisma);
    expect(Math.abs(now.getTime() - Date.now())).toBeLessThan(60_000);
  });
});
