import { describe, expect, it, vi } from "vitest";
import { ApiError, apiFetch, setUnauthorizedHandler } from "../../../lib/api-client.ts";
import { json, fetchMock, setupAuthPageTest } from "./helpers.ts";

setupAuthPageTest();

describe("api-client", () => {
  it("maps JSON Pointer details[].path to field names and calls the unauthorized handler on 401", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock().mockResolvedValueOnce(
      json(422, {
        error: {
          code: "VALIDATION_ERROR",
          message: "Dữ liệu không hợp lệ.",
          details: [{ path: "/password", code: "TOO_SMALL", message: "Mật khẩu quá ngắn." }],
        },
      }),
    );

    await expect(apiFetch("/auth/register", { method: "POST", body: {} })).rejects.toMatchObject({
      status: 422,
      fieldErrors: { password: "Mật khẩu quá ngắn." },
    });
    expect(handler).not.toHaveBeenCalled();

    fetchMock().mockResolvedValueOnce(json(401, { error: { code: "UNAUTHENTICATED", message: "x", details: [] } }));
    await expect(apiFetch("/classes")).rejects.toBeInstanceOf(ApiError);
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
