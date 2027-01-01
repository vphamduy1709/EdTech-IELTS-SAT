import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import type { AuthUser } from "../../../auth/auth.types.js";
import { loadStudentAssignmentAccess } from "../../../assignment/assignment.attempt-port.js";
import { at, baseTime, ORIGIN, setupAssignment, start, type Setup } from "../fixtures.js";

/**
 * BR-CLS-06 / FR-CLS-04: không xóa được học sinh còn Attempt chưa đóng, kể cả khi Teacher bấm xóa đúng lúc
 * học sinh bấm Bắt đầu. Bắt đầu làm bài giữ FOR SHARE dòng ghi danh (lockStudentClass), xóa giữ FOR UPDATE,
 * nên hai thao tác chạy tuần tự theo cả hai thứ tự.
 */

const BLOCK_MS = 400;

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => { resolve = r; });
  return { promise, resolve };
}

function settledFlag<T>(promise: Promise<T>) {
  const state = { settled: false };
  void promise.finally(() => { state.settled = true; });
  return state;
}

const removeStudent = (s: Setup) => request(s.app).delete(`/api/v1/classes/${s.classId}/students/${s.student.id}`)
  .set("Origin", ORIGIN).set("Cookie", s.teacherCookie);

describe("[UC-02][US-CLS-04][FR-CLS-04][BR-CLS-06] xóa học sinh cùng lúc với bắt đầu làm bài", () => {
  it("[TC-106][AC2-US-CLS-04] start holds the enrollment first: removal waits, then sees the new attempt and returns 409", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const student: AuthUser = {
      id: s.student.id, orgId: s.student.orgId, role: "student", sessionId: "race", sessionExpiresAt: at(t0, 24 * 60),
    };
    const locked = deferred();
    const release = deferred();

    // Giả lập API-28 dừng giữa lúc kiểm quyền và lúc INSERT Attempt.
    const starting = prisma.$transaction(async (tx) => {
      const access = await loadStudentAssignmentAccess(student, s.assignmentId, tx);
      expect(access).not.toBeNull();
      locked.resolve();
      await release.promise;
      await tx.attempt.create({
        data: {
          orgId: student.orgId, assignmentId: s.assignmentId, studentId: student.id,
          startedAt: t0, endsAt: at(t0, 40), status: "in_progress", resultStatus: "pending",
        },
      });
    }, { timeout: 10_000 });

    await locked.promise;
    const removal = removeStudent(s).then((res) => res);
    const removalState = settledFlag(removal);
    await new Promise((r) => setTimeout(r, BLOCK_MS));
    expect(removalState.settled).toBe(false); // đang chờ khóa dòng ghi danh

    release.resolve();
    await starting;
    const res = await removal;
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("ACTIVE_ATTEMPT_EXISTS");
    const enrollment = await prisma.enrollment.findFirstOrThrow({ where: { studentId: s.student.id } });
    expect(enrollment.removedAt).toBeNull();
  });

  it("[TECH] removal holds the enrollment first: start waits, then finds no enrollment and creates no attempt (404)", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const locked = deferred();
    const release = deferred();

    // Giả lập API-13 đã khóa và đánh dấu xóa nhưng chưa commit.
    const removing = prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT id FROM enrollments WHERE class_id = ${s.classId}::uuid AND student_id = ${s.student.id}::uuid FOR UPDATE`;
      await tx.$executeRaw`
        UPDATE enrollments SET removed_at = now() WHERE class_id = ${s.classId}::uuid AND student_id = ${s.student.id}::uuid`;
      locked.resolve();
      await release.promise;
    }, { timeout: 10_000 });

    await locked.promise;
    const starting = start(s).then((res) => res);
    const startState = settledFlag(starting);
    await new Promise((r) => setTimeout(r, BLOCK_MS));
    expect(startState.settled).toBe(false); // đang chờ khóa dòng ghi danh

    release.resolve();
    await removing;
    const res = await starting;
    expect(res.status).toBe(404);
    expect(await prisma.attempt.count()).toBe(0);
  });

  it("[TC-103][AC1-US-CLS-04] removal without an open attempt still succeeds and uses the DB clock", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const before = new Date(Date.now() - 5_000);
    const res = await removeStudent(s);
    expect(res.status).toBe(204);
    const enrollment = await prisma.enrollment.findFirstOrThrow({ where: { studentId: s.student.id } });
    expect(enrollment.removedAt?.getTime()).toBeGreaterThan(before.getTime());
    expect(enrollment.removedBy).toBe(s.teacher.id);
    expect((await removeStudent(s)).status).toBe(204); // lặp lại vẫn 204
  });
});
