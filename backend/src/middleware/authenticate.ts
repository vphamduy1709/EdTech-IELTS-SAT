import type { NextFunction, Request, Response } from "express";
import { prisma } from "../shared/db/prisma.js";
import { errors } from "../shared/http/errors.js";
import { asyncHandler } from "../shared/http/error-handler.js";
import { SESSION_COOKIE, hashSessionToken } from "../modules/auth/session.js";
import type { Role } from "../modules/auth/auth.types.js";

/**
 * Xác thực phiên từ cookie. Phiên phải chưa revoke và chưa hết hạn theo
 * đồng hồ server (NFR-SEC-01, BR-AUTH-05). Gán req.user cho các handler sau.
 */
// AC: AC3-US-AUTH-02
export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const token = req.cookies?.[SESSION_COOKIE];
    if (typeof token !== "string" || token.length === 0) {
      throw errors.unauthenticated();
    }

    const session = await prisma.authSession.findFirst({
      where: {
        tokenHash: hashSessionToken(token),
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });
    if (!session) {
      throw errors.unauthenticated();
    }

    const membership = await prisma.orgMember.findFirst({
      where: { userId: session.userId, status: "active" },
      orderBy: { joinedAt: "asc" },
    });
    if (!membership) {
      throw errors.forbidden();
    }

    req.user = {
      id: session.userId,
      orgId: membership.orgId,
      role: membership.role as Role,
      sessionId: session.id,
      sessionExpiresAt: session.expiresAt,
    };
    next();
  },
);
