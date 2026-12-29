import { randomUUID } from "node:crypto";
import cookieParser from "cookie-parser";
import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../../app.js";
import { originCheck } from "../../../middleware/originCheck.js";
import { prisma } from "../../../shared/db/prisma.js";
import { errorHandler } from "../../../shared/http/error-handler.js";
import { createUser, loginCookie, resetDb } from "../../../test/db.js";
import { createClassroomRouter } from "../classroom.routes.js";
import { createClassSchema, createSessionSchema } from "../classroom.schema.js";
import { JOIN_CODE_ALPHABET, generateJoinCode, normalizeJoinCode } from "../joinCode.js";
import type { ClassroomPorts } from "../ports.js";

const ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";
const TEACHER = { email: "teacher@demo.com", role: "teacher" as const };
const STUDENT = { email: "student@demo.com", role: "student" as const };
const MEET = "https://meet.google.com/abc-defg-hij";

let app: ReturnType<typeof createApp>;
let teacherCookie: string;
let studentCookie: string;
let studentId: string;
let teacherId: string;

async function setup() {
  const t = await createUser({ ...TEACHER, fullName: "Cô Lan" });
  teacherId = t.id;
  const s = await createUser({ ...STUDENT, fullName: "Học sinh A" });
  studentId = s.id;
  app = createApp();
  teacherCookie = await loginCookie(app, TEACHER.email);
  studentCookie = await loginCookie(app, STUDENT.email);
}

function post(path: string, cookie: string) {
  return request(app).post(path).set("Origin", ORIGIN).set("Cookie", cookie);
}

async function createClassAs(name: string, cookie = teacherCookie) {
  const res = await post("/api/v1/classes", cookie)
    .set("Idempotency-Key", randomUUID())
    .send({ name, description: "Mô tả", targetBand: 7 });
  expect(res.status).toBe(201);
  return res.body.data as { id: string; joinCode: string; name: string };
}

function createSessionAs(classId: string, body: object, key: string = randomUUID()) {
  return post(`/api/v1/classes/${classId}/sessions`, teacherCookie).set("Idempotency-Key", key).send(body);
}

function joinAs(cookie: string, code: string) {
  return post("/api/v1/classes/join", cookie).send({ code });
}

function appWithPorts(ports: ClassroomPorts) {
  const blocked = express();
  blocked.use(express.json());
  blocked.use(cookieParser());
  blocked.use(originCheck);
  blocked.use("/api/v1/classes", createClassroomRouter(ports));
  blocked.use(errorHandler);
  return blocked;
}

function hoursFromNow(h: number) {
  return new Date(Date.now() + h * 3_600_000).toISOString();
}

beforeEach(async () => {
  await resetDb();
  await setup();
});

describe("[FR-CLS-02] join code generation", () => {
  it("[AC-002-01] generates 6-character codes only from the unambiguous alphabet", () => {
    for (let i = 0; i < 1000; i += 1) {
      const code = generateJoinCode();
      expect(code).toHaveLength(6);
      for (const ch of code) expect(JOIN_CODE_ALPHABET).toContain(ch);
      expect(code).not.toMatch(/[0OI1L]/);
    }
  });

  it("normalizes user input to trimmed uppercase", () => {
    expect(normalizeJoinCode(" k7q2pa ")).toBe("K7Q2PA");
  });
});

describe("[FR-CLS-01][FR-CLS-05] input validation follows ClassInput/SessionInput", () => {
  it("rejects endsAt not after startsAt, pointing at /endsAt", () => {
    const startsAt = hoursFromNow(1);
    const parsed = createSessionSchema.safeParse({ startsAt, endsAt: startsAt, meetingUrl: MEET });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0].path).toEqual(["endsAt"]);
  });

  it("rejects non-http meeting links and a title field on the wire", () => {
    for (const meetingUrl of ["abc", "javascript:alert(1)"]) {
      expect(createSessionSchema.safeParse({ startsAt: hoursFromNow(1), endsAt: hoursFromNow(2), meetingUrl }).success).toBe(false);
    }
    expect(
      createSessionSchema.safeParse({ title: "Buổi 1", startsAt: hoursFromNow(1), endsAt: hoursFromNow(2), meetingUrl: MEET }).success,
    ).toBe(false);
  });

  it("requires name, description and a 0–9 step 0.5 targetBand, rejecting unknown fields", () => {
    const ok = { name: "A", description: "", targetBand: 6.5 };
    expect(createClassSchema.safeParse(ok).success).toBe(true);
    expect(createClassSchema.safeParse({ ...ok, targetBand: 9.5 }).success).toBe(false);
    expect(createClassSchema.safeParse({ ...ok, targetBand: 6.3 }).success).toBe(false);
    expect(createClassSchema.safeParse({ name: "A", targetBand: 7 }).success).toBe(false);
    expect(createClassSchema.safeParse({ name: "A", description: "", targetBand: null }).success).toBe(false);
    expect(createClassSchema.safeParse({ ...ok, foo: 1 }).success).toBe(false);
  });
});

describe("[FR-CLS-01][FR-CLS-04][TC-005] teacher manages classes and roster", () => {
  it("[AC-002-01] creates a class returning TeacherClass with a 6-character join code", async () => {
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

  it("requires the Idempotency-Key header on API-04", async () => {
    const res = await post("/api/v1/classes", teacherCookie).send({ name: "A", description: "", targetBand: 7 });
    expect(res.status).toBe(422);
    expect(res.body.error.details[0].path).toBe("/headers/Idempotency-Key");
    expect(await prisma.class.count()).toBe(0);
  });

  it("replays the same response for a repeated key and rejects a different payload with 409", async () => {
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

  it("updates class fields and blocks edits on an archived class", async () => {
    const cls = await createClassAs("Lớp cũ");
    const res = await request(app)
      .patch(`/api/v1/classes/${cls.id}`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie)
      .send({ name: "Lớp mới" });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe("Lớp mới");

    await post(`/api/v1/classes/${cls.id}/archive`, teacherCookie).expect(204);
    const blocked = await request(app)
      .patch(`/api/v1/classes/${cls.id}`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie)
      .send({ name: "Sau lưu trữ" });
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe("CLASS_ARCHIVED");
  });

  it("[AC-002-03] archives with 204, hides the class from students, invalidates the code and stays readable", async () => {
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

  it("[AC-002-03] returns 409 CLASS_BUSY when archive is blocked by open work", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const res = await request(appWithPorts({ hasOpenWork: async () => true, hasOpenAttempt: async () => false }))
      .post(`/api/v1/classes/${cls.id}/archive`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CLASS_BUSY");
  });

  it("[AC-002-02] regenerates the code ({ joinCode }), keeps students and writes an audit log", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await joinAs(studentCookie, cls.joinCode);

    const regen = await post(`/api/v1/classes/${cls.id}/join-code`, teacherCookie).set("Idempotency-Key", randomUUID());
    expect(regen.status).toBe(200);
    expect(Object.keys(regen.body.data)).toEqual(["joinCode"]);
    expect(regen.body.data.joinCode).not.toBe(cls.joinCode);

    const oldPreview = await post("/api/v1/classes/join-preview", studentCookie).send({ code: cls.joinCode });
    expect(oldPreview.status).toBe(404);

    const roster = await request(app).get(`/api/v1/classes/${cls.id}/students`).set("Cookie", teacherCookie);
    expect(roster.body.data).toHaveLength(1);
    expect(await prisma.auditLog.count({ where: { action: "class.join_code.regenerate", entityId: cls.id } })).toBe(1);
  });

  it("[AC-002-08] removes a student by soft delete (204, repeat 204), hides email in the roster and audits", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await joinAs(studentCookie, cls.joinCode);

    const roster = await request(app).get(`/api/v1/classes/${cls.id}/students`).set("Cookie", teacherCookie);
    expect(roster.body.data[0]).toEqual({ studentId, fullName: "Học sinh A", joinedAt: expect.any(String) });

    const del = () =>
      request(app).delete(`/api/v1/classes/${cls.id}/students/${studentId}`).set("Origin", ORIGIN).set("Cookie", teacherCookie);
    expect((await del()).status).toBe(204);
    expect((await del()).status).toBe(204);

    const row = await prisma.enrollment.findFirstOrThrow({ where: { classId: cls.id } });
    expect(row.removedAt).not.toBeNull();
    expect(await prisma.auditLog.count({ where: { action: "class.student.remove" } })).toBe(1);

    const after = await request(app).get(`/api/v1/classes/${cls.id}/students`).set("Cookie", teacherCookie);
    expect(after.body.data).toHaveLength(0);
  });

  it("[AC-002-08] hides the class from a removed student", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await joinAs(studentCookie, cls.joinCode);
    await request(app).delete(`/api/v1/classes/${cls.id}/students/${studentId}`).set("Origin", ORIGIN).set("Cookie", teacherCookie);

    const get = await request(app).get(`/api/v1/classes/${cls.id}`).set("Cookie", studentCookie);
    expect(get.status).toBe(404);
  });

  it("[AC-002-09] returns 409 ACTIVE_ATTEMPT_EXISTS when the student still has an open attempt", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await joinAs(studentCookie, cls.joinCode);
    const res = await request(appWithPorts({ hasOpenWork: async () => false, hasOpenAttempt: async () => true }))
      .delete(`/api/v1/classes/${cls.id}/students/${studentId}`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("ACTIVE_ATTEMPT_EXISTS");
  });
});

describe("[FR-CLS-02][FR-CLS-03] student joins by code", () => {
  it("[AC-002-04] previews only class name and teacher name, ignoring code case", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const res = await post("/api/v1/classes/join-preview", studentCookie).send({ code: cls.joinCode.toLowerCase() });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ className: "IELTS 7.0", teacherName: "Cô Lan" });
  });

  it("[AC-002-07] returns 200 JoinResult; the second join reports alreadyJoined with one row", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const first = await joinAs(studentCookie, cls.joinCode);
    expect(first.status).toBe(200);
    expect(first.body.data).toMatchObject({ alreadyJoined: false, enrollmentId: expect.any(String) });
    expect(first.body.data.class).toEqual({
      id: cls.id,
      teacherId,
      name: "IELTS 7.0",
      description: "Mô tả",
      targetBand: 7,
      archivedAt: null,
    });

    const second = await joinAs(studentCookie, cls.joinCode);
    expect(second.status).toBe(200);
    expect(second.body.data.alreadyJoined).toBe(true);
    expect(second.body.data.enrollmentId).toBe(first.body.data.enrollmentId);
    expect(await prisma.enrollment.count({ where: { studentId } })).toBe(1);
  });

  it("[AC-002-05] lets a student join several classes without seeing join codes", async () => {
    const a = await createClassAs("Lớp A");
    const b = await createClassAs("Lớp B");
    await joinAs(studentCookie, a.joinCode);
    await joinAs(studentCookie, b.joinCode);

    const list = await request(app).get("/api/v1/classes").set("Cookie", studentCookie);
    expect(list.body.data).toHaveLength(2);
    expect(list.body.pagination).toEqual({ page: 1, pageSize: 50, total: 2 });
    expect(list.body.data[0]).not.toHaveProperty("joinCode");
  });

  it("[AC-002-05] reactivates the old enrollment row after removal instead of creating a second one", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const first = await joinAs(studentCookie, cls.joinCode);
    await request(app).delete(`/api/v1/classes/${cls.id}/students/${studentId}`).set("Origin", ORIGIN).set("Cookie", teacherCookie);

    const rejoin = await joinAs(studentCookie, cls.joinCode);
    expect(rejoin.status).toBe(200);
    expect(rejoin.body.data).toMatchObject({ alreadyJoined: false, enrollmentId: first.body.data.enrollmentId });
    expect(await prisma.enrollment.count({ where: { studentId } })).toBe(1);
    const row = await prisma.enrollment.findFirstOrThrow({ where: { studentId } });
    expect(row.removedAt).toBeNull();
  });

  it("[AC-002-06] returns 404 INVALID_JOIN_CODE for unknown codes and 422 for the old joinCode field", async () => {
    const res = await joinAs(studentCookie, "ZZZZZZ");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("INVALID_JOIN_CODE");
    expect(await prisma.enrollment.count()).toBe(0);

    const legacy = await post("/api/v1/classes/join", studentCookie).send({ joinCode: "ZZZZZZ" });
    expect(legacy.status).toBe(422);
  });
});

describe("[FR-CLS-05][FR-CLS-06] sessions and schedules", () => {
  it("[AC-002-10] rejects endsAt not after startsAt with 422 INVALID_SESSION_TIME and bad links with INVALID_MEETING_URL", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const time = await createSessionAs(cls.id, { startsAt: hoursFromNow(5), endsAt: hoursFromNow(4), meetingUrl: MEET });
    expect(time.status).toBe(422);
    expect(time.body.error.code).toBe("INVALID_SESSION_TIME");
    expect(time.body.error.details[0].path).toBe("/endsAt");

    const url = await createSessionAs(cls.id, { startsAt: hoursFromNow(4), endsAt: hoursFromNow(5), meetingUrl: "abc" });
    expect(url.status).toBe(422);
    expect(url.body.error.code).toBe("INVALID_MEETING_URL");
  });

  it("creates a session returning SessionView with className and replays the same key", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const key = randomUUID();
    const body = { startsAt: hoursFromNow(4), endsAt: hoursFromNow(5), meetingUrl: MEET };
    const res = await createSessionAs(cls.id, body, key);
    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      id: expect.any(String),
      classId: cls.id,
      className: "IELTS 7.0",
      startsAt: body.startsAt,
      endsAt: body.endsAt,
      meetingUrl: MEET,
    });
    const again = await createSessionAs(cls.id, body, key);
    expect(again.body).toEqual(res.body);
    expect(await prisma.classSession.count()).toBe(1);
  });

  it("[AC-002-12] lists all sessions of the class for its teacher in API-06 (US-CLS-05 AC1)", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const later = { startsAt: hoursFromNow(48), endsAt: hoursFromNow(49), meetingUrl: MEET };
    const sooner = { startsAt: hoursFromNow(2), endsAt: hoursFromNow(3), meetingUrl: MEET };
    await createSessionAs(cls.id, later).expect(201);
    await createSessionAs(cls.id, sooner).expect(201);

    const teacherView = await request(app).get(`/api/v1/classes/${cls.id}`).set("Cookie", teacherCookie);
    expect(teacherView.body.data.sessions.map((s: { startsAt: string }) => s.startsAt)).toEqual([sooner.startsAt, later.startsAt]);
    expect(teacherView.body.data.joinCode).toBe(cls.joinCode);

    await joinAs(studentCookie, cls.joinCode);
    const studentView = await request(app).get(`/api/v1/classes/${cls.id}`).set("Cookie", studentCookie);
    expect(studentView.body.data).not.toHaveProperty("sessions");
    expect(studentView.body.data).not.toHaveProperty("joinCode");
  });

  it("[AC-002-11] returns unfinished sessions (including in-progress) of enrolled classes, ordered and paginated", async () => {
    const a = await createClassAs("Lớp A");
    const b = await createClassAs("Lớp B");
    await joinAs(studentCookie, a.joinCode);
    // Lớp B không tham gia: buổi học của B không được xuất hiện.

    const inProgress = { startsAt: hoursFromNow(-0.5), endsAt: hoursFromNow(0.5), meetingUrl: MEET };
    const sooner = { startsAt: hoursFromNow(24), endsAt: hoursFromNow(25), meetingUrl: MEET };
    const later = { startsAt: hoursFromNow(72), endsAt: hoursFromNow(73), meetingUrl: MEET };
    const finished = { startsAt: hoursFromNow(-3), endsAt: hoursFromNow(-2), meetingUrl: MEET };
    for (const body of [later, sooner, inProgress, finished]) await createSessionAs(a.id, body).expect(201);
    await createSessionAs(b.id, { startsAt: hoursFromNow(30), endsAt: hoursFromNow(31), meetingUrl: MEET }).expect(201);

    const res = await request(app).get("/api/v1/class-sessions/upcoming").set("Cookie", studentCookie);
    expect(res.status).toBe(200);
    expect(res.body.data.map((s: { startsAt: string }) => s.startsAt)).toEqual([inProgress.startsAt, sooner.startsAt, later.startsAt]);
    expect(res.body.data[0].className).toBe("Lớp A");
    expect(res.body.pagination).toEqual({ page: 1, pageSize: 50, total: 3 });

    const page2 = await request(app).get("/api/v1/class-sessions/upcoming?page=2&pageSize=2").set("Cookie", studentCookie);
    expect(page2.body.data.map((s: { startsAt: string }) => s.startsAt)).toEqual([later.startsAt]);
  });
});

describe("[FR-AUTH-03][TC-003] ownership and role checks", () => {
  it("[AC-001-07] returns 403 when a student calls teacher-only endpoints", async () => {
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

  it("[AC-001-08] returns 404 with no class data when a student reads a class they have not joined", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const res = await request(app).get(`/api/v1/classes/${cls.id}`).set("Cookie", studentCookie);

    expect(res.status).toBe(404);
    expect(JSON.stringify(res.body)).not.toContain("IELTS 7.0");
  });

  it("returns 404 when another teacher tries to edit, archive or regenerate the code", async () => {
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

  it("[AC-001-06] returns 401 without a session cookie", async () => {
    const res = await request(app).get("/api/v1/classes");
    expect(res.status).toBe(401);
  });

  it("returns 404 for a malformed class id instead of a database error", async () => {
    const res = await request(app).get("/api/v1/classes/not-a-uuid").set("Cookie", teacherCookie);
    expect(res.status).toBe(404);
  });

  it("sends Cache-Control: no-store on classroom responses", async () => {
    const res = await request(app).get("/api/v1/classes").set("Cookie", teacherCookie);
    expect(res.headers["cache-control"]).toBe("no-store");
  });
});
