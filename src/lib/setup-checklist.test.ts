import { describe, expect, test } from "bun:test";

import { buildSetupChecklist, setupChecklistComplete } from "@/lib/setup-checklist";

describe("buildSetupChecklist", () => {
  test("marks required steps incomplete on empty restaurant", () => {
    const steps = buildSetupChecklist({
      tableCount: 0,
      menuItemCount: 0,
      hasBranding: false,
      offerCount: 0,
    });
    expect(setupChecklistComplete(steps)).toBe(false);
    expect(steps.find((s) => s.id === "offers")?.optional).toBe(true);
    expect(steps.find((s) => s.id === "go_live")?.done).toBe(false);
  });

  test("completes go_live when tables, menu and branding are ready", () => {
    const steps = buildSetupChecklist({
      tableCount: 2,
      menuItemCount: 1,
      hasBranding: true,
      offerCount: 0,
    });
    expect(steps.find((s) => s.id === "qr")?.done).toBe(true);
    expect(steps.find((s) => s.id === "offers")?.done).toBe(false);
    expect(setupChecklistComplete(steps)).toBe(true);
  });
});
