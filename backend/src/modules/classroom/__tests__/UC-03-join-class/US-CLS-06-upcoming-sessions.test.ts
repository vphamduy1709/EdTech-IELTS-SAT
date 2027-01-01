import request from "supertest";
import { describe, expect, it } from "vitest";
import {
  MEET,
  app,
  studentCookie,
  createClassAs,
  createSessionAs,
  joinAs,
  hoursFromNow,
  setupClassroomTest,
} from "../helpers.js";

setupClassroomTest();

describe("[UC-03][US-CLS-06][FR-CLS-06] lịch buổi học sắp tới", () => {
  it("[TC-109][AC1-US-CLS-06] returns unfinished sessions (including in-progress) of enrolled classes, ordered and paginated", async () => {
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
