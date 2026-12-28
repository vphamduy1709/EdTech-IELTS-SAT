import argon2 from "argon2";

// Test-only peer. No HTTP listener, database URL, signing key or credential logs.
if (!process.send || process.env.NODE_ENV !== "test") throw new Error("Expected test IPC");
process.once("disconnect", () => process.exit(0));

export type Job =
  | { id: number; method: "hash"; args: Parameters<typeof argon2.hash> }
  | { id: number; method: "verify"; args: Parameters<typeof argon2.verify> };

process.on("message", async (job: Job) => {
  try {
    const value = job.method === "verify"
      ? await argon2.verify(...job.args)
      : await argon2.hash(...job.args);
    process.send?.({ id: job.id, value });
  } catch {
    process.send?.({ id: job.id, failed: true });
  }
});
