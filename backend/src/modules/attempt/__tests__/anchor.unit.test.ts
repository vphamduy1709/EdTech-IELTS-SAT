import { afterEach, describe, expect, it, vi } from "vitest";
import { checkAnchorConfig, signAnchor, verifyAnchor } from "../anchor.js";
import { countWords, essayToStored, readingToStored, sameAnswer, storedToWire } from "../attempt.answers.js";

const claims = { o: "org", u: "user", a: "attempt", iat: 1_000, end: 2_000 };
const OLD = "o".repeat(32);
const NEW = "n".repeat(32);

afterEach(() => vi.unstubAllEnvs());

describe("[NFR-TIME-01] anchorToken signing (spec 006 D-A2)", () => {
  it("round-trips claims and rejects tampering", () => {
    vi.stubEnv("ANCHOR_SIGNING_SECRET", NEW);
    const token = signAnchor(claims);
    expect(verifyAnchor(token)).toEqual(claims);
    const [v, payload, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...claims, iat: 0 })).toString("base64url");
    expect(verifyAnchor(`${v}.${forged}.${sig}`)).toBeNull();
    expect(verifyAnchor(`v2.${payload}.${sig}`)).toBeNull();
    expect(verifyAnchor("garbage")).toBeNull();
  });

  it("keeps tokens signed with the previous key valid during rotation, then drops them", () => {
    vi.stubEnv("ANCHOR_SIGNING_SECRET", OLD);
    const oldToken = signAnchor(claims);
    vi.stubEnv("ANCHOR_SIGNING_SECRET", NEW);
    vi.stubEnv("ANCHOR_SIGNING_SECRET_PREVIOUS", OLD);
    expect(verifyAnchor(oldToken)).toEqual(claims);
    vi.stubEnv("ANCHOR_SIGNING_SECRET_PREVIOUS", "");
    expect(verifyAnchor(oldToken)).toBeNull();
  });

  it("never stops the server; without a strong key in production only anchor use fails with 503", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ANCHOR_SIGNING_SECRET", "");
    expect(checkAnchorConfig()).toEqual([expect.stringContaining("ANCHOR_SIGNING_SECRET")]);
    expect(() => signAnchor(claims)).toThrow(expect.objectContaining({ status: 503, code: "SERVICE_UNAVAILABLE" }));
    expect(() => verifyAnchor("v1.a.b")).toThrow(expect.objectContaining({ status: 503 }));
    vi.stubEnv("ANCHOR_SIGNING_SECRET", "short");
    expect(checkAnchorConfig()).toHaveLength(2);
    expect(() => signAnchor(claims)).toThrow(expect.objectContaining({ status: 503 }));
    vi.stubEnv("ANCHOR_SIGNING_SECRET", NEW);
    expect(checkAnchorConfig()).toEqual([]);
    expect(verifyAnchor(signAnchor(claims))).toEqual(claims);
  });
});

describe("[FR-TAKE-06] answer mapping wire ↔ attempt_answers.response", () => {
  const mcq = { kind: "mcq" as const, options: [{ id: "opt-a", key: "A" }, { id: "opt-b", key: "B" }] };
  it("maps MCQ option ids to stored keys and back, and validates TFNG/YNNG values", () => {
    expect(readingToStored(mcq, "opt-b")).toEqual({ choice: "B" });
    expect(readingToStored(mcq, "opt-x")).toBeNull();
    expect(storedToWire(mcq, { choice: "B" })).toBe("opt-b");
    expect(readingToStored({ kind: "tfng", variant: "YNNG" }, "YES")).toEqual({ choice: "YES" });
    expect(readingToStored({ kind: "tfng", variant: "YNNG" }, "TRUE")).toBeNull();
    expect(readingToStored({ kind: "gap_fill", wordLimit: 1 }, null)).toEqual({ text: null });
    expect(readingToStored({ kind: "essay", minWords: 250 }, "x")).toBeNull();
    expect(storedToWire(undefined, { choice: "A" })).toBeNull();
  });

  it("counts essay words and compares payloads", () => {
    expect(countWords("  ")).toBe(0);
    expect(essayToStored(" one  two\r\nthree ")).toEqual({ text: " one  two\nthree ", word_count: 3 });
    expect(sameAnswer({ response: { choice: "A" }, flagged: false }, { response: { choice: "A" }, flagged: false })).toBe(true);
    expect(sameAnswer({ response: { choice: "A" }, flagged: false }, { response: { choice: "A" }, flagged: true })).toBe(false);
  });
});
