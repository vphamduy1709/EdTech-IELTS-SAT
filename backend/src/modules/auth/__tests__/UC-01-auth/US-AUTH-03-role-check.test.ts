import cookieParser from "cookie-parser";
import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../../../app.js";
import { authenticate } from "../../../../middleware/authenticate.js";
import { requireRole } from "../../../../middleware/requireRole.js";
import { errorHandler } from "../../../../shared/http/error-handler.js";
import { createUser, loginCookie } from "../../../../test/db.js";
import { LOGIN, setupAuthTest } from "../helpers.js";

setupAuthTest();

describe("[UC-01][US-AUTH-03][FR-AUTH-03] kiểm tra vai trò tại server", () => {
  it("[TC-003][AC1-US-AUTH-03] returns 403 when a student calls a teacher-only route", async () => {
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

  it("[TC-003] returns 403 CSRF_REJECTED for a mutation from a foreign or missing Origin", async () => {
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
