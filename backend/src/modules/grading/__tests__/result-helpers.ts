import request from "supertest";
import { type Setup } from "../../attempt/__tests__/fixtures.js";

export const resultPath = (id: string) => `/api/v1/attempts/${id}/result`;
export const get = (s: Setup, path: string, cookie = s.cookie) => request(s.app).get(path).set("Cookie", cookie);
