import cookieParser from "cookie-parser";
import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../../app.js";
import { authenticate } from "../../../middleware/authenticate.js";
import { requireRole } from "../../../middleware/requireRole.js";
import { prisma } from "../../../shared/db/prisma.js";
import { errorHandler } from "../../../shared/http/error-handler.js";
import { createUser, loginCookie, resetDb, TEST_PASSWORD } from "../../../test/db.js";

const ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";
const REGISTER = "/api/v1/auth/register";
const LOGIN = "/api/v1/auth/login";
const LOGOUT = "/api/v1/auth/logout";

const validRegister = {
  fullName: "Nguyễn Văn A",
  email: "lan@example.com",
  password: "Password123!",
  role: "TEACHER",
};

function sessionCookie(setCookie: unknown): string | undefined {
  const list = setCookie as string[] | undefined;
  return list?.find((c) => c.startsWith("session="));
}

beforeEach(async () => {
  await resetDb();
});

describe("[FR-AUTH-01][TC-001] registration", () => {
  it("[AC-001-01] creates a teacher, sets an HttpOnly session cookie and returns AuthResult", async () => {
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

  it("stores the role in org_members as the ERD value", async () => {
    const app = createApp();
    await request(app).post(REGISTER).set("Origin", ORIGIN).send({ ...validRegister, role: "STUDENT" });
    const member = await prisma.orgMember.findFirstOrThrow();
    expect(member.role).toBe("student");
  });

  it("[AC-001-02] rejects a duplicate email regardless of case with 409 EMAIL_IN_USE at /email", async () => {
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

  it("[AC-001-02] rejects a password shorter than 8 characters with 422 VALIDATION_ERROR at /password", async () => {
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

  it("rejects unknown fields and lowercase roles with 422", async () => {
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

  it("returns 400 MALFORMED_REQUEST for invalid JSON", async () => {
    const app = createApp();
    const res = await request(app)
      .post(REGISTER)
      .set("Origin", ORIGIN)
      .set("Content-Type", "application/json")
      .send("{not json");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("MALFORMED_REQUEST");
  });
});

describe("[NFR-SEC-01][TC-004] password storage and session lifetime", () => {
  it("stores an argon2id hash, never the plain password", async () => {
    const app = createApp();
    await request(app).post(REGISTER).set("Origin", ORIGIN).send(validRegister);

    const user = await prisma.user.findUniqueOrThrow({ where: { email: "lan@example.com" } });
    expect(user.passwordHash).not.toContain(TEST_PASSWORD);
    expect(user.passwordHash.startsWith("$argon2id$")).toBe(true);
  });

  it("[AC-001-01] creates a session that expires 24 hours after creation and stores only a token hash", async () => {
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

describe("[FR-AUTH-02] login and logout", () => {
  it("[AC-001-03] logs in with correct credentials and returns the role from membership", async () => {
    await createUser({ email: "student@demo.com", role: "student" });
    const app = createApp();

    const res = await request(app)
      .post(LOGIN)
      .set("Origin", ORIGIN)
      .send({ email: "STUDENT@demo.com", password: TEST_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe("STUDENT");
    expect(res.body.data.user.timezone).toBe("Asia/Ho_Chi_Minh");
    expect(sessionCookie(res.headers["set-cookie"])).toBeDefined();
  });

  it("[AC-001-04] returns the same generic 401 INVALID_CREDENTIALS for wrong password and unknown email", async () => {
    await createUser({ email: "student@demo.com", role: "student" });
    const app = createApp();

    const wrongPassword = await request(app)
      .post(LOGIN)
      .set("Origin", ORIGIN)
      .send({ email: "student@demo.com", password: "WrongPassword1" });
    const unknownEmail = await request(app)
      .post(LOGIN)
      .set("Origin", ORIGIN)
      .send({ email: "nobody@demo.com", password: "WrongPassword1" });

    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.error.code).toBe("INVALID_CREDENTIALS");
    expect(wrongPassword.body).toEqual(unknownEmail.body);
    expect(sessionCookie(wrongPassword.headers["set-cookie"])).toBeUndefined();
  });

  it("[AC-001-05] revokes the session on logout so the old cookie no longer works", async () => {
    await createUser({ email: "teacher@demo.com", role: "teacher" });
    const app = createApp();
    const cookie = await loginCookie(app, "teacher@demo.com");

    const out = await request(app).post(LOGOUT).set("Origin", ORIGIN).set("Cookie", cookie);
    expect(out.status).toBe(204);

    const again = await request(app).post(LOGOUT).set("Origin", ORIGIN).set("Cookie", cookie);
    expect(again.status).toBe(401);
  });

  it("sends Cache-Control: no-store on API responses", async () => {
    const app = createApp();
    const res = await request(app)
      .post(LOGIN)
      .set("Origin", ORIGIN)
      .send({ email: "x@x.com", password: "whatever" });
    expect(res.headers["cache-control"]).toBe("no-store");
  });
});

describe("[FR-AUTH-03][TC-003] server-side authentication and role checks", () => {
  it("[AC-001-06] returns 401 when no session cookie is sent", async () => {
    const app = createApp();
    const res = await request(app).post(LOGOUT).set("Origin", ORIGIN);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("[AC-001-06] returns 401 for an expired session", async () => {
    const teacher = await createUser({ email: "teacher@demo.com", role: "teacher" });
    const app = createApp();
    const cookie = await loginCookie(app, "teacher@demo.com");
    await prisma.authSession.updateMany({
      where: { userId: teacher.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    const res = await request(app).post(LOGOUT).set("Origin", ORIGIN).set("Cookie", cookie);
    expect(res.status).toBe(401);
  });

  it("[AC-001-06] returns 401 for a revoked session", async () => {
    const teacher = await createUser({ email: "teacher@demo.com", role: "teacher" });
    const app = createApp();
    const cookie = await loginCookie(app, "teacher@demo.com");
    await prisma.authSession.updateMany({
      where: { userId: teacher.id },
      data: { revokedAt: new Date() },
    });

    const res = await request(app).post(LOGOUT).set("Origin", ORIGIN).set("Cookie", cookie);
    expect(res.status).toBe(401);
  });

  it("[AC-001-07] returns 403 when a student calls a teacher-only route", async () => {
    await createUser({ email: "student@demo.com", role: "student" });
    const app = express();
    app.use(cookieParser());
    app.get("/teacher-only", authenticate, requireRole("teacher"), (_req, res) => {
      res.json({ ok: true });
    });
    app.use(errorHandler);

    const cookie = await loginCookie(createApp(), "student@demo.com");
    const res = await request(app).get("/teacher-only").set("Cookie", cookie);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("returns 403 CSRF_REJECTED for a mutation from a foreign or missing Origin", async () => {
    const app = createApp();
    const foreign = await request(app)
      .post(LOGIN)
      .set("Origin", "https://evil.example")
      .send({ email: "x@x.com", password: "whatever" });
    expect(foreign.status).toBe(403);
    expect(foreign.body.error.code).toBe("CSRF_REJECTED");

    const missing = await request(app).post(LOGIN).send({ email: "x@x.com", password: "whatever" });
    expect(missing.status).toBe(403);
    expect(missing.body.error.code).toBe("CSRF_REJECTED");
  });
});
