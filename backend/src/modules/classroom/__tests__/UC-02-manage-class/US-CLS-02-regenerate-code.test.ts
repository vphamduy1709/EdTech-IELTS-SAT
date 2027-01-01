import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { app, teacherCookie, studentCookie, post, createClassAs, joinAs, setupClassroomTest } from "../helpers.js";

setupClassroomTest();

describe("[UC-02][US-CLS-02][FR-CLS-02] tạo lại mã tham gia", () => {
  it("[TC-097][AC1-US-CLS-02] regenerates the code ({ joinCode }), keeps students and writes an audit log", async () => {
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
});
