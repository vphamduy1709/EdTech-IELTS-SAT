import { describe, expect, it } from "vitest";
import { JOIN_CODE_ALPHABET, generateJoinCode, normalizeJoinCode } from "../joinCode.js";

describe("[FR-CLS-02] join code generation", () => {
  it("[TC-005][AC1-US-CLS-01] generates 6-character codes only from the unambiguous alphabet", () => {
    for (let i = 0; i < 1000; i += 1) {
      const code = generateJoinCode();
      expect(code).toHaveLength(6);
      for (const ch of code) expect(JOIN_CODE_ALPHABET).toContain(ch);
      expect(code).not.toMatch(/[0OI1L]/);
    }
  });

  it("normalizes user input to trimmed uppercase", () => {
    expect(normalizeJoinCode(" k7q2pa ")).toBe("K7Q2PA");
  });
});
