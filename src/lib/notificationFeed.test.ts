import { describe, it, expect } from "vitest";
import { matchesNotifFilter, notifEyebrow, notifDisplayTitle } from "./notificationFeed";

describe("notificationFeed", () => {
  it("puts each content kind under its own tab and everything under All", () => {
    expect(matchesNotifFilter("event_reminder_1d", "events")).toBe(true);
    expect(matchesNotifFilter("special_new", "specials")).toBe(true);
    expect(matchesNotifFilter("listing_new", "listings")).toBe(true);
    expect(matchesNotifFilter("new_follower", "events")).toBe(false);
    expect(matchesNotifFilter("new_follower", "all")).toBe(true);
  });
  it("uses a plural eyebrow for grouped alerts", () => {
    expect(notifEyebrow("special_new", "Flash Sale & 1 other")).toBe("New Specials");
    expect(notifEyebrow("listing_new", "Vodacom Shop")).toBe("New Listing");
  });
  it("drops the New special prefix from the card title", () => {
    expect(notifDisplayTitle("New specials: Flash Sale & 1 other")).toBe("Flash Sale & 1 other");
    expect(notifDisplayTitle("Vodacom Shop")).toBe("Vodacom Shop");
  });
});
