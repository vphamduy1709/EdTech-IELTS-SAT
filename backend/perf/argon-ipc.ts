import { fork } from "node:child_process";
import { resolve } from "node:path";
import argon2 from "argon2";
import type { Job } from "./argon-worker.js";

// Install only in the disposable replica, before importing password.ts (including DUMMY_HASH).
export function isolateArgon(workers = process.env.UV_THREADPOOL_SIZE, measure?: (start: number, end: number) => void) {
  const peer = fork(resolve("perf/argon-worker.ts"), [], {
    execArgv: ["--import", "tsx"], serialization: "advanced",
    env: { NODE_ENV: "test", PATH: process.env.PATH, UV_THREADPOOL_SIZE: workers },
  });
  let seq = 0;
  let verified = 0;
  const pending = new Map<number, (value: unknown) => void>();
  const fail = () => {
    for (const resolveJob of pending.values()) resolveJob(undefined);
    pending.clear();
  };
  peer.on("error", fail);
  peer.on("exit", fail);
  peer.on("message", message => {
    const { id, value } = message as { id: number; value?: unknown };
    pending.get(id)?.(value);
    pending.delete(id);
  });
  function call(job: Job) {
    return new Promise<unknown>((accept, reject) => {
      if (!peer.connected || pending.size >= 50) return reject(new Error("Verifier unavailable"));
      const timer = setTimeout(() => {
        pending.delete(job.id);
        reject(new Error("Verifier timeout"));
      }, 30_000);
      pending.set(job.id, value => {
        clearTimeout(timer);
        accept(value);
      });
      peer.send(job, error => {
        if (error) {
          pending.get(job.id)?.(undefined);
          pending.delete(job.id);
        }
      });
    });
  }
  // Preserve the native arguments, including algorithm, costs and optional secret.
  Object.assign(argon2, {
    async hash(...args: Parameters<typeof argon2.hash>) {
      const output = await call({ id: ++seq, method: "hash", args });
      if (typeof output !== "string") throw new Error("Expected encoded fixture hash");
      return output;
    },
    async verify(...args: Parameters<typeof argon2.verify>) {
      const start = performance.now();
      const output = await call({ id: ++seq, method: "verify", args });
      measure?.(start, performance.now());
      if (typeof output !== "boolean") throw new Error("Verifier failed");
      verified++;
      return output;
    },
  });
  return () => verified;
}
