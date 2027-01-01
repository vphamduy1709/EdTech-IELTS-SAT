import request from "supertest";
import { describe, expect, it } from "vitest";
import { PATH, app, studentCookie, classId, assign, enroll, setupAssignmentTest } from "../helpers.js";

setupAssignmentTest();

describe("[UC-05][US-ASG-02][FR-ASG-02] cổng làm bài theo giờ DB", () => {
  it("[TC-151][AC2-US-ASG-02] trả đóng trước giờ mở và sau deadline, cho học sinh vào lớp muộn thấy bài đang mở", async () => {
    const time = Date.now();
    const future = await assign({ opensAt: new Date(time + 300_000), deadline: new Date(time + 900_000) });
    const open = await assign();
    const past = await assign({ opensAt: new Date(time - 900_000), deadline: new Date(time - 60_000) });
    for (const result of [future, open, past]) expect(result.status).toBe(201);
    expect((await request(app).get(PATH).set("Cookie", studentCookie)).body.data).toEqual([]);
    await enroll();
    for (const [record, status, canStartOrResume] of [
      [future, "NOT_OPEN", false], [open, "OPEN", true], [past, "OVERDUE", false],
    ] as const) {
      const response = await request(app).get(`${PATH}/${record.body.data.id}`).set("Cookie", studentCookie);
      expect(response.status).toBe(200);
      expect(response.body.data).toMatchObject({ status, canStartOrResume, attemptId: null, serverNow: expect.any(String) });
      expect(response.body.data).not.toHaveProperty("answer");
    }
    const filtered = await request(app).get(PATH).query({ classId, pageSize: 1 }).set("Cookie", studentCookie);
    expect(filtered.body.pagination).toEqual({ page: 1, pageSize: 1, total: 3 });
    expect(filtered.body.data).toHaveLength(1);
  });
});
