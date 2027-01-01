import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { createSessionSchema } from "../../classroom.schema.js";
import {
  MEET,
  app,
  teacherCookie,
  studentCookie,
  createClassAs,
  createSessionAs,
  joinAs,
  hoursFromNow,
  setupClassroomTest,
} from "../helpers.js";

setupClassroomTest();

describe("[UC-02][US-CLS-05][FR-CLS-05] tạo lịch buổi học", () => {
  it("[TC-007][AC2-US-CLS-05] rejects endsAt not after startsAt, pointing at /endsAt", () => {
    const startsAt = hoursFromNow(1);
    const parsed = createSessionSchema.safeParse({ startsAt, endsAt: startsAt, meetingUrl: MEET });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0].path).toEqual(["endsAt"]);
  });

  it("[TC-108][AC2-US-CLS-05] rejects non-http meeting links and a title field on the wire", () => {
    for (const meetingUrl of ["abc", "javascript:alert(1)"]) {
      expect(createSessionSchema.safeParse({ startsAt: hoursFromNow(1), endsAt: hoursFromNow(2), meetingUrl }).success).toBe(false);
    }
    expect(
      createSessionSchema.safeParse({ title: "Buổi 1", startsAt: hoursFromNow(1), endsAt: hoursFromNow(2), meetingUrl: MEET }).success,
    ).toBe(false);
  });

  it("[TC-007][AC2-US-CLS-05] rejects endsAt not after startsAt with 422 INVALID_SESSION_TIME", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const time = await createSessionAs(cls.id, { startsAt: hoursFromNow(5), endsAt: hoursFromNow(4), meetingUrl: MEET });
    expect(time.status).toBe(422);
    expect(time.body.error.code).toBe("INVALID_SESSION_TIME");
    expect(time.body.error.details[0].path).toBe("/endsAt");
  });

  it("[TC-108][AC2-US-CLS-05] rejects bad meeting links with 422 INVALID_MEETING_URL", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const url = await createSessionAs(cls.id, { startsAt: hoursFromNow(4), endsAt: hoursFromNow(5), meetingUrl: "abc" });
    expect(url.status).toBe(422);
    expect(url.body.error.code).toBe("INVALID_MEETING_URL");
  });

  it("[TC-107][AC1-US-CLS-05] creates a session returning SessionView with className and replays the same key", async () => {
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

  it("[TC-107][AC1-US-CLS-05] lists all sessions of the class for its teacher in API-06", async () => {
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
});
