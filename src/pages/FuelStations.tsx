import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Building2, Fuel, MapPin, Navigation, Phone, X, type LucideIcon } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import Seo from "@/components/Seo";
import SuggestEditSheet from "@/components/SuggestEditSheet";
import { GuideLabelled } from "@/components/tourists/GuideBlocks";
import { useAuth } from "@/hooks/useAuth";
import { useActiveFuelStations } from "@/hooks/useActiveFuelStations";
import {
  fuelBrandLabel, fuelDistanceLabel, fuelStationGroups, fuelStationMapsHref, fuelStationTelHref,
  type PublicFuelStation,
} from "@/lib/fuelStations";
import { BODY_INK, HN, MUTED, NOHEMI, type } from "@/lib/type";
import { FUEL_STATION_IMAGE_WIDTH, FUEL_STATION_IMAGE_HEIGHT } from "@/lib/fuelStationImage";

const DARK = "#423324";
const PANEL = "#F5F0E8";
const LINE = "rgba(26,26,26,0.08)";

/** Brown circle with a white icon, then the text: `size` 18 on rows, 24 in the sheet. */
const IconLine = ({ Icon, size, children, clamp }: { Icon: LucideIcon; size: 18 | 24; children: ReactNode; clamp?: boolean }) => (
  <div style={{ display: "flex", alignItems: clamp ? "center" : "flex-start", gap: size === 18 ? 6 : 10, minWidth: 0 }}>
    <span aria-hidden style={{ width: size, height: size, flexShrink: 0, borderRadius: "50%", background: DARK, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Icon size={size === 18 ? 10 : 12} color="#FFFFFF" strokeWidth={2.4} />
    </span>
    <span style={clamp
      ? { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }
      : { minWidth: 0, paddingTop: size === 24 ? 2 : 0, overflowWrap: "anywhere" }}>{children}</span>
  </div>
);

const StationRow = ({ station, first, onOpen }: { station: PublicFuelStation; first: boolean; onOpen: () => void }) => {
  const location = station.location?.trim();
  const distance = fuelDistanceLabel(station.distance_from_hoedspruit_km);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const image = station.image_url?.trim();
  return (
    <button type="button" data-testid="fuel-station-row" onClick={onOpen} aria-label={`Open ${station.title} details`} style={{
      display: "flex", gap: 12, padding: "12px 0", width: "100%", textAlign: "left", background: "transparent",
      border: "none", borderTop: first ? "none" : `1px solid ${LINE}`, cursor: "pointer", fontFamily: HN,
    }}>
      <span aria-hidden data-testid="fuel-station-image" style={{ width: FUEL_STATION_IMAGE_WIDTH, height: FUEL_STATION_IMAGE_HEIGHT, flexShrink: 0, borderRadius: 12, overflow: "hidden", background: PANEL, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {image && failedImage !== image
          ? <img src={image} alt="" loading="lazy" onError={() => setFailedImage(image)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          : <Fuel size={22} color={DARK} strokeWidth={1.8} />}
      </span>
      <span style={{ flex: 1, minWidth: 0, height: FUEL_STATION_IMAGE_HEIGHT, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <span style={{ ...type.cardTitleM, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{station.title}</span>
        <span style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, lineHeight: 1.4, color: MUTED }}>
          <IconLine Icon={Building2} size={18} clamp>{fuelBrandLabel(station.brand)}</IconLine>
          {location && <IconLine Icon={MapPin} size={18} clamp>{location}</IconLine>}
          {distance && <IconLine Icon={Navigation} size={18} clamp>{distance}</IconLine>}
        </span>
      </span>
    </button>
  );
};

const pill: CSSProperties = {
  flex: 1, height: 48, borderRadius: 999, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
  fontFamily: HN, fontSize: 15, fontWeight: 600, textDecoration: "none", boxSizing: "border-box",
};

const StationSheet = ({ station, onClose, onSuggest }: { station: PublicFuelStation; onClose: () => void; onSuggest: () => void }) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const location = station.location?.trim();
  const distance = fuelDistanceLabel(station.distance_from_hoedspruit_km);
  const phone = station.phone?.trim();
  const tel = fuelStationTelHref(station.phone);
  return (
    <div data-testid="fuel-station-dim" onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(26,20,14,0.45)", display: "flex", alignItems: "flex-end" }}>
      <div role="dialog" aria-modal="true" aria-label={station.title} onClick={(event) => event.stopPropagation()} style={{
        width: "100%", background: "#FFFFFF", borderRadius: "24px 24px 0 0", fontFamily: HN,
        padding: "10px 20px calc(34px + env(safe-area-inset-bottom))", maxHeight: "90dvh", overflowY: "auto",
        animation: "fuel-sheet-up 250ms cubic-bezier(0.2, 0.8, 0.2, 1)",
      }}>
        <style>{`@keyframes fuel-sheet-up { from { transform: translateY(100%);} to { transform: translateY(0);} }`}</style>
        <div aria-hidden style={{ width: 40, height: 5, borderRadius: 999, background: "#DCD5C3", margin: "0 auto 16px" }} />
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontFamily: NOHEMI, fontSize: 22, fontWeight: 550, lineHeight: 1.15, letterSpacing: "-0.02em", color: "#1A1A1A", minWidth: 0, overflowWrap: "anywhere" }}>{station.title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" style={{ width: 32, height: 32, flexShrink: 0, borderRadius: "50%", background: PANEL, border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <X size={16} color="#1A1A1A" strokeWidth={2} />
          </button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 15, lineHeight: 1.4, color: BODY_INK }}>
          <IconLine Icon={Building2} size={24}>{fuelBrandLabel(station.brand)}</IconLine>
          {location && <IconLine Icon={MapPin} size={24}>{location}</IconLine>}
          {distance && <IconLine Icon={Navigation} size={24}>{distance}</IconLine>}
          {phone && <IconLine Icon={Phone} size={24}>{phone}</IconLine>}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 22 }}>
          <a href={fuelStationMapsHref(station)} target="_blank" rel="noopener noreferrer" style={{ ...pill, background: DARK, color: "#FFFFFF" }}>
            <Navigation size={16} strokeWidth={2} aria-hidden />Directions
          </a>
          {tel && (
            <a href={tel} style={{ ...pill, background: "#FFFFFF", color: DARK, border: `1.5px solid ${DARK}` }}>
              <Phone size={16} strokeWidth={2} aria-hidden />Call
            </a>
          )}
        </div>
        <button type="button" onClick={onSuggest} style={{ display: "block", margin: "16px auto 0", padding: 4, background: "transparent", border: "none", fontFamily: HN, fontSize: 13, color: MUTED, cursor: "pointer" }}>
          Suggest an Edit
        </button>
      </div>
    </div>
  );
};

const FuelStations = () => {
  const { data: stations = [], isLoading, isError } = useActiveFuelStations();
  const { user } = useAuth();
  const [openId, setOpenId] = useState<string | null>(null);
  const [suggestTitle, setSuggestTitle] = useState<string | null>(null);
  const groups = fuelStationGroups(stations);
  const open = stations.find((station) => station.id === openId) ?? null;
  return (
    <div style={{ minHeight: "100dvh", background: "#E6E0CC", paddingBottom: "var(--nav-clearance)" }}>
      <Seo title="Fuel Stations" description="Find fuel stations in Hoedspruit and surrounds, with distance from town, directions and phone numbers." path="/fuel-stations" />
      <PageHeader title="Fuel Stations" />
      <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingTop: 20 }}>
        {isLoading || isError || stations.length === 0 ? (
          <div style={{ margin: "0 20px", background: "#FFFFFF", borderRadius: 16, padding: 20 }}>
            <p role={isError ? "alert" : undefined} style={{ ...type.body, margin: 0 }}>
              {isLoading ? "Loading fuel stations…" : isError ? "Fuel stations are unavailable right now. Please try again later." : "No fuel stations listed yet."}
            </p>
          </div>
        ) : groups.map((group) => (
          <GuideLabelled key={group.label} label={group.label} labelStyle={{ fontSize: 12, color: "#2B2420", marginBottom: 6 }}>
            <div style={{ margin: "0 20px", background: "#FFFFFF", borderRadius: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.04)", padding: "4px 16px" }}>
              {group.stations.map((station, index) => (
                <StationRow key={station.id} station={station} first={index === 0} onOpen={() => setOpenId(station.id)} />
              ))}
            </div>
          </GuideLabelled>
        ))}
      </div>
      {open && <StationSheet station={open} onClose={() => setOpenId(null)} onSuggest={() => { setSuggestTitle(open.title); setOpenId(null); }} />}
      <SuggestEditSheet open={suggestTitle !== null} onClose={() => setSuggestTitle(null)} listingTitle={suggestTitle ?? ""} subject="Fuel station" currentUser={user} />
    </div>
  );
};

export default FuelStations;
