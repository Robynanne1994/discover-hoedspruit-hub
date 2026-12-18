import { type CSSProperties, type PointerEvent, type ReactNode, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight, Banknote, Calendar, Car, Check, ChevronRight, Clock, CreditCard, Download, Info, Luggage, MapPin, Nfc, Phone, Plane, Receipt, Signal, Smartphone, Snowflake, Stethoscope, Sun, Thermometer, Wifi, type LucideIcon,
} from "lucide-react";
import PageHeader from "@/components/PageHeader";
import Seo from "@/components/Seo";
import HomeSectionHead from "@/components/home/HomeSectionHead";
import { useTouristsCornerImages } from "@/hooks/useTouristsCornerImages";
import { useGuideListings } from "@/hooks/useGuideListings";
import { getDisplayTitle, noTitleCaseProps } from "@/lib/displayTitle";
import { listingImage } from "@/lib/imageFallback";
import { VerifiedCardMark } from "@/components/VerifiedBadge";
import { useVerifiedListingIds } from "@/lib/listingVerified";
import { dialHref } from "@/lib/touristsCorner";
import { currentSeasonName } from "@/lib/touristsGuides";
import { HN, INK, NOHEMI, SECTION_INSET, tab, type } from "@/lib/type";
import type {
  GuideAirline, GuideCallRow, GuideCurrencyStat, GuideDenomination, GuideHero as Hero, GuideIcon, GuideInfoRow, GuideLink, GuideListingRule, GuideMapRow, GuideNote, GuidePaymentTile, GuideProduct, GuideSeason, GuideSection,
  GuidePackGroup, GuideTip, GuideWord,
} from "@/lib/touristsGuides";

// The shared pieces of every Tourists Corner guide page.

const PAGE_BG = "#E6E0CC";
const FALLBACK = "#F4EFE3";
export const DARK = "#423324";
export const PANEL = "#F5F0E8";
const LINE = "rgba(26,26,26,0.08)";
const SHADOW = "0 1px 4px rgba(0,0,0,0.04)";
// The home Upcoming Events cards' gradient.
const GRADIENT = "linear-gradient(180deg, rgba(0,0,0,0.10) 0%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.72) 100%)";

export const GUIDE_ICONS: Record<GuideIcon, LucideIcon> = {
  Car, Calendar, MapPin, Info, Signal, Wifi, Download, Clock, Banknote, Receipt, Sun, Stethoscope, Thermometer, Luggage, Snowflake, CreditCard, Nfc, Smartphone,
};

export const press = (scale: number) => ({
  onPointerDown: (e: PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = `scale(${scale})`),
  onPointerUp: (e: PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = "scale(1)"),
  onPointerLeave: (e: PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = "scale(1)"),
});

export const whiteCard: CSSProperties = { background: "#FFFFFF", borderRadius: 16, boxShadow: SHADOW };
const side: CSSProperties = { padding: "0 20px" };
const sectionId = (id: string) => `guide-${id}`;

/** Page shell: header, the pill row that jumps to each section, hero (when the page has one), sections. */
export const GuidePage = ({
  title, description, path, hero, sections, backTo, children,
}: {
  title: string; description: string; path: string; hero?: Hero; sections: GuideSection[];
  /** Where Back goes when it is a fixed page; the previous page otherwise. */
  backTo?: string; children: ReactNode;
}) => {
  const navigate = useNavigate();
  const { data: images = {} } = useTouristsCornerImages();
  const [active, setActive] = useState(sections[0].id);
  const image = hero ? images[hero.slot] || hero.image : undefined;

  const go = (id: string) => {
    setActive(id);
    document.getElementById(sectionId(id))?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div style={{ minHeight: "100vh", background: PAGE_BG, paddingBottom: "var(--nav-clearance)" }}>
      <Seo title={`${title} — Hello Hoedspruit`} description={description} path={path} />
      <PageHeader title={title} onBack={backTo ? () => navigate(backTo) : undefined} />

      <div className="scrollbar-hide" style={{ overflowX: "auto", paddingTop: 16 }}>
        <div role="tablist" aria-label="Sections" style={{ display: "flex", gap: 8, padding: "0 20px", width: "max-content" }}>
          {sections.map((s) => {
            const on = s.id === active;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => go(s.id)}
                style={{
                  height: 29, padding: "0 14px", borderRadius: 999, flexShrink: 0, cursor: "pointer", whiteSpace: "nowrap",
                  background: on ? DARK : "#FFFFFF", color: on ? "#FFFFFF" : INK,
                  border: on ? `1px solid ${DARK}` : `1px solid ${LINE}`, ...tab(on),
                }}
              >
                {s.pill}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ paddingTop: 16, display: "flex", flexDirection: "column", gap: 44 }}>
        {hero && <div style={side}>
          <div
            data-testid="guide-hero"
            style={{ position: "relative", height: 180, borderRadius: 16, overflow: "hidden", background: FALLBACK }}
          >
            {image && <img src={image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />}
            <div style={{ position: "absolute", inset: 0, background: GRADIENT }} />
            <div style={{ position: "absolute", left: 14, right: 14, bottom: 14 }}>
              <div style={{ ...type.overlayTitle, color: "#FFFFFF" }}>{hero.title}</div>
              <div style={{ ...type.meta, marginTop: 4, color: "rgba(255,255,255,0.88)" }}>{hero.meta}</div>
            </div>
          </div>
        </div>}
        {children}
      </div>
    </div>
  );
};

/** One titled section; the blocks inside sit 16px apart. */
export const GuideSectionBlock = ({
  section, viewAllHref, headingGap = 6, children,
}: { section: GuideSection; viewAllHref?: string; headingGap?: number; children: ReactNode }) => (
  <section id={sectionId(section.id)} data-testid={`guide-section-${section.id}`} style={{ scrollMarginTop: 16 }}>
    <HomeSectionHead primary={section.title} actionHref={viewAllHref} />
    <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: headingGap - 14 }}>{children}</div>
  </section>
);

export const GuideText = ({ children }: { children: ReactNode }) => (
  <p style={{ ...type.body, margin: 0, ...side }}>{children}</p>
);

/** Eyebrow plus the card it labels, kept together as one block. `style` spaces the block from its neighbours. */
export const GuideLabelled = ({ label, children, labelStyle, style }: { label: string; children: ReactNode; labelStyle?: CSSProperties; style?: CSSProperties }) => (
  <div style={style}>
    <p style={{ ...type.sectionEyebrow, fontSize: 13, color: "#2B2420", marginTop: 0, marginBottom: 6, padding: `0 ${SECTION_INSET}px`, ...labelStyle }}>{label}</p>
    {children}
  </div>
);

/** Three compact currency facts. */
export const CurrencyStatTiles = ({ stats }: { stats: GuideCurrencyStat[] }) => (
  <div style={side}>
    <div data-testid="guide-currency-stats" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
      {stats.map((stat) => (
        <div key={stat.label} style={{ ...whiteCard, padding: 14, minWidth: 0 }}>
          <div style={{ ...type.meta, fontSize: 12 }}>{stat.label}</div>
          <div style={{ marginTop: 4, fontFamily: NOHEMI, fontSize: 22, fontWeight: 550, lineHeight: 1.15, letterSpacing: "-0.02em", color: INK }}>{stat.value}</div>
        </div>
      ))}
    </div>
  </div>
);

/** Banknote chips and coin circles, using the colours supplied with the guide content. */
export const CurrencyDenominationsCard = ({ banknotes, coins }: { banknotes: GuideDenomination[]; coins: GuideDenomination[] }) => (
  <div style={side}>
    <div data-testid="guide-denominations" style={{ ...whiteCard, padding: 16 }}>
      <div style={type.cardTitleM}>Banknotes</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 6, marginTop: 12 }}>
        {banknotes.map((note) => (
          <div
            key={note.label}
            style={{
              height: 40, borderRadius: 8, background: note.background, color: note.color, display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: HN, fontSize: 14, fontWeight: 700,
            }}
          >
            {note.label}
          </div>
        ))}
      </div>
      <div style={{ ...type.cardTitleM, marginTop: 18 }}>Coins</div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
        {coins.map((coin) => (
          <div
            key={coin.label}
            style={{
              width: 44, aspectRatio: "1 / 1", flex: "0 1 44px", boxSizing: "border-box", borderRadius: "50%", background: coin.background,
              border: coin.border, color: coin.color, display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: HN, fontSize: 12, fontWeight: 700,
            }}
          >
            {coin.label}
          </div>
        ))}
      </div>
    </div>
  </div>
);

const paymentBadgeStyle = (tone: GuidePaymentTile["tone"]): CSSProperties => ({
  display: "inline-block", boxSizing: "border-box", maxWidth: "100%", borderRadius: 999, padding: "4px 9px", whiteSpace: "nowrap",
  fontFamily: HN, fontSize: 11, lineHeight: 1.25,
  ...(tone === "strong" ? { background: DARK, color: "#FFFFFF", fontWeight: 700 } : {}),
  ...(tone === "soft" ? { background: PANEL, color: DARK, fontWeight: 600 } : {}),
  ...(tone === "limited" ? { background: "#FFFFFF", color: "#5F5E52", border: "1px dashed rgba(66,51,36,0.35)", fontWeight: 600 } : {}),
});

/** Payment methods, with the final cash tile spanning the full grid. */
export const PaymentTiles = ({ tiles }: { tiles: GuidePaymentTile[] }) => (
  <div style={side}>
    <style>{`.guide-payment-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } @media (max-width: 374px) { .guide-payment-grid { grid-template-columns: minmax(0, 1fr); } }`}</style>
    <div data-testid="guide-payment-tiles" className="guide-payment-grid" style={{ display: "grid", gap: 8 }}>
      {tiles.map((tile) => {
        const Icon = GUIDE_ICONS[tile.icon];
        return (
          <div
            key={tile.name}
            data-testid="guide-payment-tile"
            style={{
              ...whiteCard, padding: 14, minWidth: 0, display: "flex", flexDirection: tile.wide ? "row" : "column",
              alignItems: tile.wide ? "center" : "flex-start", gap: 10, gridColumn: tile.wide ? "1 / -1" : undefined,
            }}
          >
            <div style={{ width: 40, height: 40, flexShrink: 0, borderRadius: 12, background: PANEL, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon aria-hidden size={20} strokeWidth={1.75} color={DARK} />
            </div>
            <div style={{ ...type.cardTitleM, minWidth: 0, flex: tile.wide ? 1 : undefined }}>{tile.name}</div>
            <span style={paymentBadgeStyle(tile.tone)}>{tile.badge}</span>
          </div>
        );
      })}
    </div>
  </div>
);

/** Wrapping white pills for the things visitors should keep cash for. */
export const CashUseChips = ({ items }: { items: string[] }) => (
  <div style={side}>
    <div data-testid="guide-cash-chips" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {items.map((item) => (
        <span key={item} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#FFFFFF", borderRadius: 999, padding: "8px 12px", fontFamily: HN, fontSize: 13, fontWeight: 600, lineHeight: 1.25, color: INK }}>
          <Check aria-hidden size={16} strokeWidth={1.8} color={DARK} style={{ flexShrink: 0 }} />
          {item}
        </span>
      ))}
    </div>
  </div>
);

/** Bold title and meta on the left, value on the right. `minHeight` 56 by default. A row with `to` is a link. */
export const InfoRowsCard = ({ rows, minHeight = 56 }: { rows: GuideInfoRow[]; minHeight?: number }) => (
  <div style={side}>
    <div style={{ ...whiteCard, padding: "4px 16px" }}>
      {rows.map((r, i) => {
        const style: CSSProperties = {
          minHeight, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
          padding: "8px 0", borderTop: i === 0 ? "none" : `1px solid ${LINE}`, textDecoration: "none",
        };
        const inner = (
          <>
            <div style={{ minWidth: 0 }}>
              <div style={type.cardTitleM}>{r.title}</div>
              {r.meta && <div style={{ ...type.meta, marginTop: 2 }}>{r.meta}</div>}
            </div>
            {(r.value || r.to) && (
              <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
                {r.value && <span style={{ ...type.body, whiteSpace: "nowrap" }}>{r.value}</span>}
                {r.to && <ChevronRight aria-hidden size={16} strokeWidth={2} color={DARK} />}
              </div>
            )}
          </>
        );
        return r.to
          ? <Link key={r.title} to={r.to} data-testid="guide-row-link" style={style}>{inner}</Link>
          : <div key={r.title} style={style}>{inner}</div>;
      })}
    </div>
  </div>
);

/** InfoRowsCard whose rows open Maps: bank and address on the left, a round brown pin on the right. */
export const AtmRowsCard = ({ rows }: { rows: GuideMapRow[] }) => (
  <div style={side}>
    <div style={{ ...whiteCard, padding: "4px 16px" }}>
      {rows.map((row, index) => {
        const style: CSSProperties = {
          minHeight: 56, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
          padding: "8px 0", borderTop: index === 0 ? "none" : `1px solid ${LINE}`, textDecoration: "none",
        };
        const inner = (
          <>
            {row.bank && (
              <span style={{ width: 48, height: 48, flexShrink: 0, borderRadius: 12, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", background: PANEL }}>
                {row.imageUrl ? <img src={row.imageUrl} alt={`${row.bank} bank image`} style={{ width: "100%", height: "100%", objectFit: "contain", background: "#FFFFFF" }} /> : <Banknote size={22} color={DARK} strokeWidth={1.8} aria-hidden />}
              </span>
            )}
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={type.cardTitleM}>{row.title}</div>
              {row.bank && <div style={{ ...type.meta, marginTop: 2 }}>{row.bank}</div>}
              {row.meta && <div style={{ ...type.meta, marginTop: 2 }}>{row.meta}</div>}
            </div>
            {row.href && (
              <span aria-hidden style={{ width: 32, height: 32, borderRadius: "50%", background: DARK, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <MapPin size={15} strokeWidth={2} color="#FFFFFF" />
              </span>
            )}
          </>
        );
        const label = `Open ${row.title} ATM${row.meta ? ` at ${row.meta}` : ""} in Maps`;
        return row.href ? (
          <a key={row.id} href={row.href} target="_blank" rel="noopener noreferrer" aria-label={label} data-testid="guide-atm-row" style={style}>
            {inner}
          </a>
        ) : (
          <div key={row.id} data-testid="guide-atm-row" style={style}>{inner}</div>
        );
      })}
    </div>
  </div>
);

/** Name on the left, short note on the right, 52px rows. */
export const NetworksCard = ({ rows }: { rows: GuideInfoRow[] }) => (
  <div style={side}>
    <div style={{ ...whiteCard, padding: "0 16px" }}>
      {rows.map((r, i) => (
        <div
          key={r.title}
          style={{
            height: 52, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
            borderTop: i === 0 ? "none" : `1px solid ${LINE}`,
          }}
        >
          <span style={type.cardTitleM}>{r.title}</span>
          {r.value && <span style={{ ...type.meta, whiteSpace: "nowrap" }}>{r.value}</span>}
        </div>
      ))}
    </div>
  </div>
);

/** `stacked` puts each bold title on its own line with the text below it. */
export const NumberedTipsCard = ({ tips, stacked }: { tips: GuideTip[]; stacked?: boolean }) => (
  <div style={side}>
    <ol style={{ ...whiteCard, padding: 16, margin: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 14 }}>
      {tips.map((t, i) => (
        <li key={t.lead} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <span
            aria-hidden
            style={{
              width: 26, height: 26, borderRadius: "50%", background: PANEL, flexShrink: 0, display: "flex",
              alignItems: "center", justifyContent: "center", ...type.meta, fontWeight: 700, color: INK, lineHeight: 1,
            }}
          >
            {i + 1}
          </span>
          <span style={{ ...type.body, paddingTop: 1, ...(stacked ? { display: "flex", flexDirection: "column", gap: 0 } : {}) }}>
            <strong style={{ fontWeight: 700, color: INK, display: stacked ? "block" : undefined }}>{t.lead}</strong>
            {stacked ? <span>{t.text}</span> : <>{"\u00a0"}{t.text}</>}
          </span>
        </li>
      ))}
    </ol>
  </div>
);

/** One row per word: the word, its meaning, and an example line when there is one. */
export const WordListCard = ({ words }: { words: GuideWord[] }) => (
  <div style={side}>
    <div style={{ ...whiteCard, padding: "4px 16px" }}>
      {words.map((w, i) => (
        <div key={w.word} data-testid="guide-word" style={{ padding: "12px 0", borderTop: i === 0 ? "none" : `1px solid ${LINE}` }}>
          <div style={type.overlayTitle}>{w.word}</div>
          <div style={{ ...type.body, marginTop: 2 }}>{w.meaning}</div>
          {w.example && <div style={{ ...type.meta, fontStyle: "italic", marginTop: 4 }}>{w.example}</div>}
        </div>
      ))}
    </div>
  </div>
);

export const NotePanel = ({ note }: { note: GuideNote }) => {
  const Icon = GUIDE_ICONS[note.icon];
  return (
    <div style={side}>
      <div style={{ background: PANEL, borderRadius: 16, padding: "14px 16px", display: "flex", gap: 12, alignItems: "flex-start" }}>
        <Icon size={20} strokeWidth={1.75} color={DARK} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <div style={type.cardTitleM}>{note.title}</div>
          <div style={{ ...type.body, marginTop: 2 }}>{note.text}</div>
        </div>
      </div>
    </div>
  );
};

/** White card of plain text. */
export const TextCard = ({ children }: { children: ReactNode }) => (
  <div style={side}>
    <div style={{ ...whiteCard, padding: 16, ...type.body }}>{children}</div>
  </div>
);

const TILE = 138;
const tileLink: CSSProperties = { width: TILE, flexShrink: 0, textDecoration: "none", transition: "transform 150ms ease-out", display: "block" };

/** The home page's square listing tiles, ending in the brown View All tile. Hidden when nothing matches. */
export const ListingTileRow = ({ rule, label }: { rule: GuideListingRule; label: string }) => {
  const { data } = useGuideListings(rule);
  const verifiedIds = useVerifiedListingIds(data?.listings.map((l: any) => l.id));
  if (!data?.listings.length) return null;
  return (
    <div className="scrollbar-hide" data-testid={`guide-tiles-${rule.key}`} style={{ overflowX: "auto", paddingLeft: 20 }}>
      <div style={{ display: "flex", gap: 4, paddingRight: 20 }}>
        {data.listings.map((l: any) => {
          const image = listingImage(l, "homepage");
          return (
            <Link key={l.id} to={`/listing/${l.id}`} {...press(0.98)} style={tileLink}>
              <div style={{ position: "relative", width: "100%", aspectRatio: "1 / 1", borderRadius: 16, overflow: "hidden", background: FALLBACK, marginBottom: 8 }}>
                {image && <img src={image} alt={l.title} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />}
                {verifiedIds.has(l.id) && <VerifiedCardMark size="tile" />}
              </div>
              <div {...noTitleCaseProps(l)} style={{ ...type.cardTitleS, marginBottom: 2, wordBreak: "break-word" }}>{getDisplayTitle(l)}</div>
            </Link>
          );
        })}
        <Link to={data.viewAllHref} aria-label={`View All ${label}`} {...press(0.98)} style={tileLink}>
          <div style={{ width: "100%", aspectRatio: "1 / 1", borderRadius: 16, background: DARK, marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ ...type.cardTitleM, color: "#FFFFFF" }}>View All</span>
          </div>
        </Link>
      </div>
    </div>
  );
};

/** A tap-through season card, opening on the current South African season. */
export const SeasonTabsCard = ({ seasons }: { seasons: GuideSeason[] }) => {
  const [selectedName, setSelectedName] = useState(currentSeasonName);
  const selected = seasons.find((s) => s.name === selectedName) ?? seasons[0];

  return (
    <div style={side}>
      <div data-testid="guide-season-tabs" style={{ ...whiteCard, padding: 6 }}>
        <div role="tablist" aria-label="Seasons" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 4, background: PANEL, borderRadius: 12, padding: 4 }}>
          {seasons.map((s) => {
            const on = s.name === selected.name;
            return (
              <button
                key={s.name}
                type="button"
                role="tab"
                id={`season-tab-${s.name.toLowerCase()}`}
                aria-selected={on}
                aria-controls="season-panel"
                onClick={() => setSelectedName(s.name)}
                style={{
                  height: 44, border: "none", borderRadius: 9, padding: "0 4px", cursor: "pointer",
                  background: on ? DARK : "transparent", color: on ? "#FFFFFF" : INK,
                  fontFamily: HN, fontSize: 13, ...tab(on),
                }}
              >
                {s.name}
              </button>
            );
          })}
        </div>
        <div
          role="tabpanel"
          id="season-panel"
          aria-labelledby={`season-tab-${selected.name.toLowerCase()}`}
          data-testid="guide-season-panel"
          style={{ padding: "18px 12px 14px" }}
        >
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
            <div>
              <div style={type.meta}>{selected.months}</div>
              <div style={{ marginTop: 6, fontFamily: NOHEMI, fontSize: 48, fontWeight: 550, lineHeight: 1, letterSpacing: "-0.02em", color: INK }}>{selected.average}</div>
              <div style={{ ...type.label, marginTop: 6 }}>Average Temperature</div>
            </div>
            <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
              <div style={{ minWidth: 52, boxSizing: "border-box", borderRadius: 12, padding: "8px 10px", background: PANEL, textAlign: "center" }}>
                <div style={type.label}>Low</div>
                <div style={{ marginTop: 2, fontFamily: HN, fontSize: 15, fontWeight: 700, color: INK }}>{selected.low}</div>
              </div>
              <div style={{ minWidth: 52, boxSizing: "border-box", borderRadius: 12, padding: "8px 10px", background: DARK, textAlign: "center" }}>
                <div style={{ ...type.label, color: "rgba(255,255,255,0.8)" }}>High</div>
                <div style={{ marginTop: 2, fontFamily: HN, fontSize: 15, fontWeight: 700, color: "#FFFFFF" }}>{selected.high}</div>
              </div>
            </div>
          </div>
          <div style={{ ...type.body, marginTop: 16, paddingTop: 14, borderTop: `1px solid ${LINE}` }}>{selected.text}</div>
          {selected.badge && <Badge style={{ marginTop: 12 }}>{selected.badge}</Badge>}
        </div>
      </div>
    </div>
  );
};

const Badge = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <div style={{ display: "flex", ...style }}>
    <span style={{ ...type.label, color: "#FFFFFF", background: DARK, borderRadius: 999, padding: "5px 10px" }}>{children}</span>
  </div>
);

/** Packing groups with icon headers and a tick per item. */
export const PackListCard = ({ groups }: { groups: GuidePackGroup[] }) => (
  <div style={{ ...side, display: "flex", flexDirection: "column", gap: 12 }}>
    {groups.map((group) => {
      const Icon = GUIDE_ICONS[group.icon];
      return (
        <div key={group.label} data-testid="guide-pack-card" style={{ ...whiteCard, padding: "6px 16px 8px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0 12px", borderBottom: `1px solid ${LINE}` }}>
            <div style={{ width: 40, height: 40, flexShrink: 0, borderRadius: 12, background: PANEL, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon aria-hidden size={20} strokeWidth={1.75} color={DARK} />
            </div>
            <div style={type.overlayTitle}>{group.label}</div>
          </div>
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {group.items.map((item, index) => (
              <li key={item} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "11px 0", borderBottom: index === group.items.length - 1 ? "none" : `1px solid ${LINE}` }}>
                <Check aria-hidden size={20} strokeWidth={1.8} color={DARK} style={{ flexShrink: 0, marginTop: 1 }} />
                <span style={type.body}>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      );
    })}
  </div>
);

/** A tick per row, or a small filled dot for symptom lists. */
export const ChecklistCard = ({ items, marker = "check" }: { items: string[]; marker?: "check" | "dot" }) => (
  <div style={side}>
    <ul style={{ ...whiteCard, padding: 16, margin: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
      {items.map((item) => (
        <li key={item} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          {marker === "check" ? (
            <Check aria-hidden size={20} strokeWidth={1.8} color={DARK} style={{ flexShrink: 0, marginTop: 1 }} />
          ) : (
            <span aria-hidden style={{ width: 20, height: 22, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: DARK }} />
            </span>
          )}
          <span style={type.body}>{item}</span>
        </li>
      ))}
    </ul>
  </div>
);

/** InfoRowsCard whose rows dial: the number in bold, then a round brown phone button. */
export const CallRowsCard = ({ rows }: { rows: GuideCallRow[] }) => (
  <div style={side}>
    <div style={{ ...whiteCard, padding: "4px 16px" }}>
      {rows.map((r, i) => (
        <a
          key={r.title}
          href={dialHref(r.number) ?? undefined}
          aria-label={`Call ${r.title} on ${r.number}`}
          data-testid="guide-call-row"
          style={{
            minHeight: 56, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
            padding: "8px 0", borderTop: i === 0 ? "none" : `1px solid ${LINE}`, textDecoration: "none",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={type.cardTitleM}>{r.title}</div>
            {r.meta && <div style={{ ...type.meta, marginTop: 2 }}>{r.meta}</div>}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
            <span style={{ ...type.body, fontWeight: 700, color: INK, whiteSpace: "nowrap" }}>{r.number}</span>
            <span aria-hidden style={{ width: 32, height: 32, borderRadius: "50%", background: DARK, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Phone size={15} strokeWidth={2} color="#FFFFFF" />
            </span>
          </div>
        </a>
      ))}
    </div>
  </div>
);

/** A product with its photo (admin image slot), formats, badge and where to buy it. */
export const ProductCards = ({ products }: { products: GuideProduct[] }) => {
  const { data: images = {} } = useTouristsCornerImages();
  return (
    <div style={{ ...side, display: "flex", flexDirection: "column", gap: 8 }}>
      {products.map((p) => (
        <div key={p.slot} data-testid="guide-product" style={{ ...whiteCard, padding: 12, display: "flex", gap: 14, alignItems: "flex-start" }}>
          <div style={{ width: 96, minHeight: 96, alignSelf: "stretch", position: "relative", borderRadius: 12, overflow: "hidden", background: p.image ? "#FFFFFF" : PANEL, flexShrink: 0 }}>
            {(images[p.slot] || p.image) && <img src={images[p.slot] || p.image} alt={p.name} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", display: "block" }} />}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={type.overlayTitle}>{p.name}</div>
            <div style={{ ...type.meta, marginTop: 2 }}>{p.formats}</div>
            <Badge style={{ marginTop: 6 }}>{p.badge}</Badge>
            <div style={{ ...type.label, color: INK, marginTop: 10 }}>{p.whereLabel}</div>
            <div style={{ ...type.meta, marginTop: 2 }}>{p.where}</div>
          </div>
        </div>
      ))}
    </div>
  );
};

/** The full-width brown button (See All Words): `to` stays in the app, `href` opens in the browser. */
export const GuideButton = ({ label, to, href, arrow }: { label: string; to?: string; href?: string; arrow?: boolean }) => {
  const style: CSSProperties = {
    height: 48, borderRadius: 999, background: DARK, color: "#FFFFFF", display: "flex", alignItems: "center",
    justifyContent: "center", gap: 8, textDecoration: "none", transition: "transform 150ms ease-out", ...type.button, fontWeight: 600,
  };
  const content = arrow ? <>{label}<ArrowUpRight size={16} strokeWidth={2} aria-hidden /></> : label;
  return (
    <div style={side}>
      {to
        ? <Link to={to} {...press(0.97)} style={style}>{content}</Link>
        : <a href={href} target="_blank" rel="noopener noreferrer" {...press(0.97)} style={style}>{content}</a>}
    </div>
  );
};

/** The brown card that opens another guide page: plane on the left, chevron on the right. */
export const GuideLinkCard = ({ link }: { link: GuideLink }) => (
  <div style={side}>
    <Link
      to={link.to}
      data-testid="guide-link-card"
      {...press(0.98)}
      style={{
        display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderRadius: 16, background: DARK,
        boxShadow: "0 6px 16px rgba(66,51,36,0.18)", textDecoration: "none", transition: "transform 150ms ease-out",
      }}
    >
      <span aria-hidden style={{ width: 40, height: 40, borderRadius: "50%", background: "rgba(255,255,255,0.14)", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Plane size={20} strokeWidth={1.75} color="#FFFFFF" />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ ...type.cardTitleM, color: "#FFFFFF", display: "block" }}>{link.title}</span>
        <span style={{ ...type.meta, color: "rgba(255,255,255,0.75)", display: "block", marginTop: 2 }}>{link.meta}</span>
      </span>
      <span aria-hidden style={{ width: 32, height: 32, borderRadius: "50%", background: "#FFFFFF", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <ChevronRight size={18} strokeWidth={2} color={DARK} />
      </span>
    </Link>
  </div>
);

/** One white card per airline: logo (admin image slot), name, routes, a short note and its website. */
export const AirlineCards = ({ airlines }: { airlines: GuideAirline[] }) => {
  const { data: images = {} } = useTouristsCornerImages();
  return (
    <div style={{ ...side, display: "flex", flexDirection: "column", gap: 16 }}>
      {airlines.map((a) => {
        // An admin upload wins; otherwise the logo that ships with the page, shown whole on white.
        const logo = images[a.slot] ?? a.image;
        const bundled = !images[a.slot] && !!a.image;
        return (
        <div key={a.slot} data-testid="guide-airline" style={{ ...whiteCard, padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, overflow: "hidden", background: bundled ? "#FFFFFF" : FALLBACK, border: bundled ? `1px solid ${LINE}` : undefined, boxSizing: "border-box", flexShrink: 0 }}>
              {logo && <img src={logo} alt={`${a.name} logo`} style={{ width: "100%", height: "100%", objectFit: bundled ? "contain" : "cover", display: "block" }} />}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={type.overlayTitle}>{a.name}</div>
            </div>
            {a.badge && <Badge style={{ marginLeft: "auto" }}>{a.badge}</Badge>}
          </div>
          <div style={{ marginTop: 12 }}>
            {a.rows.map((r) => (
              <div key={r.title} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "10px 0", borderTop: `1px solid ${LINE}` }}>
                <div style={{ minWidth: 0 }}>
                  <div style={type.cardTitleM}>{r.title}</div>
                  {r.meta && <div style={{ ...type.meta, marginTop: 2 }}>{r.meta}</div>}
                </div>
                {r.value && <div style={{ ...type.body, whiteSpace: "nowrap", flexShrink: 0 }}>{r.value}</div>}
              </div>
            ))}
          </div>
          <p style={{ ...type.body, margin: 0, paddingTop: 12, borderTop: `1px solid ${LINE}` }}>{a.text}</p>
          <a
            href={a.href}
            target="_blank"
            rel="noopener noreferrer"
            style={{ ...type.body, fontSize: 13, fontWeight: 600, color: DARK, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4, marginTop: 12 }}
          >
            {a.site} <ArrowUpRight aria-hidden size={15} strokeWidth={2} />
          </a>
        </div>
        );
      })}
    </div>
  );
};
