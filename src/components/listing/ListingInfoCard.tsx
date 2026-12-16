import { ChevronRight, Clock, MapPin, Star, type LucideIcon } from "lucide-react";
import type { InfoRow, InfoTone } from "@/lib/listingInfoCard";

// Green (hours) and amber (rating, public holiday) are info-card-only
// exceptions to the brand palette; the location row stays on brand colours.
const LINE = "#ECE7E1";
const GREY = "#6B6460";
const INK = "#1A1A1A";
const GREEN = "#1F7A45";
const RED = "#B05B3F";

const TITLE_COLOUR: Record<InfoTone, string> = { open: GREEN, closed: RED, muted: GREY, holiday: "#8A4406" };

const look = (row: InfoRow): { Icon: LucideIcon; tile: string; icon: string; bg?: string } => {
  if (row.key === "rating") return { Icon: Star, tile: "#FEF6E0", icon: "#C98A0B" };
  if (row.key === "location") return { Icon: MapPin, tile: "#F5F0E8", icon: "#423324" };
  if (row.tone === "holiday") return { Icon: Clock, tile: "#FDF3E4", icon: "#B45309", bg: "#FFFBF4" };
  return { Icon: Clock, tile: "#E6F4EC", icon: GREEN };
};

// Everything in the card is capitalised, except the unit "km".
const withKm = (text: string) =>
  text.split(/\b(km)\b/).map((part, i) =>
    part === "km" ? <span key={i} style={{ textTransform: "none" }}>km</span> : part,
  );

export default function ListingInfoCard({ rows, onOpenTab }: {
  rows: InfoRow[];
  onOpenTab: (tab: "hours" | "location") => void;
}) {
  if (!rows.length) return null;
  return (
    <div
      data-testid="listing-info-card"
      data-no-title-case="true"
      style={{
        background: "#FFFFFF", borderRadius: 20, border: `1px solid ${LINE}`,
        boxShadow: "0 6px 24px rgba(28,25,23,0.08)", overflow: "hidden", textTransform: "capitalize",
      }}
    >
      {rows.map((row, i) => {
        const { Icon, tile, icon, bg } = look(row);
        const style: React.CSSProperties = {
          display: "flex", alignItems: "center", gap: 14, width: "100%", boxSizing: "border-box",
          padding: "13px 16px", background: bg ?? "transparent", border: "none",
          borderTop: i > 0 ? `1px solid ${LINE}` : "none", textAlign: "left", textDecoration: "none",
          textTransform: "inherit", font: "inherit", color: INK, cursor: row.target ? "pointer" : "default",
        };
        const inner = (
          <>
            <span style={{ width: 38, height: 38, borderRadius: 12, background: tile, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon size={19} strokeWidth={2} color={icon} />
            </span>
            <span style={{ flex: 1, minWidth: 0, display: "block" }}>
              <span style={{ display: "block", fontSize: 15, fontWeight: 700, lineHeight: "20px", color: row.tone ? TITLE_COLOUR[row.tone] : INK, overflowWrap: "anywhere" }}>
                {withKm(row.title)}
              </span>
              {row.subtitle && (
                <span style={{ display: "block", marginTop: 1, fontSize: 13, lineHeight: "18px", color: GREY, overflowWrap: "anywhere" }}>
                  {withKm(row.subtitle)}
                </span>
              )}
            </span>
            {row.target && row.action && (
              <span style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 2, whiteSpace: "nowrap", fontSize: 13.5, fontWeight: 600, color: GREY }}>
                {row.action}
                <ChevronRight size={16} strokeWidth={2} color={GREY} style={{ flexShrink: 0 }} />
              </span>
            )}
          </>
        );
        const t = row.target;
        if (!t) return <div key={row.key} data-testid={`info-row-${row.key}`} style={style}>{inner}</div>;
        if (t.kind === "link") {
          return (
            <a key={row.key} data-testid={`info-row-${row.key}`} href={t.href} style={style}
              {...(t.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {inner}
            </a>
          );
        }
        return (
          <button key={row.key} type="button" data-testid={`info-row-${row.key}`} onClick={() => onOpenTab(t.tab)} style={style}>
            {inner}
          </button>
        );
      })}
    </div>
  );
}
