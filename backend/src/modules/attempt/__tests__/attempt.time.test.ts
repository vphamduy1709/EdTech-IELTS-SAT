import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../shared/db/prisma.js";
import { dbClock } from "../attempt.clock.js";
import { prismaAttemptPort } from "../attempt.port-adapter.js";
import { withDefaults } from "../attempt.ports.js";
import { closeExpiredAttempts } from "../autoclose.job.js";
import { at, baseTime, essayChange, MIN, OPTION_A, readingChange, setupAssignment, start, status, submit } from "./fixtures.js";

/**
 * TC-015 (docs/planning/testing-and-quality.md): Attempt kết thúc 10:40 theo giờ hệ thống; chỉnh giờ máy lùi
 * 30 phút và nộp lúc 10:41 → endsAt = min(bắt đầu + thời lượng, deadline); câu trả lời đổi sau 10:40 bị từ chối.
 * Giờ máy client không bao giờ được gửi: clientTs = iat của anchor do server ký + elapsedMs (NFR-TIME-01).
 */
describe("[FR-TAKE-01][TC-015] Server-authoritative end time and cutoff", () => {
  it("[AC-006-07][AC-006-14] ends at 10:40 by server time: 10:39 change kept, changes from 10:40 rejected, 10:41 is past grace, device clock ignored", async () => {
    const t0 = baseTime(); // "10:00"
    const s = await setupAssignment({ skill: "writing", t0, durationMinutes: 40 });
    const session = (await start(s)).body.data;
    expect(session.endsAt).toBe(at(t0, 40).toISOString());
    const anchor = session.anchorToken;
    const essay = s.questionIds.essay;

    // Máy lùi 30 phút không đổi gì: client chỉ gửi anchor đã ký + thời gian trôi đơn điệu.
    // Anchor bị sửa để lùi iat 30 phút thì sai chữ ký.
    const [v, payload, sig] = anchor.split(".");
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
    const forged = `${v}.${Buffer.from(JSON.stringify({ ...claims, iat: claims.iat - 30 * MIN })).toString("base64url")}.${sig}`;

    // "10:41" đã quá closeAt 10:40:30 nên không nhận thêm gì (API contract §7.2: 409 GRACE_EXPIRED).
    s.time.set(at(t0, 41));
    const late = await submit(s, session.attemptId, { changes: [essayChange(anchor, essay, 39 * MIN, "before")] });
    expect(late.status).toBe(409);
    expect(late.body.error.code).toBe("GRACE_EXPIRED");

    s.time.set(at(t0, 40, 20)); // trong ân hạn: change tạo trước 10:40 vẫn được nhận
    const res = await submit(s, session.attemptId, {
      submissionType: "AUTO",
      changes: [
        essayChange(anchor, essay, 39 * MIN, "written at 10:39", 1),
        essayChange(anchor, essay, 40 * MIN, "written exactly at 10:40", 2),
        essayChange(anchor, essay, 40 * MIN + 10_000, "written at 10:40:10", 3),
        essayChange(forged, essay, 39 * MIN + 30_000, "forged clock", 4),
      ],
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      attemptId: session.attemptId,
      submittedAt: at(t0, 40, 20).toISOString(),
      submissionType: "AUTO",
      submitSource: "CLIENT_TIMEOUT",
      result: { attemptId: session.attemptId, skill: "WRITING", status: "SUBMITTED" },
    });
    const canonical = {
      questionId: essay, value: "written at 10:39", markedForReview: false,
      clientTs: at(t0, 39).toISOString(), clientSeq: 1, serverUpdatedAt: at(t0, 40, 20).toISOString(),
    };
    expect(res.body.data.outcomes).toEqual([
      { clientId: expect.any(String), clientSeq: 1, questionId: essay, status: "APPLIED", code: null, canonical },
      { clientId: expect.any(String), clientSeq: 2, questionId: essay, status: "REJECTED", code: "CHANGE_AFTER_CUTOFF", canonical },
      { clientId: expect.any(String), clientSeq: 3, questionId: essay, status: "REJECTED", code: "CHANGE_AFTER_CUTOFF", canonical },
      { clientId: expect.any(String), clientSeq: 4, questionId: essay, status: "REJECTED", code: "INVALID_ANCHOR", canonical },
    ]);
    const saved = await prisma.attemptAnswer.findMany();
    expect(saved).toHaveLength(1);
    expect(saved[0].response).toEqual({ text: "written at 10:39", word_count: 3 });
    const attempt = await prisma.attempt.findUniqueOrThrow({ where: { id: session.attemptId } });
    expect(attempt).toMatchObject({ status: "submitted", submitSource: "client_timeout", resultStatus: "pending" });
    expect(attempt.endsAt).toEqual(at(t0, 40));
  });

  it("deadline earlier than start + duration caps endsAt and the cutoff", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0, dueAt: at(t0, 20), durationMinutes: 40 });
    const session = (await start(s)).body.data;
    expect(session.endsAt).toBe(at(t0, 20).toISOString());
    s.time.set(at(t0, 20, 5));
    const res = await submit(s, session.attemptId, {
      changes: [essayChange(session.anchorToken, s.questionIds.essay, 20 * MIN + 1_000, "too late")],
    });
    expect(res.body.data.outcomes[0]).toMatchObject({ status: "REJECTED", code: "CHANGE_AFTER_CUTOFF", canonical: null });
    expect(res.body.data.submitSource).toBe("CLIENT_TIMEOUT");
  });
});

describe("[FR-TAKE-08][FR-TAKE-06] API-30 submit", () => {
  it("[AC-006-06][AC-006-13][AC-006-15][AC-006-16] manual submit before endsAt stores the answer once and replays the same result for the same key", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const session = (await start(s)).body.data;
    s.time.set(at(t0, 30));
    const body = {
      operationKey: "submit-1",
      changes: [essayChange(session.anchorToken, s.questionIds.essay, 29 * MIN, "My essay text")],
    };
    const first = await submit(s, session.attemptId, body);
    expect(first.status).toBe(200);
    expect(first.body.data).toMatchObject({ submissionType: "MANUAL", submitSource: "MANUAL", submittedAt: at(t0, 30).toISOString() });

    s.time.set(at(t0, 31));
    const replay = await submit(s, session.attemptId, body);
    expect(replay.status).toBe(200);
    expect(replay.body).toEqual(first.body);
    const conflict = await submit(s, session.attemptId, { ...body, changes: [] });
    expect(conflict.body.error.code).toBe("IDEMPOTENCY_CONFLICT");
    const other = await submit(s, session.attemptId, { operationKey: "submit-2" });
    expect(other.status).toBe(409);
    expect(other.body.error.code).toBe("ATTEMPT_CLOSED");

    const view = (await status(s, session.attemptId)).body.data;
    expect(view).toMatchObject({
      status: "SUBMITTED", resultStatus: "PENDING", canEdit: false, anchorToken: null, answers: [],
      submittedAt: at(t0, 30).toISOString(), submissionType: "MANUAL", submitSource: "MANUAL",
      result: { skill: "WRITING", status: "SUBMITTED" },
    });
  });

  it("[AC-006-14] rejects AUTO before endsAt with 422 and keeps the attempt open", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ t0 });
    const session = (await start(s)).body.data;
    const res = await submit(s, session.attemptId, { submissionType: "AUTO" });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect((await prisma.attempt.findUniqueOrThrow({ where: { id: session.attemptId } })).status).toBe("in_progress");
  });

  it("[AC-006-13] applies LWW per question and rejects invalid answers individually", async () => {
    const t0 = baseTime();
    const graded = { rawCorrect: 1, totalQuestions: 3, band: 5.5 };
    const s = await setupAssignment({
      skill: "reading", t0,
      deps: { readingGrader: { gradeSubmittedReading: async (_input, db) => {
        // Port giả của H2: kiểm được gọi trong cùng transaction sau khi Attempt đã chuyển submitted.
        const row = await db.attempt.findFirstOrThrow();
        expect(row.status).toBe("submitted");
        await db.attempt.update({ where: { id: row.id }, data: { rawScore: 1, maxScore: 3, band: 5.5, resultStatus: "graded" } });
        return graded;
      } } },
    });
    const session = (await start(s)).body.data;
    const a = session.anchorToken;
    const { mcq, tfng, gap } = s.questionIds;
    s.time.set(at(t0, 10));
    const other = randomUUID();
    const res = await submit(s, session.attemptId, {
      changes: [
        readingChange(a, mcq, 5 * MIN, s.questionIds.mcq), // option không thuộc câu → INVALID_ANSWER
        readingChange(a, tfng, 6 * MIN, "TRUE", 1),
        readingChange(a, tfng, 4 * MIN, "FALSE", 2), // cũ hơn → SUPERSEDED
        readingChange(a, tfng, 6 * MIN, "TRUE", 3), // cùng clientTs, cùng nội dung → DUPLICATE
        readingChange(a, tfng, 6 * MIN, "NOT_GIVEN", 4), // cùng clientTs, khác nội dung → TIMESTAMP_CONFLICT
        readingChange(a, tfng, 7 * MIN, "YES", 5), // YES không thuộc biến thể TFNG
        readingChange(a, gap, 7 * MIN, "zebra crossing", 1, true, other),
        readingChange(a, gap, 8 * MIN, "zebra", 1, false, other), // trùng (clientId, clientSeq), khác payload
        readingChange(a, randomUUID(), 7 * MIN, "x", 9), // câu không thuộc đề
        readingChange(a, mcq, 11 * MIN, null, 10), // vượt giờ nhận
      ],
    });
    expect(res.status).toBe(200);
    const pick = (o: { status: string; code: string | null }) => [o.status, o.code];
    expect(res.body.data.outcomes.map(pick)).toEqual([
      ["REJECTED", "INVALID_ANSWER"],
      ["APPLIED", null],
      ["SUPERSEDED", null],
      ["DUPLICATE", null],
      ["SUPERSEDED", "TIMESTAMP_CONFLICT"],
      ["REJECTED", "INVALID_ANSWER"],
      ["APPLIED", null],
      ["REJECTED", "SEQUENCE_CONFLICT"],
      ["REJECTED", "INVALID_ANSWER"],
      ["REJECTED", "FUTURE_TIMESTAMP"],
    ]);
    expect(res.body.data.outcomes[8].canonical).toBeNull();
    expect(res.body.data.outcomes[2].canonical).toMatchObject({ value: "TRUE", clientTs: at(t0, 6).toISOString() });
    expect(res.body.data.outcomes[6].canonical).toMatchObject({ value: "zebra crossing", markedForReview: true });
    expect(res.body.data.result).toEqual({ attemptId: session.attemptId, skill: "READING", status: "GRADED", ...graded });
    expect(JSON.stringify(res.body)).not.toContain("isCorrect");
    const rows = await prisma.attemptAnswer.findMany({ orderBy: { clientTs: "asc" } });
    expect(rows.map((r) => r.response)).toEqual([{ choice: "TRUE" }, { text: "zebra crossing" }]);

    const view = (await status(s, session.attemptId)).body.data;
    expect(view).toMatchObject({ resultStatus: "GRADED", result: { status: "GRADED", rawCorrect: 1, totalQuestions: 3, band: 5.5 } });
  });

  it("reading submit returns 503 and saves nothing when it cannot be graded", async () => {
    const t0 = baseTime();
    for (const deps of [{ readingGrader: null }, {}]) {
      // null: không có grader; {}: grader H2 mặc định nhưng đề chưa khóa và chưa gắn bảng band.
      const s = await setupAssignment({ skill: "reading", t0, deps });
      const session = (await start(s)).body.data;
      const res = await submit(s, session.attemptId, {
        changes: [readingChange(session.anchorToken, s.questionIds.tfng, 0, "TRUE")],
      });
      expect(res.status).toBe(503);
      expect(res.body.error.code).toBe("SERVICE_UNAVAILABLE");
      expect(await prisma.attemptAnswer.count()).toBe(0);
      expect((await prisma.attempt.findUniqueOrThrow({ where: { id: session.attemptId } })).status).toBe("in_progress");
    }
  });

  it("[T024][AC-006-13] the default app grades Reading with the H2 scorer on submit and on auto-close", async () => {
    const t0 = baseTime();
    const prepare = async () => {
      const s = await setupAssignment({ skill: "reading", t0 });
      // Bảng band giả cho 3 câu (chỉ dùng trong test): n câu đúng → band n * 1.5.
      const scale = await prisma.bandScale.create({
        data: {
          orgId: s.student.orgId, code: randomUUID(), skill: "reading", totalQuestions: 3,
          mapping: [0, 1, 2, 3].map((n) => ({ min: n, max: n, band: n * 1.5 })),
        },
      });
      await prisma.exam.update({ where: { id: s.examId }, data: { bandScaleId: scale.id, lockedAt: t0 } });
      return { s, session: (await start(s)).body.data };
    };

    const { s, session } = await prepare();
    s.time.set(at(t0, 10));
    const res = await submit(s, session.attemptId, {
      changes: [
        readingChange(session.anchorToken, s.questionIds.mcq, MIN, OPTION_A, 1),
        readingChange(session.anchorToken, s.questionIds.tfng, MIN, "FALSE", 2),
        readingChange(session.anchorToken, s.questionIds.gap, MIN, "Zebracrossing", 3),
      ],
    });
    expect(res.status).toBe(200);
    expect(res.body.data.result).toEqual({
      attemptId: session.attemptId, skill: "READING", status: "GRADED", rawCorrect: 2, totalQuestions: 3, band: 3,
    });
    expect(JSON.stringify(res.body)).not.toMatch(/isCorrect|zebracrossing"|correct"/);
    const view = (await status(s, session.attemptId)).body.data;
    expect(view).toMatchObject({ resultStatus: "GRADED", result: { status: "GRADED", rawCorrect: 2, band: 3 } });

    const auto = await prepare();
    auto.s.time.set(at(t0, 41));
    expect(await closeExpiredAttempts(withDefaults({ clock: auto.s.time.clock }))).toBe(1);
    expect(await prisma.attempt.findUniqueOrThrow({ where: { id: auto.session.attemptId } }))
      .toMatchObject({ status: "submitted", submitSource: "server_close", resultStatus: "graded", rawScore: 0, maxScore: 3 });
  });

  it("an anchor issued for another attempt or user is rejected", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const session = (await start(s)).body.data;
    const [v, payload] = session.anchorToken.split(".");
    const res = await submit(s, session.attemptId, {
      changes: [
        essayChange(`${v}.${payload}.AAAA`, s.questionIds.essay, 0, "bad signature", 1),
        essayChange("not-a-token", s.questionIds.essay, 0, "garbage", 2),
      ],
    });
    expect(res.body.data.outcomes.map((o: { code: string }) => o.code)).toEqual(["INVALID_ANCHOR", "INVALID_ANCHOR"]);
  });
});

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
