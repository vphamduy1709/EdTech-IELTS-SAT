import { randomUUID } from "node:crypto";
import request from "supertest";
import { ORIGIN, type Setup } from "./fixtures.js";

/**
 * API-29 POST /attempts/{attemptId}/sync trên DB thật (specs/006 T019–T020, API contract v1.1.1 §7.2, SEQ-12).
 * Các TC E2E TC-019..021 (UI + mạng) do T-036 đóng; ở đây kiểm phía server.
 */

export async function sync(s: Setup, attemptId: string, changes: object[], operationKey = randomUUID(), cookie = s.cookie) {
  return await request(s.app).post(`/api/v1/attempts/${attemptId}/sync`)
    .set("Origin", ORIGIN).set("Cookie", cookie).send({ operationKey, changes });
}

export const DEVICE_1 = randomUUID();
export const DEVICE_2 = randomUUID();
