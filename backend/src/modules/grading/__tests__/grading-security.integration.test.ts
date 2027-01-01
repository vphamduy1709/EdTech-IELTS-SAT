import { studentPrefix } from "../../../test/argon-profile.js";
import { hashSessionToken } from "../../auth/session.js";
import { inspect } from "node:util";
import request from "supertest";
import { expect, it, vi } from "vitest";
import { prisma } from "../../../shared/db/prisma.js";
import { TEST_PASSWORD } from "../../../test/db.js";
import { at, baseTime, ORIGIN, setupAssignment, start, submit } from "../../attempt/__tests__/fixtures.js";

it("[TC-004][AC1-US-AUTH-01][NFR-SEC-01] protects login and grading logs and rejects expired sessions", async () => {
  const spies = (["log", "info", "warn", "error", "debug"] as const)
    .map(method => vi.spyOn(console, method).mockImplementation(() => undefined));
  try {
    const t0 = baseTime();
    const s = await setupAssignment({ t0, skill: "writing" });
    expect(s.student.passwordHash.startsWith(studentPrefix)).toBe(true);
    expect(s.student.passwordHash.includes(TEST_PASSWORD)).toBe(false);
    expect(s.student.passwordHash.split("$")[4] === s.outsider.passwordHash.split("$")[4]).toBe(false);
    expect(s.teacher.passwordHash.startsWith("$argon2id$v=19$m=65536,t=3,p=4$")).toBe(true);
    const token = s.cookie.slice("session=".length);
    const session = await prisma.authSession.findFirstOrThrow({
      where: { userId: s.student.id, tokenHash: hashSessionToken(token) },
    });
    expect(Math.abs(session.expiresAt.getTime() - session.createdAt.getTime() - 86_400_000)).toBeLessThan(5000);
    const invalid = await request(s.app).post("/api/v1/auth/login").set("Origin", ORIGIN)
      .send({ email: s.student.email, password: TEST_PASSWORD + "-wrong" });
    expect(invalid.status).toBe(401);
    expect(Boolean(invalid.headers["set-cookie"])).toBe(false);
    await prisma.authSession.updateMany({ data: { expiresAt: at(t0, 40, 30) } });
    const opened = await start(s);
    expect(opened.status).toBe(201);
    const { attemptId, anchorToken } = opened.body.data;
    const submitted = await submit(s, attemptId);
    expect(submitted.status).toBe(200);
    const result = () => request(s.app).get(`/api/v1/attempts/${attemptId}/result`).set("Cookie", s.cookie);
    const valid = await result();
    expect(valid.status).toBe(200);
    await prisma.authSession.updateMany({ data: { expiresAt: at(t0, -1) } });
    const expired = await result();
    expect(expired.status).toBe(401);
    const logs = inspect(spies.map(spy => spy.mock.calls), { depth: null, maxArrayLength: null, maxStringLength: null });
    const bodies = JSON.stringify([invalid.body, submitted.body, valid.body, expired.body]);
    for (const secret of [TEST_PASSWORD, s.student.passwordHash, s.cookie.slice("session=".length), anchorToken]) {
      expect(logs.includes(secret) || bodies.includes(secret)).toBe(false);
    }
  } finally {
    vi.restoreAllMocks();
  }
});
