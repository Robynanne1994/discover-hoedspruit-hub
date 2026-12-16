import { describe, it, expect } from "vitest";
import { matchesNotifFilter, notifEyebrow, notifDisplayTitle, notifDestination, notifUnreadCounts, notifSubtitle, capitaliseOthers } from "./notificationFeed";

describe("notificationFeed", () => {
  it("opens all listings for an alert containing more than one business", () => {
    expect(notifDestination({ id: "alert-1", kind: "listing_new", title: "Rewild & 1 other", link: "/listing/rewild", ref_ids: ["rewild", "other"] })).toBe("/my-notifications/listings/alert-1");
    expect(notifDestination({ id: "alert-2", kind: "listing_new", title: "Businesses added", link: "/listing/rewild", ref_ids: ["rewild", "other"] })).toBe("/my-notifications/listings/alert-2");
    expect(notifDestination({ id: "alert-3", kind: "listing_new", title: "Rewild & 2 others", link: "/listing/rewild" })).toBe("/my-notifications/listings/alert-3");
  });
  it("keeps a single business alert linked to that business", () => {
    expect(notifDestination({ id: "alert-1", kind: "listing_new", title: "Rewild", link: "/listing/rewild", ref_ids: ["rewild"] })).toBe("/listing/rewild");
  });
  it("opens only the new events included in a grouped alert", () => {
    expect(notifDestination({ id: "alert-1", kind: "event_new", title: "Concert & 1 other", link: "/events/concert" })).toBe("/my-notifications/events/alert-1");
    expect(notifDestination({ id: "alert-2", kind: "event_new", title: "New events", link: "/events/concert", ref_ids: ["concert", "market"] })).toBe("/my-notifications/events/alert-2");
  });
  it("opens only the new specials included in a grouped alert", () => {
    expect(notifDestination({ id: "a", kind: "special_new", title: "Deal & 2 others", link: "/special/x" })).toBe("/my-notifications/specials/a");
    expect(notifDestination({ id: "b", kind: "special_new", title: "New specials", link: "/special/x", ref_ids: ["x", "y"] })).toBe("/my-notifications/specials/b");
  });
  it("keeps single event and special alerts linked to their item", () => {
    expect(notifDestination({ id: "a", kind: "event_new", title: "Concert", link: "/events/x", ref_ids: ["x"] })).toBe("/events/x");
    expect(notifDestination({ id: "a", kind: "special_new", title: "Deal", link: "/special/x", ref_ids: ["x"] })).toBe("/special/x");
  });
  it("puts each content kind under its own tab and everything under All", () => {
    expect(matchesNotifFilter("event_reminder_1d", "events")).toBe(true);
    expect(matchesNotifFilter("special_new", "specials")).toBe(true);
    expect(matchesNotifFilter("listing_new", "listings")).toBe(true);
    expect(matchesNotifFilter("new_follower", "events")).toBe(false);
    expect(matchesNotifFilter("new_follower", "all")).toBe(true);
  });
  it("shows everything that is not an event, special or listing under Other", () => {
    expect(matchesNotifFilter("new_follower", "other")).toBe(true);
    expect(matchesNotifFilter("follow_request", "other")).toBe(true);
    expect(matchesNotifFilter("app_update", "other")).toBe(true);
    expect(matchesNotifFilter("feedback_reply", "other")).toBe(true);
    expect(matchesNotifFilter("moderation", "other")).toBe(true);
    expect(matchesNotifFilter("listing_new", "other")).toBe(false);
    expect(matchesNotifFilter("event_new", "other")).toBe(false);
    expect(matchesNotifFilter("special_new", "other")).toBe(false);
  });
  it("counts unread notifications per filter tab", () => {
    const counts = notifUnreadCounts([
      { kind: "event_new", is_read: false },
      { kind: "event_reminder_1d", is_read: true },
      { kind: "special_new", is_read: false },
      { kind: "listing_new", is_read: false },
      { kind: "new_follower", is_read: false },
      { kind: "app_update", is_read: true },
    ]);
    expect(counts).toEqual({ all: 4, events: 1, specials: 1, listings: 1, other: 1 });
  });
  it("uses a plural eyebrow for grouped alerts", () => {
    expect(notifEyebrow("special_new", "Flash Sale & 1 other")).toBe("New Specials");
    expect(notifEyebrow("listing_new", "Vodacom Shop")).toBe("New Listing");
  });
  it("capitalises the Others word in a grouped alert title", () => {
    expect(capitaliseOthers("Khaya Tatu & 11 others")).toBe("Khaya Tatu & 11 Others");
    expect(capitaliseOthers("Rewild & 1 other")).toBe("Rewild & 1 Other");
    expect(capitaliseOthers("Khaya Tatu & 11 OTHERS")).toBe("Khaya Tatu & 11 Others");
    expect(capitaliseOthers("Vodacom Shop")).toBe("Vodacom Shop");
    expect(capitaliseOthers("")).toBe("");
  });
  it("drops the New special prefix from the card title", () => {
    expect(notifDisplayTitle("New specials: Flash Sale & 1 other")).toBe("Flash Sale & 1 Other");
    expect(notifDisplayTitle("New listings: Khaya Tatu & 11 others")).toBe("Khaya Tatu & 11 Others");
    expect(notifDisplayTitle("Vodacom Shop")).toBe("Vodacom Shop");
  });
  it("says what a grouped alert opens, in place of the saved body", () => {
    expect(notifSubtitle({ kind: "listing_new", title: "Rewild & 1 other", body: "Saved body", ref_ids: ["a", "b"] })).toBe("Tap to view all new listings");
    expect(notifSubtitle({ kind: "special_new", title: "Flash Sale & 2 others", body: "Saved body", ref_ids: ["a"] })).toBe("Tap to view all new specials");
    expect(notifSubtitle({ kind: "event_new", title: "Fun Run", body: "Saved body", ref_ids: ["a", "b"] })).toBe("Tap to view all new events");
  });
  it("keeps the saved body for a single-item alert", () => {
    expect(notifSubtitle({ kind: "listing_new", title: "Rewild", body: "Hoedspruit", ref_ids: ["a"] })).toBe("Hoedspruit");
    expect(notifSubtitle({ kind: "special_new", title: "Flash Sale", body: "20% off", ref_ids: ["a"] })).toBe("20% off");
    expect(notifSubtitle({ kind: "event_new", title: "Fun Run", body: "Saturday 06:00", ref_ids: ["a"] })).toBe("Saturday 06:00");
    expect(notifSubtitle({ kind: "new_follower", title: "Robyn", body: "Started following you", ref_ids: ["a"] })).toBe("Started following you");
  });
});
