import { describe, it, expect } from "vitest";
import {
  eventNotificationLabel,
  splitEventNotificationTags,
  splitNotificationTags,
  splitSpecialNotificationTags,
} from "./notificationTags";

describe("splitNotificationTags", () => {
  it("splits pipe-separated cells into separate tags", () => {
    expect(splitNotificationTags(["Kids & Family|Community|Food & Drink", "Community", null]))
      .toEqual(["Community", "Food & Drink", "Kids & Family"]);
  });
});

describe("splitEventNotificationTags", () => {
  it("removes the thirteen activity-specific options but keeps their broader interests", () => {
    expect(splitEventNotificationTags([
      "Yoga|Running|Cycling|Golf|Hiking|Trail Running|Wine",
      "Fashion|Competition|Books|Outdoor|Safety",
      "Sports & Fitness",
      "Food & Drink",
      "Wine Tasting",
    ])).toEqual(["Food & Drink", "Sports & Fitness", "Wine Tasting"]);
  });

  it("merges every dance or music tag into Dance & Music", () => {
    expect(splitEventNotificationTags(["Dance", "Music", "Live Music", "Live Music Festival", "Art"]))
      .toEqual(["Art", "Dance & Music"]);
  });

  it("merges every health or wellness tag into Health & Wellness", () => {
    expect(splitEventNotificationTags(["Health", "Wellness", "Wellness Retreat", "Health & Wellness", "Art"]))
      .toEqual(["Art", "Health & Wellness"]);
  });

  it("merges business and networking tags into Business & Networking", () => {
    expect(splitEventNotificationTags(["Business", "Networking", "Business Networking", "Art"]))
      .toEqual(["Art", "Business & Networking"]);
  });

  it("merges party and festival tags into Parties & Festivals", () => {
    expect(splitEventNotificationTags(["Party", "Festival", "Parties", "Festivals", "Art"]))
      .toEqual(["Art", "Parties & Festivals"]);
  });

  it("merges conservation and tourism tags into Conservation & Tourism", () => {
    expect(splitEventNotificationTags(["Conservation", "Tourism", "Conservation Tourism", "Art"]))
      .toEqual(["Art", "Conservation & Tourism"]);
  });

  it("merges wildlife and nature tags into Wildlife & Nature", () => {
    expect(splitEventNotificationTags(["Wildlife", "Nature", "Wildlife Nature", "Art"]))
      .toEqual(["Art", "Wildlife & Nature"]);
  });

  it("renames the Retreat tag to Retreats", () => {
    expect(splitEventNotificationTags(["Wellness|Retreat|Health", "Retreat", "Art"]))
      .toEqual(["Art", "Health & Wellness", "Retreats"]);
  });

  it("removes Theatre without removing other event interests", () => {
    expect(splitEventNotificationTags(["Theatre", "Art"])).toEqual(["Art"]);
  });

  it("sends painting events to the Art category instead of their own option", () => {
    expect(splitEventNotificationTags(["Workshops|Art|Painting", "Painting"])).toEqual([
      "Art",
      "Workshops",
    ]);
  });
});

describe("splitSpecialNotificationTags", () => {
  it("removes Game Drives as a specials notification option", () => {
    expect(splitSpecialNotificationTags(["Game Drives|Accommodation", "game drive", "Beauty"]))
      .toEqual(["Accommodation", "Beauty"]);
  });
});

describe("eventNotificationLabel", () => {
  it("shows the Art option as Arts & Crafts without changing its stored value", () => {
    expect(eventNotificationLabel("Art")).toBe("Arts & Crafts");
    expect(eventNotificationLabel("Workshops")).toBe("Workshops");
  });
});
