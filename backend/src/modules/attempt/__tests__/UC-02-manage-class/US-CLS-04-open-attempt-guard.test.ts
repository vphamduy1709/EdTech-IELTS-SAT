import request from "supertest";
import { describe, expect, it } from "vitest";
import { baseTime, ORIGIN, setupAssignment, start } from "../fixtures.js";

describe("[UC-02][US-CLS-04][FR-CLS-04] chặn xóa học sinh khi còn bài đang làm", () => {
  it("[TC-106][AC2-US-CLS-04] removing a student or archiving a class is blocked while an attempt is open", async () => {
    const s = await setupAssignment({ t0: baseTime() });
    await start(s);
    const remove = await request(s.app).delete(`/api/v1/classes/${s.classId}/students/${s.student.id}`)
      .set("Origin", ORIGIN).set("Cookie", s.teacherCookie);
    expect(remove.body.error?.code).toBe("ACTIVE_ATTEMPT_EXISTS");
  });
});
