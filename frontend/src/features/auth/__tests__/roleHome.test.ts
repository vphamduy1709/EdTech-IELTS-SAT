import { describe, expect, it } from "vitest";
import { safeNextPath } from "../roleHome.ts";

describe("safeNextPath (T-028: quay lại phòng thi sau khi đăng nhập lại)", () => {
  it("[TC-068][AC4-US-AUTH-04] returns to an internal page in the signed-in role's area", () => {
    expect(safeNextPath("/student/assignments/a1/exam", "/student")).toBe("/student/assignments/a1/exam");
    expect(safeNextPath("/student", "/student")).toBe("/student");
  });

  it("falls back to the role home for missing, external or other-role targets", () => {
    for (const next of [null, "", "https://evil.example", "//evil.example", "/\\evil.example", "/teacher/classes", "/studentX"]) {
      expect(safeNextPath(next, "/student")).toBe("/student");
    }
  });
});
