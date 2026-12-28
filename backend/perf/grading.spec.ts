import { studentPrefix, studentProfile } from "../src/test/argon-profile.js";
import { randomUUID } from "node:crypto";
import { fork } from "node:child_process";
import { resolve } from "node:path";
import { LOGIN_WINDOW_MS } from "./classroom.js";
import { generateLoad, type Scenario } from "./load.js";
import { startReplicas, workerBudget } from "./replicas.js";
import { once } from "node:events";
import { expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/shared/db/prisma.js";
import { createUser, TEST_PASSWORD } from "../src/test/db.js";
import { baseTime, OPTION_A, ORIGIN, setupAssignment } from "../src/modules/attempt/__tests__/fixtures.js";

async function separateLoad(scenario: Scenario): ReturnType<typeof generateLoad> {
  const client = fork(resolve("perf/load-process.ts"), [], {
    execArgv: ["--import", "tsx"], env: { PATH: process.env.PATH, NODE_ENV: "test" },
  });
  try {
    return await new Promise((accept, reject) => {
      client.once("message", accept);
      client.once("error", reject);
      client.once("exit", () => reject(new Error("Load process exited before returning metrics")));
      client.send(scenario);
    });
  } finally {
    client.kill();
  }
}

const profile = process.env.T037_LOAD ?? "smoke";
const classroom = profile === "classroom" || profile === "full";
const title = classroom ? "[NFR-PERF-01][TC-031] Classroom: 50 logins in 120s" :
  profile === "stress" ? "[NFR-PERF-01] Simultaneous login stress" : "Reading through API-35 smoke";

it(title, async () => {
  if (!["smoke", "classroom", "full", "stress"].includes(profile)) throw new Error("Unknown T037_LOAD");
  if (classroom && (process.env.UV_THREADPOOL_SIZE !== undefined ||
      Object.keys(process.env).some(k => k.startsWith("T037_") && k !== "T037_LOAD"))) {
    throw new Error("Classroom requires default hashing, worker pool and backend");
  }
  // setupAssignment truncates the database. Accept only the disposable local fixture.
  const url = new URL(process.env.DATABASE_URL!);
  if (url.protocol !== "postgresql:" || url.host !== "127.0.0.1:54737" ||
      url.pathname !== "/t037_test" || url.search || process.env.DIRECT_URL !== process.env.DATABASE_URL) {
    throw new Error("Expected isolated T-037 database");
  }
  expect(await prisma.$queryRaw`SELECT current_database() AS db`).toEqual([{ db: "t037_test" }]);
  const replicas = process.env.T037_REPLICAS;
  if (replicas !== undefined && !["1", "2", "6", "8"].includes(replicas)) throw new Error("Unsupported replica count");
  const mode = process.env.T037_P2;
  const hybrid = mode === "hybrid";
  const ready = process.env.T037_READY === "1";
  if (ready && (!hybrid || process.env.T037_P3 !== "D")) throw new Error("Warm-up requires P4-D");
  const direct = process.env.T037_DIRECT === "1";
  if (direct && !hybrid) throw new Error("Direct mode requires one hybrid backend");
  if (hybrid && (replicas !== "1" || process.env.T037_WORKERS !== "6" ||
      !["C", "D", "E"].includes(process.env.T037_P3 ?? ""))) {
    throw new Error("Hybrid requires one replica, 6 backend workers and C/D/E fixtures");
  }
  if (!hybrid && mode !== undefined && ((replicas !== "1" && replicas !== "2") || !["client", "isolated"].includes(mode))) {
    throw new Error("Use client or isolated with one or two replicas");
  }
  if (replicas === "2" && (!mode || process.env.T037_WORKERS !== "auto")) {
    throw new Error("Two replicas require T037_P2 and T037_WORKERS=auto");
  }
  if (!hybrid && studentProfile && (replicas !== "1" || mode !== "client" || !process.env.T037_WORKERS || process.env.T037_WORKERS === "serial")) {
    throw new Error("Use one replica, a separate client and auto workers (P3-C also accepts 4, 6 or 8)");
  }
  const workers = workerBudget(process.env.T037_WORKERS, replicas, studentProfile?.parallelism);
  const full = profile !== "smoke";
  const count = full ? 50 : 1;
  const rounds = full ? 20 : 1;
  const s = await setupAssignment({ skill: "reading", t0: baseTime() });
  if (workers || mode) {
    expect(s.student.passwordHash.startsWith(studentPrefix)).toBe(true);
  }
  const scale = await prisma.bandScale.create({
    data: { orgId: s.student.orgId, code: randomUUID(), skill: "reading", totalQuestions: 3,
      mapping: Array.from({ length: 4 }, (_, score) => ({ min: score, max: score, band: score * 0.5 })) },
  });
  await prisma.exam.update({ where: { id: s.examId }, data: { bandScaleId: scale.id, lockedAt: new Date() } });
  const { orgId, classId, examId, assignedBy, opensAt, dueAt, durationMinutes } =
    await prisma.assignment.findUniqueOrThrow({ where: { id: s.assignmentId } });
  const ids = [s.assignmentId];
  while (ids.length < rounds) {
    const row = await prisma.assignment.create({
      data: { orgId, classId, examId, assignedBy, opensAt, dueAt, durationMinutes },
    });
    ids.push(row.id);
  }
  const emails = [s.student.email];
  while (emails.length < count) {
    const student = await createUser({ email: `load${emails.length}@example.test`, role: "student" });
    await prisma.enrollment.create({ data: { classId, studentId: student.id } });
    emails.push(student.email);
  }

  if (studentProfile || classroom) {
    const rows = await prisma.user.findMany({ where: { email: { in: emails } }, select: { passwordHash: true } });
    expect(rows.length).toBe(count);
    expect(rows.every(row => row.passwordHash.startsWith(studentPrefix))).toBe(true);
    expect(new Set(rows.map(row => row.passwordHash.split("$")[4])).size).toBe(count);
  }
  const pool = replicas ? await startReplicas(Number(replicas), url, workers, mode, count) : undefined;
  const server = pool?.server ?? createApp().listen(0, "127.0.0.1");
  if (!pool) await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Missing port");
    const scenario = {
      classroom: classroom || (!full && !mode && !replicas), ready, addressPort: direct && pool ? pool.replicaPort : address.port, ids, emails, questionId: s.questionIds.mcq!,
      option: OPTION_A, origin: ORIGIN, password: TEST_PASSWORD,
    };
    const { samples, errors, activity } = await (mode ? separateLoad(scenario) : generateLoad(scenario));
    if (scenario.classroom) {
      console.log(JSON.stringify({ profile, activity }));
      expect.soft(activity?.sent.length).toBe(count);
      expect.soft(activity?.sent.at(-1)).toBeLessThan(LOGIN_WINDOW_MS);
      expect.soft(activity?.completed).toBe(count);
      expect.soft(activity?.results).toBe(count * rounds);
      expect.soft(activity?.sessions.peak).toBe(count);
    }
    if (mode && pool) {
      console.log(JSON.stringify({ mode, direct, timing: pool.timing }));
      for (const [index, requests] of (direct ? [count] : pool.logins).entries()) {
        if (requests) expect(pool.timing[index]?.verified).toBe(mode === "isolated" || hybrid ? requests : 0);
      }
    }
    for (const [op, times] of Object.entries(samples)) {
      times.sort((a, b) => a - b);
      const p95 = times[Math.ceil(times.length * 0.95) - 1];
      console.log(JSON.stringify({ op, n: times.length, errors: errors[op] ?? 0, p95 }));
      expect.soft(times.length).toBe(op === "login" ? count : count * rounds);
      if (full && op !== "result") expect.soft(p95, op).toBeLessThan(500);
    }
    if (pool && !direct) {
      console.log(JSON.stringify({ hits: pool.hits, logins: pool.logins }));
      expect(pool.hits.reduce((sum, n) => sum + n, 0)).toBe(count * (1 + 4 * rounds));
      for (const distribution of [pool.hits, pool.logins]) {
        expect(Math.max(...distribution) - Math.min(...distribution)).toBeLessThanOrEqual(1);
      }
    }
    expect(errors).toEqual({});
  } finally {
    if (pool) await pool.stop();
    else server.close();
  }
});
