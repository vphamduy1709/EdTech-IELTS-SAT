import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../../../app.js";
import { prisma } from "../../../../shared/db/prisma.js";
import { TEST_PASSWORD } from "../../../../test/db.js";
import { ORIGIN, sessionCookie, setupAuthTest } from "../helpers.js";

const REGISTER = "/api/v1/auth/register";

const validRegister = {
  fullName: "Nguyễn Văn A",
  email: "lan@example.com",
  password: "Password123!",
  role: "TEACHER",
};

setupAuthTest();

describe("[UC-01][US-AUTH-01][FR-AUTH-01][NFR-SEC-01] đăng ký tài khoản", () => {
  it("[TC-001][AC1-US-AUTH-01] creates a teacher, sets an HttpOnly session cookie and returns AuthResult", async () => {
    const app = createApp();
    const res = await request(app).post(REGISTER).set("Origin", ORIGIN).send(validRegister);

    expect(res.status).toBe(201);
    const org = await prisma.organization.findFirstOrThrow();
    expect(res.body.data.user).toEqual({
      id: expect.any(String),
      fullName: "Nguyễn Văn A",
      email: "lan@example.com",
      role: "TEACHER",
      organizationId: org.id,
      timezone: "Asia/Ho_Chi_Minh",
    });
    expect(Date.parse(res.body.data.expiresAt)).not.toBeNaN();
    expect(Object.keys(res.body.data).sort()).toEqual(["expiresAt", "user"]);

    const cookie = sessionCookie(res.headers["set-cookie"]);
    expect(cookie).toBeDefined();
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Max-Age=86400/i);
  });

  it("[TECH] stores the role in org_members as the ERD value", async () => {
    const app = createApp();
    await request(app).post(REGISTER).set("Origin", ORIGIN).send({ ...validRegister, role: "STUDENT" });
    const member = await prisma.orgMember.findFirstOrThrow();
    expect(member.role).toBe("student");
  });

  it("[TC-071][AC2-US-AUTH-01] rejects a duplicate email regardless of case with 409 EMAIL_IN_USE at /email", async () => {
    const app = createApp();
    await request(app).post(REGISTER).set("Origin", ORIGIN).send(validRegister);

    const res = await request(app)
      .post(REGISTER)
      .set("Origin", ORIGIN)
      .send({ ...validRegister, email: "LAN@example.com" });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EMAIL_IN_USE");
    expect(res.body.error.details[0].path).toBe("/email");
    expect(await prisma.user.count()).toBe(1);
  });

  it("[TC-072][AC2-US-AUTH-01] rejects a password shorter than 8 characters with 422 VALIDATION_ERROR at /password", async () => {
    const app = createApp();
    const res = await request(app)
      .post(REGISTER)
      .set("Origin", ORIGIN)
      .send({ ...validRegister, password: "1234567" });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.details[0]).toMatchObject({ path: "/password", code: expect.any(String) });
    expect(await prisma.user.count()).toBe(0);
  });

  it("[TECH] rejects unknown fields and lowercase roles with 422", async () => {
    const app = createApp();
    const extra = await request(app)
      .post(REGISTER)
      .set("Origin", ORIGIN)
      .send({ ...validRegister, isAdmin: true });
    expect(extra.status).toBe(422);
    expect(extra.body.error.details.map((d: { path: string }) => d.path)).toContain("/isAdmin");

    const lower = await request(app).post(REGISTER).set("Origin", ORIGIN).send({ ...validRegister, role: "teacher" });
    expect(lower.status).toBe(422);
  });

  it("[TECH] returns 400 MALFORMED_REQUEST for invalid JSON", async () => {
    const app = createApp();
    const res = await request(app)
      .post(REGISTER)
      .set("Origin", ORIGIN)
      .set("Content-Type", "application/json")
      .send("{not json");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("MALFORMED_REQUEST");
  });

  it("[TC-004][AC1-US-AUTH-01] stores an argon2id hash, never the plain password", async () => {
    const app = createApp();
    await request(app).post(REGISTER).set("Origin", ORIGIN).send(validRegister);

    const user = await prisma.user.findUniqueOrThrow({ where: { email: "lan@example.com" } });
    expect(user.passwordHash).not.toContain(TEST_PASSWORD);
    expect(user.passwordHash.startsWith("$argon2id$")).toBe(true);
  });

  it("[TC-004][AC1-US-AUTH-01] creates a session that expires 24 hours after creation and stores only a token hash", async () => {
    const app = createApp();
    const res = await request(app).post(REGISTER).set("Origin", ORIGIN).send(validRegister);
    const cookieValue = sessionCookie(res.headers["set-cookie"])!.split(";")[0].slice("session=".length);

    const session = await prisma.authSession.findFirstOrThrow();
    const lifetimeMs = session.expiresAt.getTime() - session.createdAt.getTime();
    expect(Math.abs(lifetimeMs - 24 * 60 * 60 * 1000)).toBeLessThan(5_000);
    expect(session.tokenHash).toHaveLength(64);
    expect(session.tokenHash).not.toBe(cookieValue);
    expect(new Date(res.body.data.expiresAt).getTime()).toBe(session.expiresAt.getTime());
  });
});
