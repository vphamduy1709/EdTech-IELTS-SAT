// Gọi API qua cùng origin (/api/v1) để cookie phiên SameSite=Lax được gửi kèm.
// Dev: vite proxy chuyển sang backend. Production: rewrite của Vercel (xem vercel.json).
export const API_BASE = "/api/v1";

export interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ pointer: string; message: string }>;
  };
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  /** Lỗi theo từng ô: key là tên field (ví dụ "email"), không có dấu "/". */
  readonly fieldErrors: Record<string, string>;

  constructor(status: number, code: string, message: string, fieldErrors: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/** AuthProvider đăng ký hàm này để xóa phiên khi server trả 401 ở bất kỳ API nào. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

function toFieldErrors(details: Array<{ pointer: string; message: string }>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const d of details) {
    const key = d.pointer.replace(/^\//, "");
    if (key && !(key in out)) out[key] = d.message;
  }
  return out;
}

export async function apiFetch<T>(
  path: string,
  options: { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown } = {},
): Promise<T | undefined> {
  const { method = "GET", body } = options;
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: "include",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return undefined;

  const json = (await res.json().catch(() => ({}))) as ApiErrorBody & { data?: T };

  if (!res.ok) {
    // 401 ở API đăng nhập nghĩa là sai thông tin, không phải phiên hết hạn.
    if (res.status === 401 && path !== "/auth/login") {
      unauthorizedHandler?.();
    }
    throw new ApiError(
      res.status,
      json.error?.code ?? "UNKNOWN",
      json.error?.message ?? "Đã có lỗi xảy ra, vui lòng thử lại.",
      toFieldErrors(json.error?.details ?? []),
    );
  }

  return json.data;
}
