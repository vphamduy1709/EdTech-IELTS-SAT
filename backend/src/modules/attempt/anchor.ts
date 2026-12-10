import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { errors } from "../../shared/http/errors.js";

/**
 * anchorToken (API contract v1.1.1 §7.2, specs/006-attempt-engine plan §2): token mờ do server ký,
 * `v1.<base64url(payload)>.<base64url(HMAC-SHA256(secret, payload))>`.
 * Payload { o: orgId, u: userId, a: attemptId, iat: giờ DB lúc phát (ms), end: endsAt (ms) }.
 * Ký bằng ANCHOR_SIGNING_SECRET; kiểm bằng khóa đó rồi tới ANCHOR_SIGNING_SECRET_PREVIOUS (xoay khóa, spec D-A2).
 */

export interface AnchorClaims {
  o: string;
  u: string;
  a: string;
  iat: number;
  end: number;
}

const VERSION = "v1";
const MIN_SECRET_BYTES = 32;

let fallbackSecret: Buffer | null = null;

/** Khóa hợp lệ (>= 32 byte) hoặc null. Khóa ngắn bị bỏ qua để không ký bằng khóa yếu. */
function readSecret(name: string): Buffer | null {
  const value = process.env[name];
  if (!value) return null;
  const secret = Buffer.from(value, "utf8");
  return secret.length >= MIN_SECRET_BYTES ? secret : null;
}

/**
 * Kiểm cấu hình lúc khởi động. Không dừng server: thiếu khóa chỉ làm API phòng thi (API-28..31) trả 503,
 * các chức năng khác và job tự đóng bài vẫn chạy. Trả danh sách cảnh báo để server.ts ghi log.
 */
export function checkAnchorConfig(): string[] {
  const problems: string[] = [];
  for (const name of ["ANCHOR_SIGNING_SECRET", "ANCHOR_SIGNING_SECRET_PREVIOUS"]) {
    const value = process.env[name];
    if (value && Buffer.byteLength(value, "utf8") < MIN_SECRET_BYTES) {
      problems.push(`${name} ngắn hơn ${MIN_SECRET_BYTES} byte nên bị bỏ qua.`);
    }
  }
  if (!readSecret("ANCHOR_SIGNING_SECRET") && process.env.NODE_ENV === "production") {
    problems.push("Thiếu ANCHOR_SIGNING_SECRET: API phòng thi (API-28..31) sẽ trả 503 cho tới khi đặt biến này trên Railway.");
  }
  return problems;
}

function signingSecret(): Buffer {
  const current = readSecret("ANCHOR_SIGNING_SECRET");
  if (current) return current;
  if (process.env.NODE_ENV === "production") {
    throw errors.serviceUnavailable("Phòng thi chưa được cấu hình, vui lòng thử lại sau.");
  }
  if (!fallbackSecret) {
    fallbackSecret = randomBytes(MIN_SECRET_BYTES);
    if (process.env.NODE_ENV !== "test") {
      console.warn("ANCHOR_SIGNING_SECRET chưa đặt: dùng khóa tạm, anchorToken mất hiệu lực khi khởi động lại.");
    }
  }
  return fallbackSecret;
}

function verifySecrets(): Buffer[] {
  const previous = readSecret("ANCHOR_SIGNING_SECRET_PREVIOUS");
  return previous ? [signingSecret(), previous] : [signingSecret()];
}

const hmac = (secret: Buffer, payload: string) => createHmac("sha256", secret).update(payload).digest();

export function signAnchor(claims: AnchorClaims): string {
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return `${VERSION}.${payload}.${hmac(signingSecret(), payload).toString("base64url")}`;
}

function isClaims(value: unknown): value is AnchorClaims {
  const c = value as Partial<AnchorClaims> | null;
  return typeof c === "object" && c !== null
    && typeof c.o === "string" && typeof c.u === "string" && typeof c.a === "string"
    && Number.isSafeInteger(c.iat) && Number.isSafeInteger(c.end);
}

/** Trả claims khi chữ ký đúng với một trong các khóa đang nhận; null khi sai định dạng hoặc chữ ký. */
export function verifyAnchor(token: string): AnchorClaims | null {
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== VERSION) return null;
  const [, payload, signature] = parts;
  const given = Buffer.from(signature, "base64url");
  const valid = verifySecrets().some((secret) => {
    const expected = hmac(secret, payload);
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
  if (!valid) return null;
  try {
    const claims: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return isClaims(claims) ? claims : null;
  } catch {
    return null;
  }
}
