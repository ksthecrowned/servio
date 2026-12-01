import { describe, expect, test } from "bun:test";

import { safeNextPath } from "@/lib/app-url";

describe("safeNextPath", () => {
  test("allows relative app paths", () => {
    expect(safeNextPath("/reset-password")).toBe("/reset-password");
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
  });

  test("blocks open redirects", () => {
    expect(safeNextPath("//evil.com")).toBe("/dashboard");
    expect(safeNextPath("https://evil.com")).toBe("/dashboard");
    expect(safeNextPath(null)).toBe("/dashboard");
  });
});
