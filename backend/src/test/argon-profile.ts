import argon2 from "argon2";

const profiles = {
  A: { memoryCost: 65536, timeCost: 3, parallelism: 1 },
  B: { memoryCost: 32768, timeCost: 3, parallelism: 1 },
  C: { memoryCost: 19456, timeCost: 2, parallelism: 1 },
  // OWASP Argon2id trade-offs for the isolated hybrid experiment only.
  D: { memoryCost: 12288, timeCost: 3, parallelism: 1 },
  E: { memoryCost: 7168, timeCost: 5, parallelism: 1 },
};

// Only synthetic student rows in the disposable Vitest database may opt in.
function profile() {
  const name = process.env.T037_P3;
  if (name === undefined) return undefined;
  if ((name === "D" || name === "E") && process.env.T037_P2 !== "hybrid") {
    throw new Error("D/E fixtures require the local hybrid experiment");
  }
  const url = new URL(process.env.DATABASE_URL!);
  if (process.env.VITEST !== "true" || process.env.NODE_ENV !== "test" ||
      url.protocol !== "postgresql:" || url.host !== "127.0.0.1:54737" ||
      url.pathname !== "/t037_test" || url.search || process.env.DIRECT_URL !== process.env.DATABASE_URL ||
      (name !== "A" && name !== "B" && name !== "C" && name !== "D" && name !== "E")) {
    throw new Error("P3 requires A/B/C/D/E on the local T-037 fixture database");
  }
  return profiles[name];
}

export const studentProfile = profile();
const params = studentProfile ?? { memoryCost: 65536, timeCost: 3, parallelism: 4 };
export const studentPrefix = `$argon2id$v=19$m=${params.memoryCost},t=${params.timeCost},p=${params.parallelism}$`;

export function hashFixture(plain: string) {
  if (!studentProfile) throw new Error("P3 profile not selected");
  return argon2.hash(plain, { type: argon2.argon2id, ...studentProfile });
}
