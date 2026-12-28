import { randomUUID } from "node:crypto";

import { setTimeout as pause } from "node:timers/promises";
import { classroomStats, READING_MS } from "./classroom.js";

export interface Scenario {
  classroom: boolean;
  ready: boolean;
  addressPort: number;
  ids: string[];
  emails: string[];
  questionId: string;
  option: string;
  origin: string;
  password: string;
}

export async function generateLoad({
  classroom, ready, addressPort, ids, emails, questionId, option: OPTION_A, origin: ORIGIN, password: TEST_PASSWORD,
}: Scenario) {
  if (ready) {
    // Initialize fetch and the loopback HTTP path without authenticating any student.
    const begin = performance.now();
    const health = await fetch(`http://127.0.0.1:${addressPort}/health`, { redirect: "error" });
    if (!health.ok || (await health.json()).service !== "edtech-ielts-backend") throw new Error("Unhealthy API");
    console.log({ readyMsHTTP: performance.now() - begin });
    await new Promise<void>(resolve => setImmediate(resolve));
  }
  const samples: Record<string, number[]> = { login: [], open: [], save: [], submit: [], result: [] };
  const errors: Record<string, number> = {};
  const stats = classroom ? classroomStats(emails.length, ids.length) : undefined;
  async function student(email: string, index: number) {
    if (stats) await stats.waitForSlot(index);
    let cookie = "";
    async function call(op: string, path: string, body?: object) {
      const begin = performance.now();
      let ok = false;
      try {
        const res = await fetch(`http://127.0.0.1:${addressPort}/api/v1/${path}`, {
          method: body ? "POST" : "GET", redirect: "error",
          headers: { Origin: ORIGIN, Cookie: cookie, "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const { data } = await res.json();
        if (op === "login") cookie = res.headers.get("set-cookie")?.split(";")[0] ?? "";
        ok = res.status === (op === "open" ? 201 : 200) && Boolean(data) &&
          (op !== "login" || cookie.startsWith("session=")) &&
          (op !== "open" || Boolean(data.attemptId && data.anchorToken)) &&
          (op !== "save" || data.outcomes?.[0]?.status === "APPLIED") &&
          (op !== "result" || (data.rawCorrect === 1 && data.band === 0.5));
        return ok ? data : null;
      } catch {
        return null;
      } finally {
        const end = performance.now();
        samples[op].push(end - begin);
        stats?.record(begin, end);
        if (!ok) errors[op] = (errors[op] ?? 0) + 1;
      }
    }
    if (!await call("login", "auth/login", { email, password: TEST_PASSWORD })) return;
    const firstOpen = performance.now();
    let successful = 0;
    for (const id of ids) {
      const attempt = await call("open", `assignments/${id}/attempts`, { operationKey: randomUUID() });
      if (!attempt) continue;
      const path = `attempts/${attempt.attemptId}`;
      if (classroom) await pause(READING_MS);
      const change = {
        anchorToken: attempt.anchorToken, questionId, elapsedMs: classroom ? READING_MS : 0, value: OPTION_A,
        clientSeq: 1, markedForReview: false, clientId: randomUUID(),
      };
      if (!await call("save", path + "/sync", { operationKey: randomUUID(), changes: [change] })) continue;
      if (!await call("submit", path + "/submit", { operationKey: randomUUID(), changes: [], submissionType: "MANUAL" })) continue;
      if (await call("result", path + "/result")) successful++;
    }
    stats?.finish(firstOpen, successful);
  }
  try {
    await Promise.all(emails.map(student));
    return { samples, errors, activity: stats?.summary() };
  } finally {
    stats?.close();
  }
}
