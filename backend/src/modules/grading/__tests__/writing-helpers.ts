import request from "supertest";
import { expect } from "vitest";
import { baseTime, essayChange, ORIGIN, setupAssignment, start, submit } from "../../attempt/__tests__/fixtures.js";

/** Điểm đủ 4 tiêu chí, band chung 6.5. */
export const scores = ["TR", "CC", "LR", "GRA"].map((criterion, i) => ({
  criterion, score: i < 2 ? 6.5 : 6, comment: "private feedback",
}));

/** Bài Writing đã nộp và các lời gọi API chấm bài của giáo viên. */
export async function gradingFixture(skill: "reading" | "writing" = "writing", submitted = true) {
  const s = await setupAssignment({ skill, t0: baseTime() });
  const { attemptId, anchorToken } = (await start(s)).body.data;
  if (submitted) {
    const changes = s.questionIds.essay ? [essayChange(anchorToken, s.questionIds.essay, 0, "One two three")] : [];
    expect((await submit(s, attemptId, { changes })).status).toBe(200);
  }
  const path = "/api/v1/attempts/" + attemptId;
  const api = (cookie = s.teacherCookie) => ({
    work: () => request(s.app).get(path + "/writing-work").set("Cookie", cookie),
    draft: () => request(s.app).put(path + "/writing-grade/draft").set("Cookie", cookie).set("Origin", ORIGIN),
    publish: () => request(s.app).post(path + "/writing-grade/publish").set("Cookie", cookie)
      .set("Origin", ORIGIN).set("Idempotency-Key", "publish"),
  });
  return { s, attemptId, api, ...api() };
}
