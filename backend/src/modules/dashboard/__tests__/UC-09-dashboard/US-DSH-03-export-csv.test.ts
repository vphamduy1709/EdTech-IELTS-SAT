import request from "supertest";
import { describe, expect, it } from "vitest";
import { scoreNameCell } from "../../score-csv.js";
import { app, base, cls, cookie, endsAt, expectTeacherOnly, seedScores, setupDashboardTest, submittedAt } from "../helpers.js";

describe("[UC-09][US-DSH-03][FR-DSH-04] xuất CSV điểm của lớp (API-42)", () => {
  setupDashboardTest();

  it("[TC-228][AC1-US-DSH-03] xuất đủ học sinh và điểm, giữ ô trống cho điểm chưa công bố", async () => {
    const { graded, draft, working, removed, gone, writing, reading, other } = await seedScores();
    const csv = await request(app).get(`${base(cls.id)}/scores.csv`).set("Cookie", cookie);
    expect(csv.status).toBe(200);
    expect(csv.headers["content-type"]).toBe("text/csv; charset=utf-8");
    expect(csv.headers["cache-control"]).toBe("no-store");
    expect(csv.headers["content-disposition"]).toContain(`attachment; filename="class-${cls.id}-scores.csv"`);
    const lines = csv.text.trimEnd().split("\r\n");
    expect(lines[0]).toBe("assignmentId,studentId,fullName,skill,submittedAt,band");
    expect(lines).toHaveLength(8);
    expect(lines).toContain(`${writing.id},${graded.id},"Ánh, ""A""",WRITING,${submittedAt.toISOString()},6.5`);
    expect(lines).toContain(`${writing.id},${removed.id},"' =Tên cần hiện nguyên văn",WRITING,${endsAt.toISOString()},7.5`);
    expect(lines).toContain(`${writing.id},${draft.id},"Chưa công bố",WRITING,${submittedAt.toISOString()},`);
    expect(lines).toContain(`${writing.id},${working.id},"Đang làm",WRITING,,`);
    expect(lines).toContain(`${reading.id},${graded.id},"Ánh, ""A""",READING,,`);
    expect(csv.text).not.toContain(`${reading.id},${removed.id}`);
    expect(csv.text).not.toContain(gone.id);
    const emptyCsv = await request(app).get(`${base(other.id)}/scores.csv`).set("Cookie", cookie);
    expect(emptyCsv.text).toBe("assignmentId,studentId,fullName,skill,submittedAt,band\r\n");
  });

  it("[TC-229][AC2-US-DSH-03] từ chối khách, học sinh, giáo viên khác và khi tính năng đang tắt", async () => {
    await expectTeacherOnly("scores.csv");
  });
});

it.each(["=Tên", "+Tên", "-Tên", "@Tên", "\tTên", "\rTên", "\nTên", " ＝Tên"])(
  "[TECH][FR-DSH-04] xuất %j dưới dạng văn bản CSV", (name) => {
    expect(scoreNameCell(name)).toBe(`"'${name}"`);
  },
);
