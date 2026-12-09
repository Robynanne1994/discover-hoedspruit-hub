import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Baby,
  Banknote,
  Calendar,
  CalendarClock,
  CalendarPlus,
  Check,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  Heart,
  Mail,
  MapPin,
  Navigation,
  NotebookPen,
  Phone,
  ReceiptText,
  Send,
  Share2,
  Pencil,
  Sparkles,
  TicketX,
  Utensils,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import OccasionEditDialog from "@/components/admin/OccasionEditDialog";
import BottomNav from "@/components/BottomNav";
import ImageLightbox from "@/components/ImageLightbox";
import LocationMap from "@/components/LocationMap";
import Seo from "@/components/Seo";
import BackArrowIcon from "@/components/ui/BackArrowIcon";
import InstagramIcon from "@/components/ui/InstagramIcon";
import { useIsFavourited, useToggleFavourite } from "@/hooks/useFavourites";
import { useRequireAuth } from "@/hooks/useGuestAuth";
import { useShare } from "@/hooks/useShare";
import { bookingActionLabel, bookingRowLabel } from "@/lib/bookingLink";
import { formatEventDateRange } from "@/lib/eventDates";
import { parseSocials } from "@/lib/eventSocials";
import { formatSAPhone } from "@/lib/formatPhone";
import { eventImage, LISTING_IMAGE_COLUMNS, listingImage } from "@/lib/imageFallback";
import { renderListingRichText } from "@/lib/listingRichText";
import { directionsHref as buildDirectionsHref, isSurroundsLocation } from "@/lib/locationDirections";
import { isNativeApp, nativePlatform } from "@/lib/nativeBridge";
import {
  formatIsoDateLong,
  getOccasionBookingRows,
  getOccasionStatus,
  getOccasionTimeSlots,
  isOccasionBookingClosed,
  occasionStatusLabel,
  parseMenuLines,
} from "@/lib/occasionDetail";
import { isOccasionActive } from "@/lib/occasionVisibility";
import { copyToClipboard } from "@/lib/share";
import { useSuppressStatusBarCover } from "@/lib/statusBarCoverVisibility";
import { HOEDSPRUIT_CENTRE, resolveLocation, type ResolvedLocation } from "@/lib/tileMap";
import { metaRow, MUTED, tab as tabStyle, type } from "@/lib/type";
import type { Tables } from "@/integrations/supabase/types";

type Occasion = Tables<"occasions">;
type TabKey = "about" | "details" | "menu" | "contact" | "booking" | "gallery" | "location";

const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif";

const C = {
  bg: "#E6E0CC",
  surface: "#ffffff",
  ivory: "#f5f0e8",
  border: "#E8E4DF",
  divider: "#EDE9E3",
  heading: "#1A1A1A",
  text: "#2b2420",
  muted: MUTED,
  primary: "#715a3d",
  accent: "#B8916A",
  dark: "#423324",
  soft: "#EEE9DA",
};

const WhatsAppIcon = ({ size = 18, color = C.primary, ...props }: { size?: number; color?: string } & React.SVGProps<SVGSVGElement>) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true" {...props}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.693.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.83 9.83 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.82 11.82 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.88 11.88 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 0 0-3.48-8.413Z" />
  </svg>
);

const FacebookIcon = ({ size = 18, color = C.primary, ...props }: { size?: number; color?: string } & React.SVGProps<SVGSVGElement>) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z" />
  </svg>
);

const pressScale = (s = "0.98") => ({
  onPointerDown: (e: React.PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = `scale(${s})`),
  onPointerUp: (e: React.PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = "scale(1)"),
  onPointerLeave: (e: React.PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = "scale(1)"),
});

const headStyle: React.CSSProperties = { margin: "0 0 12px", ...type.sectionTitle, textTransform: "none" };
const cardStyle: React.CSSProperties = { background: C.surface, borderRadius: 20, border: "none" };
const categoryLineStyle: React.CSSProperties = { marginBottom: 8, ...type.label, lineHeight: 1.4, color: "#715A3D" };
const floatBtn: React.CSSProperties = {
  width: 40, height: 40, borderRadius: 999, background: "#FFFFFF", border: "none", cursor: "pointer",
  display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 8px rgba(0,0,0,0.18)",
};

const pad = (n: number) => String(n).padStart(2, "0");
const toIcsDate = (d: Date) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
const escIcs = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

const resolveCalendarRange = (o: Occasion): { start: Date; end: Date } | null => {
  const startDateStr = o.start_date || o.date;
  if (!startDateStr) return null;
  const startTime = (o.start_time || "00:00").slice(0, 5);
  const start = new Date(`${startDateStr}T${startTime}:00`);
  if (isNaN(start.getTime())) return null;
  const endDateStr = o.end_date || startDateStr;
  const endTime = (o.end_time || "").slice(0, 5);
  let end = endTime ? new Date(`${endDateStr}T${endTime}:00`) : new Date(start.getTime() + 60 * 60 * 1000);
  if (isNaN(end.getTime())) end = new Date(start.getTime() + 60 * 60 * 1000);
  return { start, end };
};

const buildIcs = (o: Occasion): string | null => {
  const range = resolveCalendarRange(o);
  if (!range) return null;
  const now = new Date();
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Hello Hoedspruit//Occasions//EN",
    "BEGIN:VEVENT",
    `UID:${o.id}@hellohoedspruit`,
    `DTSTAMP:${toIcsDate(now)}`,
    `DTSTART:${toIcsDate(range.start)}`,
    `DTEND:${toIcsDate(range.end)}`,
    `SUMMARY:${escIcs(o.title || "")}`,
    o.description ? `DESCRIPTION:${escIcs(o.description)}` : "",
    o.location ? `LOCATION:${escIcs(o.location)}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean).join("\r\n");
};

const buildGoogleCalUrl = (o: Occasion): string | null => {
  const range = resolveCalendarRange(o);
  if (!range) return null;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: o.title || "",
    dates: `${toIcsDate(range.start)}/${toIcsDate(range.end)}`,
  });
  if (o.description) params.set("details", o.description.replace(/<[^>]*>/g, ""));
  if (o.location) params.set("location", o.location.replace(/<[^>]*>/g, ""));
  return `https://www.google.com/calendar/render?${params.toString()}`;
};

const addToCalendar = async (o: Occasion) => {
  if (isNativeApp()) {
    const range = resolveCalendarRange(o);
    if (!range) { toast.error("This occasion has no start date."); return; }
    try {
      const { CapacitorCalendar } = await import("@ebarooni/capacitor-calendar");
      if (nativePlatform() === "android") await CapacitorCalendar.requestFullCalendarAccess();
      await CapacitorCalendar.createEventWithPrompt({
        title: o.title || "Occasion",
        startDate: range.start.getTime(),
        endDate: range.end.getTime(),
        location: o.location || undefined,
        notes: o.description ? o.description.replace(/<[^>]*>/g, "") : undefined,
      });
      return;
    } catch (err) {
      const msg = (err as { message?: string })?.message?.toLowerCase() || "";
      if (msg.includes("cancel") || msg.includes("dismiss")) return;
      const url = buildGoogleCalUrl(o);
      if (url) window.open(url, "_blank", "noopener,noreferrer");
      else toast.error("Couldn't add this occasion to your calendar.");
      return;
    }
  }
  const ua = navigator.userAgent || "";
  const isAppleMobile = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && "ontouchend" in document);
  if (isAppleMobile) {
    const ics = buildIcs(o);
    if (!ics) { toast.error("This occasion has no start date."); return; }
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(o.title || "occasion").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const url = buildGoogleCalUrl(o);
  if (!url) { toast.error("This occasion has no start date."); return; }
  window.open(url, "_blank", "noopener,noreferrer");
};

const formatTime = (time: string | null) => {
  if (!time) return null;
  const [h, m] = time.split(":");
  const hour = parseInt(h, 10);
  if (isNaN(hour)) return time;
  const ampm = hour >= 12 ? "PM" : "AM";
  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${displayHour}:${String(m || "00").padStart(2, "0")} ${ampm}`;
};

const formatExternalUrl = (raw: string) =>
  /^https?:\/\//i.test(raw) ? raw : `https://${raw.replace(/^\/+/, "")}`;

const OccasionDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabKey>("about");
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [mapPlace, setMapPlace] = useState<ResolvedLocation | null>(null);
  const { isAdmin } = useAuth();
  const [editOpen, setEditOpen] = useState(false);

  const { data: occasion, isLoading } = useQuery({
    queryKey: ["occasion-detail", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("occasions")
        .select("*")
        .eq("is_active", true)
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      if (!data || !isOccasionActive(data)) return null;
      return data as Occasion;
    },
    enabled: !!id,
  });

  useSuppressStatusBarCover(!isLoading && !!occasion);

  const linkedListingId = occasion?.linked_listing_id || null;
  const { data: hostListing } = useQuery({
    queryKey: ["occasion-host-listing", linkedListingId],
    queryFn: async () => {
      const { data: listing } = await supabase
        .from("listings")
        .select(`id, title, category_id, ${LISTING_IMAGE_COLUMNS}`)
        .eq("is_active", true)
        .eq("id", linkedListingId!)
        .maybeSingle();
      if (!listing) return null;
      let categoryTitle: string | null = null;
      const { data: junctions } = await supabase
        .from("listing_categories")
        .select("category_id")
        .eq("listing_id", listing.id)
        .limit(1);
      const catId = junctions?.[0]?.category_id || listing.category_id;
      if (catId) {
        const { data: cat } = await supabase.from("categories").select("title").eq("id", catId).maybeSingle();
        categoryTitle = cat?.title || null;
      }
      return {
        id: listing.id,
        title: listing.title,
        image: listingImage(listing, "search"),
        category: categoryTitle,
      };
    },
    enabled: !!linkedListingId,
  });

  const isFavourited = useIsFavourited(id || "", "occasion");
  const toggleFavourite = useToggleFavourite();
  const requireAuth = useRequireAuth();
  const share = useShare();

  const handleToggleFavourite = () => {
    if (!id) return;
    if (!requireAuth("save favourites")) return;
    toggleFavourite.mutate({ itemId: id, itemType: "occasion", currentlyFavourited: isFavourited });
  };

  const handleShare = () => {
    share({
      title: occasion?.title || "Hello Hoedspruit",
      text: occasion?.description || undefined,
      url: `/occasions/${id}`,
    });
  };

  useEffect(() => {
    if (!occasion) return;
    setMapPlace(null);
    let cancelled = false;
    resolveLocation({
      googleMapsLink: occasion.google_maps_link,
      location: occasion.location,
      title: occasion.title,
    })
      .then((place) => { if (!cancelled) setMapPlace(place); })
      .catch(() => { if (!cancelled) setMapPlace({ coords: HOEDSPRUIT_CENTRE, precise: false }); });
    return () => { cancelled = true; };
  }, [occasion]);

  useEffect(() => {
    if (!occasion) return;
    const hasAbout = !!(occasion.description?.trim() || occasion.linked_listing_id || occasion.linked_listing?.trim());
    if (hasAbout) setTab("about");
    else setTab("details");
  }, [occasion]);

  if (isLoading || !occasion) {
    return (
      <div style={{ minHeight: "100vh", background: C.bg, fontFamily: FONT, color: C.text }}>
        <div style={{ padding: "var(--header-top) 16px 0" }}>
          <button
            onClick={() => navigate(-1)}
            aria-label="Back"
            style={{
              width: 40, height: 40, borderRadius: "50%", background: "#FFFFFF", border: "none", padding: 0,
              cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
            }}
          >
            <BackArrowIcon size={18} color="#1A1A1A" />
          </button>
        </div>
        <div style={{ padding: "80px 20px", textAlign: "center", color: C.muted, fontSize: 14 }}>
          {isLoading ? "Loading..." : "Occasion not found."}
        </div>
      </div>
    );
  }

  const heroImage = eventImage(occasion, "detail");
  const tags = (occasion.tags ?? []).map((t) => t.trim()).filter(Boolean);
  const dateDisplay = formatEventDateRange(occasion, { long: true }) || null;
  const timeSlots = getOccasionTimeSlots(occasion);
  const startTimeRaw = (occasion.start_time || "").trim();
  const endTimeRaw = (occasion.end_time || "").trim();
  const startTimeFmt = startTimeRaw ? formatTime(startTimeRaw) : null;
  const endTimeFmt = /^late$/i.test(endTimeRaw) ? "Late" : endTimeRaw && endTimeRaw !== startTimeRaw ? formatTime(endTimeRaw) : null;
  const singleTimeDisplay = startTimeFmt ? `${startTimeFmt}${endTimeFmt ? ` – ${endTimeFmt}` : ""}` : (endTimeFmt || null);
  const titleSheetTime = timeSlots.length > 0 ? "Multiple times" : singleTimeDisplay;

  const status = getOccasionStatus(occasion);
  const isPast = status === "past";
  const bookingsClosed = isOccasionBookingClosed(occasion);
  const directionsHref = buildDirectionsHref({ mapsLink: occasion.google_maps_link, location: occasion.location });
  const canAddToCal = !!resolveCalendarRange(occasion);

  const socialPairs = parseSocials(occasion.social_media_link, occasion.social_media_label).filter((p) => p.link);
  const socialLink = socialPairs[0]?.link || null;
  const bookingEntries = getOccasionBookingRows(occasion);
  const firstBooking = bookingEntries[0] ?? null;
  const bookingDeadlineDisplay = formatIsoDateLong(occasion.booking_deadline);
  const galleryImages = (occasion.gallery_images ?? []).filter((u) => u && u.trim());
  const dietaryOptions = (occasion.dietary_options ?? []).map((s) => s.trim()).filter(Boolean);
  const notes = (occasion.notes ?? []).map((s) => s.trim()).filter(Boolean);
  const priceNotes = (occasion.price_notes ?? []).map((s) => s.trim()).filter(Boolean);
  const includedItems = (occasion.included ?? []).map((s) => s.trim()).filter(Boolean);
  const menuLines = parseMenuLines(occasion.menu_text);
  const menuLink = (occasion.menu_link || "").trim() ? formatExternalUrl(occasion.menu_link!.trim()) : null;

  const iconFor = (t: string) => t === "email" ? Mail : t === "phone" ? Phone : t === "whatsapp" ? WhatsAppIcon : ExternalLink;

  const actions = [
    firstBooking && {
      key: "booking",
      label: bookingsClosed ? "Bookings closed" : bookingActionLabel(firstBooking.type),
      href: firstBooking.href,
      Icon: iconFor(firstBooking.type),
      ext: firstBooking.external,
      disabled: bookingsClosed,
    },
    socialLink && {
      key: "social",
      label: /facebook\.com|fb\.com/i.test(socialLink) ? "Facebook" : /instagram\.com/i.test(socialLink) ? "Instagram" : "Website",
      href: socialLink,
      Icon: /facebook\.com|fb\.com/i.test(socialLink) ? FacebookIcon : /instagram\.com/i.test(socialLink) ? InstagramIcon : Globe,
      ext: true,
    },
    directionsHref && { key: "directions", label: "Directions", href: directionsHref, Icon: Send, ext: true },
    canAddToCal && { key: "calendar", label: "Calendar", onClick: () => addToCalendar(occasion), Icon: CalendarPlus },
  ].filter(Boolean) as Array<{ key: string; label: string; href?: string; onClick?: () => void; Icon: any; ext?: boolean; disabled?: boolean }>;

  const ActionBtn = ({ a }: { a: typeof actions[number] }) => {
    const disabled = a.disabled;
    const filled = !disabled && a.key === "booking";
    const fg = disabled ? C.muted : filled ? "#FFFFFF" : C.heading;
    const baseStyle: React.CSSProperties = {
      flex: 1, minWidth: 0, display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      gap: 6, padding: "12px 6px", borderRadius: 18,
      background: disabled ? C.ivory : filled ? C.dark : C.surface,
      border: "none", color: fg, textDecoration: "none",
      cursor: disabled ? "not-allowed" : "pointer", ...type.tabActive,
      boxShadow: disabled ? "none" : filled ? "0 6px 16px rgba(66,51,36,0.28)" : "0 4px 14px rgba(43,36,32,0.10)",
      transition: "transform 150ms ease-out",
    };
    const inner = (
      <>
        <a.Icon size={20} strokeWidth={1.75} color={fg} />
        <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>{a.label}</span>
      </>
    );
    if (disabled) return <div style={baseStyle} aria-disabled="true">{inner}</div>;
    if (a.onClick) return <button type="button" onClick={a.onClick} style={baseStyle} {...pressScale()}>{inner}</button>;
    return <a href={a.href} {...(a.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})} style={baseStyle} {...pressScale()}>{inner}</a>;
  };

  const sectionHeading = (label: string) => <h2 style={{ ...headStyle, margin: "0 0 14px" }}>{label}</h2>;

  // "Label: time" with the label a touch bolder than the body text.
  const slotText = (item: string): React.ReactNode => {
    const idx = item.indexOf(": ");
    if (idx <= 0) return item;
    return <><span style={{ fontWeight: 500 }}>{item.slice(0, idx)}:</span>{item.slice(idx + 1)}</>;
  };

  const bulletList = (items: string[], color = C.text, render: (item: string) => React.ReactNode = (x) => x) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {items.map((item, i) => (
        <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
          <span style={{ flexShrink: 0, width: 6, height: 6, borderRadius: 999, background: C.primary, marginTop: 8 }} />
          <span style={{ whiteSpace: "pre-line", flex: 1, minWidth: 0, fontFamily: FONT, fontSize: 14, fontWeight: 400, color }}>{render(item)}</span>
        </div>
      ))}
    </div>
  );

  // Build rows for Details tab
  const detailRows: Array<{ Icon: any; label: string; value: React.ReactNode; compact?: boolean }> = [];
  if (dateDisplay) detailRows.push({ Icon: Calendar, label: "Date", value: dateDisplay, compact: true });
  if (timeSlots.length > 0) {
    detailRows.push({ Icon: Clock, label: "Time Slots", compact: timeSlots.length === 1, value: timeSlots.length === 1 ? slotText(timeSlots[0]) : bulletList(timeSlots, C.heading, slotText) });
  } else if (singleTimeDisplay) {
    detailRows.push({ Icon: Clock, label: "Time", value: singleTimeDisplay, compact: true });
  }
  if (occasion.occasion?.trim()) {
    detailRows.push({ Icon: Sparkles, label: "Occasion", value: occasion.occasion.trim(), compact: true });
  }
  if (dietaryOptions.length > 0) {
    detailRows.push({ Icon: Utensils, label: "Dietary Options", compact: dietaryOptions.length === 1, value: dietaryOptions.length === 1 ? dietaryOptions[0] : bulletList(dietaryOptions) });
  }
  if (notes.length > 0) {
    detailRows.push({ Icon: NotebookPen, label: "Notes", compact: notes.length === 1, value: notes.length === 1 ? <span style={{ whiteSpace: "pre-line" }}>{notes[0]}</span> : bulletList(notes) });
  }

  const pricingSections: Array<{ Icon: any; label: string; body: React.ReactNode; compact?: boolean }> = [];
  if (occasion.price?.trim()) {
    pricingSections.push({ Icon: Banknote, label: "Price", compact: true, body: occasion.price.trim() });
  }
  if (occasion.price_child?.trim()) {
    pricingSections.push({ Icon: Baby, label: "Kids Price", compact: true, body: occasion.price_child.trim() });
  }
  if (priceNotes.length > 0) {
    pricingSections.push({
      Icon: ReceiptText, label: "Price Notes", compact: priceNotes.length === 1,
      body: priceNotes.length === 1 ? priceNotes[0] : bulletList(priceNotes),
    });
  }
  if (includedItems.length > 0) {
    pricingSections.push({
      Icon: Check, label: "What's Included",
      body: (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {includedItems.map((item, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ flexShrink: 0, width: 24, height: 24, borderRadius: 999, background: "#f5f0e8", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                <Check size={14} strokeWidth={2} color={C.primary} />
              </span>
              <div style={{ flex: 1, minWidth: 0, fontFamily: FONT, fontSize: 14, fontWeight: 400, color: C.heading, wordBreak: "break-word" }}>{item}</div>
            </div>
          ))}
        </div>
      ),
    });
  }

  // Contact rows
  const contactRows: Array<{ Icon: any; label: string; custom?: boolean; value: string; href: string; external?: boolean }> = [];
  const pipes = (v?: string | null) => (v ?? "").split("|").map((x) => x.trim());
  const pairs = (vals?: string | null, labels?: string | null) => {
    const ls = pipes(labels);
    return pipes(vals).map((v, i) => ({ v, l: ls[i] ?? "" })).filter((x) => x.v);
  };
  pairs(occasion.contact_phone, occasion.phone_label).forEach(({ v: p, l }) => {
    contactRows.push({ Icon: Phone, label: l || "Phone", custom: !!l, value: formatSAPhone(p), href: `tel:${p.replace(/\s/g, "")}` });
  });
  pairs(occasion.contact_whatsapp, occasion.whatsapp_label).forEach(({ v, l }) => {
    const clean = v.replace(/[^0-9]/g, "");
    const intl = clean.startsWith("0") ? `27${clean.slice(1)}` : clean;
    contactRows.push({ Icon: WhatsAppIcon, label: l || "WhatsApp", custom: !!l, value: "Chat on WhatsApp", href: `https://wa.me/${intl}`, external: true });
  });
  pairs(occasion.contact_email, occasion.email_label).forEach(({ v: em, l }) => {
    contactRows.push({ Icon: Mail, label: l || "Email", custom: !!l, value: em, href: `mailto:${em}`, external: true });
  });
  socialPairs.forEach(({ link, label }) => {
    const isFb = /facebook\.com|fb\.com/i.test(link);
    const isIg = /instagram\.com/i.test(link);
    const SocialIcon = isFb ? FacebookIcon : isIg ? InstagramIcon : Globe;
    const defaultLabel = isFb ? "Facebook" : isIg ? "Instagram" : "Website";
    contactRows.push({ Icon: SocialIcon, label: label || defaultLabel, value: label || link, href: link, external: true });
  });

  // Tab visibility — hide any tab with nothing in it
  const hasHost = !!(hostListing || occasion.linked_listing?.trim());
  const hasAbout = !!(occasion.description?.trim() || hasHost);
  const hasDetails = detailRows.length > 0 || pricingSections.length > 0;
  const hasMenu = menuLines.length > 0 || !!menuLink;
  const hasContact = contactRows.length > 0;
  const hasBooking = bookingEntries.length > 0 || !!bookingDeadlineDisplay || !occasion.booking_required;
  const hasGallery = galleryImages.length > 0;
  const hasLocation = !!(occasion.location?.trim() || occasion.google_maps_link?.trim());

  const visibleTabs: Array<{ k: TabKey; label: string }> = [
    hasAbout && { k: "about" as const, label: "About" },
    hasDetails && { k: "details" as const, label: "Details" },
    hasMenu && { k: "menu" as const, label: "Menu" },
    hasContact && { k: "contact" as const, label: "Contact" },
    hasBooking && { k: "booking" as const, label: "Booking" },
    hasGallery && { k: "gallery" as const, label: "Gallery" },
    hasLocation && { k: "location" as const, label: "Location" },
  ].filter(Boolean) as Array<{ k: TabKey; label: string }>;

  const activeTab: TabKey = visibleTabs.some((t) => t.k === tab) ? tab : (visibleTabs[0]?.k ?? "details");

  const renderCardRows = (rows: Array<{ Icon: any; label: string; value: React.ReactNode; compact?: boolean }>) => (
    <div style={{ ...cardStyle, overflow: "hidden" }}>
      {rows.map((r, i) => {
        const isLast = i === rows.length - 1;
        if (r.compact) {
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", borderBottom: isLast ? undefined : `1px solid ${C.divider}` }}>
              <r.Icon size={18} strokeWidth={1.5} color={C.primary} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 400, textTransform: "uppercase", letterSpacing: "0.08em", color: C.muted }}>{r.label}</div>
                <div style={{ fontSize: 14, fontWeight: 400, color: C.heading, wordBreak: "break-word" }}>{r.value}</div>
              </div>
            </div>
          );
        }
        return (
          <div key={i} style={{ padding: 18, borderBottom: isLast ? undefined : `1px solid ${C.divider}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, paddingBottom: 4, marginBottom: 6 }}>
              <r.Icon size={16} strokeWidth={1.5} color={C.primary} />
              <h3 style={{ ...type.eyebrow, margin: 0, flex: 1 }}>{r.label}</h3>
            </div>
            <div style={{ fontFamily: FONT, fontSize: 14, fontWeight: 400, color: C.heading, wordBreak: "break-word" }}>{r.value}</div>
          </div>
        );
      })}
    </div>
  );

  const renderAbout = () => {
    const desc = (occasion.description || "").trim();
    const hostName = hostListing?.title || occasion.linked_listing?.trim() || "";
    const HostTag: any = hostListing ? Link : "div";
    const hostProps = hostListing ? { to: `/listing/${hostListing.id}` } : {};
    return (
      <div style={{ padding: "16px 20px 20px" }}>
        {desc && (
          <>
            <h2 style={{ ...headStyle, marginBottom: 14 }}>About</h2>
            <div style={{ ...cardStyle, padding: "18px 20px" }}>{renderListingRichText(desc)}</div>
          </>
        )}
        {hostName && (
          <div style={{ marginTop: desc ? 28 : 0 }}>
            <h2 style={{ ...headStyle, marginBottom: 14 }}>Hosted by</h2>
            <div style={{ ...cardStyle, overflow: "hidden" }}>
              <HostTag
                {...hostProps}
                style={{
                  display: "flex", alignItems: "center", gap: 14, background: C.surface,
                  padding: "14px 16px", textDecoration: "none", color: "inherit",
                }}
              >
                {hostListing?.image ? (
                  <img src={hostListing.image} alt={hostName} style={{ width: 48, height: 48, borderRadius: 999, objectFit: "cover", flexShrink: 0 }} />
                ) : (
                  <div style={{ width: 48, height: 48, borderRadius: 999, background: C.ivory, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <span style={{ fontFamily: FONT, fontSize: 18, color: C.muted }}>{hostName.charAt(0).toUpperCase()}</span>
                  </div>
                )}
                <div style={{ minWidth: 1, flex: 1 }}>
                  <div style={{ fontFamily: FONT, fontSize: 14, fontWeight: 700, color: C.heading }}>{hostName}</div>
                </div>
                {hostListing && <ChevronRight size={18} color={C.primary} style={{ flexShrink: 0 }} />}
              </HostTag>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderDetails = () => (
    <div style={{ padding: "16px 20px 20px" }}>
      {detailRows.length > 0 && (
        <>
          {sectionHeading("Occasion Details")}
          {renderCardRows(detailRows)}
        </>
      )}
      {pricingSections.length > 0 && (
        <div style={{ marginTop: detailRows.length > 0 ? 20 : 0 }}>
          {sectionHeading("Pricing")}
          {renderCardRows(pricingSections.map((s) => ({ Icon: s.Icon, label: s.label, value: s.body, compact: s.compact })))}
        </div>
      )}
    </div>
  );

  const renderMenu = () => (
    <div style={{ padding: "16px 20px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
      <h2 style={{ ...headStyle, margin: 0 }}>Menu</h2>
      {menuLines.length > 0 && (
        <div style={{ ...cardStyle, padding: "18px 20px" }}>
          {menuLines.map((line, i) => {
            if (line.kind === "blank") return <div key={i} style={{ height: 10 }} />;
            if (line.kind === "heading") {
              return (
                <div
                  key={i}
                  style={{
                    fontFamily: FONT, fontSize: 15, fontWeight: 700, color: C.heading,
                    marginTop: i === 0 ? 0 : 8, marginBottom: 4,
                  }}
                >
                  {line.text}
                </div>
              );
            }
            return (
              <div key={i} style={{ ...type.body, margin: "0 0 4px" }}>
                {line.segments.map((seg, j) =>
                  seg.bold
                    ? <strong key={j} style={{ fontWeight: 700, color: C.heading }}>{seg.text}</strong>
                    : <span key={j}>{seg.text}</span>,
                )}
              </div>
            );
          })}
        </div>
      )}
      {menuLink && (
        <a
          href={menuLink}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
            height: 48, borderRadius: 999, background: C.dark, color: "#FFFFFF",
            textDecoration: "none", fontFamily: FONT, fontSize: 15, fontWeight: 600,
            boxShadow: "0 6px 16px rgba(66,51,36,0.24)",
          }}
          {...pressScale()}
        >
          <span>View Full Menu</span>
          <ExternalLink size={16} strokeWidth={1.75} color="#FFFFFF" />
        </a>
      )}
    </div>
  );

  const renderContact = () => (
    <div style={{ padding: "16px 20px 20px" }}>
      {sectionHeading("Contact")}
      <div style={{ ...cardStyle, padding: "4px 20px" }}>
        {contactRows.map((r, i) => (
          <a
            key={i}
            href={r.href}
            {...(r.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            style={{
              display: "flex", alignItems: "center", gap: 14, padding: "14px 0",
              textDecoration: "none", borderTop: i === 0 ? "none" : `1px solid ${C.divider}`,
            }}
          >
            <r.Icon size={18} strokeWidth={1.5} color={C.primary} />
            <div style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 400, color: C.heading, wordBreak: "break-word" }}>
              {r.custom && (
                <div style={{ fontSize: 10, fontWeight: 400, letterSpacing: "0.08em", textTransform: "uppercase", color: C.muted, marginBottom: 2 }}>
                  {r.label}
                </div>
              )}
              {r.value}
            </div>
            <ArrowUpRight size={16} color={C.muted} />
          </a>
        ))}
      </div>
    </div>
  );

  const renderBooking = () => {
    const notRequiredOnly = !occasion.booking_required && bookingEntries.length === 0 && !bookingDeadlineDisplay;
    return (
      <div style={{ padding: "16px 20px 20px" }}>
        {sectionHeading("Booking Details")}
        <div style={{ ...cardStyle, padding: "4px 20px" }}>
          {notRequiredOnly ? (
            <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 0" }}>
              <TicketX size={18} strokeWidth={1.5} color={C.primary} />
              <div style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 400, color: C.heading }}>
                Booking is not required.
              </div>
            </div>
          ) : (
            <>
              {bookingDeadlineDisplay && (
                <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 0", opacity: bookingsClosed ? 0.55 : 1 }}>
                  <CalendarClock size={18} strokeWidth={1.5} color={bookingsClosed ? C.muted : C.primary} />
                  <div style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 400, color: bookingsClosed ? C.muted : C.heading }}>
                    <div style={{ fontSize: 10, fontWeight: 400, letterSpacing: "0.08em", textTransform: "uppercase", color: C.muted, marginBottom: 2 }}>
                      Book by
                    </div>
                    {bookingsClosed ? `Bookings closed (${bookingDeadlineDisplay})` : bookingDeadlineDisplay}
                  </div>
                </div>
              )}
              {bookingEntries.map((b, idx) => {
                const Icon = iconFor(b.type);
                const rowLabel = b.label || bookingRowLabel(b.type);
                const rowValue = bookingsClosed
                  ? "Bookings closed"
                  : b.label || (b.type === "phone" ? formatSAPhone(b.link) : b.type === "whatsapp" ? "Chat on WhatsApp" : b.link);
                const hasBorderTop = idx > 0 || !!bookingDeadlineDisplay;
                const inner = (
                  <>
                    <Icon size={18} strokeWidth={1.5} color={bookingsClosed ? C.muted : C.primary} />
                    <div style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 400, color: bookingsClosed ? C.muted : C.heading, wordBreak: "break-word" }}>
                      <div style={{ fontSize: 10, fontWeight: 400, letterSpacing: "0.08em", textTransform: "uppercase", color: C.muted, marginBottom: 2 }}>
                        {rowLabel}
                      </div>
                      {rowValue}
                    </div>
                    {!bookingsClosed && <ArrowUpRight size={16} color={C.muted} />}
                  </>
                );
                const style: React.CSSProperties = {
                  display: "flex", alignItems: "center", gap: 14, padding: "14px 0", textDecoration: "none",
                  opacity: bookingsClosed ? 0.5 : 1,
                  borderTop: hasBorderTop ? "1px solid rgba(26,26,26,0.08)" : undefined,
                };
                if (!bookingsClosed) {
                  return (
                    <a key={idx} href={b.href} {...(b.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} style={style}>
                      {inner}
                    </a>
                  );
                }
                return <div key={idx} style={{ ...style, cursor: "not-allowed" }} aria-disabled="true">{inner}</div>;
              })}
              {!occasion.booking_required && bookingEntries.length === 0 && (
                <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 0", borderTop: bookingDeadlineDisplay ? "1px solid rgba(26,26,26,0.08)" : undefined }}>
                  <TicketX size={18} strokeWidth={1.5} color={C.primary} />
                  <div style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 400, color: C.heading }}>
                    Booking is not required.
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  const renderGallery = () => (
    <div style={{ padding: "16px 20px 20px" }}>
      {sectionHeading("Gallery")}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
        {galleryImages.map((url, i) => (
          <button
            key={i}
            type="button"
            onClick={() => { setLightboxIndex(i); setLightboxOpen(true); }}
            style={{ aspectRatio: "1 / 1", borderRadius: 12, overflow: "hidden", background: C.ivory, border: "none", padding: 0, cursor: "pointer" }}
            aria-label={`Open image ${i + 1}`}
          >
            <img src={url} alt={`${occasion.title} ${i + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  );

  const renderLocation = () => {
    const isSurrounds = isSurroundsLocation(occasion.location);
    const addressText = occasion.location || null;
    const mapHref = directionsHref || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(occasion.location || occasion.title)}`;
    const copyAddress = async () => {
      if (!addressText) return;
      const ok = await copyToClipboard(addressText);
      if (ok) toast.success("Address copied");
      else toast.error("Couldn't copy the address");
    };
    const LocationRow = ({ Icon, label, value, onClick, href, first }: { Icon: any; label: string; value: string; onClick?: () => void; href?: string; first?: boolean }) => {
      const inner = (
        <>
          <span style={{ width: 40, height: 40, borderRadius: "50%", background: C.soft, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Icon size={17} strokeWidth={1.75} color={C.primary} />
          </span>
          <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
            <span style={{ ...type.label, display: "block", marginBottom: 3 }}>{label}</span>
            <span style={{ display: "block", fontFamily: FONT, fontSize: 15, color: C.heading, wordBreak: "break-word" }}>{value}</span>
          </span>
          {href && <ArrowUpRight size={16} color={C.muted} style={{ flexShrink: 0 }} />}
        </>
      );
      const rowStyle: React.CSSProperties = {
        display: "flex", alignItems: "center", gap: 14, width: "100%", padding: "16px 0", textDecoration: "none",
        background: "none", border: "none", cursor: "pointer", borderTop: first ? "none" : `1px solid ${C.divider}`,
      };
      return href
        ? <a href={href} target="_blank" rel="noopener noreferrer" style={rowStyle}>{inner}</a>
        : <button type="button" onClick={onClick} style={rowStyle}>{inner}</button>;
    };

    return (
      <div style={{ padding: "16px 20px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
        <h2 style={{ ...headStyle, margin: 0 }}>Location</h2>
        <div style={{ ...cardStyle, padding: isSurrounds ? "20px 22px" : 0, overflow: "hidden" }}>
          {isSurrounds ? (
            <div style={{ fontFamily: FONT, fontSize: 15, color: C.heading }}>Hoedspruit &amp; Surrounds</div>
          ) : (
            <>
              <div style={{ borderRadius: "16px 16px 0 0", overflow: "hidden" }}>
                <LocationMap coords={mapPlace?.coords ?? null} precise={mapPlace?.precise ?? true} href={mapHref} label={occasion.title} pinColor={C.primary} />
              </div>
              <div style={{ padding: "14px 20px 16px" }}>
                {occasion.location && <div style={type.cardTitleL}>{occasion.location}</div>}
              </div>
            </>
          )}
        </div>
        {!isSurrounds && (
          <div style={{ ...cardStyle, padding: "0 20px" }}>
            <LocationRow first Icon={Navigation} label="Directions" value="Open in Google Maps" href={mapHref} />
            {addressText && <LocationRow Icon={Copy} label="COPY ADDRESS" value={addressText} onClick={copyAddress} />}
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ minHeight: "100vh", background: C.bg, paddingBottom: actions.length > 0 ? "calc(var(--nav-clearance) + 90px)" : "var(--nav-clearance)", fontFamily: FONT, color: C.text }}>
      <Seo
        title={`${occasion.title} — Hello Hoedspruit`}
        description={
          (occasion.description ? occasion.description.replace(/<[^>]*>/g, "").trim() : "") ||
          `${occasion.title} in Hoedspruit. Occasion details, dates and how to book on Hello Hoedspruit.`
        }
        path={`/occasions/${occasion.id}`}
        image={heroImage || undefined}
        type="article"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Event",
          name: occasion.title,
          description: occasion.description ? occasion.description.replace(/<[^>]*>/g, "").trim().slice(0, 500) : undefined,
          image: heroImage || undefined,
          startDate: occasion.start_date || occasion.date || undefined,
          endDate: occasion.end_date || undefined,
          eventStatus: "https://schema.org/EventScheduled",
          eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
          location: {
            "@type": "Place",
            name: occasion.location || "Hoedspruit",
            address: { "@type": "PostalAddress", addressLocality: "Hoedspruit", addressCountry: "ZA" },
          },
          url: `https://hello-hoedspruit-hub.lovable.app/occasions/${occasion.id}`,
        }}
      />

      {/* Hero (4:3) with floating action buttons */}
      <div style={{ position: "relative", width: "100%", aspectRatio: "4 / 3", background: "#DDD6C0", overflow: "hidden" }}>
        {heroImage && (
          <img src={heroImage} alt={occasion.title} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        )}
        <button
          onClick={() => navigate(-1)}
          aria-label="Back"
          style={{ ...floatBtn, position: "absolute", top: "var(--overlay-top)", left: 16, zIndex: 2 }}
        >
          <BackArrowIcon size={20} color={C.heading} />
        </button>
        <div style={{ position: "absolute", top: "var(--overlay-top)", right: 16, zIndex: 2, display: "flex", alignItems: "center", gap: 8 }}>
          <button onClick={handleShare} aria-label="Share" style={floatBtn}>
            <Share2 size={20} strokeWidth={1.6} color={C.heading} />
          </button>
          <button onClick={handleToggleFavourite} aria-label={isFavourited ? "Unsave" : "Save"} style={floatBtn}>
            <Heart size={20} strokeWidth={2} color={isFavourited ? "#715a3d" : C.primary} fill={isFavourited ? "#715a3d" : "none"} />
          </button>
          {isAdmin && (
            <button onClick={() => setEditOpen(true)} aria-label="Edit" style={floatBtn}>
              <Pencil size={18} strokeWidth={1.6} color={C.heading} />
            </button>
          )}
        </div>
      </div>

      {/* Title sheet */}
      <div style={{ position: "relative", zIndex: 3, background: C.surface, borderRadius: "28px 28px 0 0", marginTop: -28, padding: "22px 20px 0" }}>
        {tags.length > 0 && (
          <div style={categoryLineStyle}>
            {tags.map((t, i) => (
              <span key={i}>
                {i > 0 && <span style={{ color: C.accent, margin: "0 6px" }}>·</span>}
                {t}
              </span>
            ))}
          </div>
        )}

        <h1 style={{ ...type.pageTitle, margin: 0 }}>{occasion.title}</h1>

        {dateDisplay && (
          <div style={{ marginTop: 10, display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <span style={{ width: 8, height: 8, borderRadius: 999, flexShrink: 0, background: isPast ? C.muted : "#2b7f3f" }} />
            <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: "0.01em", color: isPast ? C.muted : "#2b7f3f" }}>
              {occasionStatusLabel(status)}
            </span>
            <span style={{ fontSize: 13, color: MUTED }}>· {dateDisplay}</span>
          </div>
        )}

        {titleSheetTime && (
          <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 6, ...type.meta }}>
            <Clock size={14} color={MUTED} strokeWidth={1.75} style={{ flexShrink: 0 }} />
            <span>{titleSheetTime}</span>
          </div>
        )}

        {occasion.location && (
          <a
            href={directionsHref || undefined}
            target="_blank"
            rel="noopener noreferrer"
            style={{ marginTop: 8, ...metaRow, alignItems: "center", ...type.meta, textDecoration: "none" }}
          >
            <MapPin size={14} color={MUTED} strokeWidth={1.75} style={{ flexShrink: 0, alignSelf: "center" }} />
            <span>{occasion.location}</span>
          </a>
        )}
      </div>

      {visibleTabs.length > 0 && (
        <>
          <nav
            style={{
              position: "sticky", top: 0, zIndex: 30, background: C.surface,
              borderBottom: "1px solid rgba(112,90,61,0.14)", display: "flex",
              padding: "12px 12px 0", overflowX: "auto",
            }}
            className="scrollbar-hide"
          >
            {visibleTabs.map(({ k, label }) => {
              const active = activeTab === k;
              return (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  style={{
                    flex: 1, background: "none", border: "none", cursor: "pointer",
                    padding: "14px 10px", whiteSpace: "nowrap", ...tabStyle(active),
                    color: active ? C.heading : MUTED,
                    borderBottom: `2px solid ${active ? C.heading : "transparent"}`,
                    marginBottom: -1,
                  }}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          <section style={{ background: C.bg }}>
            {activeTab === "about" && hasAbout && renderAbout()}
            {activeTab === "details" && hasDetails && renderDetails()}
            {activeTab === "menu" && hasMenu && renderMenu()}
            {activeTab === "contact" && hasContact && renderContact()}
            {activeTab === "booking" && hasBooking && renderBooking()}
            {activeTab === "gallery" && hasGallery && renderGallery()}
            {activeTab === "location" && hasLocation && renderLocation()}
          </section>
        </>
      )}

      {actions.length > 0 && (
        <div
          style={{
            position: "fixed", bottom: "calc(74px + var(--safe-bottom) + 10px)",
            left: "50%", transform: "translateX(-50%)", zIndex: 40,
            width: "100%", maxWidth: 480, padding: "0 14px", boxSizing: "border-box",
            display: "flex", gap: 8,
          }}
        >
          {actions.map((a) => <ActionBtn key={a.key} a={a} />)}
        </div>
      )}

      <ImageLightbox
        images={galleryImages}
        initialIndex={lightboxIndex}
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        alt={occasion.title}
      />

      {isAdmin && <OccasionEditDialog occasion={occasion} open={editOpen} onOpenChange={setEditOpen} />}

      <BottomNav />
    </div>
  );
};

export default OccasionDetail;