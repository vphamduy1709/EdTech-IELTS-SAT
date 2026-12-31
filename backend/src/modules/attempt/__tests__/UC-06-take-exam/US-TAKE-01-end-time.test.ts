import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { at, baseTime, essayChange, MIN, setupAssignment, start, submit } from "../fixtures.js";

/**
 * TC-015 (docs/planning/testing-and-quality.md): Attempt kết thúc 10:40 theo giờ hệ thống; chỉnh giờ máy lùi
 * 30 phút và nộp lúc 10:41 → endsAt = min(bắt đầu + thời lượng, deadline); câu trả lời đổi sau 10:40 bị từ chối.
 * Giờ máy client không bao giờ được gửi: clientTs = iat của anchor do server ký + elapsedMs (NFR-TIME-01).
 */
describe("[UC-06][US-TAKE-01][FR-TAKE-01] thời điểm kết thúc do server quyết định", () => {
  it("[TC-015][AC2-US-TAKE-01][AC2-US-TAKE-08] ends at 10:40 by server time: 10:39 change kept, changes from 10:40 rejected, 10:41 is past grace, device clock ignored", async () => {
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

  it("[TC-015] deadline earlier than start + duration caps endsAt and the cutoff", async () => {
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
