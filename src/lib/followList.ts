/**
 * Rules for the Connections page (followers and following lists), kept here so
 * the page, its sheets and the tests agree.
 */

export type FollowListStatus = "pending" | "accepted" | null;

export type FollowListUser = {
  id: string;
  display_name: string | null;
  username?: string | null;
};

/** The row button: what it says and whether it is the solid brown call to action. */
export const followButton = (
  status: FollowListStatus,
  followsMe: boolean,
): { label: "Following" | "Requested" | "Follow Back" | "Follow"; solid: boolean } => {
  if (status === "accepted") return { label: "Following", solid: false };
  if (status === "pending") return { label: "Requested", solid: false };
  return { label: followsMe ? "Follow Back" : "Follow", solid: true };
};

/** Client-side search over the loaded list: display name and username, any case. */
export const filterFollowUsers = <T extends FollowListUser>(users: T[], query: string): T[] => {
  const q = query.trim().toLowerCase().replace(/^@/, "");
  if (!q) return users;
  return users.filter(
    (u) =>
      (u.display_name ?? "").toLowerCase().includes(q) ||
      (u.username ?? "").toLowerCase().includes(q),
  );
};

export const AVATAR_TINTS = ["#EBCDB7", "#DCD5C1", "#CFD8C4"] as const;

/** A warm tint for an avatar without a photo, fixed per person by their id. */
export const avatarTint = (userId: string): string => {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) hash = (hash * 31 + userId.charCodeAt(i)) % 1000003;
  return AVATAR_TINTS[hash % AVATAR_TINTS.length];
};

/** The line under "Unfollow [name]?". */
export const unfollowBody = (name: string, isPrivate: boolean): string =>
  isPrivate
    ? `Their profile is private, so you'll have to request to follow ${name} again and wait for them to approve it.`
    : "You can follow them again any time.";

/**
 * Undo is only offered for public accounts: undoing on a private account would
 * send that person a fresh follow request.
 */
export const unfollowToastHasUndo = (isPrivate: boolean): boolean => !isPrivate;
