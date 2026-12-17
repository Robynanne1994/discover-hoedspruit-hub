import type { CSSProperties } from "react";
import { BadgeCheck } from "lucide-react";
import { VERIFIED_MARK, VERIFIED_MARK_LOOK, type VerifiedMarkSize } from "@/lib/cardChrome";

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

/**
 * The icon-only mark on a listing card's picture, top-right. A plain picture:
 * never a link or a button, and taps pass straight through to the card.
 * The parent must be `position: relative`.
 */
export const VerifiedCardMark = ({ size, style }: { size: VerifiedMarkSize; style?: CSSProperties }) => {
  const m = VERIFIED_MARK[size];
  return (
    <span
      role="img"
      aria-label="Verified"
      data-testid="verified-card-mark"
      style={{
        position: "absolute", top: m.top, right: m.right, width: m.size, height: m.size,
        borderRadius: 9999, background: VERIFIED_MARK_LOOK.background, boxShadow: VERIFIED_MARK_LOOK.shadow,
        display: "inline-flex", alignItems: "center", justifyContent: "center", pointerEvents: "none", ...style,
      }}
    >
      <BadgeCheck size={m.iconSize} strokeWidth={VERIFIED_MARK_LOOK.strokeWidth} color={VERIFIED_MARK_LOOK.tick} fill={VERIFIED_MARK_LOOK.fill} aria-hidden="true" />
    </span>
  );
};

export default VerifiedBadge;
