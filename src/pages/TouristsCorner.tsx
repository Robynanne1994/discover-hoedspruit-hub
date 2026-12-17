import { type CSSProperties, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { Car, Map, Wallet, HeartPulse, Sun, Smartphone, Clock, MessageCircle, Phone, type LucideIcon } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import Seo from "@/components/Seo";
import HomeSectionHead from "@/components/home/HomeSectionHead";
import { BODY_INK, INK, SECTION_INSET, type } from "@/lib/type";
import { useTouristsCornerImages } from "@/hooks/useTouristsCornerImages";
import {
  DAY_TRIPS, PLAN_YOUR_STAY, TOURISTS_CORNER_PATH, TOURISTS_HERO, TOURISTS_INTRO, TOURISTS_LINGO, TOURISTS_LINGO_HREF,
  TOURISTS_NUMBERS, TOURISTS_TILES, dialHref, type TouristTileIcon,
} from "@/lib/touristsCorner";

const PAGE_BG = "#E6E0CC";
const FALLBACK = "#F4EFE3";
const DARK = "#423324";
const PANEL = "#F5F0E8";
const LINE = "rgba(26,26,26,0.10)";
const SECTION_GAP = 44;
// The home Upcoming Events cards' gradient.
const GRADIENT = "linear-gradient(180deg, rgba(0,0,0,0.10) 0%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.72) 100%)";

const ICONS: Record<TouristTileIcon, LucideIcon> = { Car, Map, Wallet, HeartPulse, Sun, Smartphone, Clock, MessageCircle };

const press = (scale: number) => ({
  onPointerDown: (e: PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = `scale(${scale})`),
  onPointerUp: (e: PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = "scale(1)"),
  onPointerLeave: (e: PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = "scale(1)"),
});

const pillStyle: CSSProperties = {
  position: "absolute", padding: "4px 9px", borderRadius: 999, background: "rgba(255,255,255,0.94)",
  ...type.label, color: INK, lineHeight: 1, whiteSpace: "nowrap",
};
const coverImg: CSSProperties = { width: "100%", height: "100%", objectFit: "cover", display: "block" };
const whiteCard: CSSProperties = { background: "#FFFFFF", borderRadius: 16, overflow: "hidden" };

const TouristsCorner = () => {
  const { data: images = {} } = useTouristsCornerImages();

  return (
    <div style={{ minHeight: "100vh", background: PAGE_BG, paddingBottom: "var(--nav-clearance)" }}>
      <Seo
        title="Tourists Corner — Hello Hoedspruit"
        description="Everything you need for your stay in Hoedspruit, from getting here to what to tip your ranger."
        path={TOURISTS_CORNER_PATH}
      />
      <PageHeader title="Tourists Corner" />

      <div style={{ paddingTop: 20, display: "flex", flexDirection: "column", gap: SECTION_GAP }}>
        {/* Intro, hero and quick tiles read as one opening block */}
        <section style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <p style={{ ...type.body, margin: 0, padding: "0 20px" }}>{TOURISTS_INTRO}</p>

          <div style={{ padding: "0 20px" }}>
            <Link
              to={TOURISTS_HERO.href}
              data-testid="tourists-hero"
              {...press(0.98)}
              style={{
                position: "relative", display: "block", height: 200, borderRadius: 16, overflow: "hidden",
                background: FALLBACK, textDecoration: "none", transition: "transform 150ms ease-out",
              }}
            >
              {images[TOURISTS_HERO.slot] && <img src={images[TOURISTS_HERO.slot]} alt="" style={coverImg} />}
              <div style={{ position: "absolute", inset: 0, background: GRADIENT }} />
              <div style={{ ...pillStyle, top: 12, left: 12 }}>{TOURISTS_HERO.pill}</div>
              <div style={{ position: "absolute", left: 14, right: 14, bottom: 14 }}>
                <div style={{ ...type.overlayTitle, color: "#FFFFFF" }}>{TOURISTS_HERO.title}</div>
                <div style={{ ...type.meta, marginTop: 4, color: "rgba(255,255,255,0.88)" }}>{TOURISTS_HERO.meta}</div>
              </div>
            </Link>
          </div>

          <div style={{ padding: "0 20px", display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 4 }}>
            {TOURISTS_TILES.map(({ label, icon, href }) => {
              const Icon = ICONS[icon];
              return (
                <Link
                  key={label}
                  to={href}
                  {...press(0.97)}
                  style={{
                    background: "#ffffff", borderRadius: 16, padding: "16px 4px 12px", display: "flex",
                    flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8,
                    textDecoration: "none", transition: "transform 150ms ease-out", textAlign: "center",
                  }}
                >
                  <Icon size={26} color="#1A1A1A" strokeWidth={1.4} />
                  <span style={{ ...type.meta, color: BODY_INK }}>{label}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <section>
          <HomeSectionHead primary="Plan Your Stay" actionHref={TOURISTS_CORNER_PATH} />
          <div className="scrollbar-hide" style={{ overflowX: "auto", paddingLeft: 20 }}>
            <div style={{ display: "flex", gap: 8, paddingRight: 20 }}>
              {PLAN_YOUR_STAY.map((c) => (
                <Link
                  key={c.slot}
                  to={c.href}
                  {...press(0.98)}
                  style={{
                    position: "relative", width: 144, height: 192, flexShrink: 0, background: FALLBACK,
                    borderRadius: 14, overflow: "hidden", textDecoration: "none",
                    transition: "transform 150ms ease-out", display: "block",
                  }}
                >
                  {images[c.slot] && <img src={images[c.slot]} alt="" loading="lazy" style={coverImg} />}
                  <div style={{ position: "absolute", inset: 0, background: GRADIENT }} />
                  {c.pill && <div style={{ ...pillStyle, top: 8, left: 8 }}>{c.pill}</div>}
                  <div style={{ position: "absolute", left: 10, right: 10, bottom: 10 }}>
                    <div style={{ ...type.cardTitleS, color: "#ffffff" }}>{c.title}</div>
                    {c.meta && (
                      <div style={{ ...type.meta, marginTop: 4, color: "rgba(255,255,255,0.88)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {c.meta}
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section>
          <HomeSectionHead primary="Day Trips" actionHref={TOURISTS_CORNER_PATH} />
          <div className="scrollbar-hide" style={{ overflowX: "auto", paddingLeft: 20 }}>
            <div style={{ display: "flex", gap: 4, paddingRight: 20 }}>
              {DAY_TRIPS.map((c) => (
                <Link
                  key={c.slot}
                  to={c.href}
                  {...press(0.98)}
                  style={{ width: 138, flexShrink: 0, textDecoration: "none", transition: "transform 150ms ease-out", display: "block" }}
                >
                  <div style={{ position: "relative", width: "100%", aspectRatio: "1 / 1", borderRadius: 16, overflow: "hidden", background: FALLBACK, marginBottom: 8 }}>
                    {images[c.slot] && <img src={images[c.slot]} alt="" loading="lazy" style={coverImg} />}
                  </div>
                  <div style={{ ...type.cardTitleS, marginBottom: 2, wordBreak: "break-word" }}>{c.title}</div>
                  {c.meta && <div style={{ ...type.meta, marginBottom: 3 }}>{c.meta}</div>}
                </Link>
              ))}
              <Link
                to={TOURISTS_CORNER_PATH}
                aria-label="View All Day Trips"
                {...press(0.98)}
                style={{ width: 138, flexShrink: 0, textDecoration: "none", transition: "transform 150ms ease-out", display: "block" }}
              >
                <div style={{ width: "100%", aspectRatio: "1 / 1", borderRadius: 16, background: DARK, marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <span style={{ ...type.cardTitleM, color: "#FFFFFF" }}>View All</span>
                </div>
              </Link>
            </div>
          </div>
        </section>

        <section style={{ padding: `0 ${SECTION_INSET}px` }}>
          <p style={{ ...type.sectionEyebrow, marginTop: 0 }}>Save these numbers</p>
          <div style={whiteCard}>
            {TOURISTS_NUMBERS.map((row, i) => {
              const href = dialHref(row.number);
              const rowStyle: CSSProperties = {
                display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
                padding: "14px 16px", textDecoration: "none", borderTop: i === 0 ? "none" : `1px solid ${LINE}`,
              };
              const inner = (
                <>
                  <span style={{ ...type.cardTitleM, fontWeight: 400, color: BODY_INK }}>{row.label}</span>
                  {row.number && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                      <span style={type.cardTitleM}>{row.number}</span>
                      <Phone size={16} strokeWidth={1.75} color={DARK} />
                    </span>
                  )}
                </>
              );
              return href ? (
                <a key={row.label} href={href} aria-label={`Call ${row.label} on ${row.number}`} style={rowStyle}>{inner}</a>
              ) : (
                <div key={row.label} style={rowStyle}>{inner}</div>
              );
            })}
          </div>
        </section>

        <section style={{ padding: `0 ${SECTION_INSET}px` }}>
          <p style={{ ...type.sectionEyebrow, marginTop: 0 }}>Talk like a local</p>
          <div style={{ ...whiteCard, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
            {TOURISTS_LINGO.map((l) => (
              <div key={l.word} style={{ background: PANEL, borderRadius: 12, padding: "12px 14px", ...type.body }}>
                <span style={{ fontWeight: 700, color: INK }}>{l.word}</span>
                <span> · {l.meaning}</span>
              </div>
            ))}
            <Link
              to={TOURISTS_LINGO_HREF}
              {...press(0.97)}
              style={{
                marginTop: 4, height: 48, borderRadius: 999, background: DARK, color: "#FFFFFF",
                display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none",
                transition: "transform 150ms ease-out", ...type.button, fontWeight: 600,
              }}
            >
              See All Words
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
};

export default TouristsCorner;
