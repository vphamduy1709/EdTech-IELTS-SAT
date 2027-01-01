import request from "supertest";
import { describe, expect, it } from "vitest";
import { app, setupClassroomTest } from "../helpers.js";

setupClassroomTest();

describe("[UC-01][US-AUTH-02][FR-AUTH-02] API lớp học cần phiên đăng nhập", () => {
  it("[TC-003][AC3-US-AUTH-02] returns 401 without a session cookie", async () => {
    const res = await request(app).get("/api/v1/classes");
    expect(res.status).toBe(401);
  });
});
