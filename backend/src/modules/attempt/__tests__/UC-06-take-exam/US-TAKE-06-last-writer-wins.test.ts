import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { at, baseTime, essayChange, MIN, setupAssignment, start } from "../fixtures.js";
import { sync, DEVICE_1, DEVICE_2 } from "../sync-helpers.js";

describe("[UC-06][US-TAKE-06][FR-TAKE-07][NFR-REL-03] hai thiết bị cùng làm một bài", () => {
  it("[TC-182][AC3-US-TAKE-06] two devices: an older packet arriving later is SUPERSEDED and the newest row survives", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const first = (await start(s)).body.data;
    s.time.set(at(t0, 10));
    const second = (await start(s)).body.data; // máy thứ hai resume cùng Attempt, anchor mới (iat = 10:00 + 10')
    expect(second.attemptId).toBe(first.attemptId);
    const essay = s.questionIds.essay;

    s.time.set(at(t0, 12));
    // Máy 2 sửa lúc 10:11 (anchor 10:10 + 1').
    const newer = await sync(s, first.attemptId, [essayChange(second.anchorToken, essay, MIN, "device two at 10:11", 1, DEVICE_2)]);
    expect(newer.body.data.outcomes[0].status).toBe("APPLIED");

    s.time.set(at(t0, 13));
    // Máy 1 mất mạng, gói sửa lúc 10:08 (anchor 10:00 + 8') đến sau: không ghi đè.
    const older = await sync(s, first.attemptId, [essayChange(first.anchorToken, essay, 8 * MIN, "device one at 10:08", 99, DEVICE_1)]);
    expect(older.status).toBe(200);
    expect(older.body.data.outcomes[0]).toMatchObject({
      status: "SUPERSEDED", code: null, canonical: { value: "device two at 10:11", clientTs: at(t0, 11).toISOString(), clientSeq: 1 },
    });
    const rows = await prisma.attemptAnswer.findMany({ where: { attemptId: first.attemptId } });
    expect(rows).toHaveLength(1);
    expect(rows[0].response).toEqual({ text: "device two at 10:11", word_count: 4 });
  });
});
