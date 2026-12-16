import { describe, expect, it } from "vitest";
import {
  AVATAR_TINTS,
  avatarTint,
  filterFollowUsers,
  followButton,
  unfollowBody,
  unfollowToastHasUndo,
} from "./followList";

describe("followButton", () => {
  it("shows an outlined Following once the follow is accepted", () => {
    expect(followButton("accepted", true)).toEqual({ label: "Following", solid: false });
    expect(followButton("accepted", false)).toEqual({ label: "Following", solid: false });
  });
  it("keeps Requested outlined while pending", () => {
    expect(followButton("pending", true)).toEqual({ label: "Requested", solid: false });
  });
  it("offers Follow Back only to someone who follows me", () => {
    expect(followButton(null, true)).toEqual({ label: "Follow Back", solid: true });
    expect(followButton(null, false)).toEqual({ label: "Follow", solid: true });
  });
});

describe("filterFollowUsers", () => {
  const users = [
    { id: "1", display_name: "Robyn Dawes", username: "robyn" },
    { id: "2", display_name: "Sam Nkosi", username: "BushSam" },
    { id: "3", display_name: null, username: null },
  ];
  it("returns everyone for an empty search", () => {
    expect(filterFollowUsers(users, "  ")).toHaveLength(3);
  });
  it("matches display name and username whatever the case", () => {
    expect(filterFollowUsers(users, "DAWES").map((u) => u.id)).toEqual(["1"]);
    expect(filterFollowUsers(users, "@bushsam").map((u) => u.id)).toEqual(["2"]);
  });
  it("returns nothing when no one matches", () => {
    expect(filterFollowUsers(users, "zzz")).toEqual([]);
  });
});

describe("avatarTint", () => {
  it("is one of the three tints and stays the same for a user", () => {
    const id = "744cf6ff-e539-4ad5-a33d-87955fdbddb9";
    expect(AVATAR_TINTS).toContain(avatarTint(id));
    expect(avatarTint(id)).toBe(avatarTint(id));
  });
});

describe("unfollow copy and undo", () => {
  it("tells public accounts they can follow again any time", () => {
    expect(unfollowBody("Sam", false)).toBe("You can follow them again any time.");
  });
  it("keeps the request-again warning for private accounts", () => {
    expect(unfollowBody("Sam", true)).toContain("request to follow Sam again");
  });
  it("offers Undo for public accounts only", () => {
    expect(unfollowToastHasUndo(false)).toBe(true);
    expect(unfollowToastHasUndo(true)).toBe(false);
  });
});
