import { Prisma } from "@prisma/client";
import { prisma } from "../../shared/db/prisma.js";
import { errors } from "../../shared/http/errors.js";
import type { LoginInput, RegisterInput } from "./auth.schema.js";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password.js";
import { SESSION_TTL_MS, generateSessionToken, hashSessionToken } from "./session.js";

export const DEFAULT_ORG_SLUG = "default";

export interface PublicUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

async function getDefaultOrgId(db: Prisma.TransactionClient | typeof prisma): Promise<string> {
  const org = await db.organization.findUnique({ where: { slug: DEFAULT_ORG_SLUG } });
  if (!org) {
    throw errors.serviceUnavailable("Hệ thống chưa khởi tạo tổ chức mặc định. Chạy prisma db seed.");
  }
  return org.id;
}

async function createSession(
  db: Prisma.TransactionClient | typeof prisma,
  userId: string,
  userAgent?: string,
): Promise<string> {
  const token = generateSessionToken();
  await db.authSession.create({
    data: {
      userId,
      tokenHash: hashSessionToken(token),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
      userAgent: userAgent?.slice(0, 255),
    },
  });
  return token;
}

export async function register(input: RegisterInput, userAgent?: string): Promise<AuthResult> {
  const orgId = await getDefaultOrgId(prisma);
  const passwordHash = await hashPassword(input.password); // hash trước transaction để giữ transaction ngắn

  try {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email,
          passwordHash,
          fullName: input.fullName,
        },
      });
      await tx.orgMember.create({
        data: { orgId, userId: user.id, role: input.role, status: "active" },
      });
      const token = await createSession(tx, user.id, userAgent);
      return {
        token,
        user: { id: user.id, fullName: user.fullName, email: user.email, role: input.role },
      };
    });
  } catch (err) {
    // Hai request cùng email có thể vượt qua bước kiểm tra; unique index sẽ chặn ở đây.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw errors.emailTaken();
    }
    throw err;
  }
}

export async function login(input: LoginInput, userAgent?: string): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  // Luôn chạy verify để thời gian phản hồi không lộ email có tồn tại hay không.
  const passwordOk = await verifyPassword(
    user?.passwordHash ?? (await DUMMY_HASH),
    input.password,
  );
  if (!user || !passwordOk) {
    throw errors.invalidCredentials();
  }

  const membership = await prisma.orgMember.findFirst({
    where: { userId: user.id, status: "active" },
    orderBy: { joinedAt: "asc" },
  });
  if (!membership) {
    throw errors.forbidden();
  }

  const token = await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return createSession(tx, user.id, userAgent);
  });

  return {
    token,
    user: { id: user.id, fullName: user.fullName, email: user.email, role: membership.role },
  };
}

/** Thu hồi phiên ngay lập tức (BR-AUTH-05). */
export async function revokeSession(sessionId: string): Promise<void> {
  await prisma.authSession.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
