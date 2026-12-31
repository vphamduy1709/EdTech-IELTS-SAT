import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { baseTime, setupAssignment, start, submit } from "../fixtures.js";

describe("[UC-06][US-TAKE-08][FR-TAKE-09] tự nộp khi hết giờ (API-30 AUTO)", () => {
  it("[AC2-US-TAKE-08] rejects AUTO before endsAt with 422 and keeps the attempt open", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ t0 });
    const session = (await start(s)).body.data;
    const res = await submit(s, session.attemptId, { submissionType: "AUTO" });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect((await prisma.attempt.findUniqueOrThrow({ where: { id: session.attemptId } })).status).toBe("in_progress");
  });
});
