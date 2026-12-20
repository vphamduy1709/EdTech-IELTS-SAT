// Gọi API qua cùng origin (/api/v1) để cookie phiên SameSite=Lax được gửi kèm.
// Dev: vite proxy chuyển sang backend. Production: rewrite của Vercel (xem vercel.json).
export const API_BASE = "/api/v1";

export interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ path?: string; code?: string; message: string }>;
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

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
}

export interface ApiResponse<T> {
  data: T;
  pagination?: Pagination;
}

interface RequestOptions {
  signal?: AbortSignal;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
}

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/** AuthProvider đăng ký hàm này để xóa phiên khi server trả 401 ở bất kỳ API nào. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

/** details[].path là JSON Pointer (API contract v1.1 §3, ErrorDetail). */
function toFieldErrors(details: Array<{ path?: string; message: string }>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const d of details) {
    const key = (d.path ?? "").replace(/^\//, "");
    if (key && !(key in out)) out[key] = d.message;
  }
  return out;
}

async function fetchResponse(
  path: string,
  options: RequestOptions,
): Promise<Response> {
  const { method = "GET", body, headers } = options;
  const res = await fetch(`${API_BASE}${path}`, {
    signal: options.signal,
    method,
    credentials: "include",
    headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const json = (await res.json().catch(() => ({}))) as ApiErrorBody;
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

  return res;
}

/** Giữ nguyên envelope cho API danh sách; apiFetch vẫn tương thích với AUTH. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiResponse<T> | undefined> {
  const res = await fetchResponse(path, options);
  if (res.status === 204) return undefined;
  return (await res.json().catch(() => ({}))) as ApiResponse<T>;
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T | undefined> {
  return (await apiRequest<T>(path, options))?.data;
}

export async function apiFetchBlob(path: string, options: RequestOptions = {}): Promise<Blob> {
  return (await fetchResponse(path, options)).blob();
}
