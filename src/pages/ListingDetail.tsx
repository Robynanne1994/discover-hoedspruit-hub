import InstagramIcon from "@/components/ui/InstagramIcon";
import { occasionToday } from "@/lib/occasionVisibility";
import { getOccasionStatus } from "@/lib/occasionDetail";
import { occasionDeadlineLine, occasionListDate, occasionTimeLine, visibleOccasions } from "@/lib/occasionListing";
import { socialIconFor } from "@/components/ui/SocialIcons";
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { listingImage, channelImage, eventImage } from "@/lib/imageFallback";
import { compareChannels } from "@/lib/channelOrder";
import { getDisplayTitle } from "@/lib/displayTitle";
import {
  Star, Pencil, Heart, Share2, Check, X as XIcon, Phone, Send,
  Mail, Globe, ArrowUpRight, MapPin, Navigation, ChevronRight, Clock, Copy,
  Sparkles, Coffee, Car, HeartPulse, BedDouble, PawPrint, Users, Banknote,
  ShoppingBag, CreditCard, Package, MessageCircleMore, Calendar, Wrench, Leaf,
  Tag, ClipboardList, Baby, Accessibility, Home, Sofa, Utensils, Soup, Music, Wine,
  CalendarDays, Circle,
  Download,
  UtensilsCrossed, MoreHorizontal, Store, Stethoscope, Video,
} from "lucide-react";
import { parsePractitioners, pickOptions, appointmentPolicyLines, MEDICAL_AID_OPTIONS, CONSULTATION_OPTIONS, PATIENT_OPTIONS } from "@/lib/healthMedical";
import { useAuth } from "@/hooks/useAuth";
import { useRequireAuth } from "@/hooks/useGuestAuth";
import { useShare } from "@/hooks/useShare";
import { copyToClipboard } from "@/lib/share";
import { useIsFavourited, useToggleFavourite, useListingFavouriteCount } from "@/hooks/useFavourites";
import { isRestaurantCategory, isShoppingCategory, isAccommodationCategory, isNGOCategory, isTradesCategory, isHomeGardenCategory, isWeddingsEventsCategory, isWellnessBeautyCategory, isHealthMedicalCategory } from "@/lib/categoryFields";
import BottomNav from "@/components/BottomNav";
import VerifiedBadge from "@/components/VerifiedBadge";
import { useListingVerified } from "@/lib/listingVerified";
import ImageLightbox from "@/components/ImageLightbox";
import { toast } from "sonner";
import { getWeekPublicHolidays, getSADate } from "@/lib/southAfricaHolidays";
import { upcomingSpecialHoursSets, specialHoursCover, specialHoursTitleCovering, formatSpecialDate, johannesburgDate } from "@/lib/specialHours";
import { getHoursSchedules, DEFAULT_HOURS_LABEL, formatClock12, isByAppointment, schedulePillLabel, type HoursSchedule } from "@/lib/openHours";
import { sanitizeDashes } from "@/lib/sanitizeListing";
import { formatSAPhone } from "@/lib/formatPhone";
import { collectContacts, isUsableSocialLink, isUsableWebsite, websiteHref, websiteKind } from "@/lib/contacts";
import { listingMenus, menuCardTitle } from "@/lib/listingMenus";
import { listingSocialRows, listingWebsiteRows } from "@/lib/listingSocials";
import { listingAppLinks } from "@/lib/listingAppLinks";
import { formatServiceLabel } from "@/lib/serviceLabels";
import { formatDetailLabel } from "@/lib/detailLabel";
import { restaurantDetailFields } from "@/lib/restaurantDetailFields";
import { directionsHref as buildDirectionsHref, isSurroundsLocation } from "@/lib/locationDirections";
import { fillActionBar } from "@/lib/actionBarFill";
import BackArrowIcon from "@/components/ui/BackArrowIcon";
import LocationMap from "@/components/LocationMap";
import {
  resolveLocation,
  HOEDSPRUIT_CENTRE,
  type MappableRow,
  type ResolvedLocation,
} from "@/lib/tileMap";
import { formatEventDateRange, formatEventTime, getEventSortDate } from "@/lib/eventDates";
import { DISPLAY_SECTIONS, resolveSectionMode, type DisplayMode } from "@/lib/detailsDisplayModes";
import { collectCustomRows } from "@/lib/listingCustomFields";
import { renderListingRichText } from "@/lib/listingRichText";
import { isRestaurantOptionAllowed } from "@/lib/restaurantOptions";
import { getSpecialBadge } from "@/lib/specialBadge";
import { specialDateLine } from "@/lib/specialValue";
import { specialKindOf } from "@/lib/specialKind";
import Seo from "@/components/Seo";
import { Skeleton } from "@/components/ui/skeleton";
import { MUTED, tab as tabStyle, type, metaRow, metaIcon, metaIconSolid } from "@/lib/type";
import { useSuppressStatusBarCover } from "@/lib/statusBarCoverVisibility";
import { useBusinessFeaturesEnabled } from "@/lib/businessAccess";
import ListingInfoCard from "@/components/listing/ListingInfoCard";
import { hoursRow, ratingRow, locationRow, type InfoRow } from "@/lib/listingInfoCard";


const WhatsAppIcon = ({ size = 20, color = C.primary, ...props }: { size?: number; color?: string } & React.SVGProps<SVGSVGElement>) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true" {...props}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.693.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.83 9.83 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.82 11.82 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.88 11.88 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 0 0-3.48-8.413Z" />
  </svg>
);

const FacebookIcon = ({ size = 20, color = C.primary, ...props }: { size?: number; color?: string } & React.SVGProps<SVGSVGElement>) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z" />
  </svg>
);


const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const HEAD = "'Nohemi', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const DAY_LABELS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// Design tokens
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
  open: "#2b7f3f",
  closed: "#B05B3F",
  // Soft panel that sits on the beige sheet (suggest-an-edit, icon circles)
  soft: "#EEE9DA",
  softBorder: "rgba(112,90,61,0.16)",
};

// Anything that renders like a lucide icon (including our own WhatsApp / social SVGs).
type IconComp = React.ComponentType<{ size?: string | number; strokeWidth?: string | number; color?: string; style?: React.CSSProperties }>;

// Content cards on the beige sheet: white, generously rounded, no hairline.
const cardStyle: React.CSSProperties = {
  background: C.surface,
  borderRadius: 20,
  border: "none",
};


const pressScale = (s = "0.98") => ({
  onPointerDown: (e: React.PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = `scale(${s})`),
  onPointerUp: (e: React.PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = "scale(1)"),
  onPointerLeave: (e: React.PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = "scale(1)"),
});

const toTitleCase = (s: string) =>
  s.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");


type TabKey = "about" | "hours" | "contact" | "details" | "specials" | "events" | "occasions" | "resources" | "gallery" | "menus" | "location";

const ListingDetail = () => {
  const { isAdmin, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromCategoryState = (location.state as { fromCategory?: string } | null)?.fromCategory;
  const fromCategoryQuery = new URLSearchParams(location.search).get("from") || undefined;
  const fromCategory = fromCategoryState || fromCategoryQuery;
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<TabKey>("about");
  const [detailsCatTab, setDetailsCatTab] = useState<string | null>(null);
  
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [suggestEditOpen, setSuggestEditOpen] = useState(false);
  const [moreOptionsOpen, setMoreOptionsOpen] = useState(false);
  const businessFeaturesEnabled = useBusinessFeaturesEnabled();
  const verified = useListingVerified(id);
  const [mapPlace, setMapPlace] = useState<ResolvedLocation | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [descOverflows, setDescOverflows] = useState(false);
  // Which set of hours the hours card is showing. null = follow the headline
  // (whichever set is open right now), so the card opens on the useful one.
  const [hoursTab, setHoursTab] = useState<number | null>(null);
  const descRef = useRef<HTMLDivElement>(null);

  const { data: listing, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["listing-detail", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("listings").select("*").eq("is_active", true).eq("id", id!).maybeSingle();
      if (error) throw error;
      return data ? sanitizeDashes(data) : null;
    },
    enabled: !!id,
  });

  // Landing on a different listing starts its hours card on its own headline
  // schedule, rather than on whichever tab the last listing was left showing.
  useEffect(() => { setHoursTab(null); }, [id]);

  // Computed ahead of the loading/not-found early returns below so the hook
  // it feeds (useSuppressStatusBarCover) is called on every render, loading
  // included — conditionally skipping a hook call between renders is a rules-
  // of-hooks violation, not just a style nit.
  const heroImgUrl = listing ? listingImage(listing, "detail") : null;
  const showHero = !!heroImgUrl && !heroImgError;
  useSuppressStatusBarCover(showHero);

  useEffect(() => {
    if (!listing) return;
    setMapPlace(null);
    let cancelled = false;
    const row = listing as MappableRow;
    resolveLocation({
      latitude: row.latitude,
      longitude: row.longitude,
      googleMapsLink: row.google_maps_link,
      location: listing.location,
      title: listing.title,
    })
      .then((place) => { if (!cancelled) setMapPlace(place); })
      .catch(() => { if (!cancelled) setMapPlace({ coords: HOEDSPRUIT_CENTRE, precise: false }); });
    return () => { cancelled = true; };
  }, [listing]);

  const { data: listingCategories } = useQuery({
    queryKey: ["listing-detail-categories", id],
    queryFn: async () => {
      const { data: junctions } = await supabase.from("listing_categories").select("category_id").eq("listing_id", id!);
      if (!junctions || junctions.length === 0) return [];
      const catIds = junctions.map((j: any) => j.category_id);
      const { data: cats } = await supabase.from("categories").select("id, title").in("id", catIds);
      return cats ?? [];
    },
    enabled: !!id,
  });

  const { data: listingSubcategories } = useQuery({
    queryKey: ["listing-detail-subcategories", id],
    queryFn: async () => {
      const { data: junctions } = await supabase.from("listing_subcategories").select("subcategory_id").eq("listing_id", id!);
      if (!junctions || junctions.length === 0) return [];
      const subIds = junctions.map((j: any) => j.subcategory_id);
      const { data: subs } = await supabase.from("subcategories").select("id, title").in("id", subIds);
      return subs ?? [];
    },
    enabled: !!id,
  });


  const { data: relatedSpecials } = useQuery({
    queryKey: ["listing-detail-specials", id],
    queryFn: async () => {
      const { data } = await supabase
        .from("specials")
        .select("id,title,badge_override,day_of_week,discount_type,discount_value,freebie_text,card_deal_text,image_url,valid_from,valid_until,special_type")
        .eq("business_id", id!)
        .eq("is_active", true);
      const today = new Date().toISOString().slice(0, 10);
      return (data ?? []).filter((s: any) => !s.valid_until || s.valid_until >= today);
    },
    enabled: !!id,
  });

  const { data: relatedEvents } = useQuery({
    queryKey: ["listing-detail-events", id],
    queryFn: async () => {
      const { data } = await supabase
        .from("events")
        .select("id,title,date,start_date,end_date,start_time,image_url,location")
        .eq("is_active", true)
        .eq("business_id", id!);
      const today = new Date().toISOString().slice(0, 10);
      return (data ?? []).filter((e: any) => {
        if (e.end_date) return e.end_date >= today;
        if (e.start_date) return e.start_date >= today;
        return true; // free-text date — keep
      });
    },
    enabled: !!id,
  });

  const { data: relatedOccasions } = useQuery({
    queryKey: ["listing-detail-occasions", id],
    queryFn: async () => {
      const { data } = await supabase
        .from("occasions")
        .select("*")
        .eq("is_active", true)
        .eq("linked_listing_id", id!);
      const today = occasionToday();
      return visibleOccasions((data ?? []) as any[], today).filter((o: any) => getOccasionStatus(o, today) !== "past");
    },
    enabled: !!id,
  });

  const { data: relatedChannels } = useQuery({
    queryKey: ["listing-detail-channels", id],
    queryFn: async () => {
      if (!id) return [];
      const { data, error } = await supabase
        .from("bush_telegraph_resources")
        .select("*")
        .eq("is_active", true)
        .eq("associated_business_id", id);
      if (error) throw error;
      return (data ?? []).sort(compareChannels);
    },
    enabled: !!id,
  });

  const { data: favouriteCount, isError: favouriteCountError } = useListingFavouriteCount(id);
  const isFavourited = useIsFavourited(id || "", "listing");
  const toggleFavourite = useToggleFavourite();

  const { data: displayDefaults } = useQuery({
    queryKey: ["details-display-defaults"],
    queryFn: async () => {
      const { data } = await supabase
        .from("site_content")
        .select("content")
        .eq("section", "details_display_defaults")
        .maybeSingle();
      return ((data?.content as any)?.defaults ?? {}) as Record<string, "yes_only" | "all">;
    },
  });

  const requireAuth = useRequireAuth();
  const share = useShare();

  const handleToggleFavourite = () => {
    // Guests get a dismissable bottom sheet, not a full-screen redirect.
    if (!requireAuth("save favourites")) return;
    toggleFavourite.mutate({ itemId: id!, itemType: "listing", currentlyFavourited: isFavourited });
    toast.success(isFavourited ? "Removed from saved" : "Saved!");
  };

  // Opens the phone's own share sheet (copy link + the user's apps); falls back
  // to the in-app sheet on desktop browsers that have none.
  const handleShare = () => {
    share({
      title: listing?.title || "Hello Hoedspruit",
      text: listing?.description || undefined,
      url: `/listing/${id}`,
    });
  };

  useEffect(() => {
    const hasS = (relatedSpecials?.length ?? 0) > 0;
    const hasE = (relatedEvents?.length ?? 0) > 0;
    const hasR = (relatedChannels?.length ?? 0) > 0;
    const hasO = (relatedOccasions?.length ?? 0) > 0;
    const hasG = ((listing as any)?.gallery_images?.length ?? 0) > 0;
    // "hours" is listed unconditionally: hasHours is only computed further down
    // (after the loading early return), so it cannot be read here. A listing
    // with no hours never offers the tab, and the render-level fallback below
    // already drops a stale "hours" selection to the first tab with content.
    const keys: TabKey[] = ["about", "hours", "contact", "details", ...(((listing as any)?.menus?.length ?? 0) > 0 ? ["menus" as TabKey] : []), "location", ...(hasS ? ["specials" as TabKey] : []), ...(hasE ? ["events" as TabKey] : []), ...(hasO ? ["occasions" as TabKey] : []), ...(hasR ? ["resources" as TabKey] : []), ...(hasG ? ["gallery" as TabKey] : [])];
    if (!keys.includes(tab)) setTab("about");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [relatedSpecials, relatedEvents, relatedOccasions, relatedChannels, listing, tab]);

  // Does the description need a "Read more"? Measured rather than guessed at a
  // character count, so short-but-tall copy (headings, lists) clamps correctly.
  useLayoutEffect(() => {
    if (descExpanded) return;
    const el = descRef.current;
    if (!el) { setDescOverflows(false); return; }
    setDescOverflows(el.scrollHeight - el.clientHeight > 8);
  }, [listing, tab, descExpanded]);

  if (isLoading) {
    return (
      <div style={{ minHeight: "100vh", background: C.bg, fontFamily: FONT, color: C.text, paddingBottom: "var(--nav-clearance)" }}>
        <div style={{ padding: "var(--header-top) 16px 0" }}>
          <button
            onClick={() => navigate(-1)}
            aria-label="Back"
            style={{
              width: 40, height: 40, borderRadius: "50%",
              background: "#FFFFFF", border: "none", padding: 0, cursor: "pointer",
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
            }}
          >
            <BackArrowIcon size={18} color="#1A1A1A" />
          </button>
        </div>
        <div style={{ padding: "16px 20px 0" }}>
          <Skeleton style={{ width: "100%", height: 260, borderRadius: 20, background: "rgba(0,0,0,0.06)" }} />
          <Skeleton style={{ width: "70%", height: 28, borderRadius: 8, marginTop: 20, background: "rgba(0,0,0,0.06)" }} />
          <Skeleton style={{ width: "45%", height: 14, borderRadius: 6, marginTop: 12, background: "rgba(0,0,0,0.06)" }} />
          <Skeleton style={{ width: "55%", height: 14, borderRadius: 6, marginTop: 8, background: "rgba(0,0,0,0.06)" }} />
          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            <Skeleton style={{ flex: 1, height: 44, borderRadius: 999, background: "rgba(0,0,0,0.06)" }} />
            <Skeleton style={{ flex: 1, height: 44, borderRadius: 999, background: "rgba(0,0,0,0.06)" }} />
            <Skeleton style={{ flex: 1, height: 44, borderRadius: 999, background: "rgba(0,0,0,0.06)" }} />
          </div>
          <Skeleton style={{ width: "100%", height: 120, borderRadius: 16, marginTop: 20, background: "rgba(0,0,0,0.06)" }} />
        </div>
        <BottomNav />
      </div>
    );
  }

  if (isError) {
    return (
      <div style={{ minHeight: "100vh", background: C.bg, fontFamily: FONT, color: C.text, paddingBottom: "var(--nav-clearance)" }}>
        <div style={{ padding: "var(--header-top) 16px 0" }}>
          <button
            onClick={() => navigate(-1)}
            aria-label="Back"
            style={{
              width: 40, height: 40, borderRadius: "50%",
              background: "#FFFFFF", border: "none", padding: 0, cursor: "pointer",
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
            }}
          >
            <BackArrowIcon size={18} color="#1A1A1A" />
          </button>
        </div>
        <div style={{ padding: "80px 24px", textAlign: "center" }}>
          <h2 style={{ fontFamily: HEAD, fontSize: 22, fontWeight: 550, color: C.heading, margin: "0 0 10px" }}>
            Something went wrong
          </h2>
          <p style={{ fontFamily: FONT, fontSize: 14, color: C.muted, margin: "0 0 24px", lineHeight: 1.5 }}>
            We couldn't load this listing. Please check your connection and try again.
          </p>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            style={{
              background: "#423324", color: "#fff", border: "none", borderRadius: 999,
              height: 48, padding: "0 28px", fontFamily: FONT, fontSize: 14, fontWeight: 500,
              cursor: isFetching ? "default" : "pointer", opacity: isFetching ? 0.6 : 1,
            }}
          >
            {isFetching ? "Trying…" : "Try again"}
          </button>
        </div>
        <BottomNav />
      </div>
    );
  }

  if (!listing) {
    return (
      <div style={{ minHeight: "100vh", background: C.bg, fontFamily: FONT, color: C.text, paddingBottom: "var(--nav-clearance)" }}>
        <div style={{ padding: "var(--header-top) 16px 0" }}>
          <button
            onClick={() => navigate(-1)}
            aria-label="Back"
            style={{
              width: 40, height: 40, borderRadius: "50%",
              background: "#FFFFFF", border: "none", padding: 0, cursor: "pointer",
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
            }}
          >
            <BackArrowIcon size={18} color="#1A1A1A" />
          </button>
        </div>
        <div style={{ padding: "80px 24px", textAlign: "center" }}>
          <h2 style={{ fontFamily: HEAD, fontSize: 22, fontWeight: 550, color: C.heading, margin: "0 0 10px" }}>
            Listing not found
          </h2>
          <p style={{ fontFamily: FONT, fontSize: 14, color: C.muted, margin: "0 0 24px", lineHeight: 1.5 }}>
            This listing may have been removed or the link is out of date.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 260, margin: "0 auto" }}>
            <button
              onClick={() => navigate("/")}
              style={{
                background: "#423324", color: "#fff", border: "none", borderRadius: 999,
                height: 48, padding: "0 24px", fontFamily: FONT, fontSize: 14, fontWeight: 500, cursor: "pointer",
              }}
            >
              Back to home
            </button>
            <button
              onClick={() => navigate("/categories")}
              style={{
                background: "transparent", color: "#1A1A1A", border: "1px solid #E8E4DF", borderRadius: 999,
                height: 48, padding: "0 24px", fontFamily: FONT, fontSize: 14, fontWeight: 500, cursor: "pointer",
              }}
            >
              Browse listings
            </button>
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }


  // ----- Derived data -----
  const firstCategory = listingCategories && listingCategories.length > 0 ? listingCategories[0] : null;
  const isListingRestaurant = listingCategories?.some((c) => isRestaurantCategory(c.title)) ?? false;
  const isListingShopping = listingCategories?.some((c) => isShoppingCategory(c.title)) ?? false;
  const isListingAccommodation = listingCategories?.some((c) => isAccommodationCategory(c.title)) ?? false;
  const isListingNGO = listingCategories?.some((c) => isNGOCategory(c.title)) ?? false;
  const isListingTrades = listingCategories?.some((c) => isTradesCategory(c.title)) ?? false;
  const isListingHomeGarden = listingCategories?.some((c) => isHomeGardenCategory(c.title)) ?? false;
  const isListingWeddingsEvents = listingCategories?.some((c) => isWeddingsEventsCategory(c.title)) ?? false;
  const isListingWellnessBeauty = listingCategories?.some((c) => isWellnessBeautyCategory(c.title)) ?? false;
  const isListingHealthMedical = listingCategories?.some((c) => isHealthMedicalCategory(c.title)) ?? false;
  const l = listing as any;
  const galleryImages = (l.gallery_images as string[] | null) || [];
  // A listing can keep more than one set of hours: Sleepers' kitchen closes at
  // 21:00 while the bar runs to midnight, and stating just one of those is
  // what makes the card wrong. Nearly every listing has exactly one schedule.
  const hoursSchedules: HoursSchedule[] = getHoursSchedules(l);
  // Any listing with saved hours, including accommodation, gets its Hours tab.
  // A set whose last date has already passed drops out, so its card never
  // outlives the final special date.
  const specialSets = upcomingSpecialHoursSets(l.special_hours_label, l.special_open_hours)
    .map((set) => ({ title: set.label || "Special Hours", entries: set.entries }));
  const hasHours = hoursSchedules.length > 0 || specialSets.length > 0;
  const longDescription = l.long_description as string | null;
  const descriptionText = (longDescription || "").trim();
  const whatsappNum = l.whatsapp as string | null;
  const waClean = whatsappNum ? whatsappNum.replace(/[^0-9]/g, "") : null;
  // Contact rows show this instead of the raw WhatsApp number. It is the same
  // wording on every listing, so it is written here rather than typed into a
  // column on every row and every CSV import.
  const whatsappCta = "Chat on WhatsApp";
  const goodToKnow = ((l.good_to_know as string[] | null) ?? []).map((s) => (s || "").trim()).filter(Boolean);
  // Admin custom rows sit on the About tab under "Good to know", not in Details.
  const customRows = collectCustomRows(l);
  // "26km from Town" — shown in the header and on the location tab.
  const kmFromTown = (() => {
    if (!l.km_from_town) return null;
    const n = parseFloat(String(l.km_from_town).replace(",", ".").replace(/[^0-9.]/g, ""));
    const value = Number.isFinite(n) ? (Math.round(n * 100) / 100).toString() : String(l.km_from_town);
    return `${value}km from Town`;
  })();
  const hasGallery = galleryImages.length > 0;
  const hasSpecials = (relatedSpecials?.length ?? 0) > 0;
  const hasEvents = (relatedEvents?.length ?? 0) > 0;
  const hasOccasions = (relatedOccasions?.length ?? 0) > 0;
  const hasResources = (relatedChannels?.length ?? 0) > 0;

  // Pick the chosen contact for the top action buttons.
  // Index 0 = primary (listing.phone / .email / .whatsapp / .website),
  // index 1+ = corresponding additional_* entry.
  const pickAction = (primary: string | null | undefined, extras: string[] | null | undefined, index: number) => {
    const arr = [primary || "", ...((extras || []) as string[])];
    const safe = Math.max(0, Math.min(index || 0, arr.length - 1));
    const v = (arr[safe] || "").trim();
    return v || (primary || "").trim() || (arr.find((x) => (x || "").trim()) || "");
  };
  const actionPhone = pickAction(listing.phone, l.additional_phones, l.action_phone_index ?? 0);
  const actionEmail = pickAction(listing.email, l.additional_emails, l.action_email_index ?? 0) || collectContacts(null, l.contact_emails)[0] || "";
  const actionWhatsappRaw = pickAction(whatsappNum, l.additional_whatsapps, l.action_whatsapp_index ?? 0);
  const actionWhatsappClean = actionWhatsappRaw ? actionWhatsappRaw.replace(/[^0-9]/g, "") : "";

  // Websites the listing can actually be linked to, paired with their labels.
  // A placeholder ("-", "N/A") or a note ("coming soon") in the website column
  // means the listing has no website, so it must render nothing at all.
  const websiteEntries = (() => {
    const urls = [listing.website || "", ...(((l.additional_websites as string[] | null) ?? []))];
    const labels = [
      ((l.website_label as string | null) || "").trim(),
      ...((((l as any).additional_website_labels as string[] | null) || []) as string[]).map((s) => (s || "").trim()),
    ];
    const seen = new Set<string>();
    const out: { url: string; label: string }[] = [];
    urls.forEach((raw, i) => {
      const url = (raw || "").trim();
      if (!isUsableWebsite(url)) return;
      const key = url.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ url, label: labels[i] || "" });
    });
    return out;
  })();
  const actionWebsiteRaw = pickAction(listing.website, l.additional_websites, l.action_website_index ?? 0);
  const actionWebsite = isUsableWebsite(actionWebsiteRaw)
    ? actionWebsiteRaw.trim()
    : (websiteEntries[0]?.url ?? "");

  // Own social columns, held to the same test as the website column so a "-" or
  // a note never becomes a dead Facebook link.
  const facebookLink = isUsableSocialLink((l as any).facebook) ? String((l as any).facebook).trim() : "";
  const instagramLink = isUsableSocialLink((l as any).instagram) ? String((l as any).instagram).trim() : "";

  // Category labels, with the category the user arrived from first.
  const categoryChips = (() => {
    const cats = listingCategories ?? [];
    const ordered = fromCategory
      ? [...cats.filter((c) => c.title === fromCategory), ...cats.filter((c) => c.title !== fromCategory)]
      : cats;
    return ordered.map((c) => c.title);
  })();

  const hasContact = !!(listing.email || listing.phone || waClean || websiteEntries.length || facebookLink || instagramLink || ((listing as any).additional_emails?.length) || l.contact_emails?.length || ((listing as any).additional_phones?.length) || ((listing as any).additional_whatsapps?.length) || ((listing as any).other_socials?.length));
  const hasAbout = !!descriptionText;
  const hasLocation = !!(listing.location || mapPlace);
  // "Hoedspruit & Surrounds" is an area, not an address: no map, no copyable
  // address, and no directions — neither in the action bar nor on the Location
  // tab. Both read these two values so the buttons can never promise a journey
  // the page itself refuses to show.
  const isSurrounds = isSurroundsLocation(listing.location);
  const directionsHref = buildDirectionsHref({
    mapsLink: l.google_maps_link,
    location: listing.location,
    title: listing.title,
  });

  // ----- Open status -----
  const todayIndex = new Date().getDay();
  const todayLabel = todayIndex === 0 ? "Sunday" : DAY_LABELS[todayIndex - 1];
  const parseTimeStr = (s: string) => {
    const [h, mm] = s.replace(".", ":").trim().split(":");
    return parseInt(h, 10) * 60 + (mm ? parseInt(mm, 10) : 0);
  };
  const formatTime = (s: string) => (s.includes(":") ? s : `${s}:00`);
  type OpenStatus =
    | { state: "open"; closes?: string; alwaysOpen?: boolean; minutesLeft?: number }
    | { state: "closed"; opensAt?: string; opensDay?: string; minutesLeft?: number }
    | { state: "appointment" }
    | { state: "temporarily_closed" };
  const computeOpenStatus = (openingHours: Record<string, string> | null): OpenStatus | null => {
    if (!openingHours) return null;
    const rawTodayVal = openingHours[todayLabel.toLowerCase()];
    const todayVal = typeof rawTodayVal === "string" ? rawTodayVal : "";
    if (isByAppointment(todayVal)) return { state: "appointment" };
    if (todayVal && /temporarily\s*closed/i.test(todayVal)) return { state: "temporarily_closed" };
    const findNext = (start: number) => {
      for (let i = start; i < start + 7; i++) {
        const idx = (DAY_LABELS.indexOf(todayLabel) + i) % 7;
        const v = openingHours[DAY_LABELS[idx].toLowerCase()] || "";
        if (!v || v.toLowerCase() === "closed" || isByAppointment(v)) continue;
        // An always-open day opens as soon as it starts.
        if (/always\s*open|24\s*\/?\s*7|24\s*hours?/i.test(v)) return { opensAt: "00:00", opensDay: i === 1 ? "Tomorrow" : DAY_LABELS[idx] };
        const mm = v.match(/(\d{1,2}[:.]?\d{0,2})\s*[-–]\s*(\d{1,2}[:.]?\d{0,2})/);
        if (!mm) continue;
        return { opensAt: formatTime(mm[1]), opensDay: i === 1 ? "Tomorrow" : DAY_LABELS[idx] };
      }
      return null;
    };
    if (!todayVal || todayVal.toLowerCase() === "closed") return { state: "closed", ...(findNext(1) || {}) };
    if (/always\s*open|24\s*\/?\s*7|24\s*hours?/i.test(todayVal)) return { state: "open", alwaysOpen: true };
    const m = todayVal.match(/(\d{1,2}[:.]?\d{0,2})\s*[-–]\s*(\d{1,2}[:.]?\d{0,2})/);
    if (!m) return { state: "open" };
    const now = new Date();
    const cur = now.getHours() * 60 + now.getMinutes();
    const o = parseTimeStr(m[1]);
    let c = parseTimeStr(m[2]);
    // A bar's "18:00 - 00:00" closes on the next day's clock, not before it
    // opened. Without this the late half of the evening reads as closed —
    // which is exactly the listing that needs a second set of hours.
    if (c <= o) {
      c += 24 * 60;
      if (cur < o && cur + 24 * 60 <= c) return { state: "open", closes: formatTime(m[2]), minutesLeft: c - cur - 24 * 60 };
    }
    if (cur >= o && cur <= c) return { state: "open", closes: formatTime(m[2]), minutesLeft: c - cur };
    if (cur < o) return { state: "closed", opensAt: formatTime(m[1]), opensDay: "Today", minutesLeft: o - cur };
    return { state: "closed", ...(findNext(1) || {}) };
  };
  // One status per schedule, so the kitchen closing doesn't shut the bar.
  const scheduleStatuses = hoursSchedules.map((s) => ({ ...s, status: computeOpenStatus(s.hours) }));
  // The header speaks for whichever schedule is open now, falling back to the
  // first so a fully closed listing still says when it next opens.
  const headlineHoursIdx = Math.max(0, scheduleStatuses.findIndex((s) => s.status?.state === "open"));
  const openStatus = scheduleStatuses[headlineHoursIdx]?.status ?? null;
  // Only worth naming when there is more than one to tell apart.
  const headlineHoursLabel = hoursSchedules.length > 1
    ? scheduleStatuses[headlineHoursIdx]?.label ?? null
    : null;

  // ----- Public holidays -----
  // The hours list is this Monday–Sunday, so holidays come from the calendar
  // week we are in: a holiday next Monday belongs to next week's list, not to
  // the Monday row on screen, which stands for the Monday just gone.
  const weekHolidays = getWeekPublicHolidays(getSADate());
  const todayHoliday = Object.values(weekHolidays).find((h) => h.daysAway === 0) || null;

  // ----- Info card (hours, rating, location) under the title -----
  // Special-date hours covering today are the business's own word on the day,
  // so they replace both the everyday status and the holiday warning.
  const todaySpecialHours = specialSets
    .flatMap((set) => set.entries)
    .find((e) => e.date === johannesburgDate())?.hours ?? null;
  const infoRows: InfoRow[] = [
    hasHours
      ? hoursRow({
          status: todaySpecialHours != null
            ? computeOpenStatus({ [todayLabel.toLowerCase()]: todaySpecialHours })
            : openStatus,
          scheduleLabel: todaySpecialHours != null ? null : headlineHoursLabel,
          holidayName: todayHoliday?.name ?? null,
          holidayHoursConfirmed: todaySpecialHours != null,
          usualToday: scheduleStatuses[headlineHoursIdx]?.hours?.[todayLabel.toLowerCase()] ?? null,
          whatsappHref: actionWhatsappClean ? `https://wa.me/${actionWhatsappClean}` : null,
          callHref: actionPhone ? `tel:${actionPhone}` : null,
        })
      : null,
    ratingRow({ rating: l.google_rating, reviewsCount: l.google_reviews_count, reviewsUrl: l.google_reviews_url }),
    locationRow({ kmFromTown: l.km_from_town, address: listing.location, hasLocationTab: hasLocation }),
  ].filter((r): r is InfoRow => !!r);

  // ----- Detail sections (flattened from old accordion logic) -----
  type DField = { label: string; on: boolean | string };
  type DSection = { key: string; title: string; fields: DField[]; iconComp?: any; people?: { name: string; title: string }[] };
  const sections: DSection[] = [];
  const filterDefined = (arr: { label: string; value: boolean | string | null }[]): DField[] =>
    arr.filter(f => f.value === true || f.value === false || typeof f.value === "string")
      .map(f => ({ label: f.label, on: f.value as boolean | string }));

  if (l.price_level) {
    const labels: Record<number, string> = { 1: "Budget-friendly", 2: "Mid-Range", 3: "Upscale", 4: "Fine dining" };
    sections.push({ key: "pricing", title: "Pricing", iconComp: Tag,
      fields: [{ label: labels[l.price_level] || "", on: true }] });
  }

  // Distance is no longer a Details card — it sits in the header next to the
  // rating and again under the map on the Location tab.

  if (isListingRestaurant) {
    const facilities = restaurantDetailFields(l);
    sections.unshift({ key: "summary", title: "Summary", iconComp: ClipboardList, fields: facilities.summary });
    const known = ["Dine-in", "Takeaway", "Delivery"];
    const norm = (l.service_type || []).map((s: string) => {
      const t = s.trim().toLowerCase();
      if (["take away", "take-away", "takeaway"].includes(t)) return "Takeaway";
      if (["sit down", "sit-down", "dine-in", "dine in"].includes(t)) return "Dine-in";
      return s;
    }).filter((s: string) => !/reservation/i.test(s) && !/^drive[\s_-]*through$/i.test(s.trim()));
    const svc: DField[] = known.map(k => ({ label: k, on: norm.some((s: string) => s.toLowerCase() === k.toLowerCase()) }));
    norm.forEach((s: string) => { if (!known.some(k => k.toLowerCase() === s.toLowerCase())) svc.push({ label: s, on: true }); });
    svc.push(...facilities.service);
    if (svc.length) sections.push({ key: "service", title: "Service Options", iconComp: ClipboardList, fields: svc });

    const kids = facilities.kids;
    if (kids.length) sections.push({ key: "kids", title: "Babies & Kids", iconComp: Baby, fields: kids });

    const access = facilities.accessibility;
    if (access.length) sections.push({ key: "accessibility", title: "Accessibility", iconComp: Accessibility, fields: access });

    const amen = facilities.amenities;
    if (amen.length) sections.push({ key: "amenities", title: "Amenities", iconComp: Home, fields: amen });

    const drinks = filterDefined([
      { label: "Wine list", value: l.has_wine_list },
      { label: "Cocktails", value: l.has_cocktails },
      { label: "Craft beer", value: l.has_craft_beer },
      { label: "Smoothies", value: l.has_smoothies },
      { label: "Coffee", value: l.has_coffee },
      { label: "Champagne", value: l.has_champagne },
      { label: "Milkshakes", value: l.has_milkshakes },
      { label: "Mocktails", value: l.has_mocktails },
      { label: "Beers / Ciders", value: l.has_beers_ciders },
      { label: "Iced coffee", value: l.has_iced_coffee },
    ]);
    if (drinks.length) sections.push({ key: "drinks", title: "Drinks", iconComp: Wine, fields: drinks });

    if (l.seating?.length) sections.push({ key: "seating", title: "Seating", iconComp: Sofa, fields: l.seating.map((s: string) => ({ label: toTitleCase(s.replace(/ seating$/i, "")), on: true })) });
    if (l.meal?.length) {
      const mealOrder = ["breakfast", "lunch", "dinner"];
      // Meal is fixed to MEAL_OPTIONS — old stored values like Pub Grub or
      // Snacks stay hidden on the front end even if still on the record.
      const visibleMeals = (l.meal as string[]).filter((m: string) => isRestaurantOptionAllowed("meal", m));
      const sortedMeals = [...visibleMeals].sort((a: string, b: string) => {
        const aLower = a.toLowerCase();
        const bLower = b.toLowerCase();
        const aIndex = mealOrder.indexOf(aLower);
        const bIndex = mealOrder.indexOf(bLower);
        if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
        if (aIndex !== -1) return -1;
        if (bIndex !== -1) return 1;
        return aLower.localeCompare(bLower);
      });
      sections.push({ key: "meals", title: "Meals served", iconComp: Utensils, fields: sortedMeals.map((m: string) => ({ label: toTitleCase(m), on: true })) });
    }
    const CUISINE_HIDE = new Set(["light meals", "pub grub", "breakfast", "farm to fork", "farm food", "bak contemporary", "health bowls", "health food", "fried chicken", "farm-to-fork", "contemporary", "smoked meats", "bakery", "artisan bakery", "gelato", "wraps", "salads", "chicken", "sandwiches", "sandwhiches", "sourdough", "artisan baked goods", "waffles", "deli", "snacks", "south african"]);
    const filteredCuisine = (l.cuisine ?? []).filter((c: string) => !CUISINE_HIDE.has(c.trim().toLowerCase()));
    if (filteredCuisine.length) sections.push({ key: "cuisine", title: "Cuisine", iconComp: Soup, fields: filteredCuisine.map((c: string) => ({ label: toTitleCase(c), on: true })) });
    const filteredFoods = ((l as any).foods ?? []).filter((f: string) => isRestaurantOptionAllowed("foods", f));
    if (filteredFoods.length) sections.push({ key: "foods", title: "Foods", iconComp: Utensils, fields: filteredFoods.map((f: string) => ({ label: toTitleCase(f), on: true })) });
    if (l.vibe?.length) sections.push({ key: "vibe", title: "Vibe", iconComp: Music, fields: l.vibe.map((v: string) => ({ label: toTitleCase(v), on: true })) });
    if ((l as any).is_franchise === true) sections.push({ key: "business-type", title: "Business Type", iconComp: Home, fields: [{ label: "Franchise", on: true }] });
  }

  if (isListingAccommodation) {
    const propertyType = (l as any).property_type;
    if (propertyType && String(propertyType).trim()) {
      sections.push({
        key: "accom-property-type",
        title: "Property Type",
        iconComp: Home,
        fields: [{ label: toTitleCase(String(propertyType).trim()), on: true }],
      });
    }

    const stars = Number((l as any).star_rating);
    if (stars >= 1 && stars <= 5) {
      sections.push({
        key: "accom-grading",
        title: "Grading",
        iconComp: Star,
        fields: [{ label: `${stars}-Star Stay`, on: true }],
      });
    }

    // Pricing: average price per person per night & price range
    const pricing: { label: string; on: boolean }[] = [];
    const avgPrice = (l as any).avg_price_per_person_per_night;
    if (avgPrice) pricing.push({ label: `Average of ${String(avgPrice).trim()} per person per night`, on: true });
    const avgCouplePrice = (l as any).avg_price_per_couple_per_night;
    if (avgCouplePrice) pricing.push({ label: `Average of ${String(avgCouplePrice).trim()} per couple per night`, on: true });
    if (l.price_range) pricing.push({ label: `${String(l.price_range).trim()}`, on: true });
    if (pricing.length) sections.push({ key: "accom-pricing", title: "Pricing", iconComp: Banknote, fields: pricing });

    // Capacity: sleeps & rooms
    const capacity: { label: string; on: boolean }[] = [];
    const sleepsAdults = (l as any).sleeps;
    if (sleepsAdults) {
      capacity.push({ label: `Sleeps ${sleepsAdults} ${Number(sleepsAdults) === 1 ? "Person" : "People"}`, on: true });
    }
    if ((l as any).rooms_count) capacity.push({ label: `${(l as any).rooms_count} ${Number((l as any).rooms_count) === 1 ? "Room" : "Rooms"}`, on: true });
    const minNights = (l as any).min_nights;
    if (minNights) capacity.push({ label: `Minimum stay of ${minNights} ${Number(minNights) === 1 ? "Night" : "Nights"}`, on: true });
    if (capacity.length) sections.push({ key: "accom-capacity", title: "Capacity", iconComp: Users, fields: capacity });

    const breakfastLabel = l.has_breakfast === true
      ? (l.breakfast_included === true ? "Breakfast (Included)"
        : l.breakfast_included === false ? "Breakfast (extra charge)" : "Breakfast")
      : "Breakfast";
    const food = filterDefined([
      { label: "Restaurant", value: l.has_restaurant }, { label: "Bar", value: l.has_bar },
      { label: "Room service", value: l.has_room_service }, { label: breakfastLabel, value: l.has_breakfast },
    ]);
    if (food.length) sections.push({ key: "accom-food", title: "Food & drink", iconComp: Coffee, fields: food });
    const shuttleLabel = l.has_airport_shuttle === true
      ? (l.airport_shuttle_free === true ? "Airport shuttle (Free)"
        : l.airport_shuttle_free === false ? "Airport shuttle (extra charge)" : "Airport shuttle")
      : "Airport shuttle";
    const transport = filterDefined([
      { label: shuttleLabel, value: l.has_airport_shuttle },
      { label: "Free parking", value: l.has_free_parking },
      { label: "Secure parking", value: l.has_secure_parking },
    ]);
    if (transport.length) sections.push({ key: "accom-transport", title: "Transport", iconComp: Car, fields: transport });
    const wellness = filterDefined([
      { label: "Spa", value: l.has_spa }, { label: "Fitness centre", value: l.has_fitness_centre }, { label: "Swimming pool", value: l.has_swimming_pool },
    ]);
    if (wellness.length) sections.push({ key: "accom-wellness", title: "Wellness", iconComp: HeartPulse, fields: wellness });
    const rooms = filterDefined([
      { label: "Aircon", value: l.has_aircon }, { label: "Laundry service", value: l.has_laundry }, { label: "WiFi", value: l.has_wifi_accom },
    ]);
    if (rooms.length) sections.push({ key: "accom-rooms", title: "Rooms", iconComp: BedDouble, fields: rooms });
    const accessibility = filterDefined([{ label: "Wheelchair-Friendly", value: l.wheelchair_friendly }]);
    if (accessibility.length) sections.push({ key: "accom-accessibility", title: "Accessibility", iconComp: Accessibility, fields: accessibility });
    if (l.child_friendly === true) sections.push({ key: "accom-children", title: "Children", iconComp: Baby, fields: [{ label: "Child friendly", on: true }] });
    if (l.pets_allowed === true) sections.push({ key: "accom-pets", title: "Pets", iconComp: PawPrint, fields: [{ label: "Pet friendly", on: true }] });
  }

  if (isListingShopping) {
    const shop = filterDefined([
      { label: "Air conditioned", value: l.air_conditioned },
      { label: "Delivery available", value: l.delivery_available },
      { label: "Order online", value: l.order_online },
      { label: "Parking available", value: l.parking_available },
      { label: "Local products", value: l.local_products },
      { label: "Curio / gifts", value: l.curio_or_gifts },
    ]);
    if (shop.length) sections.push({ key: "shop-amenities", title: "Amenities", iconComp: ShoppingBag, fields: shop });
    if (l.payment_methods?.length) sections.push({ key: "shop-payment", title: "Payment", iconComp: CreditCard, fields: l.payment_methods.map((p: string) => ({ label: p, on: true })) });
    // Only the displayed list shows here; the filter-only list is never rendered.
    const products = (l.product_categories ?? []).filter((p: string) => (p || "").trim() !== "");

    if (products.length) sections.push({ key: "shop-products", title: "Products", iconComp: Package, fields: products.map((p: string) => ({ label: toTitleCase(p), on: true })) });
  }


  if (isListingNGO) {
    [
      { label: "Cause", value: l.cause },
      { label: "Impact", value: l.impact },
      { label: "Ways To Give", value: l.ways_to_give },
      { label: "Volunteering", value: l.volunteering },
      { label: "Visiting", value: l.visiting },
    ].filter((s) => s.value && s.value.trim()).forEach((s) =>
      sections.push({ key: `ngo-${s.label}`, title: s.label, iconComp: Sparkles, fields: [{ label: s.value, on: "__text__" }] })
    );
  }

  if (isListingTrades) {
    let tenureLabel: string | null = null;
    if (l.business_started_year) tenureLabel = `Since ${l.business_started_year}`;
    if (tenureLabel) {
      sections.push({ key: "trades-tenure", title: "In business", iconComp: Calendar, fields: [{ label: tenureLabel, on: true }] });
    }
    const tradesFields: Array<{ label: string; on: any }> = [];
    if (typeof l.after_hours_available === "boolean") tradesFields.push({ label: "After hours available", on: l.after_hours_available });
    if (typeof l.callout_fee === "boolean") tradesFields.push({ label: "Callout fee", on: l.callout_fee });
    if (tradesFields.length) sections.push({ key: "trades-service", title: "Service Info", iconComp: MessageCircleMore, fields: tradesFields });
    if (l.specialities && l.specialities.trim()) {
      const items = l.specialities.split(",").map((s: string) => s.trim()).filter(Boolean);
      if (items.length) {
        sections.push({ key: "trades-specialities", title: "Specialities", iconComp: Sparkles, fields: items.map((label: string) => ({ label, on: true })) });
      }
    }
  }


  if (isListingHomeGarden) {
    const services = (l.services_offered as string[] | null) ?? [];
    if (services.length) {
      sections.push({ key: "hg-services", title: "Services", iconComp: Wrench, fields: services.map((label: string) => ({ label: formatServiceLabel(label), on: true })) });
    }
  }

  if (isListingWeddingsEvents) {
    const eventTypes = (l.event_types as string[] | null) ?? [];
    if (eventTypes.length) {
      sections.push({ key: "we-event-types", title: "Event types supported", iconComp: Sparkles, fields: eventTypes.map((label: string) => ({ label, on: true })) });
    }

    const isEventVenue = listingSubcategories?.some((s) => /event\s*venue/i.test(s.title)) ?? false;
    if (isEventVenue) {
      const venueFields: Array<{ label: string; on: any }> = [];
      if (typeof l.venue_onsite_accommodation === "boolean") {
        if (l.venue_onsite_accommodation === true) {
          const sleeps = l.venue_accommodation_sleeps;
          venueFields.push({ label: sleeps ? `On-site accommodation (sleeps ${sleeps})` : "On-site accommodation", on: true });
        } else {
          venueFields.push({ label: "On-site accommodation", on: false });
        }
      }
      if (l.venue_guest_capacity) {
        venueFields.push({ label: `Guest capacity: ${l.venue_guest_capacity}`, on: true });
      }
      if (l.venue_indoor_outdoor && String(l.venue_indoor_outdoor).trim()) {
        venueFields.push({ label: `${l.venue_indoor_outdoor}`, on: true });
      }
      if (venueFields.length) {
        sections.push({ key: "we-venue-info", title: "Venue", iconComp: Sparkles, fields: venueFields });
      }
      const styleTags = (l.venue_style_tags as string[] | null) ?? [];
      if (styleTags.length) {
        sections.push({ key: "we-venue-style", title: "Style", iconComp: Sparkles, fields: styleTags.map((label: string) => ({ label, on: true })) });
      }
      const settingTypes = (l.venue_setting_types as string[] | null) ?? [];
      if (settingTypes.length) {
        sections.push({ key: "we-venue-setting", title: "Setting", iconComp: Sparkles, fields: settingTypes.map((label: string) => ({ label, on: true })) });
      }
    }
  }

  if (isListingWellnessBeauty) {
    const treatments = ((l as any).treatments as string[] | null) ?? [];
    if (treatments.length) {
      sections.push({ key: "wb-treatments", title: "Treatments", iconComp: Sparkles, fields: treatments.map((label: string) => ({ label, on: true })) });
    }
  }


  if (isListingHealthMedical) {
    const ticks = (values: string[]) => values.map((label) => ({ label, on: true as const }));
    const people = parsePractitioners(l.practitioners);
    if (people.length) sections.push({ key: "hm-practitioners", title: people.length === 1 ? "Practitioner" : "Practitioners", iconComp: Stethoscope, fields: [], people });
    const services = ((l.services as string[] | null) ?? []).filter((s) => (s || "").trim() !== "");
    if (services.length) sections.push({ key: "hm-services", title: "Services", iconComp: HeartPulse, fields: ticks(services) });
    const appointments = appointmentPolicyLines(l.appointment_policy);
    if (appointments.length) sections.push({ key: "hm-appointments", title: "Appointments", iconComp: Calendar, fields: ticks(appointments) });
    const consultations = pickOptions((l.consultation_options as string[] | null) ?? [], CONSULTATION_OPTIONS).values;
    if (consultations.length) sections.push({ key: "hm-consultations", title: "Consultation Options", iconComp: Video, fields: ticks(consultations) });
    const patients = pickOptions((l.patients as string[] | null) ?? [], PATIENT_OPTIONS).values;
    if (patients.length) sections.push({ key: "hm-patients", title: "Patients", iconComp: Users, fields: ticks(patients) });
    const medicalAid = pickOptions((l.medical_aid as string[] | null) ?? [], MEDICAL_AID_OPTIONS).values;
    if (medicalAid.length) sections.push({ key: "hm-medical-aid", title: "Medical Aid", iconComp: CreditCard, fields: ticks(medicalAid) });
  }

  // Apply per-listing / global "yes only" vs "all" display mode for yes-no cards
  {
    const perListing = ((l as any).details_display_mode ?? {}) as Record<string, DisplayMode | "default">;
    const yesNoKeys = new Set(DISPLAY_SECTIONS.map((s) => s.key));
    for (let i = sections.length - 1; i >= 0; i--) {
      const s = sections[i];
      if (!yesNoKeys.has(s.key)) continue;
      const mode = resolveSectionMode(s.key, perListing, displayDefaults);
      if (mode === "yes_only") {
        s.fields = s.fields.filter((f) => f.on === true);
        if (s.fields.length === 0) sections.splice(i, 1);
      }
    }
  }

  // Sort fields within each section so "true" values appear before "false" values.
  // Strings (text values) keep their relative order before booleans.
  sections.forEach((s) => {
    const rank = (on: boolean | string): number => {
      if (typeof on === "string") return 0;
      return on === true ? 1 : 2;
    };
    s.fields = [...s.fields].sort((a, b) => rank(a.on) - rank(b.on));
  });


  // Tag each section with its category group so we can build per-category sub-tabs
  type CatGroup = "restaurant" | "accommodation" | "shopping" | "ngo" | "trades" | "homegarden" | "weddings" | "wellness" | "health" | "shared";
  const sectionGroup = (key: string): CatGroup => {
    if (key === "pricing") return "shared";
    if (key.startsWith("accom-")) return "accommodation";
    if (key.startsWith("shop-")) return "shopping";
    if (key.startsWith("ngo-")) return "ngo";
    if (key.startsWith("trades-")) return "trades";
    if (key.startsWith("hg-")) return "homegarden";
    if (key.startsWith("we-")) return "weddings";
    if (key.startsWith("wb-")) return "wellness";
    if (key.startsWith("hm-")) return "health";
    return "restaurant";
  };
  const categoryToGroup = (title: string): CatGroup | null => {
    if (isRestaurantCategory(title)) return "restaurant";
    if (isAccommodationCategory(title)) return "accommodation";
    if (isShoppingCategory(title)) return "shopping";
    if (isNGOCategory(title)) return "ngo";
    if (isTradesCategory(title)) return "trades";
    if (isHomeGardenCategory(title)) return "homegarden";
    if (isWeddingsEventsCategory(title)) return "weddings";
    if (isWellnessBeautyCategory(title)) return "wellness";
    if (isHealthMedicalCategory(title)) return "health";
    return null;
  };
  // Build category sub-tabs (in the order the listing has them) — only those
  // with actual content. Drop duplicates.
  const seenGroups = new Set<CatGroup>();
  const categoryDetailTabs: { group: CatGroup; label: string }[] = [];
  (listingCategories ?? []).forEach((c: { title: string }) => {
    const g = categoryToGroup(c.title);
    if (!g || seenGroups.has(g)) return;
    if (!sections.some((s) => sectionGroup(s.key) === g)) return;
    seenGroups.add(g);
    categoryDetailTabs.push({ group: g, label: c.title });
  });

  const activeDetailsGroup: CatGroup | null =
    categoryDetailTabs.length > 1
      ? (categoryDetailTabs.find((t) => t.group === detailsCatTab)?.group ?? categoryDetailTabs[0].group)
      : null;

  const visibleSections = activeDetailsGroup
    ? sections.filter((s) => {
        const g = sectionGroup(s.key);
        return g === "shared" || g === activeDetailsGroup;
      })
    : sections;

  const appLinks = listingAppLinks((listing as any).app_links);
  const appName = (((listing as any).app_name as string | null) || "").trim();
  const hasApp = appLinks.length > 0;
  const menus = listingMenus((listing as any).menus, (listing as any).menu_labels);
  const hasMenus = menus.length > 0;
  const hasDetails = sections.length > 0 || hasApp;
  // Hours moved out of About into their own tab, so About no longer counts them.
  const hasAboutTab = hasAbout || goodToKnow.length > 0 || customRows.length > 0;
  const visibleTabs: { key: TabKey; label: string }[] = [
    ...(hasAboutTab ? [{ key: "about" as TabKey, label: "About" }] : []),
    ...(hasHours ? [{ key: "hours" as TabKey, label: "Hours" }] : []),
    ...(hasContact ? [{ key: "contact" as TabKey, label: "Contact" }] : []),
    ...(hasDetails ? [{ key: "details" as TabKey, label: "Details" }] : []),
    ...(hasMenus ? [{ key: "menus" as TabKey, label: "Menus" }] : []),
    ...(hasLocation ? [{ key: "location" as TabKey, label: "Location" }] : []),
    ...(hasSpecials ? [{ key: "specials" as TabKey, label: "Specials" }] : []),
    ...(hasEvents ? [{ key: "events" as TabKey, label: "Events" }] : []),
    ...(hasOccasions ? [{ key: "occasions" as TabKey, label: "Occasions" }] : []),
    ...(hasResources ? [{ key: "resources" as TabKey, label: "Resources" }] : []),
    ...(hasGallery ? [{ key: "gallery" as TabKey, label: "Gallery" }] : []),
  ];
  // Falls back to the first available tab when the selected one has no content
  // (e.g. a listing with no description, no "good to know" chips and no details).
  const activeTab: TabKey = visibleTabs.some((t) => t.key === tab) ? tab : (visibleTabs[0]?.key ?? "about");


  // ----- Action buttons (fixed bar above the bottom nav) -----
  // The first action is always rendered as the primary (filled brown) button,
  // matching the events detail page.
  const baseActions = [
    actionWhatsappClean && {
      key: "whatsapp", label: "WhatsApp", href: `https://wa.me/${actionWhatsappClean}`,
      Icon: WhatsAppIcon, ext: true,
    },
    actionPhone && { key: "call", label: "Call", href: `tel:${actionPhone}`, Icon: Phone, ext: false },
    directionsHref && {
      key: "directions", label: "Directions",
      href: directionsHref, Icon: Send, ext: true,
    },
    // The website slot comes from the website column alone. A listing with no
    // website gets no button here — nothing stands in for it, so an empty
    // website column can never surface as a "Facebook" button in its place.
    (actionWebsite
      ? (websiteKind(actionWebsite) === "facebook"
          ? { key: "website", label: "Facebook", href: websiteHref(actionWebsite), Icon: FacebookIcon, ext: true }
          : websiteKind(actionWebsite) === "instagram"
            ? { key: "website", label: "Instagram", href: websiteHref(actionWebsite), Icon: InstagramIcon, ext: true }
            : { key: "website", label: "Website", href: websiteHref(actionWebsite), Icon: Globe, ext: true })
      : null),
    // If a real website is shown but there's no WhatsApp, surface Facebook (or
    // Instagram) as an extra action. Skipped when the website slot already holds
    // the social page itself, which would just repeat the same button.
    (() => {
      const showsRealWebsite = !!actionWebsite && websiteKind(actionWebsite) === "website";
      if (!showsRealWebsite || actionWhatsappClean) return null;
      if (facebookLink) {
        return { key: "facebook", label: "Facebook", href: websiteHref(facebookLink), Icon: FacebookIcon, ext: true };
      }
      if (instagramLink) {
        return { key: "instagram", label: "Instagram", href: websiteHref(instagramLink), Icon: InstagramIcon, ext: true };
      }
      return null;
    })(),
  ].filter(Boolean) as Array<{ key: string; label: string; href: string; Icon: any; ext: boolean }>;

  // A bar that fell to two tiles — a surrounds area has no directions to offer —
  // takes its next populated contact so the row reads as three. Email leads, then
  // the listing's own social pages. A link the bar already shows is never added
  // a second time, whatever label it sits under.
  const actions = fillActionBar(baseActions, [
    actionEmail
      ? { key: "email", label: "Email", href: `mailto:${actionEmail}`, Icon: Mail, ext: false }
      : null,
    facebookLink
      ? { key: "facebook", label: "Facebook", href: websiteHref(facebookLink), Icon: FacebookIcon, ext: true }
      : null,
    instagramLink
      ? { key: "instagram", label: "Instagram", href: websiteHref(instagramLink), Icon: InstagramIcon, ext: true }
      : null,
  ]);



  // ----- Sub-components -----
  // Stacked icon-over-label tile used in the fixed action bar.
  const ActionBtn = ({ a, i }: { a: typeof actions[number]; i: number }) => {
    const filled = i === 0;
    const fg = filled ? "#FFFFFF" : C.heading;
    return (
      <a
        href={a.href}
        {...(a.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        style={{
          flex: 1, minWidth: 0,
          display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6,
          padding: "12px 6px", borderRadius: 18,
          background: filled ? C.dark : C.surface,
          border: "none",
          color: fg, textDecoration: "none",
          ...type.tabActive,
          boxShadow: filled ? "0 6px 16px rgba(66,51,36,0.28)" : "0 4px 14px rgba(43,36,32,0.10)",
          transition: "transform 150ms ease-out",
        }}
        {...pressScale()}
      >
        <a.Icon size={20} strokeWidth={1.75} color={fg} />
        <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>{a.label}</span>
      </a>
    );
  };

  const TabBtn = ({ k, label }: { k: TabKey; label: string }) => {
    const active = activeTab === k;
    return (
      <button
        onClick={() => setTab(k)}
        style={{
          // flex: 1 with a nowrap label keeps the row edge-to-edge. Once the
          // labels can no longer shrink to their own width the nav's overflowX
          // takes over and the row slides sideways instead of bunching left.
          flex: 1, padding: "14px 10px",
          background: "none", border: "none", cursor: "pointer",
          ...tabStyle(active),
          color: active ? C.heading : MUTED,
          borderBottom: `2px solid ${active ? C.heading : "transparent"}`,
          marginBottom: -1,
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </button>
    );
  };

  // Card header: small icon + uppercase label, matching the About / Location cards.
  const CardHead = ({ Icon, children, right }: { Icon: IconComp; children: React.ReactNode; right?: React.ReactNode }) => (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Icon size={17} strokeWidth={1.75} color={C.primary} />
        <h3 style={{
          ...type.eyebrow, margin: 0,
        }}>{children}</h3>
      </div>
      {right}
    </div>
  );

  // ----- Tab content -----
  const renderAbout = () => (
    <div style={{ padding: "16px 20px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
      {descriptionText && (
        <>
          <h2 style={{ ...headStyle, margin: 0 }}>About</h2>
          <div style={{ ...cardStyle, padding: "20px 22px" }}>
          <div
            ref={descRef}
            className="ld-richtext"
            style={
              descExpanded || !descOverflows
                ? undefined
                : {
                    maxHeight: 148,
                    overflow: "hidden",
                    WebkitMaskImage: "linear-gradient(to bottom, #000 55%, rgba(0,0,0,0.15) 100%)",
                    maskImage: "linear-gradient(to bottom, #000 55%, rgba(0,0,0,0.15) 100%)",
                  }
            }
          >
            {renderListingRichText(descriptionText)}
          </div>
          {(descOverflows || descExpanded) && (
            <button
              onClick={() => setDescExpanded(!descExpanded)}
              style={{
                marginTop: 10, background: "none", border: "none", padding: 0, cursor: "pointer",
                fontFamily: FONT, fontSize: 15, fontWeight: 700, color: C.primary,
              }}
            >
              {descExpanded ? "Read Less" : "Read More"}
            </button>
          )}
          </div>
        </>
      )}

      {goodToKnow.length > 0 && (
        <>
          <h2 style={{ ...headStyle, margin: descriptionText ? "14px 0 0" : 0 }}>Good to Know</h2>
          {/* One row per point: a filled check, the wording, and a hairline
              between rows (never under the last). */}
          <div style={{ ...cardStyle, padding: "6px 22px" }}>
            {goodToKnow.map((item, i) => (
              <div
                key={item}
                style={{
                  display: "flex", alignItems: "center", gap: 14, padding: "14px 0",
                  borderTop: i === 0 ? "none" : `1px solid ${C.divider}`,
                  fontFamily: FONT, fontSize: 16, color: C.heading, lineHeight: 1.3,
                }}
              >
                <span
                  style={{
                    width: 26, height: 26, borderRadius: "50%", background: C.dark, flexShrink: 0,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  <Check size={15} strokeWidth={3} color="#ffffff" />
                </span>
                <span style={{ minWidth: 0 }}>{item}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {customRows.map((row) => (
        <div key={row.key} style={{ ...cardStyle, padding: "20px 22px" }}>
          <CardHead Icon={MessageCircleMore}>{row.title}</CardHead>
          <div className="ld-richtext">{renderListingRichText(row.text)}</div>
        </div>
      ))}

    </div>
  );

  // The open/closed line that sits under a hours title: state dot, the state
  // itself, then the next change. Shared so the special hours card says the
  // same thing, in the same voice, as the everyday card.
  const hoursStatusLine = (status: OpenStatus | null) => {
    if (!status) return null;
    const color = status.state === "appointment" ? C.muted : status.state === "open" ? C.open : C.closed;
    const text = status.state === "open"
      ? "Open Now"
      : status.state === "appointment"
        ? "By Appointment"
      : status.state === "temporarily_closed"
        ? "Temporarily Closed"
        : "Closed Now";
    // The line also names the next change: when the doors open if it is shut
    // now, or when they close if it is open. Times follow the card rule
    // ("Opens 7:30AM"), and "Today" is dropped because it is already obvious.
    let note: string | null = null;
    // A place that never shuts has no next change to name, so the line says
    // what it is instead of when it moves.
    if (status.state === "open" && status.alwaysOpen) note = "Always Open";
    else if (status.state === "open" && status.closes) note = `Closes ${formatClock12(status.closes)}`;
    else if (status.state === "closed" && status.opensAt) {
      const day = status.opensDay && status.opensDay !== "Today" ? ` ${status.opensDay}` : "";
      note = `Opens ${formatClock12(status.opensAt)}${day}`;
    }
    return (
      <span style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 7, marginTop: 5 }}>
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: color, flexShrink: 0 }} />
        <span style={{ fontSize: 15, fontWeight: 600, color }}>{text}</span>
        {note && (
          <span style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: 3 }}>
            <Circle size={7} strokeWidth={1} color={C.heading} fill={C.heading} style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 15, fontWeight: 400, color: C.heading }}>{note}</span>
          </span>
        )}
      </span>
    );
  };

  // Opening hours get their own tab: the title, the open/closed line directly
  // under it, then the hours card itself.
  const renderHours = () => {
    if (!hasHours) return null;
    const todayIso = johannesburgDate();
    // Today inside the special dates puts that card above the everyday one.
    const leadsHours = specialHoursCover(specialSets, todayIso);
    // The special hours running today, so the everyday card can name them on
    // the day itself rather than leave its own hours standing there alone.
    const coveringTitle = specialHoursTitleCovering(specialSets, todayIso);
    // The room above the title matches the About tab's "Good to Know": the
    // container's 14px gap plus 14px on the heading itself.
    const renderSpecialCards = (hasAbove: boolean) => specialSets.map(({ title, entries: specialHoursEntries }, si) => {
      // On the date itself the card carries the same open/closed line the
      // everyday card has, read from that day's special hours.
      const todayEntry = specialHoursEntries.find((e) => e.date === todayIso);
      const specialStatus = todayEntry
        ? (() => {
            // Next opening looks at the coming special dates first, and only
            // falls back to the everyday hours for days they don't cover.
            const base = (hoursSchedules[si] ?? hoursSchedules[0])?.hours ?? {};
            const week: Record<string, string> = {};
            const start = Date.parse(`${todayIso}T12:00:00Z`);
            for (let i = 0; i < 7; i++) {
              const d = new Date(start + i * 86400000);
              const iso = d.toISOString().slice(0, 10);
              const dow = d.getUTCDay();
              const key = (dow === 0 ? "Sunday" : DAY_LABELS[dow - 1]).toLowerCase();
              const special = specialHoursEntries.find((e) => e.date === iso);
              week[key] = special ? special.hours : String((base as Record<string, string>)[key] ?? "");
            }
            return computeOpenStatus(week);
          })()
        : null;
      const top = hasAbove || si > 0 ? "14px" : "0";
      return (
      <div key={si}>
        <h2 style={{ ...headStyle, margin: `${top} 0 ${specialStatus ? "0" : "10px"}` }}>{title}</h2>
        {specialStatus ? <div style={{ marginBottom: 14 }}>{hoursStatusLine(specialStatus)}</div> : null}
        <div style={{ ...cardStyle, padding: "6px 18px" }}>
          {specialHoursEntries.map((e, i) => {
            const closed = /^closed$/i.test(e.hours.trim());
            const appointment = isByAppointment(e.hours);
            const isToday = e.date === todayIso;
            return (
              <div key={e.date} style={{
                display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12,
                padding: "13px 0", borderTop: i === 0 ? "none" : `1px solid ${C.divider}`,
              }}>
                <span style={{ fontSize: 15, color: isToday ? C.heading : C.muted, fontWeight: isToday ? 700 : 400 }}>
                  {formatSpecialDate(e.date)}{isToday && <span style={{ marginLeft: 6, fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: C.primary }}>(Today)</span>}
                </span>
                <span style={{ fontSize: 15, whiteSpace: "nowrap", color: closed || appointment ? C.muted : isToday ? C.heading : C.text, fontWeight: isToday ? 700 : 400 }}>
                  {appointment ? "By Appointment" : closed ? "Closed" : e.hours.replace(/\s*-\s*/g, " – ")}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      );
    });
    if (scheduleStatuses.length === 0) {
      return <div style={{ padding: "16px 20px 20px", display: "flex", flexDirection: "column", gap: 14 }}>{renderSpecialCards(false)}</div>;
    }
    // With two schedules the card shows one at a time behind a small switch,
    // opening on whichever is running now.
    const multipleSchedules = scheduleStatuses.length > 1;
    const activeIdx = Math.min(hoursTab ?? headlineHoursIdx, scheduleStatuses.length - 1);
    const active = scheduleStatuses[activeIdx];
    const activeHours = active.hours;
    const activeStatus = active.status;
    const alwaysOpen = activeStatus?.state === "open" && activeStatus?.alwaysOpen;
    // One named schedule still reads as its own thing ("Kitchen Hours"); the
    // unnamed everyday case keeps the heading it has always had.
    const heading = multipleSchedules
      ? "Opening Hours"
      : active.label === DEFAULT_HOURS_LABEL ? "Opening Hours" : `${active.label} Hours`;
    return (
      <div style={{ padding: "16px 20px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
        {leadsHours ? renderSpecialCards(false) : null}
        <div>
          <h2 style={{ ...headStyle, margin: 0 }}>{heading}</h2>
          {/* The special hours card above already carries the open/closed line,
              so the everyday card does not repeat it under its own title. */}
          {!leadsHours ? hoursStatusLine(activeStatus) : null}
        </div>
        <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>

        {/* Two clocks under one roof: the same pill switch the Details tab
            uses, each pill carrying its own open/closed dot so the one you
            want is obvious before you tap it. */}
        {multipleSchedules && (
          <div
            role="tablist"
            style={{
              display: "flex", gap: 6, padding: "14px 18px 2px",
              overflowX: "auto", WebkitOverflowScrolling: "touch",
            }}
          >
            {scheduleStatuses.map((sched, i) => {
              const selected = i === activeIdx;
              const schedOpen = sched.status?.state === "open";
              return (
                <button
                  key={`${sched.label}-${i}`}
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setHoursTab(i)}
                  style={{
                    flexShrink: 0,
                    display: "inline-flex", alignItems: "center", gap: 7,
                    padding: "5px 12px",
                    borderRadius: 999,
                    // An unselected pill needs a visible edge to invite the tap,
                    // so it carries the brown hairline rather than the pale card
                    // hairline.
                    border: `1px solid ${selected ? "#423324" : "rgba(112,90,61,0.28)"}`,
                    // An unselected pill carries a soft cream fill so it reads as
                    // a tappable chip against the white card; the active pill
                    // stays the solid brand brown.
                    background: selected ? "#423324" : "#F5F0E8",
                    color: selected ? "#fff" : C.heading,
                    fontFamily: FONT,
                    fontSize: 12,
                    fontWeight: 600,
                    letterSpacing: "0.02em",
                    cursor: "pointer",
                  }}
                >
                  {/* The dot leads the label so the state reads before the name.
                      It rides above the pill's centre: centring it on the line
                      box leaves it under the middle of the capitals, because the
                      line box keeps descender space below the baseline. */}
                  <span style={{
                    width: 6, height: 6, borderRadius: "50%", flexShrink: 0,
                    transform: "translateY(-1.5px)",
                    background: sched.status?.state === "appointment" ? C.muted : schedOpen
                      ? (selected ? "#7BC48C" : C.open)
                      : (selected ? "#E0A78F" : C.closed),
                  }} />
                  {schedulePillLabel(sched.label)}
                </button>
              );
            })}
          </div>
        )}
        <div style={{ padding: `${multipleSchedules ? 0 : 6}px 18px 6px` }}>
          {DAY_LABELS.map((day, i) => {
            const v = activeHours[day.toLowerCase()] || "";
            const appointment = isByAppointment(v);
            const isAlwaysOpenValue = /always\s*open|24\s*\/?\s*7|open\s*24|24\s*hours?|24h\b/i.test(v);
            const isClosed = !alwaysOpen && !isAlwaysOpenValue && (!v || v.toLowerCase() === "closed");
            const isToday = day === todayLabel;
            const holiday = weekHolidays[day.toLowerCase()];
            // The list sits inside a small padding frame, so a highlighted row
            // at either end must reach out over that frame; otherwise a white
            // sliver of the card shows past the cream band.
            const topPad = multipleSchedules ? 0 : 6;
            const bottomPad = 6;
            const displayValue = appointment ? "By Appointment" : alwaysOpen || isAlwaysOpenValue
              ? "Always Open"
              : isClosed
                ? "Closed"
                : v.replace(/\s*-\s*/g, " – ");
            return (
              <div key={day} style={{
                borderTop: i === 0 ? "none" : `1px solid ${C.divider}`,
                // Today's row carries a soft cream wash so it reads as the live
                // row at a glance; the bleed to the card edges keeps the tint
                // from looking like a floating chip.
                ...(isToday && {
                  background: C.ivory,
                  margin: "0 -18px",
                  padding: "0 18px",
                  ...(i === 0 && topPad ? { marginTop: -topPad, paddingTop: topPad } : {}),
                  ...(i === DAY_LABELS.length - 1 && bottomPad
                    ? { marginBottom: -bottomPad, paddingBottom: bottomPad }
                    : {}),
                }),
              }}>
                {/* On a special day the everyday row is not the whole story, so
                    the row names the special hours it sits under. */}
                {isToday && coveringTitle && (
                  <div style={{
                    fontSize: 10, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase",
                    color: C.muted,
                    // The line belongs to the day below it, so it rides down the
                    // band towards that row instead of hanging under the card's
                    // top edge.
                    paddingTop: 13,
                    marginBottom: 0,
                  }}>
                    {coveringTitle}
                  </div>
                )}
                <div style={{
                  display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12,
                  // With the special title above, the day row gives back its top
                  // space so the two lines read as one pair.
                  padding: isToday && coveringTitle ? "0px 0 13px" : "13px 0",
                }}>

                  <span style={{ display: "flex", alignItems: "baseline", gap: 6, minWidth: 0 }}>
                    <span style={{ fontSize: 15, color: isToday ? C.heading : C.muted, fontWeight: isToday ? 700 : 400 }}>
                      {day}
                    </span>
                    {isToday && (
                      <span style={{
                        fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase",
                        color: C.primary,
                      }}>
                        (Today)
                      </span>
                    )}
                  </span>
                  <span style={{ display: "flex", alignItems: "center", gap: 10, whiteSpace: "nowrap" }}>
                    <span style={{ fontSize: 15, color: isClosed || appointment ? C.muted : isToday ? C.heading : C.text, fontWeight: isToday ? 700 : 400 }}>
                      {displayValue}
                    </span>
                  </span>
                </div>
                {holiday && (
                  <p title={holiday.name} style={{
                    margin: "-7px 0 12px", fontSize: 11, fontWeight: 400,
                    color: C.muted, lineHeight: 1.4,
                  }}>Public Holiday - Hours May Differ</p>
                )}
              </div>
            );
          })}
        </div>
        </div>
        {leadsHours ? null : renderSpecialCards(true)}
      </div>
    );
  };

  // One row shape, shared by the Contact and Socials cards: glyph, optional
  // custom label, link text and an arrow.
  const linkRow = (r: { label: string; custom: boolean; value: string; href: string; Icon: IconComp }, i: number) => (
    <a key={`${r.label}-${i}`} href={r.href} target="_blank" rel="noopener noreferrer" style={{
      display: "flex", alignItems: "center", gap: 14,
      padding: "16px 0", textDecoration: "none",
      borderTop: i === 0 ? "none" : `1px solid ${C.divider}`,
    }}>
      <r.Icon size={20} strokeWidth={1.5} color={C.primary} />
      <div style={{ flex: 1, minWidth: 0, wordBreak: "break-word" }}>
        {r.custom && (
          <div style={{ fontFamily: FONT, fontSize: 10, fontWeight: 400, letterSpacing: "0.08em", textTransform: "uppercase", color: C.muted, marginBottom: 2 }}>
            {r.label}
          </div>
        )}
        <div style={{ fontSize: 15, fontWeight: 400, color: C.heading }}>
          {r.value}
        </div>
      </div>
      <ArrowUpRight size={16} color={C.muted} />
    </a>
  );

  const renderContact = () => {
    const phones = collectContacts(listing.phone, (listing as any).additional_phones);
    const whatsapps = collectContacts(whatsappNum, (listing as any).additional_whatsapps);
    const emails = collectContacts(listing.email, (listing as any).additional_emails);
    const phoneLabels = [((listing as any).phone_label || "").trim(), ...((((listing as any).additional_phone_labels) || []) as string[]).map((s) => (s || "").trim())];
    const waLabels = [((listing as any).whatsapp_label || "").trim(), ...((((listing as any).additional_whatsapp_labels) || []) as string[]).map((s) => (s || "").trim())];
    const emailLabels = [((listing as any).email_label || "").trim(), ...((((listing as any).additional_email_labels) || []) as string[]).map((s) => (s || "").trim())];
    const contactRows: any[] = [];
    phones.forEach((p, i) => contactRows.push({ label: phoneLabels[i] || (i === 0 ? "Phone" : `Phone ${i + 1}`), custom: !!phoneLabels[i], value: formatSAPhone(p), href: `tel:${p}`, Icon: Phone }));
    // The number itself stays hidden — the row shows the listing's chat
    // call-to-action ("Chat on WhatsApp" unless the editor overrode it).
    whatsapps.forEach((w, i) => {
      const clean = w.replace(/[^0-9]/g, "");
      contactRows.push({ label: waLabels[i] || (i === 0 ? "WhatsApp" : `WhatsApp ${i + 1}`), custom: !!waLabels[i], value: whatsappCta, href: `https://wa.me/${clean}`, Icon: WhatsAppIcon });
    });
    emails.forEach((e, i) => contactRows.push({ label: emailLabels[i] || (i === 0 ? "Email" : `Email ${i + 1}`), custom: !!emailLabels[i], value: e, href: `mailto:${e}`, Icon: Mail }));
    ((l.contact_emails ?? []) as string[]).forEach((email, i) => {
      const value = email.trim();
      if (!value || emails.some((existing) => existing.toLowerCase() === value.toLowerCase())) return;
      const label = (l.contact_email_labels?.[i] ?? "").trim();
      contactRows.push({ label: label || "Email", custom: !!label, value, href: `mailto:${value}`, Icon: Mail });
    });
    // Plain websites only: a Facebook or Instagram page belongs under Socials.
    listingWebsiteRows(listing as any).forEach((w) =>
      contactRows.push({ label: "", custom: false, value: w.label, href: w.href, Icon: Globe }),
    );
    // Instagram, then Facebook, then every other social link the listing has.
    const socialRows = listingSocialRows(listing as any).map((s) => ({
      label: "",
      custom: false,
      value: s.label,
      href: s.href,
      Icon: s.kind === "instagram" ? InstagramIcon : s.kind === "facebook" ? FacebookIcon : socialIconFor(s.label, s.href),
    }));
    return (
      <div style={{ padding: "16px 20px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
        {contactRows.length > 0 && (
          <>
            <h2 style={{ ...headStyle, margin: 0 }}>Contact</h2>
            <div style={{ ...cardStyle, padding: "4px 20px" }}>{contactRows.map(linkRow)}</div>
          </>
        )}
        {socialRows.length > 0 && (
          <>
            {/* Same breathing room the About tab gives "Good to Know": the
                container's 14px gap plus 14px on the heading itself. */}
            <h2 style={{ ...headStyle, margin: contactRows.length > 0 ? "14px 0 0" : 0 }}>Socials</h2>
            <div style={{ ...cardStyle, padding: "4px 20px" }}>{socialRows.map(linkRow)}</div>
          </>
        )}
      </div>
    );
  };


  const renderDetails = () => (
    <div style={{ padding: "16px 20px 20px" }}>
      {hasApp && (
        <div style={{ marginBottom: 14 }}>
          <h2 style={{ ...headStyle, margin: "0 0 14px" }}>{appName ? `${appName} App` : "App"}</h2>
          <div style={{ ...cardStyle, padding: "4px 20px" }}>
            {appLinks.map((a, i) => linkRow({ label: "", custom: false, value: a.label, href: a.href, Icon: Download }, i))}
          </div>
        </div>
      )}
      {categoryDetailTabs.length > 1 && (
        <div
          role="tablist"
          style={{
            display: "flex",
            gap: 6,
            marginBottom: 16,
            overflowX: "auto",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {categoryDetailTabs.map((t) => {
            const active = t.group === activeDetailsGroup;
            return (
              <button
                key={t.group}
                role="tab"
                aria-selected={active}
                onClick={() => setDetailsCatTab(t.group)}
                style={{
                  flexShrink: 0,
                  padding: "8px 14px",
                  borderRadius: 999,
                  border: `1px solid ${active ? "#423324" : C.border}`,
                  background: active ? "#423324" : "transparent",
                  color: active ? "#fff" : C.heading,
                  fontFamily: FONT,
                  fontSize: 12,
                  fontWeight: 400,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  cursor: "pointer",
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      )}
      {visibleSections.length === 0 ? (
        <p style={{ ...paraStyle, color: C.muted, textAlign: "center", marginTop: 40 }}>No additional details yet.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {visibleSections.map((s) => (
            <div key={s.key} style={{ ...cardStyle, padding: "20px 22px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                {s.iconComp && <s.iconComp size={17} strokeWidth={1.75} color={C.primary} />}
                <h3 style={{
                  margin: 0, fontFamily: FONT, fontWeight: 700, fontSize: 12,
                  letterSpacing: "0.1em", textTransform: "uppercase", color: C.heading,
                }}>{s.title}</h3>
              </div>
              {s.people ? (
                <div>
                  {s.people.map((person, i) => (
                    <div
                      key={i}
                      data-testid="practitioner-row"
                      style={{
                        padding: i === 0 ? "0 0 12px" : "12px 0",
                        paddingBottom: i === s.people!.length - 1 ? 0 : 12,
                        borderTop: i === 0 ? "none" : `1px solid ${C.border}`,
                      }}
                    >
                      <div style={{ fontSize: 15, fontWeight: 700, color: C.heading, lineHeight: 1.35 }}>{person.name}</div>
                      {person.title && <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.4, marginTop: 2 }}>{person.title}</div>}
                    </div>
                  ))}
                </div>
              ) : s.fields.length === 1 && s.fields[0].on === "__text__" ? (
                <div className="ld-richtext">{renderListingRichText(s.fields[0].label)}</div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 14, rowGap: 10 }}>
                  {s.fields.map((f, i) => {
                    const on = f.on === true || typeof f.on === "string";
                    return (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        {on
                          ? <Check size={16} strokeWidth={2} color={C.primary} style={{ flexShrink: 0 }} />
                          : <XIcon size={16} strokeWidth={2} color={C.muted} style={{ flexShrink: 0 }} />}
                        <span style={{ fontSize: 13, color: on ? C.text : C.muted, lineHeight: 1.4 }}>
                          {s.key === "accom-distance" || s.key === "accom-pricing" || s.key === "accom-capacity" || s.key === "shop-payment" || s.key.startsWith("hm-") ? f.label : formatDetailLabel(f.label)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // Small white glyph in a dark brown disc, matching the events list cards.
  // Same dark brown disc as the listed event card's rows on the Events page.
  const RELATED_ROW_ICON_DISC = {
    flexShrink: 0, width: 16, height: 16, borderRadius: 999, background: "#423324",
    display: "inline-flex", alignItems: "center", justifyContent: "center",
  } as const;

  const renderRelatedCard =(
    item: {
      id: string; title: string; image_url?: string | null; badge?: string | null;
      rows?: { icon?: "calendar" | "clock"; text: string }[];
    },
    to: string
  ) => (
    <Link
      key={item.id}
      to={to}
      style={{
        display: "flex", gap: 12, alignItems: "stretch",
        padding: 0, background: C.surface, border: `1px solid ${C.border}`,
        borderRadius: 16, textDecoration: "none", color: C.heading,
        overflow: "hidden", minHeight: 88,
      }}
    >
      <div style={{ width: 96, flexShrink: 0, alignSelf: "stretch", background: C.ivory }}>
        {item.image_url && <img src={item.image_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} loading="lazy" />}
      </div>
      <div style={{ flex: 1, minWidth: 0, padding: "12px 4px 12px 0", display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ ...type.cardTitleM, marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as const }}>
          {item.title}
        </div>
        {(item.rows ?? []).map((row, i) => (
          <div key={i} style={{ ...type.meta, marginTop: i === 0 ? 0 : 4, display: "flex", alignItems: "center", gap: 6 }}>
            {row.icon === "calendar" && (
              <span style={RELATED_ROW_ICON_DISC}><Calendar size={10} strokeWidth={2.1} color="#FFFFFF" /></span>
            )}
            {row.icon === "clock" && (
              <span style={RELATED_ROW_ICON_DISC}><Clock size={10} strokeWidth={2.1} color="#FFFFFF" /></span>
            )}
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 1, WebkitBoxOrient: "vertical" as const }}>{row.text}</span>
          </div>
        ))}
        {item.badge && (
          <div style={{ marginTop: 6, alignSelf: "flex-start", fontFamily: FONT, fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", color: "#fff", background: C.primary, padding: "3px 8px", borderRadius: 999 }}>
            {item.badge}
          </div>
        )}
      </div>
      <ArrowUpRight size={18} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0, alignSelf: "center", marginRight: 16, color: C.primary }} />
    </Link>
  );

  const renderSpecials = () => (
    <div style={{ padding: "20px" }}>
      <h2 style={headStyle}>Current Specials</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {(relatedSpecials ?? []).map((s: any) => {
          const validity = specialDateLine(s);
          const kind = specialKindOf(s);
          return renderRelatedCard(
            {
              id: s.id, title: s.title, image_url: s.image_url, badge: getSpecialBadge(s),
              rows: [
                ...(validity ? [{ text: validity }] : []),
                ...(kind ? [{ text: kind }] : []),
              ],
            },
            `/specials/${s.id}`
          );
        })}
      </div>
    </div>
  );

  const renderEvents = () => (
    <div style={{ padding: "20px" }}>
      <h2 style={headStyle}>Upcoming Events</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {(relatedEvents ?? [])
          .slice()
          .sort((a: any, b: any) => {
            const da = getEventSortDate(a)?.getTime() ?? Infinity;
            const db = getEventSortDate(b)?.getTime() ?? Infinity;
            return da - db;
          })
          .map((e: any) => {
            const dateText = formatEventDateRange(e) || e.date || "";
            const timeText = formatEventTime(e.start_time);
            return renderRelatedCard(
              {
                id: e.id, title: e.title, image_url: e.image_url,
                rows: [
                  ...(dateText ? [{ icon: "calendar" as const, text: dateText }] : []),
                  ...(timeText ? [{ icon: "clock" as const, text: timeText }] : []),
                ],
              },
              `/events/${e.id}`
            );
          })}
      </div>
    </div>
  );

  const renderOccasions = () => (
    <div style={{ padding: "20px" }}>
      <h2 style={headStyle}>Upcoming Occasions</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {(relatedOccasions ?? [])
          .slice()
          .sort((a: any, b: any) => (occasionListDate(a)?.getTime() ?? Infinity) - (occasionListDate(b)?.getTime() ?? Infinity))
          .map((o: any) => {
            const dateText = formatEventDateRange(o) || o.date || "";
            const timeText = occasionTimeLine(o, (t) => formatEventTime(t) || t);
            const deadline = occasionDeadlineLine(o);
            return renderRelatedCard(
              {
                id: o.id, title: o.title, image_url: eventImage(o, "card"),
                rows: [
                  ...(dateText ? [{ icon: "calendar" as const, text: dateText }] : []),
                  ...(timeText ? [{ icon: "clock" as const, text: timeText }] : []),
                  ...(deadline ? [{ text: deadline }] : []),
                ],
              },
              `/occasions/${o.id}`
            );
          })}
      </div>
    </div>
  );

  const renderResources = () => (
    <div className="px-5 pt-4 pb-5">
      <h2 style={{ ...headStyle, marginBottom: 14 }}>Local Channels</h2>
      <div className="flex flex-col gap-3">
        {(relatedChannels ?? []).map((channel) => (
          <Link
            key={channel.id}
            to={`/local-channels/${channel.slug}`}
            className="flex min-h-20 items-center gap-3 overflow-hidden rounded-2xl border border-border bg-card text-card-foreground"
          >
            <div className="h-20 w-20 shrink-0 bg-secondary">
              <img src={channelImage(channel, "listing")} alt="" className="h-full w-full object-cover" loading="lazy" />
            </div>
            <div className="min-w-0 flex-1 py-3">
              <div className="line-clamp-2" style={type.cardTitleM}>{getDisplayTitle(channel)}</div>
              {channel.meta?.trim() && <div className="mt-1" style={type.meta}>{channel.meta}</div>}
            </div>
            <ArrowUpRight size={18} strokeWidth={1.75} aria-hidden="true" className="mr-4 shrink-0 text-primary" />
          </Link>
        ))}
      </div>
    </div>
  );

  const renderGallery = () => (
    <div style={{ padding: "16px 20px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
      <h2 style={{ ...headStyle, margin: 0 }}>Gallery</h2>
      {galleryImages.length === 0 ? (
        <p style={{ ...paraStyle, color: C.muted, textAlign: "center", marginTop: 40 }}>No photos yet.</p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
          {galleryImages.map((url, i) => (
            <button key={i} type="button"
              onClick={() => { setLightboxIndex(i); setLightboxOpen(true); }}
              style={{ aspectRatio: "1 / 1", borderRadius: 12, overflow: "hidden", background: C.ivory, border: "none", padding: 0, cursor: "pointer" }}
              aria-label={`Open image ${i + 1}`}
            >
              <img src={url} alt={`${listing.title} ${i + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const renderLocation = () => {
    // A business's own name is never its address — falling back to the title
    // here (as this used to) meant "Copy Address" silently copied the
    // listing's name whenever `location` was empty, which is what "copy
    // address only copies the title" was actually describing: not a broken
    // copy mechanism, a wrong value being copied. The "Directions" row below
    // keeps its own title fallback — searching Google Maps by business name
    // is a reasonable substitute for a missing address; presenting the name
    // *as* an address is not.
    const addressText = listing.location || null;

    const copyAddress = async () => {
      if (!addressText) return;
      const ok = await copyToClipboard(addressText);
      if (ok) toast.success("Address copied");
      else toast.error("Couldn't copy the address");
    };

    // One row of the directions / address card: circled icon, label + value, arrow.
    const LocationRow = ({
      Icon, label, value, onClick, href, first,
    }: {
      Icon: IconComp; label: string; value: string; onClick?: () => void; href?: string; first?: boolean;
    }) => {
      const inner = (
        <>
          <span style={{
            width: 40, height: 40, borderRadius: "50%", background: C.soft,
            display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
          }}>
            <Icon size={17} strokeWidth={1.75} color={C.primary} />
          </span>
          <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
            <span style={{
              ...type.label, display: "block", marginBottom: 3,
            }}>
              {label}
            </span>
            <span style={{ display: "block", fontFamily: FONT, fontSize: 15, color: C.heading, wordBreak: "break-word" }}>
              {value}
            </span>
          </span>
          {href && <ArrowUpRight size={16} color={C.muted} style={{ flexShrink: 0 }} />}
        </>
      );
      const rowStyle: React.CSSProperties = {
        display: "flex", alignItems: "center", gap: 14, width: "100%",
        padding: "16px 0", textDecoration: "none",
        background: "none", border: "none", cursor: "pointer",
        borderTop: first ? "none" : `1px solid ${C.divider}`,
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
            <div style={{ fontFamily: FONT, fontSize: 15, color: C.heading }}>
              Hoedspruit &amp; Surrounds
            </div>
          ) : (
            <>
              <div style={{ borderRadius: "16px 16px 0 0", overflow: "hidden" }}>
                <LocationMap
                  coords={mapPlace?.coords ?? null}
                  precise={mapPlace?.precise ?? true}
                  href={directionsHref}
                  label={listing.title}
                  pinColor={C.primary}
                />
              </div>
              <div style={{ padding: "14px 20px 16px" }}>
                {listing.location && (
                  <div style={type.cardTitleL}>
                    {listing.location}
                  </div>
                )}
                {kmFromTown && (
                  <div style={{ fontFamily: FONT, fontSize: 14, color: C.muted, marginTop: 4 }}>
                    {kmFromTown}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {!isSurrounds && (
          <div style={{ ...cardStyle, padding: "0 20px" }}>
            <LocationRow first Icon={Navigation} label="Directions" value="Open in Google Maps" href={directionsHref} />
            {addressText && (
              <LocationRow Icon={Copy} label="COPY ADDRESS" value={addressText} onClick={copyAddress} />
            )}
          </div>
        )}

      </div>
    );
  };

  const floatBtn: React.CSSProperties = {
    width: 40, height: 40, borderRadius: 999,
    background: "#FFFFFF", border: "none", cursor: "pointer",
    display: "flex", alignItems: "center", justifyContent: "center",
    boxShadow: "0 2px 8px rgba(0,0,0,0.18)",
  };

  return (
    <div style={{ minHeight: "100vh", background: C.bg, paddingBottom: actions.length > 0 ? "calc(var(--nav-clearance) + 90px)" : "var(--nav-clearance)", fontFamily: FONT, color: C.text }}>
      <Seo
        title={`${listing.title} — Hello Hoedspruit`}
        description={
          (listing.description ? String(listing.description).replace(/<[^>]*>/g, "").trim() : "") ||
          `${listing.title} in Hoedspruit. Find contact details, hours, location and more on Hello Hoedspruit.`
        }
        path={`/listing/${listing.id}`}
        image={listing.image_url || undefined}
        type="article"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "LocalBusiness",
          name: listing.title,
          description: listing.description
            ? String(listing.description).replace(/<[^>]*>/g, "").trim().slice(0, 500)
            : undefined,
          image: listing.image_url || undefined,
          url: `https://hello-hoedspruit-hub.lovable.app/listing/${listing.id}`,
          telephone: (listing as any).phone || undefined,
          address: (listing as any).address
            ? { "@type": "PostalAddress", streetAddress: (listing as any).address, addressLocality: "Hoedspruit", addressCountry: "ZA" }
            : { "@type": "PostalAddress", addressLocality: "Hoedspruit", addressCountry: "ZA" },
        }}
      />
      {/* Hero (4:3) with floating action buttons */}
      {showHero ? (
        <div style={{ position: "relative", width: "100%", aspectRatio: "4 / 3", background: "#DDD6C0", overflow: "hidden" }}>
          <img
            src={heroImgUrl}
            alt={listing.title}
            onError={() => setHeroImgError(true)}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
          <button
            onClick={() => navigate(-1)}
            aria-label="Back"
            style={{
              ...floatBtn,
              position: "absolute",
              top: "var(--overlay-top)",
              left: 16,
              zIndex: 2,
            }}
          >
            <BackArrowIcon size={20} color={C.heading} />
          </button>
          <div style={{
            position: "absolute",
            top: "var(--overlay-top)",
            right: 16,
            zIndex: 2,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}>
            <button onClick={handleShare} aria-label="Share" style={floatBtn}>
              <Share2 size={20} strokeWidth={1.6} color={C.heading} />
            </button>
            <button onClick={handleToggleFavourite} aria-label={isFavourited ? "Unsave" : "Save"} style={floatBtn}>
              <Heart size={20} strokeWidth={2} color={isFavourited ? "#715a3d" : C.primary} fill={isFavourited ? "#715a3d" : "none"} />
            </button>
            <button onClick={() => setMoreOptionsOpen(true)} aria-label="More options" style={floatBtn}>
              <MoreHorizontal size={20} strokeWidth={1.8} color={C.heading} />
            </button>
            {isAdmin && (
              <button onClick={() => navigate(`/admin/listings?edit=${listing.id}&returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`, { replace: true })} aria-label="Edit" style={floatBtn}>
                <Pencil size={18} strokeWidth={1.6} color={C.heading} />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div style={{ position: "relative", paddingTop: "var(--safe-top)", background: C.surface }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px" }}>
            <button onClick={() => navigate(-1)} aria-label="Back" style={{ ...floatBtn, position: "relative" }}>
              <BackArrowIcon size={20} color={C.heading} />
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button onClick={handleShare} aria-label="Share" style={floatBtn}>
                <Share2 size={20} strokeWidth={1.6} color={C.heading} />
              </button>
              <button onClick={handleToggleFavourite} aria-label={isFavourited ? "Unsave" : "Save"} style={floatBtn}>
                <Heart size={20} strokeWidth={2} color={isFavourited ? "#715a3d" : C.primary} fill={isFavourited ? "#715a3d" : "none"} />
              </button>
              <button onClick={() => setMoreOptionsOpen(true)} aria-label="More options" style={floatBtn}>
                <MoreHorizontal size={20} strokeWidth={1.8} color={C.heading} />
              </button>
              {isAdmin && (
                <button onClick={() => navigate(`/admin/listings?edit=${listing.id}&returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`, { replace: true })} aria-label="Edit" style={floatBtn}>
                  <Pencil size={18} strokeWidth={1.6} color={C.heading} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Title sheet — overlaps the hero with a rounded top edge */}
      <div style={{
        position: "relative",
        zIndex: 3,
        background: C.surface,
        borderRadius: showHero ? "28px 28px 0 0" : 0,
        marginTop: showHero ? -28 : 0,
        padding: "22px 20px 0",
      }}>
        {/* Categories — small brown text above the title, dot-separated */}
        {categoryChips.length > 0 && (
          <div style={{ ...categoryLineStyle, marginTop: 0, marginBottom: 8 }}>
            {categoryChips.map((t, i) => (
              <span key={t}>
                {i > 0 && <span style={{ color: C.accent, margin: "0 6px" }}>·</span>}
                {t}
              </span>
            ))}
          </div>
        )}

        <h1
          data-no-title-case={(listing as any).title_override?.trim() ? "true" : undefined}
          style={{
            ...type.pageTitle, margin: 0,
          }}
        >
          {(listing as any).title_override?.trim()
            ? <span data-no-title-case="true">{(listing as any).title_override}</span>
            : listing.title}
        </h1>
        {verified && <div><VerifiedBadge /></div>}


        {/* 16px from each screen edge: the sheet's own padding is 20px. */}
        <div style={{ margin: "16px -4px 0", paddingBottom: 16 }}>
          <ListingInfoCard rows={infoRows} onOpenTab={(k) => setTab(k)} />
        </div>

      </div>

      {/* Sticky tab bar */}
      <nav style={{
        position: "sticky", top: 0, zIndex: 30,
        background: C.surface, borderBottom: `1px solid rgba(112,90,61,0.14)`,
        display: "flex",
        padding: "12px 12px 0",
        overflowX: "auto",
      }} className="scrollbar-hide">
        {visibleTabs.map(t => <TabBtn key={t.key} k={t.key} label={t.label} />)}
      </nav>

      {/* Tab content */}
      <section style={{ background: C.bg }}>
        {activeTab === "about" && renderAbout()}
        {activeTab === "hours" && renderHours()}
        {activeTab === "contact" && renderContact()}
        {activeTab === "details" && renderDetails()}
        {activeTab === "specials" && renderSpecials()}
        {activeTab === "events" && renderEvents()}
        {activeTab === "occasions" && renderOccasions()}
        {activeTab === "resources" && renderResources()}
        {activeTab === "menus" && (
          <div style={{ padding: "16px 20px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
            <h2 style={{ ...headStyle, margin: 0 }}>{menuCardTitle(menus.length)}</h2>
            <div style={{ ...cardStyle, padding: "4px 20px" }}>
              {menus.map((m, i) => linkRow({ label: "", custom: false, value: m.label, href: m.href, Icon: UtensilsCrossed }, i))}
            </div>
          </div>
        )}
        {activeTab === "gallery" && renderGallery()}
        {activeTab === "location" && renderLocation()}
      </section>

      {/* Fixed action bar, parked just above the bottom nav. BottomNav grows
          by var(--safe-bottom) for the home-indicator inset, so this has to
          clear that too or a taller inset pushes the nav up into it. */}
      {actions.length > 0 && (
        <div style={{
          position: "fixed", bottom: "calc(74px + var(--safe-bottom) + 10px)", left: "50%", transform: "translateX(-50%)",
          zIndex: 40, width: "100%", maxWidth: 480,
          padding: "0 14px", boxSizing: "border-box",
          display: "flex", gap: 8,
        }}>
          {actions.map((a, i) => <ActionBtn key={a.key} a={a} i={i} />)}
        </div>
      )}

      <ImageLightbox
        images={galleryImages}
        initialIndex={lightboxIndex}
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        alt={listing.title}
      />

      <ListingMoreOptionsSheet
        open={moreOptionsOpen}
        onClose={() => setMoreOptionsOpen(false)}
        options={[
          {
            key: "suggest-edit",
            label: "Suggest an edit",
            Icon: Pencil,
            onSelect: () => { setMoreOptionsOpen(false); setSuggestEditOpen(true); },
          },
          ...(businessFeaturesEnabled === true ? [{
            key: "own-business",
            label: "Own this business?",
            Icon: Store,
            onSelect: () => { setMoreOptionsOpen(false); navigate("/business/claim"); },
          }] : []),
        ]}
      />

      <SuggestEditSheet
        open={suggestEditOpen}
        onClose={() => setSuggestEditOpen(false)}
        listingTitle={listing.title}
        currentUser={user}
      />

      <BottomNav />
    </div>
  );
};

// ----- Shared inline styles -----
const headStyle: React.CSSProperties = {
  margin: "0 0 10px",
  ...type.sectionTitle, textTransform: "none",
};
const paraStyle: React.CSSProperties = {
  ...type.body, margin: "0 0 10px",
};
const iconBtn: React.CSSProperties = {
  width: 40, height: 40, borderRadius: 999,
  background: "none", border: "none", cursor: "pointer",
  display: "flex", alignItems: "center", justifyContent: "center",
};

// Small brown category line sitting directly under the listing title.
const categoryLineStyle: React.CSSProperties = {
  marginTop: 8,
  ...type.label,
  lineHeight: 1.4,
  color: "#715A3D",
};

type ListingMoreOption = {
  key: string;
  label: string;
  Icon: IconComp;
  onSelect: () => void;
};

const ListingMoreOptionsSheet = ({
  open, onClose, options,
}: {
  open: boolean;
  onClose: () => void;
  options: ListingMoreOption[];
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="More options"
      style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(10,10,10,0.4)", display: "flex", alignItems: "flex-end" }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          fontFamily: FONT, width: "100%", background: C.ivory,
          borderRadius: "20px 20px 0 0", padding: "16px 20px calc(20px + var(--safe-bottom))",
          animation: "ld-slide-up 250ms cubic-bezier(0.2, 0.8, 0.2, 1)",
        }}
      >
        <style>{`@keyframes ld-slide-up { from { transform: translateY(100%);} to { transform: translateY(0);} }`}</style>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <h2 style={{ ...type.sectionTitle, margin: 0 }}>More options</h2>
          <button type="button" onClick={onClose} aria-label="Close" style={{ border: "none", background: "transparent", cursor: "pointer", padding: 4 }}>
            <XIcon size={20} color={C.heading} strokeWidth={1.75} />
          </button>
        </div>
        <div>
          {options.map(({ key, label, Icon, onSelect }, index) => (
            <button
              key={key}
              type="button"
              onClick={onSelect}
              style={{
                width: "100%", minHeight: 56, display: "flex", alignItems: "center", gap: 14,
                padding: "12px 2px", border: "none", borderTop: index === 0 ? "none" : `1px solid ${C.divider}`,
                background: "transparent", color: C.heading, cursor: "pointer", textAlign: "left",
                fontFamily: FONT, fontSize: 16, fontWeight: 600,
              }}
            >
              <Icon size={20} strokeWidth={1.75} color={C.primary} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// ----- Suggest edit sheet -----
const suggestInputStyle: React.CSSProperties = {
  ...type.input,
  background: "#fff", border: `2px solid #C5C0BA`, borderRadius: 12,
  padding: "13px 14px", outline: "none", width: "100%", boxSizing: "border-box",
  lineHeight: 1.4,
};

const suggestLabelStyle: React.CSSProperties = {
  ...type.eyebrow, color: "#423324", marginBottom: 6, display: "block",
};

const SuggestEditSheet = ({
  open, onClose, listingTitle, currentUser,
}: {
  open: boolean; onClose: () => void; listingTitle: string;
  currentUser: { email?: string | null; user_metadata?: Record<string, any> } | null;
}) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [editType, setEditType] = useState("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isSignedIn = !!currentUser;
  const signedInName =
    (currentUser?.user_metadata?.display_name as string | undefined)?.trim() ||
    (currentUser?.user_metadata?.first_name as string | undefined)?.trim() ||
    (currentUser?.email ? currentUser.email.split("@")[0] : "");
  const signedInEmail = currentUser?.email ?? "";

  if (!open) return null;

  const submit = async () => {
    const finalName = isSignedIn ? signedInName : name.trim();
    const finalEmail = isSignedIn ? signedInEmail : email.trim();
    if (!finalName || !finalEmail || !editType.trim() || !details.trim()) {
      toast.error("Please fill in all the fields.");
      return;
    }
    setSubmitting(true);
    const composed = `[Suggest an edit]\nListing: ${listingTitle}\nWhat needs updating: ${editType.trim()}\n\nDetails:\n${details.trim()}`;
    const { error } = await supabase.from("contact_submissions").insert({
      name: finalName, email: finalEmail, message: composed,
    });
    setSubmitting(false);
    if (error) { toast.error("Couldn't send right now. Try again shortly."); return; }
    toast.success("Thanks — we'll take a look.");
    setName(""); setEmail(""); setEditType(""); setDetails("");
    onClose();
  };

  return (
    <div role="dialog" aria-modal="true"
      style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(10,10,10,0.4)", display: "flex", alignItems: "flex-end" }}
      onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{
        fontFamily: FONT, width: "100%", background: C.surface,
        borderRadius: "20px 20px 0 0", padding: "20px 20px 32px",
        animation: "ld-slide-up 250ms cubic-bezier(0.2, 0.8, 0.2, 1)",
        maxHeight: "90vh", overflowY: "auto",
      }}>
        <style>{`@keyframes ld-slide-up { from { transform: translateY(100%);} to { transform: translateY(0);} }`}</style>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.08em", color: C.muted, textTransform: "uppercase" }}>{"\n"}</div>
          <button onClick={onClose} aria-label="Close" style={{ border: "none", background: "transparent", cursor: "pointer", padding: 4 }}>
            <XIcon size={20} color={C.heading} strokeWidth={1.75} />
          </button>
        </div>
        <h2 style={{ ...type.sectionTitle, margin: "0 0 8px" }}>Suggest an Edit</h2>
        <p style={{ fontSize: 14, lineHeight: 1.55, color: C.text, margin: "0 0 20px" }}>
          Spotted something out of date or inaccurate on <strong style={{ color: C.heading, fontWeight: 700 }}>{listingTitle}</strong>? Please let us know and we will get it updated.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {!isSignedIn && (
            <>
              <div>
                <label style={suggestLabelStyle}>Your name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jane Smith" style={suggestInputStyle} />
              </div>
              <div>
                <label style={suggestLabelStyle}>Your email</label>
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="you@example.com" style={suggestInputStyle} />
              </div>
            </>
          )}
          <div>
            <label style={suggestLabelStyle}>What needs updating?</label>
            <input value={editType} onChange={(e) => setEditType(e.target.value)} placeholder="e.g. Opening hours, phone number, address" style={suggestInputStyle} />
          </div>
          <div>
            <label style={suggestLabelStyle}>Details</label>
            <textarea value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Please share the correct details." rows={5} style={{ ...suggestInputStyle, resize: "none" }} />
          </div>
        </div>
        <button onClick={submit} disabled={submitting} style={{
          fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
          marginTop: 20, width: "100%", height: 48, borderRadius: 9999,
          background: "#423324", color: "#FFFFFF", border: "none",
          fontSize: 14, fontWeight: 500, lineHeight: "20px",
          padding: "8px 16px",
          display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
          cursor: submitting ? "default" : "pointer", opacity: submitting ? 0.6 : 1,
        }}>
          {submitting ? "Sending..." : "Send Suggestion"}
        </button>
      </div>
    </div>
  );
};

export default ListingDetail;
