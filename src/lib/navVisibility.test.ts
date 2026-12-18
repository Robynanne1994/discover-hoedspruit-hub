import { describe, it, expect } from "vitest";
import { navHidden } from "./navVisibility";

describe("navHidden", () => {
  it("hides the bottom nav on individual content pages", () => {
    for (const p of ["/listing/abc-123", "/events/1", "/specials/1", "/occasions/1", "/local-channels/x"]) {
      expect(navHidden(p)).toBe(true);
    }
  });

  it("keeps hiding it on admin and the sign-in screens", () => {
    for (const p of ["/admin", "/admin/listings", "/welcome", "/reset-password", "/complete-profile"]) {
      expect(navHidden(p)).toBe(true);
    }
  });

  it("keeps it on the list pages and everywhere else", () => {
    for (const p of ["/", "/categories", "/category/x", "/events", "/specials", "/local-channels", "/atms", "/fuel-stations", "/my-profile"]) {
      expect(navHidden(p)).toBe(false);
    }
  });
});
