import { describe, expect, it } from "vitest";
import { EMPTY_POST, billingFor, billingLabel, postPayload, validatePost } from "./portalPosts";

const f = (p: Partial<typeof EMPTY_POST>) => ({ ...EMPTY_POST, ...p });

describe("portal post rules", () => {
  it("requires a title", () => expect(validatePost("event", f({}))).toContain("Title is required."));
  it("rejects links without http(s)", () => expect(validatePost("event", f({ title: "A", booking_link: "www.x.co" })).join()).toMatch(/http/));
  it("allows digits, spaces, + ( ) - in phones only", () => {
    expect(validatePost("event", f({ title: "A", contact_phone: "+27 (0)82-123 4567" }))).toEqual([]);
    expect(validatePost("event", f({ title: "A", contact_phone: "082 123 x" })).length).toBe(1);
  });
  it("rejects an end date before the start date", () =>
    expect(validatePost("event", f({ title: "A", start_date: "2026-12-20", end_date: "2026-12-19" })).length).toBe(1));
  it("caps the title at 120 characters", () => expect(validatePost("event", f({ title: "x".repeat(121) })).length).toBe(1));
  it("specials never send times or location", () =>
    expect(postPayload("special", f({ title: "A", start_time: "18:00", location: "Here" }))).toEqual({ title: "A" }));
  it("shows included or the R50 extra", () => {
    const q = { event_used: 1, special_used: 0, event_billing: "extra", special_billing: "included", occasion_billing: "included" };
    expect(billingLabel(billingFor("event", q))).toBe("Extra post: R50");
    expect(billingLabel(billingFor("occasion", q))).toBe("Included in your plan");
  });
});

import { postDateLabel, postBillingTag } from "./portalPosts";
describe("post card helpers", () => {
  const today = new Date(2026, 11, 10);
  it("formats dates", () => {
    expect(postDateLabel("2026-12-12", "2026-12-12", today)).toBe("Sat 12 Dec");
    expect(postDateLabel("2026-12-19", "2026-12-20", today)).toBe("Sat 19 – Sun 20 Dec");
    expect(postDateLabel("2027-01-02", "", today)).toBe("Sat 2 Jan 2027");
    expect(postDateLabel("", "", today)).toBe("No dates");
  });
  it("does not charge rejected or withdrawn posts", () => {
    expect(postBillingTag("rejected", "extra").text).toBe("Not charged");
    expect(postBillingTag("pending", "included").text).toBe("Included in plan");
    expect(postBillingTag("pending", "extra").text).toBe("Extra post · R50");
  });
});
