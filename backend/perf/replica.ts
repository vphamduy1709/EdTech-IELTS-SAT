import { AsyncLocalStorage } from "node:async_hooks";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { isolateArgon } from "./argon-ipc.js";

if (!process.send || !process.env.ANCHOR_SIGNING_SECRET) throw new Error("Launch through the local test runner");
process.once("disconnect", () => process.exit(0));
const mode = process.env.T037_P2;
const hybrid = mode === "hybrid";
const stages = new AsyncLocalStorage<{ start: number; before: number; verify: number }>();
const verified = hybrid || mode === "isolated" ? isolateArgon(hybrid ? "8" : undefined, (start, end) => {
  const row = stages.getStore();
  if (row) {
    row.before = start - row.start;
    row.verify = end - start;
  }
}) : undefined;
const { createApp } = await import("../src/app.js");
const { DUMMY_HASH } = await import("../src/modules/auth/password.js");
const { prisma } = await import("../src/shared/db/prisma.js");
await DUMMY_HASH;
const [db] = await prisma.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`;
if (db.name !== "t037_test") throw new Error("Wrong database");
if (hybrid) {
  // Check that all 48 connections actually opened, before any timed login.
  const connections = await Promise.all(Array.from({ length: 48 }, () =>
    prisma.$queryRaw<{ pid: number }[]>`SELECT pg_backend_pid() AS pid FROM pg_sleep(0.5)`));
  const warm = new Set(connections.map(([row]) => row.pid)).size;
  if (warm !== 48) throw new Error("Pool warm-up incomplete");
  console.log({ warm });
}
if (hybrid && process.env.T037_READY === "1") {
  const begin = performance.now();
  // Use only non-existent identifiers. No password, membership or session is cached.
  await Promise.all(Array.from({ length: 48 }, () => prisma.$transaction(async tx => {
    const id = randomUUID();
    await tx.user.findUnique({ where: { email: id + "@example.test" } });
    await tx.organization.findUnique({ where: { slug: id } });
    await tx.orgMember.findFirst({ where: { userId: id, orgId: id, status: "active" } });
  })));
  console.log({ readyMsDB: performance.now() - begin });
}
const app = createApp();
const phases: number[][] = [];
const server = createServer((req, res) => {
  if (!hybrid || req.url !== "/api/v1/auth/login") return app(req, res);
  const row = { start: performance.now(), before: 0, verify: 0 };
  res.once("finish", () => {
    const serverMs = performance.now() - row.start;
    phases.push([serverMs, row.before, row.verify, serverMs - row.before - row.verify]);
  });
  stages.run(row, () => app(req, res));
}).listen(0, "127.0.0.1", () => {
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Missing port");
  process.send?.(address.port);
});

if (mode) {
  const lag = monitorEventLoopDelay({ resolution: 1 });
  let started = false;
  let finished = 0;
  server.prependListener("request", (req, res) => {
    if (req.url !== "/api/v1/auth/login") return;
    if (!started) {
      started = true;
      lag.enable();
    }
    res.once("finish", () => {
      if (++finished === Number(process.env.T037_LOGIN_COUNT)) {
        lag.disable();
        setImmediate(() => {
          const serverP95 = phases.sort((a, b) => a[0] - b[0])[Math.ceil(phases.length * 0.95) - 1];
          process.send?.({ serverP95, verified: verified?.() ?? 0, lag95: lag.percentile(95) / 1e6, lagMax: lag.max / 1e6 });
        });
      }
    });
  });
}
