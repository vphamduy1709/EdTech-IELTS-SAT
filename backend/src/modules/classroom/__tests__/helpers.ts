import { randomUUID } from "node:crypto";
import cookieParser from "cookie-parser";
import express from "express";
import request from "supertest";
import { beforeEach, expect } from "vitest";
import { createApp } from "../../../app.js";
import { originCheck } from "../../../middleware/originCheck.js";
import { errorHandler } from "../../../shared/http/error-handler.js";
import { createUser, loginCookie, resetDb } from "../../../test/db.js";
import { createClassroomRouter } from "../classroom.routes.js";
import type { ClassroomPorts } from "../ports.js";

export const ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";
export const TEACHER = { email: "teacher@demo.com", role: "teacher" as const };
export const STUDENT = { email: "student@demo.com", role: "student" as const };
export const MEET = "https://meet.google.com/abc-defg-hij";
export let app: ReturnType<typeof createApp>;
export let teacherCookie: string;
export let studentCookie: string;
export let studentId: string;
export let teacherId: string;

export async function setup() {
  const t = await createUser({ ...TEACHER, fullName: "Cô Lan" });
  teacherId = t.id;
  const s = await createUser({ ...STUDENT, fullName: "Học sinh A" });
  studentId = s.id;
  app = createApp();
  teacherCookie = await loginCookie(app, TEACHER.email);
  studentCookie = await loginCookie(app, STUDENT.email);
}

export function post(path: string, cookie: string) {
  return request(app).post(path).set("Origin", ORIGIN).set("Cookie", cookie);
}

export async function createClassAs(name: string, cookie = teacherCookie) {
  const res = await post("/api/v1/classes", cookie)
    .set("Idempotency-Key", randomUUID())
    .send({ name, description: "Mô tả", targetBand: 7 });
  expect(res.status).toBe(201);
  return res.body.data as { id: string; joinCode: string; name: string };
}

export function createSessionAs(classId: string, body: object, key: string = randomUUID()) {
  return post(`/api/v1/classes/${classId}/sessions`, teacherCookie).set("Idempotency-Key", key).send(body);
}

export function joinAs(cookie: string, code: string) {
  return post("/api/v1/classes/join", cookie).send({ code });
}

export function appWithPorts(ports: ClassroomPorts) {
  const blocked = express();
  blocked.use(express.json());
  blocked.use(cookieParser());
  blocked.use(originCheck);
  blocked.use("/api/v1/classes", createClassroomRouter(ports));
  blocked.use(errorHandler);
  return blocked;
}

export function hoursFromNow(h: number) {
  return new Date(Date.now() + h * 3_600_000).toISOString();
}

/** Dữ liệu và dọn dẹp dùng chung; gọi một lần ở đầu mỗi file test. */
export function setupClassroomTest() {
  beforeEach(async () => {
    await resetDb();
    await setup();
  });
}
