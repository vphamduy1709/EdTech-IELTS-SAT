import { hashFixture, studentProfile } from "./argon-profile.js";
import type { Express } from "express";
import request from "supertest";
import { prisma } from "../shared/db/prisma.js";
import { hashPassword } from "../modules/auth/password.js";
import { DEFAULT_ORG_SLUG } from "../modules/auth/auth.service.js";

/** Xóa sạch dữ liệu và tạo lại org mặc định. Gọi trong beforeEach của test DB. */
export async function resetDb(): Promise<void> {
  const tables = await prisma.$queryRawUnsafe<Array<{ tablename: string }>>(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`,
  );
  if (tables.length > 0) {
    const list = tables.map((t) => `"public"."${t.tablename}"`).join(", ");
    await prisma.$executeRawUnsafe(`TRUNCATE ${list} RESTART IDENTITY CASCADE`);
  }
  await prisma.organization.create({
    data: { name: "Test Org", slug: DEFAULT_ORG_SLUG, timezone: "Asia/Ho_Chi_Minh" },
  });
}

export const TEST_PASSWORD = "Password123!";

/** Tạo user trực tiếp trong DB (không qua API) để chuẩn bị dữ liệu cho test. */
export async function createUser(opts: {
  email: string;
  role: "teacher" | "student";
  fullName?: string;
  password?: string;
}) {
  const org = await prisma.organization.findUniqueOrThrow({ where: { slug: DEFAULT_ORG_SLUG } });
  const hash = studentProfile && opts.role === "student" ? hashFixture : hashPassword;
  const user = await prisma.user.create({
    data: {
      email: opts.email.toLowerCase(),
      fullName: opts.fullName ?? opts.email,
      passwordHash: await hash(opts.password ?? TEST_PASSWORD),
    },
  });
  await prisma.orgMember.create({
    data: { orgId: org.id, userId: user.id, role: opts.role, status: "active" },
  });
  return { ...user, role: opts.role, orgId: org.id };
}

/** Lấy cookie phiên bằng cách gọi API login thật (đi qua đúng luồng production). */
export async function loginCookie(
  app: Express,
  email: string,
  password = TEST_PASSWORD,
): Promise<string> {
  const res = await request(app)
    .post("/api/v1/auth/login")
    .set("Origin", process.env.CORS_ORIGIN ?? "http://localhost:5173")
    .send({ email, password });
  const setCookie = res.headers["set-cookie"] as unknown as string[] | undefined;
  const sid = setCookie?.find((c) => c.startsWith("session="));
  if (!sid) throw new Error("login did not return session cookie");
  return sid.split(";")[0];
}
