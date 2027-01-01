import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../../../app.js";
import { prisma } from "../../../../shared/db/prisma.js";
import { createUser, loginCookie, TEST_PASSWORD } from "../../../../test/db.js";
import { ORIGIN, LOGIN, sessionCookie, setupAuthTest } from "../helpers.js";

const LOGOUT = "/api/v1/auth/logout";

setupAuthTest();

describe("[UC-01][US-AUTH-02][FR-AUTH-02] đăng nhập, đăng xuất và hết hạn phiên", () => {
  it("[TC-074][AC1-US-AUTH-02] logs in with correct credentials and returns the role from membership", async () => {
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

  it("[TC-075][AC2-US-AUTH-02] returns the same generic 401 INVALID_CREDENTIALS for wrong password and unknown email", async () => {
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

  it("[TC-002][AC1-US-AUTH-02] revokes the session on logout so the old cookie no longer works", async () => {
    await createUser({ email: "teacher@demo.com", role: "teacher" });
    const app = createApp();
    const cookie = await loginCookie(app, "teacher@demo.com");

    const out = await request(app).post(LOGOUT).set("Origin", ORIGIN).set("Cookie", cookie);
    expect(out.status).toBe(204);

    const again = await request(app).post(LOGOUT).set("Origin", ORIGIN).set("Cookie", cookie);
    expect(again.status).toBe(401);
  });

  it("[TECH] sends Cache-Control: no-store on API responses", async () => {
    const app = createApp();
    const res = await request(app)
      .post(LOGIN)
      .set("Origin", ORIGIN)
      .send({ email: "x@x.com", password: "whatever" });
    expect(res.headers["cache-control"]).toBe("no-store");
  });

  it("[TC-003][AC3-US-AUTH-02] returns 401 when no session cookie is sent", async () => {
    const app = createApp();
    const res = await request(app).post(LOGOUT).set("Origin", ORIGIN);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("[TC-003][AC3-US-AUTH-02] returns 401 for an expired session", async () => {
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

  it("[TC-003][AC3-US-AUTH-02] returns 401 for a revoked session", async () => {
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
});
