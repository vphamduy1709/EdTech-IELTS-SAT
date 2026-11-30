import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../../app.js";
import { prisma } from "../../../shared/db/prisma.js";
import { createUser, loginCookie, resetDb } from "../../../test/db.js";
import { JOIN_CODE_ALPHABET, generateJoinCode, normalizeJoinCode } from "../joinCode.js";
import { createSessionSchema, createClassSchema } from "../classroom.schema.js";
import type { ClassroomPorts } from "../ports.js";
import { createClassroomRouter } from "../classroom.routes.js";
import { errorHandler } from "../../../shared/http/error-handler.js";
import express from "express";
import cookieParser from "cookie-parser";
import { originCheck } from "../../../middleware/originCheck.js";

const ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";
const TEACHER = { email: "teacher@demo.com", role: "teacher" as const };
const STUDENT = { email: "student@demo.com", role: "student" as const };

let app: ReturnType<typeof createApp>;
let teacherCookie: string;
let studentCookie: string;
let studentId: string;

async function setup() {
  await createUser({ ...TEACHER, fullName: "Cô Lan" });
  const s = await createUser({ ...STUDENT, fullName: "Học sinh A" });
  studentId = s.id;
  app = createApp();
  teacherCookie = await loginCookie(app, TEACHER.email);
  studentCookie = await loginCookie(app, STUDENT.email);
}

async function createClassAs(name: string, cookie = teacherCookie) {
  const res = await request(app)
    .post("/api/v1/classes")
    .set("Origin", ORIGIN)
    .set("Cookie", cookie)
    .send({ name, description: "Mô tả", targetBand: 7 });
  expect(res.status).toBe(201);
  return res.body.data as { id: string; joinCode: string; name: string };
}

beforeEach(async () => {
  await resetDb();
  await setup();
});

describe("[FR-CLS-02] join code generation", () => {
  it("generates 6-character codes only from the unambiguous alphabet", () => {
    for (let i = 0; i < 1000; i += 1) {
      const code = generateJoinCode();
      expect(code).toHaveLength(6);
      for (const ch of code) {
        expect(JOIN_CODE_ALPHABET).toContain(ch);
      }
      expect(code).not.toMatch(/[0OI1L]/);
    }
  });

  it("normalizes user input to trimmed uppercase", () => {
    expect(normalizeJoinCode(" k7q2pa ")).toBe("K7Q2PA");
  });
});

describe("[FR-CLS-05] input validation", () => {
  it("rejects endsAt not after startsAt, pointing at /endsAt", () => {
    const parsed = createSessionSchema.safeParse({
      startsAt: "2026-12-01T19:00:00Z",
      endsAt: "2026-12-01T19:00:00Z",
      meetingUrl: "https://meet.google.com/abc-defg-hij",
    });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0].path).toEqual(["endsAt"]);
  });

  it("rejects non-http meeting links", () => {
    for (const meetingUrl of ["abc", "javascript:alert(1)"]) {
      const parsed = createSessionSchema.safeParse({
        startsAt: "2026-12-01T19:00:00Z",
        endsAt: "2026-12-01T20:00:00Z",
        meetingUrl,
      });
      expect(parsed.success).toBe(false);
    }
  });

  it("accepts a valid Meet link", () => {
    const parsed = createSessionSchema.safeParse({
      startsAt: "2026-12-01T19:00:00Z",
      endsAt: "2026-12-01T20:00:00Z",
      meetingUrl: "https://meet.google.com/abc-defg-hij",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects target bands outside 0-9 or off the 0.5 step, and unknown fields", () => {
    expect(createClassSchema.safeParse({ name: "A", targetBand: 9.5 }).success).toBe(false);
    expect(createClassSchema.safeParse({ name: "A", targetBand: 6.3 }).success).toBe(false);
    expect(createClassSchema.safeParse({ name: "A", targetBand: 6.5 }).success).toBe(true);
    expect(createClassSchema.safeParse({ name: "A", foo: 1 }).success).toBe(false);
  });
});

describe("[FR-CLS-01][FR-CLS-04][TC-005] teacher manages classes and roster", () => {
  it("creates a class with a 6-character join code visible to the teacher", async () => {
    const res = await request(app)
      .post("/api/v1/classes")
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie)
      .send({ name: "IELTS 7.0", targetBand: 7 });

    expect(res.status).toBe(201);
    expect(res.body.data.joinCode).toHaveLength(6);
    expect(res.body.data.status).toBe("active");
  });

  it("updates class fields", async () => {
    const cls = await createClassAs("Lớp cũ");
    const res = await request(app)
      .patch(`/api/v1/classes/${cls.id}`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie)
      .send({ name: "Lớp mới" });

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe("Lớp mới");
  });

  it("archives a class, hides it from the student list and invalidates its code", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await joinAs(studentCookie, cls.joinCode);

    const archived = await request(app)
      .post(`/api/v1/classes/${cls.id}/archive`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie);
    expect(archived.status).toBe(200);
    expect(archived.body.data.status).toBe("archived");

    const list = await request(app).get("/api/v1/classes").set("Cookie", studentCookie);
    expect(list.body.data).toHaveLength(0);

    const preview = await request(app)
      .post("/api/v1/classes/join-preview")
      .set("Origin", ORIGIN)
      .set("Cookie", studentCookie)
      .send({ joinCode: cls.joinCode });
    expect(preview.status).toBe(404);
    expect(preview.body.error.code).toBe("INVALID_JOIN_CODE");
  });

  it("returns 409 when archive is blocked by open work", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const blocking: ClassroomPorts = {
      hasOpenWork: async () => true,
      hasOpenAttempt: async () => false,
    };
    const blockedApp = express();
    blockedApp.use(express.json());
    blockedApp.use(cookieParser());
    blockedApp.use(originCheck);
    blockedApp.use("/api/v1", createClassroomRouter(blocking));
    blockedApp.use(errorHandler);

    const res = await request(blockedApp)
      .post(`/api/v1/classes/${cls.id}/archive`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CLASS_HAS_OPEN_WORK");
  });

  it("regenerates the code: old code stops working, existing students stay", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await joinAs(studentCookie, cls.joinCode);

    const regen = await request(app)
      .post(`/api/v1/classes/${cls.id}/join-code`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie);
    expect(regen.status).toBe(200);
    expect(regen.body.data.joinCode).not.toBe(cls.joinCode);

    const oldPreview = await request(app)
      .post("/api/v1/classes/join-preview")
      .set("Origin", ORIGIN)
      .set("Cookie", studentCookie)
      .send({ joinCode: cls.joinCode });
    expect(oldPreview.status).toBe(404);

    const roster = await request(app)
      .get(`/api/v1/classes/${cls.id}/students`)
      .set("Cookie", teacherCookie);
    expect(roster.body.data).toHaveLength(1);
  });

  it("removes a student by soft delete and keeps the row", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await joinAs(studentCookie, cls.joinCode);

    const res = await request(app)
      .delete(`/api/v1/classes/${cls.id}/students/${studentId}`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie);
    expect(res.status).toBe(204);

    const row = await prisma.enrollment.findFirstOrThrow({ where: { classId: cls.id } });
    expect(row.removedAt).not.toBeNull();

    const roster = await request(app)
      .get(`/api/v1/classes/${cls.id}/students`)
      .set("Cookie", teacherCookie);
    expect(roster.body.data).toHaveLength(0);
  });

  it("hides the class from a removed student", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await joinAs(studentCookie, cls.joinCode);
    await request(app)
      .delete(`/api/v1/classes/${cls.id}/students/${studentId}`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie);

    const get = await request(app).get(`/api/v1/classes/${cls.id}`).set("Cookie", studentCookie);
    expect(get.status).toBe(404);
  });

  it("returns 409 when removing a student who still has an open attempt", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await joinAs(studentCookie, cls.joinCode);
    const blocking: ClassroomPorts = {
      hasOpenWork: async () => false,
      hasOpenAttempt: async () => true,
    };
    const blockedApp = express();
    blockedApp.use(express.json());
    blockedApp.use(cookieParser());
    blockedApp.use(originCheck);
    blockedApp.use("/api/v1", createClassroomRouter(blocking));
    blockedApp.use(errorHandler);

    const res = await request(blockedApp)
      .delete(`/api/v1/classes/${cls.id}/students/${studentId}`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("STUDENT_HAS_OPEN_ATTEMPT");
  });
});

describe("[FR-CLS-02][FR-CLS-03] student joins by code", () => {
  it("previews class name and teacher name, ignoring code case", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const res = await request(app)
      .post("/api/v1/classes/join-preview")
      .set("Origin", ORIGIN)
      .set("Cookie", studentCookie)
      .send({ joinCode: cls.joinCode.toLowerCase() });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ className: "IELTS 7.0", teacherName: "Cô Lan" });
  });

  it("returns 201 on first join and 200 alreadyJoined on the second, with one row", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const first = await joinAs(studentCookie, cls.joinCode);
    expect(first.status).toBe(201);

    const second = await joinAs(studentCookie, cls.joinCode);
    expect(second.status).toBe(200);
    expect(second.body.data.alreadyJoined).toBe(true);

    expect(await prisma.enrollment.count({ where: { studentId } })).toBe(1);
  });

  it("lets a student join several classes", async () => {
    const a = await createClassAs("Lớp A");
    const b = await createClassAs("Lớp B");
    await joinAs(studentCookie, a.joinCode);
    await joinAs(studentCookie, b.joinCode);

    const list = await request(app).get("/api/v1/classes").set("Cookie", studentCookie);
    expect(list.body.data).toHaveLength(2);
    expect(list.body.data[0]).not.toHaveProperty("joinCode");
  });

  it("reactivates the old enrollment row after removal instead of creating a second one", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await joinAs(studentCookie, cls.joinCode);
    await request(app)
      .delete(`/api/v1/classes/${cls.id}/students/${studentId}`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie);

    const rejoin = await joinAs(studentCookie, cls.joinCode);
    expect(rejoin.status).toBe(201);
    expect(await prisma.enrollment.count({ where: { studentId } })).toBe(1);
    const row = await prisma.enrollment.findFirstOrThrow({ where: { studentId } });
    expect(row.removedAt).toBeNull();
  });

  it("returns 404 INVALID_JOIN_CODE for unknown codes", async () => {
    const res = await joinAs(studentCookie, "ZZZZZZ");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("INVALID_JOIN_CODE");
    expect(await prisma.enrollment.count()).toBe(0);
  });
});

describe("[FR-CLS-05][FR-CLS-06] sessions and upcoming schedule", () => {
  it("rejects a session whose endsAt is not after startsAt, with a pointer", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const res = await request(app)
      .post(`/api/v1/classes/${cls.id}/sessions`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie)
      .send({
        startsAt: "2026-12-01T20:00:00Z",
        endsAt: "2026-12-01T19:00:00Z",
        meetingUrl: "https://meet.google.com/abc-defg-hij",
      });
    expect(res.status).toBe(422);
    expect(res.body.error.details[0].pointer).toBe("/endsAt");
  });

  it("returns only upcoming sessions of classes the student is in, ordered by start", async () => {
    const a = await createClassAs("Lớp A");
    const b = await createClassAs("Lớp B");
    await joinAs(studentCookie, a.joinCode);
    // Lớp B không tham gia: buổi học của B không được xuất hiện.

    const future = (days: number, hour: number) => {
      const d = new Date(Date.now() + days * 86_400_000);
      d.setUTCHours(hour, 0, 0, 0);
      return d.toISOString();
    };
    const endOf = (iso: string) => new Date(new Date(iso).getTime() + 3_600_000).toISOString();

    const later = future(3, 12);
    const sooner = future(1, 12);
    const past = new Date(Date.now() - 2 * 3_600_000).toISOString();

    for (const [classId, startsAt, endsAt] of [
      [a.id, later, endOf(later)],
      [a.id, sooner, endOf(sooner)],
      [a.id, past, new Date(Date.now() - 3_600_000).toISOString()],
      [b.id, future(2, 9), endOf(future(2, 9))],
    ] as const) {
      await request(app)
        .post(`/api/v1/classes/${classId}/sessions`)
        .set("Origin", ORIGIN)
        .set("Cookie", teacherCookie)
        .send({ startsAt, endsAt, meetingUrl: "https://meet.google.com/abc-defg-hij" })
        .expect(201);
    }

    const res = await request(app).get("/api/v1/class-sessions/upcoming").set("Cookie", studentCookie);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data[0].startsAt).toBe(sooner);
    expect(res.body.data[0].meetingUrl).toBe("https://meet.google.com/abc-defg-hij");
    expect(res.body.data[0].className).toBe("Lớp A");
  });
});

describe("[FR-AUTH-03][TC-003] ownership and role checks", () => {
  it("returns 403 when a student calls teacher-only endpoints", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const create = await request(app)
      .post("/api/v1/classes")
      .set("Origin", ORIGIN)
      .set("Cookie", studentCookie)
      .send({ name: "Lớp lậu" });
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

  it("returns 404 with no class data when a student reads a class they have not joined", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const res = await request(app).get(`/api/v1/classes/${cls.id}`).set("Cookie", studentCookie);

    expect(res.status).toBe(404);
    expect(JSON.stringify(res.body)).not.toContain("IELTS 7.0");
  });

  it("returns 404 when another teacher tries to edit or archive the class", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await createUser({ email: "other@demo.com", role: "teacher" });
    const otherCookie = await loginCookie(app, "other@demo.com");

    const patch = await request(app)
      .patch(`/api/v1/classes/${cls.id}`)
      .set("Origin", ORIGIN)
      .set("Cookie", otherCookie)
      .send({ name: "Hack" });
    expect(patch.status).toBe(404);

    const archive = await request(app)
      .post(`/api/v1/classes/${cls.id}/archive`)
      .set("Origin", ORIGIN)
      .set("Cookie", otherCookie);
    expect(archive.status).toBe(404);
  });

  it("returns 401 without a session cookie", async () => {
    const res = await request(app).get("/api/v1/classes");
    expect(res.status).toBe(401);
  });

  it("returns 404 for a malformed class id instead of a database error", async () => {
    const res = await request(app).get("/api/v1/classes/not-a-uuid").set("Cookie", teacherCookie);
    expect(res.status).toBe(404);
  });
});

async function joinAs(cookie: string, joinCode: string) {
  return request(app)
    .post("/api/v1/classes/join")
    .set("Origin", ORIGIN)
    .set("Cookie", cookie)
    .send({ joinCode });
}

