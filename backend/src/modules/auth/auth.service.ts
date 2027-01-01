import { Prisma } from "@prisma/client";
import { prisma } from "../../shared/db/prisma.js";
import { errors } from "../../shared/http/errors.js";
import type { LoginInput, RegisterInput } from "./auth.schema.js";
import { type ApiRole, fromApiRole, toApiRole } from "./auth.types.js";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password.js";
import { SESSION_TTL_MS, generateSessionToken, hashSessionToken } from "./session.js";

export const DEFAULT_ORG_SLUG = "default";

/** UserSummary trong API contract v1.1 §6. */
export interface UserSummary {
  id: string;
  fullName: string;
  email: string;
  role: ApiRole;
  organizationId: string;
  timezone: string;
}

/** AuthResult (API contract v1.1 §6) kèm token để controller đặt cookie. */
export interface AuthResult {
  token: string;
  user: UserSummary;
  expiresAt: Date;
}

type Db = Prisma.TransactionClient | typeof prisma;

async function getDefaultOrg(db: Db) {
  const org = await db.organization.findUnique({ where: { slug: DEFAULT_ORG_SLUG } });
  if (!org) {
    throw errors.serviceUnavailable("Hệ thống chưa khởi tạo tổ chức mặc định. Chạy prisma db seed.");
  }
  return org;
}

// AC: AC1-US-AUTH-02, AC3-US-AUTH-02
async function createSession(db: Db, userId: string, userAgent?: string) {
  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.authSession.create({
    data: {
      userId,
      tokenHash: hashSessionToken(token),
      expiresAt,
      userAgent: userAgent?.slice(0, 255),
    },
  });
  return { token, expiresAt };
}

// AC: AC1-US-AUTH-01, AC2-US-AUTH-01
export async function register(input: RegisterInput, userAgent?: string): Promise<AuthResult> {
  const org = await getDefaultOrg(prisma);
  const passwordHash = await hashPassword(input.password); // hash trước transaction để giữ transaction ngắn

  try {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email: input.email, passwordHash, fullName: input.fullName },
      });
      await tx.orgMember.create({
        data: { orgId: org.id, userId: user.id, role: fromApiRole(input.role), status: "active" },
      });
      const session = await createSession(tx, user.id, userAgent);
      return {
        token: session.token,
        expiresAt: session.expiresAt,
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          role: input.role,
          organizationId: org.id,
          timezone: org.timezone,
        },
      };
    });
  } catch (err) {
    // Hai request cùng email có thể vượt qua bước kiểm tra; unique index sẽ chặn ở đây.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw errors.emailInUse();
    }
    throw err;
  }
}

// AC: AC1-US-AUTH-02, AC2-US-AUTH-02
export async function login(input: LoginInput, userAgent?: string): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  // Luôn chạy verify để thời gian phản hồi không lộ email có tồn tại hay không.
  const passwordOk = await verifyPassword(user?.passwordHash ?? (await DUMMY_HASH), input.password);
  if (!user || !passwordOk) {
    throw errors.invalidCredentials();
  }

  // Membership active của org mặc định (API contract v1.1 §7.1).
  const org = await getDefaultOrg(prisma);
  const membership = await prisma.orgMember.findFirst({
    where: { userId: user.id, orgId: org.id, status: "active" },
  });
  const role = membership ? toApiRole(membership.role) : null;
  if (!membership || !role) {
    throw errors.forbidden();
  }

  const session = await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return createSession(tx, user.id, userAgent);
  });

  return {
    token: session.token,
    expiresAt: session.expiresAt,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role,
      organizationId: org.id,
      timezone: org.timezone,
    },
  };
}

/** Thu hồi phiên ngay lập tức (BR-AUTH-05). */
// AC: AC1-US-AUTH-02
export async function revokeSession(sessionId: string): Promise<void> {
  await prisma.authSession.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/** Port cho AttemptManagement: tên thí sinh hiển thị trong phòng thi (AttemptSessionDto.candidateName). */
export async function findUserFullName(userId: string, db: Prisma.TransactionClient): Promise<string> {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { fullName: true } });
  return user.fullName;
}
