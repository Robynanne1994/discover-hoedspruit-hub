import { describe, expect, it } from "vitest";
import { EMPTY_POST, isQuota, billingFor, formBillingLine, quotaDetail, quotaHeadline, postPayload, validatePost } from "./portalPosts";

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
  it("one shared included post a month, then extras", () => {
    const free = { included_used: 0, included_limit: 1, next_billing: "included", resets_on: "2027-01-01", used_on_title: null, used_on_kind: null };
    const used = { ...free, included_used: 1, next_billing: "extra", used_on_title: "Kareoke", used_on_kind: "event" };
    expect(billingFor(free)).toBe("included");
    expect(billingFor(used)).toBe("extra");
    expect(quotaHeadline(free)).toBe("1 included post left for December");
    expect(quotaDetail(free)).toBe("Use it on an event, special or occasion. After that, posts are R50 each this month.");
    expect(quotaHeadline(used)).toBe("December's included post is used");
    expect(quotaDetail(used)).toBe('You used it on "Kareoke" (event). Any more posts this month are R50 each. You get a new included post on 1 January.');
    expect(quotaDetail({ ...used, used_on_title: null, used_on_kind: null })).toBe("You've already used it this month. Any more posts this month are R50 each. You get a new included post on 1 January.");
    expect(isQuota(free)).toBe(true);
    expect(isQuota(undefined)).toBe(false);
    expect(isQuota({ ...free, included_used: undefined })).toBe(false);
    expect(isQuota({ ...free, resets_on: null })).toBe(false);
    expect(formBillingLine("included", "2026-12-01")).toBe("This uses your included post for December.");
    expect(formBillingLine("extra", "2026-12-01")).toBe("This is an extra post: R50.");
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
    expect(postBillingTag("withdrawn", "included", "2026-12-01").text).toBe("Not charged");
    expect(postBillingTag("pending", "included", "2026-12-01").text).toBe("December's included post");
    expect(postBillingTag("pending", "included", null, "2026-11-15T10:00:00Z").text).toBe("November's included post");
    expect(postBillingTag("approved", "extra", "2026-12-01").text).toBe("Extra post · R50");
  });
});
