import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { createClassSchema } from "../../classroom.schema.js";
import {
  ORIGIN,
  MEET,
  app,
  teacherCookie,
  studentCookie,
  teacherId,
  post,
  createClassAs,
  createSessionAs,
  joinAs,
  appWithPorts,
  hoursFromNow,
  setupClassroomTest,
} from "../helpers.js";

setupClassroomTest();

describe("[UC-02][US-CLS-01][FR-CLS-01] tạo, sửa và lưu trữ lớp", () => {
  it("[TC-096][AC5-US-CLS-01] requires name, description and a 0–9 step 0.5 targetBand, rejecting unknown fields", () => {
    const ok = { name: "A", description: "", targetBand: 6.5 };
    expect(createClassSchema.safeParse(ok).success).toBe(true);
    expect(createClassSchema.safeParse({ ...ok, targetBand: 9.5 }).success).toBe(false);
    expect(createClassSchema.safeParse({ ...ok, targetBand: 6.3 }).success).toBe(false);
    expect(createClassSchema.safeParse({ name: "A", targetBand: 7 }).success).toBe(false);
    expect(createClassSchema.safeParse({ name: "A", description: "", targetBand: null }).success).toBe(false);
    expect(createClassSchema.safeParse({ ...ok, foo: 1 }).success).toBe(false);
  });

  it("[TC-005][AC1-US-CLS-01] creates a class returning TeacherClass with a 6-character join code", async () => {
    const res = await post("/api/v1/classes", teacherCookie)
      .set("Idempotency-Key", randomUUID())
      .send({ name: "IELTS 7.0", description: "", targetBand: 7 });

    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      id: expect.any(String),
      teacherId,
      name: "IELTS 7.0",
      description: "",
      targetBand: 7,
      archivedAt: null,
      joinCode: expect.stringMatching(/^[A-Z2-9]{6}$/),
    });
  });

  it("[TECH] requires the Idempotency-Key header on API-04", async () => {
    const res = await post("/api/v1/classes", teacherCookie).send({ name: "A", description: "", targetBand: 7 });
    expect(res.status).toBe(422);
    expect(res.body.error.details[0].path).toBe("/headers/Idempotency-Key");
    expect(await prisma.class.count()).toBe(0);
  });

  it("[TECH] replays the same response for a repeated key and rejects a different payload with 409", async () => {
    const key = randomUUID();
    const body = { name: "IELTS 7.0", description: "", targetBand: 7 };
    const first = await post("/api/v1/classes", teacherCookie).set("Idempotency-Key", key).send(body);
    const again = await post("/api/v1/classes", teacherCookie).set("Idempotency-Key", key).send(body);
    expect(again.status).toBe(201);
    expect(again.body).toEqual(first.body);
    expect(await prisma.class.count()).toBe(1);

    const other = await post("/api/v1/classes", teacherCookie).set("Idempotency-Key", key).send({ ...body, name: "Khác" });
    expect(other.status).toBe(409);
    expect(other.body.error.code).toBe("IDEMPOTENCY_CONFLICT");
    expect(await prisma.class.count()).toBe(1);
  });

  it("[TC-090][AC1-US-CLS-01] updates class fields", async () => {
    const cls = await createClassAs("Lớp cũ");
    const res = await request(app)
      .patch(`/api/v1/classes/${cls.id}`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie)
      .send({ name: "Lớp mới" });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe("Lớp mới");
  });

  it("[TC-094][AC4-US-CLS-01] blocks edits on an archived class", async () => {
    const cls = await createClassAs("Lớp cũ");
    await post(`/api/v1/classes/${cls.id}/archive`, teacherCookie).expect(204);
    const blocked = await request(app)
      .patch(`/api/v1/classes/${cls.id}`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie)
      .send({ name: "Sau lưu trữ" });
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe("CLASS_ARCHIVED");
  });

  it("[TC-091][AC2-US-CLS-01] archives with 204, hides the class from students, invalidates the code and stays readable", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await joinAs(studentCookie, cls.joinCode);

    const archived = await post(`/api/v1/classes/${cls.id}/archive`, teacherCookie);
    expect(archived.status).toBe(204);
    expect(archived.text).toBe("");
    const repeat = await post(`/api/v1/classes/${cls.id}/archive`, teacherCookie);
    expect(repeat.status).toBe(204);

    const list = await request(app).get("/api/v1/classes").set("Cookie", studentCookie);
    expect(list.body.data).toHaveLength(0);

    const preview = await post("/api/v1/classes/join-preview", studentCookie).send({ code: cls.joinCode });
    expect(preview.status).toBe(404);
    expect(preview.body.error.code).toBe("INVALID_JOIN_CODE");

    const teacherView = await request(app).get(`/api/v1/classes/${cls.id}`).set("Cookie", teacherCookie);
    expect(teacherView.body.data.archivedAt).not.toBeNull();
  });

  it("[TC-092][AC3-US-CLS-01] returns 409 CLASS_BUSY when archive is blocked by open work", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const res = await request(appWithPorts({ hasOpenWork: async () => true, hasOpenAttempt: async () => false }))
      .post(`/api/v1/classes/${cls.id}/archive`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CLASS_BUSY");
  });

  it("[TC-095][AC4-US-CLS-01] blocks creating a session in an archived class", async () => {
    const cls = await createClassAs("Lớp cũ");
    await post(`/api/v1/classes/${cls.id}/archive`, teacherCookie).expect(204);
    const res = await createSessionAs(cls.id, { startsAt: hoursFromNow(4), endsAt: hoursFromNow(5), meetingUrl: MEET });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CLASS_ARCHIVED");
    expect(await prisma.classSession.count()).toBe(0);
  });
});
