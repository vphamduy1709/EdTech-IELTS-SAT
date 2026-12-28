import { fork, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { createServer, request } from "node:http";
import { availableParallelism } from "node:os";
import { resolve } from "node:path";

const host = "127.0.0.1";

// Each native Argon2 job occupies a libuv worker and runs the encoded number of lanes.
// Split the same CPU budget across all participating backends.
export function workerBudget(mode: string | undefined, replicas: string | undefined, lanes = 4) {
  if (mode === undefined) return undefined;
  if (replicas !== "1" && replicas !== "2") throw new Error("Use one or two replicas with a worker budget");
  if (process.env.T037_P2 === "hybrid") {
    console.log({ cpus: availableParallelism(), backendWorkers: 6, argonWorkers: 8 });
    return "6";
  }
  if (["4", "6", "8"].includes(mode)) {
    if (process.env.T037_P3 !== "C" || replicas !== "1" || lanes !== 1) {
      throw new Error("Explicit worker counts are only supported for single-replica P3-C");
    }
    console.log({ cpus: availableParallelism(), workers: Number(mode), maxArgonLanes: Number(mode) });
    return mode;
  }
  const count = Number(replicas);
  const cpus = availableParallelism();
  const budget = Math.max(1, Math.floor((lanes === 1 ? Math.max(1, cpus - 2) : cpus) / lanes));
  if (count > budget) throw new Error("Insufficient CPUs for one worker per replica");
  const workers = mode === "auto" ? Math.floor(budget / count) : mode === "serial" ? 1 : 0;
  if (!workers) throw new Error("Use auto or serial for T037_WORKERS");
  console.log({ cpus, workers, maxArgonLanes: workers * count * lanes });
  return String(workers);
}

export async function startReplicas(count: number, db: URL, workers?: string, mode?: string, loginCount?: number) {
  if (![1, 2, 6, 8].includes(count) || db.host !== "127.0.0.1:54737" || db.pathname !== "/t037_test" || db.search) {
    throw new Error("Expected 1, 2, 6 or 8 local test replicas and isolated T-037 database");
  }
  const url = new URL(db);
  // Reserve connections for the fixture runner. Keep the same aggregate cap in every run.
  url.searchParams.set("connection_limit", String(48 / count));
  const secret = randomBytes(32).toString("hex");
  const timing: { verified: number; lag95: number; lagMax: number }[] = [];
  const children: ChildProcess[] = [];
  const ports: number[] = [];
  const hits = Array<number>(count).fill(0);
  const logins = Array<number>(count).fill(0);
  let next = 0;
  const server = createServer((req, res) => {
    const index = next++ % count;
    if (req.url !== "/health") hits[index]++;
    if (req.url === "/api/v1/auth/login") logins[index]++;
    // Only forward to the loopback ports supplied by our children. Never retry writes.
    const upstream = request({ host, port: ports[index], method: req.method, path: req.url,
      headers: req.headers }, response => {
      res.writeHead(response.statusCode ?? 502, response.headers);
      response.on("error", () => res.destroy());
      response.pipe(res);
    });
    upstream.on("error", () => {
      if (res.headersSent) res.destroy();
      else res.writeHead(502).end();
    });
    req.on("aborted", () => upstream.destroy());
    req.pipe(upstream);
  });

  async function stop() {
    server.close();
    server.closeAllConnections();
    await Promise.all(children.map(async child => {
      if (!child.pid || child.exitCode !== null || child.signalCode !== null) return;
      const exited = once(child, "exit");
      child.kill();
      await exited;
    }));
  }

  try {
    const ready = await Promise.all(Array.from({ length: count }, (_, index) => {
      // The first loginCount requests are logins, distributed round-robin.
      const expected = Math.ceil(((loginCount ?? 0) - index) / count);
      const child = fork(resolve("perf/replica.ts"), [], {
        execArgv: ["--import", "tsx"],
        env: {
          T037_READY: process.env.T037_READY, T037_P2: mode, T037_LOGIN_COUNT: String(expected),
          UV_THREADPOOL_SIZE: workers,
          PATH: process.env.PATH, NODE_ENV: "test", DATABASE_URL: url.href, DIRECT_URL: db.href,
          ANCHOR_SIGNING_SECRET: secret, CORS_ORIGIN: process.env.CORS_ORIGIN,
        },
      });
      children.push(child);
      return new Promise<number>((accept, reject) => {
        const timer = setTimeout(() => reject(new Error("Replica startup timed out")), 30_000);
        child.once("error", reject);
        child.once("exit", () => {
          clearTimeout(timer);
          reject(new Error("Replica exited before readiness"));
        });
        child.once("message", port => {
          clearTimeout(timer);
          if (mode && expected > 0) child.once("message", result => {
            timing[index] = result as typeof timing[number];
          });
          if (typeof port === "number" && Number.isInteger(port) && port > 0 && port <= 65535) accept(port);
          else reject(new Error("Invalid replica port"));
        });
      });
    }));
    ports.push(...ready);
    server.listen(0, host);
    await once(server, "listening");
    return { server, hits, logins, timing, stop, replicaPort: ports[0] };
  } catch (error) {
    await stop();
    throw error;
  }
}
