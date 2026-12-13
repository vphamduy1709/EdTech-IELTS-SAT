import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import type { Request } from "express";
import type { AuthUser } from "../../modules/auth/auth.types.js";
import { prisma } from "../db/prisma.js";
import { errors } from "./errors.js";

export const IDEMPOTENCY_HEADER = "Idempotency-Key";
const MAX_KEY_LENGTH = 128; // API contract v1.1: header Idempotency-Key minLength 1, maxLength 128

export interface StoredResponse {
  status: number;
  body: unknown;
}

/** Kết quả runIdempotent: `replayed = true` khi trả lại response đã lưu của lần trước (không chạy mutation). */
export interface IdempotentResult extends StoredResponse {
  replayed: boolean;
}

/** Header bắt buộc cho API-04/09/14/18/24/34. Thiếu hoặc sai độ dài → 422 VALIDATION_ERROR. */
export function readIdempotencyKey(req: Request): string {
  const key = req.get(IDEMPOTENCY_HEADER);
  if (typeof key !== "string" || key.length < 1 || key.length > MAX_KEY_LENGTH) {
    throw errors.validation([
      {
        path: "/headers/Idempotency-Key",
        code: "REQUIRED",
        message: "Cần header Idempotency-Key dài 1–128 ký tự.",
      },
    ]);
  }
  return key;
}

/** JSON chuẩn hóa (sắp xếp key) để cùng payload luôn cho cùng hash. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

function isIdempotencyUniqueViolation(err: unknown): boolean {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== "P2002") return false;
  const target = (err.meta as { target?: unknown } | undefined)?.target;
  const text = Array.isArray(target) ? target.join(",") : String(target ?? "");
  return text.includes("idempotency_keys") || text.includes("operation");
}

/**
 * Chạy mutation một lần cho mỗi (org, user, operation, resource, key) (API contract v1.1.1 §2).
 * - Lần đầu: ghi key trong cùng transaction với mutation; mutation lỗi thì key không được lưu.
 * - Cùng key, cùng payload: trả lại đúng status/body đã lưu với `replayed = true` (người gọi phải kiểm tra quyền trước;
 *   API-29 dùng cờ này để làm mới canonical/anchor theo API contract v1.1.1 §2).
 * - Cùng key, khác payload: 409 IDEMPOTENCY_CONFLICT.
 * Request trùng đến song song sẽ chờ unique index của transaction trước rồi đọc lại kết quả đã commit.
 */
export async function runIdempotent(
  opts: { user: AuthUser; operation: string; resource: string; key: string; payload: unknown },
  exec: (tx: Prisma.TransactionClient) => Promise<StoredResponse>,
): Promise<IdempotentResult> {
  const where = {
    orgId_userId_operation_resource_key: {
      orgId: opts.user.orgId,
      userId: opts.user.id,
      operation: opts.operation,
      resource: opts.resource,
      key: opts.key,
    },
  };
  const requestHash = createHash("sha256").update(canonical(opts.payload)).digest("hex");

  const replay = async (): Promise<IdempotentResult | null> => {
    const existing = await prisma.idempotencyKey.findUnique({ where });
    if (!existing) return null;
    if (existing.requestHash !== requestHash) throw errors.idempotencyConflict();
    return { status: existing.statusCode, body: existing.response, replayed: true };
  };

  const previous = await replay();
  if (previous) return previous;

  try {
    return await prisma.$transaction(async (tx) => {
      await tx.idempotencyKey.create({
        data: { ...where.orgId_userId_operation_resource_key, requestHash, statusCode: 0 },
      });
      const result = await exec(tx);
      await tx.idempotencyKey.update({
        where,
        data: {
          statusCode: result.status,
          response: result.body === undefined ? Prisma.JsonNull : (result.body as Prisma.InputJsonValue),
        },
      });
      return { ...result, replayed: false };
    });
  } catch (err) {
    if (isIdempotencyUniqueViolation(err)) {
      const stored = await replay();
      if (stored) return stored;
    }
    throw err;
  }
}
