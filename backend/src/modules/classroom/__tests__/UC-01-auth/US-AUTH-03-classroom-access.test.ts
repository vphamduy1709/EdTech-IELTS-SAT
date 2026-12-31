import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createUser, loginCookie } from "../../../../test/db.js";
import { ORIGIN, app, teacherCookie, studentCookie, post, createClassAs, setupClassroomTest } from "../helpers.js";

setupClassroomTest();

describe("[UC-01][US-AUTH-03][FR-AUTH-03] quyền truy cập lớp học", () => {
  it("[TC-003][AC1-US-AUTH-03] returns 403 when a student calls teacher-only endpoints", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const create = await post("/api/v1/classes", studentCookie)
      .set("Idempotency-Key", randomUUID())
      .send({ name: "Lớp lậu", description: "", targetBand: 6 });
    expect(create.status).toBe(403);

    const patch = await request(app)
      .patch(`/api/v1/classes/${cls.id}`)
      .set("Origin", ORIGIN)
      .set("Cookie", studentCookie)
      .send({ name: "X" });
    expect(patch.status).toBe(403);

    const roster = await request(app).get(`/api/v1/classes/${cls.id}/students`).set("Cookie", studentCookie);
    expect(roster.status).toBe(403);
  });

  it("[TC-003][AC1-US-AUTH-03] returns 404 with no class data when a student reads a class they have not joined", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const res = await request(app).get(`/api/v1/classes/${cls.id}`).set("Cookie", studentCookie);

    expect(res.status).toBe(404);
    expect(JSON.stringify(res.body)).not.toContain("IELTS 7.0");
  });

  it("[TC-003][AC2-US-AUTH-03] returns 404 when another teacher tries to edit, archive or regenerate the code", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await createUser({ email: "other@demo.com", role: "teacher" });
    const otherCookie = await loginCookie(app, "other@demo.com");

    const patch = await request(app)
      .patch(`/api/v1/classes/${cls.id}`)
      .set("Origin", ORIGIN)
      .set("Cookie", otherCookie)
      .send({ name: "Hack" });
    expect(patch.status).toBe(404);

    expect((await post(`/api/v1/classes/${cls.id}/archive`, otherCookie)).status).toBe(404);
    const regen = await post(`/api/v1/classes/${cls.id}/join-code`, otherCookie).set("Idempotency-Key", randomUUID());
    expect(regen.status).toBe(404);
  });

  it("[TC-003] returns 404 for a malformed class id instead of a database error", async () => {
    const res = await request(app).get("/api/v1/classes/not-a-uuid").set("Cookie", teacherCookie);
    expect(res.status).toBe(404);
  });

  it("[TC-003] sends Cache-Control: no-store on classroom responses", async () => {
    const res = await request(app).get("/api/v1/classes").set("Cookie", teacherCookie);
    expect(res.headers["cache-control"]).toBe("no-store");
  });
});
