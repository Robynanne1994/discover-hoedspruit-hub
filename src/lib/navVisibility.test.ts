import { describe, it, expect } from "vitest";
import { navHidden } from "./navVisibility";

describe("navHidden", () => {
  it("hides the bottom nav on listing pages", () => {
    expect(navHidden("/listing/abc-123")).toBe(true);
  });

  it("keeps hiding it on admin and the sign-in screens", () => {
    for (const p of ["/admin", "/admin/listings", "/welcome", "/reset-password", "/complete-profile"]) {
      expect(navHidden(p)).toBe(true);
    }
  });

  it("shows it everywhere else, other detail pages included", () => {
    for (const p of ["/", "/categories", "/category/x", "/events", "/events/1", "/specials/1", "/occasions/1", "/local-channels/x", "/atms", "/fuel-stations", "/my-profile"]) {
      expect(navHidden(p)).toBe(false);
    }
  });
});
