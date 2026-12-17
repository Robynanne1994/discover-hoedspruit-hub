import { BadgeCheck } from "lucide-react";

/** A plain label: never a link, never tappable. */
const VerifiedBadge = () => (
  <span data-testid="verified-badge" style={{
    display: "inline-flex", alignItems: "center", gap: 5, marginTop: 8,
    fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
    fontSize: 12, fontWeight: 600, lineHeight: 1, color: "#423324",
  }}>
    <BadgeCheck size={14} strokeWidth={1.75} aria-hidden="true" />
    Verified
  </span>
);

export default VerifiedBadge;
