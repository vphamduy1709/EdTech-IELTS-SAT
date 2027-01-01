import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { at, baseTime, setupAssignment, start } from "../fixtures.js";

describe("[UC-05][US-ASG-02][FR-ASG-02] chỉ bắt đầu trong khoảng [mở, deadline]", () => {
  it("[TC-149][AC1-US-ASG-02] rejects starting before opensAt with 409 ASSIGNMENT_NOT_OPEN", async () => {
    const t0 = baseTime();
    const early = await start(await setupAssignment({ t0, opensAt: at(t0, 1) }));
    expect(early.status).toBe(409);
    expect(early.body.error.code).toBe("ASSIGNMENT_NOT_OPEN");
    expect(await prisma.attempt.count()).toBe(0);
  });

  it("[TC-150][AC1-US-ASG-02] rejects starting one minute after the deadline with 409 ASSIGNMENT_NOT_OPEN", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ t0, opensAt: at(t0, 1) });
    s.time.set(at(t0, 121));
    const late = await start(s);
    expect(late.status).toBe(409);
    expect(late.body.error.code).toBe("ASSIGNMENT_NOT_OPEN");
    expect(await prisma.attempt.count()).toBe(0);
  });

  it("[TC-150][AC1-US-ASG-02] first start exactly at the deadline gets 0 seconds and no anchor", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ t0, dueAt: t0, opensAt: at(t0, -10) });
    const res = await start(s);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ startedAt: t0.toISOString(), endsAt: t0.toISOString(), anchorToken: null });
  });
});
