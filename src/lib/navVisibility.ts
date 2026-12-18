// The one rule for where the bottom nav is hidden. Admin and the sign-in
// screens have never shown it; a listing page shows its own action bar in the
// nav's place, so the nav steps aside there too (loading and not-found states
// included, which keep their back arrow).

const HIDDEN_EXACT = ["/welcome", "/reset-password", "/complete-profile"];
const HIDDEN_PREFIXES = ["/admin", "/listing/"];

export const navHidden = (pathname: string): boolean =>
  HIDDEN_EXACT.includes(pathname) || HIDDEN_PREFIXES.some((p) => pathname.startsWith(p));
