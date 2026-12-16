// Turns the stored residency answer on a profile into the short badge label
// shown on profile cards. Other people's profiles use the short form ("LOCAL"
// or "VISITOR"); your own profile keeps the longer "HOEDSPRUIT LOCAL" or
// "HOEDSPRUIT VISITOR".
export const residencyBadge = (location?: string | null, short = false): string | null => {
  if (!location) return null;
  const l = location.toLowerCase();
  if (l.includes("visit")) return short ? "VISITOR" : "HOEDSPRUIT VISITOR";
  if (l.includes("live")) return short ? "LOCAL" : "HOEDSPRUIT LOCAL";
  return location.toUpperCase();
};
