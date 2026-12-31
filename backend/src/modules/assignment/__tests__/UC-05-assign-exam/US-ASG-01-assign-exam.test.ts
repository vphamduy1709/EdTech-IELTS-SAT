import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { ACADEMIC_READING_40 } from "../../../../../prisma/band-scales.js";
import { prisma } from "../../../../shared/db/prisma.js";
import {
  ORIGIN,
  app,
  teacher,
  teacherCookie,
  classId,
  examId,
  windowInput,
  assign,
  setupAssignmentTest,
} from "../helpers.js";

setupAssignmentTest();

describe("[UC-05][US-ASG-01][FR-ASG-01] giao đề cho lớp", () => {
  it("[TC-012][AC1-US-ASG-01] tạo bài, khóa nội dung đề và chỉ thực hiện một lần khi gửi lặp", async () => {
    const key = randomUUID();
    const [first, replay] = await Promise.all([assign({}, key), assign({}, key)]);
    expect(first.status).toBe(201);
    expect(replay.status).toBe(201);
    expect(first.body).toEqual(replay.body);
    expect(first.headers["cache-control"]).toBe("no-store");
    expect(first.body.data).toEqual({
      id: expect.any(String), classId, examId, ...windowInput, createdAt: expect.any(String),
      durationMinutes: 60, title: "Writing practice", skill: "WRITING",
    });
    expect(await prisma.assignment.count()).toBe(1);
    const exam = await prisma.exam.findUniqueOrThrow({ where: { id: examId } });
    expect(exam.lockedAt?.toISOString()).toBe(first.body.data.createdAt);
    const update = await request(app).put(`/api/v1/exams/${examId}/draft`)
      .set("Cookie", teacherCookie).set("Origin", ORIGIN).send({ prompt: "Đề mới", minWords: 250 });
    expect(update.status).toBe(409);
    expect(update.body.error.code).toBe("EXAM_LOCKED");
    const conflict = await assign({ durationMinutes: 45 }, key);
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe("IDEMPOTENCY_CONFLICT");
  });

  it("[TC-012][AC2-US-ASG-01] chặn nháp, thời gian sai, thời lượng sai và lớp lưu trữ", async () => {
    const invalid = await assign({ deadline: windowInput.opensAt });
    expect(invalid.status).toBe(422);
    expect(invalid.body.error).toMatchObject({ code: "INVALID_ASSIGNMENT_WINDOW", details: [{ path: "/deadline" }] });
    const duration = await assign({ durationMinutes: 0 });
    expect(duration.status).toBe(422);
    expect(duration.body.error.details[0].path).toBe("/durationMinutes");
    await prisma.exam.update({ where: { id: examId }, data: { status: "draft" } });
    const draft = await assign();
    expect(draft.status).toBe(409);
    expect(draft.body.error.code).toBe("EXAM_NOT_PUBLISHED");
    await prisma.class.update({ where: { id: classId }, data: { status: "archived" } });
    const archived = await assign();
    expect(archived.status).toBe(409);
    expect(archived.body.error.code).toBe("CLASS_ARCHIVED");
    expect(await prisma.assignment.count()).toBe(0);
  });

  it("[TC-012][AC1-US-ASG-01][AC2-US-ASG-01] chỉ giao Reading khi có bảng band đúng số câu và giữ bảng đã chọn khi giao thêm", async () => {
    await prisma.exam.update({ where: { id: examId }, data: { skill: "reading" } });
    const section = await prisma.examSection.create({ data: { examId, kind: "reading_passage", position: 1 } });
    const group = await prisma.questionGroup.create({ data: { sectionId: section.id, position: 1 } });
    await prisma.question.createMany({
      data: Array.from({ length: 40 }, (_, index) => ({
        examId, groupId: group.id, position: index + 1, number: index + 1, type: "tfng", content: {},
      })),
    });
    const missing = await assign();
    expect(missing.status).toBe(503);
    expect(missing.body.error.code).toBe("READING_CONFIG_UNAVAILABLE");
    expect((await prisma.exam.findUniqueOrThrow({ where: { id: examId } })).lockedAt).toBeNull();
    await prisma.bandScale.create({ data: ACADEMIC_READING_40 });
    expect((await assign()).status).toBe(201);
    const first = await prisma.exam.findUniqueOrThrow({ where: { id: examId } });
    await prisma.bandScale.create({ data: {
      ...ACADEMIC_READING_40, id: randomUUID(), orgId: teacher.orgId, code: "local-40",
    } });
    expect((await assign()).status).toBe(201);
    const next = await prisma.exam.findUniqueOrThrow({ where: { id: examId } });
    expect(next.bandScaleId).toBe(ACADEMIC_READING_40.id);
    expect(next.lockedAt).toEqual(first.lockedAt);
  });

  it("giao bài và lưu trữ đồng thời chỉ một thao tác thành công", async () => {
    const archive = request(app).post(`/api/v1/classes/${classId}/archive`).set("Origin", ORIGIN).set("Cookie", teacherCookie);
    const [created, archived] = await Promise.all([assign(), archive]);
    expect([201, 409]).toContain(created.status);
    expect(archived.status).toBe(created.status === 201 ? 409 : 204);
    if (created.status === 201) expect(archived.body.error.code).toBe("CLASS_BUSY");
    else expect(created.body.error.code).toBe("CLASS_ARCHIVED");
  });
});
