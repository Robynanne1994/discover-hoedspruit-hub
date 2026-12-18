import { categoryMatchesTerm, rankSmartResults, titleSearchRegex } from "@/lib/smartSearch";
import { useState, useMemo, useLayoutEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Search, MapPin, AlertTriangle, Phone, Siren, ChevronRight, ArrowUpRight, ArrowLeft, LayoutGrid, List, X, Tag, Banknote, Fuel, Luggage } from "lucide-react";
import { useActiveAtmCount } from "@/hooks/useActiveAtms";
import { useActiveFuelStationCount } from "@/hooks/useActiveFuelStations";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import PageHeader from "@/components/PageHeader";
import { getDisplayTitle, noTitleCaseProps } from "@/lib/displayTitle";
import { pinFeatured } from "@/lib/featuredFirst";
import OpenNowSwitch from "@/components/OpenNowSwitch";
import SkeletonImage from "@/components/SkeletonImage";
import { listingImage, LISTING_IMAGE_COLUMNS } from "@/lib/imageFallback";
import { VerifiedCardMark } from "@/components/VerifiedBadge";
import { useVerifiedListingIds } from "@/lib/listingVerified";
import { isAnyOpenNow, withHoursColumns } from "@/lib/openHours";
import { countUniqueBusinesses } from "@/lib/listingTotals";
import { useAuth } from "@/hooks/useAuth";
import { useRequireAuth } from "@/hooks/useGuestAuth";
import Seo from "@/components/Seo";
import { MUTED, type , MUTED as TOKEN_MUTED} from "@/lib/type";
import {
  QUICK_CARD_LOCATION_FONT_SIZE,
  QUICK_CARD_LOCATION_LINE_HEIGHT,
  QUICK_CARD_TITLE_FONT_SIZE,
  QUICK_CARD_TITLE_LINE_HEIGHT,
  categoryLineBudget,
  countTextLines,
} from "@/lib/quickCardLines";


const FONT_BODY = "'Helvetica Neue', Helvetica, Arial, sans-serif";

const COLORS = {
  bg: "#E6E0CC",
  card: "#FFFFFF",
  ink: "#1A1A1A",
  muted: MUTED,
  divider: "rgba(2,2,2,0.08)",
  emergencyBg: "#FBE6E6",
  emergencyInk: "#C0392B",
  dark: "#423324",
  toggleTrack: "#FFFFFF",
  chipBorder: "rgba(26,26,26,0.10)",
  eyebrow: "#715A3D",
};

/**
 * Quick-filter rows leave space for a square homepage crop and a two-line title.
 * The image stays square even when the text needs a taller card.
 */
const QUICK_RESULT_HEIGHT = 112;

// Open Now is a switch under the chips, kept in the same quick-filter state.
const OPEN_NOW = "Open Now";
const QUICK_FILTERS = ["Saved", "Child-Friendly", "Pet-Friendly", "Wheelchair Accessible"];

type ViewMode = "grid" | "list";
type SortMode = "default" | "count" | "az";

const VIEW_MODE_STORAGE_KEY = "explore-view-mode";
const CATEGORY_GRID_FADE = "linear-gradient(to top, rgba(26,20,14,0.88) 0%, rgba(26,20,14,0.74) 60%, rgba(26,20,14,0) 90%)";

const readStoredViewMode = (): ViewMode => {
  try {
    const stored = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    return stored === "grid" || stored === "list" ? stored : "grid";
  } catch {
    return "grid";
  }
};

/**
 * A quick-filter result row: a square homepage crop beside the listing's title,
 * category names and location. The category names are the only text allowed to
 * wrap, and only while the title and the location have both stayed on one line —
 * measured from the rendered card, so a two-line title keeps the names on a
 * single ellipsised line as before.
 */
const QuickResultCard = ({
  listing,
  cardCategories,
  verified,
}: {
  listing: any;
  cardCategories: string[];
  verified: boolean;
}) => {
  const titleRef = useRef<HTMLParagraphElement>(null);
  const locationRef = useRef<HTMLParagraphElement>(null);
  const [lineBudget, setLineBudget] = useState(1);

  useLayoutEffect(() => {
    const measure = () => {
      const titleLines = countTextLines(
        titleRef.current?.offsetHeight ?? 0,
        QUICK_CARD_TITLE_FONT_SIZE,
        QUICK_CARD_TITLE_LINE_HEIGHT,
      );
      const locationLines = countTextLines(
        locationRef.current?.offsetHeight ?? 0,
        QUICK_CARD_LOCATION_FONT_SIZE,
        QUICK_CARD_LOCATION_LINE_HEIGHT,
      );
      const next = categoryLineBudget(titleLines, locationLines);
      setLineBudget((prev) => (prev === next ? prev : next));
    };
    measure();
    // Either line can reflow after the first paint: a late font load or a
    // narrower window moves a title onto its second line, so re-measure.
    const observer = new ResizeObserver(measure);
    if (titleRef.current) observer.observe(titleRef.current);
    if (locationRef.current) observer.observe(locationRef.current);
    return () => observer.disconnect();
  }, [listing.id, listing.title, listing.location]);

  const image = listingImage(listing, "homepage");
  const categoriesWrap = lineBudget > 1;

  return (
    <Link
      to={`/listing/${listing.id}`}
      style={{
        display: "flex",
        alignItems: "stretch",
        background: COLORS.card,
        borderRadius: 16,
        overflow: "hidden",
        textDecoration: "none",
        minHeight: QUICK_RESULT_HEIGHT,
        transition: "transform 150ms ease-out",
      }}
      onPointerDown={(e) => (e.currentTarget.style.transform = "scale(0.99)")}
      onPointerUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
      onPointerLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
    >
      <div className="relative aspect-square w-28 shrink-0 self-start overflow-hidden bg-muted">
        {image && (
          <img
            src={image}
            alt={listing.title}
            className="block h-full w-full object-cover"
          />
        )}
        {verified && <VerifiedCardMark size="tile" />}
      </div>
      <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "flex-start", gap: 12, padding: "11px 14px 12px 14px" }}>
        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <p
            {...noTitleCaseProps(listing)}
            ref={titleRef}
            style={{
              fontSize: 15,
              fontWeight: 600,
              color: COLORS.ink,
              margin: 0,
              lineHeight: 1.25,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflowWrap: "anywhere",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {getDisplayTitle(listing)}
          </p>
          <div style={{ minWidth: 0 }}>
            {cardCategories.length > 0 && (
              <p
                style={{
                  display: "flex",
                  alignItems: categoriesWrap ? "flex-start" : "center",
                  fontFamily: FONT_BODY,
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: "0.05em",
                  textTransform: "uppercase",
                  color: COLORS.eyebrow,
                  margin: 0,
                  gap: 4,
                  minWidth: 0,
                  lineHeight: 1.3,
                }}
              >
                <Tag size={10} strokeWidth={2} style={{ flexShrink: 0, marginTop: categoriesWrap ? 1.5 : 0 }} />
                <span
                  style={
                    categoriesWrap
                      ? {
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflowWrap: "anywhere",
                          overflow: "hidden",
                          minWidth: 0,
                        }
                      : {
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          minWidth: 0,
                        }
                  }
                >
                  {cardCategories.join(" · ")}
                </span>
              </p>
            )}
            {listing.location && (
              <p
                ref={locationRef}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  fontSize: 12,
                  lineHeight: 1.3,
                  color: COLORS.muted,
                  margin: 0,
                  marginTop: 3,
                  gap: 4,
                  minWidth: 0,
                }}
              >
                <MapPin size={11} strokeWidth={1.8} style={{ flexShrink: 0, marginTop: 2 }} />
                <span
                  style={{
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflowWrap: "anywhere",
                    overflow: "hidden",
                    minWidth: 0,
                  }}
                >
                  {listing.location}
                </span>
              </p>
            )}
          </div>
        </div>
        <ArrowUpRight size={18} color="#1A1A1A" style={{ flexShrink: 0 }} />
      </div>

    </Link>
  );
};


const Categories = () => {
  const { data: activeAtmCount, isError: atmCountError } = useActiveAtmCount();
  const { data: activeFuelCount, isError: fuelCountError } = useActiveFuelStationCount();
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>(readStoredViewMode);
  const [sortMode, setSortMode] = useState<SortMode>("default");
  const selectViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    try {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {
      // A blocked preference must never stop the view buttons working.
    }
  };
  const [activeQuick, setActiveQuick] = useState<string[]>([]);
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const requireAuth = useRequireAuth();
  const fromSearch = !!(location.state as { fromSearch?: boolean } | null)?.fromSearch;

  const hasQuickFilter = (label: string) => activeQuick.includes(label);

  const toggleQuick = (label: string) => {
    if (label === "Saved" && !user) {
      requireAuth("view saved listings");
      return;
    }
    setActiveQuick((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const clearQuickFilters = () => setActiveQuick([]);

  const { data: categories, isLoading } = useQuery({
    queryKey: ["categories-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("is_quick_category", false)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const { data: listingCountData, isLoading: countsLoading } = useQuery({
    queryKey: ["listing-counts-by-category"],
    queryFn: async () => {
      const fetchAllRange = async <T,>(
        fetcher: (from: number, to: number) => Promise<{ data: T[] | null; error: any }>
      ): Promise<T[]> => {
        const PAGE = 1000;
        const all: T[] = [];
        for (let from = 0; ; from += PAGE) {
          const to = from + PAGE - 1;
          const { data, error } = await fetcher(from, to);
          if (error) throw error;
          if (!data || data.length === 0) break;
          all.push(...data);
          if (data.length < PAGE) break;
        }
        return all;
      };

      const [junctions, listingRows] = await Promise.all([
        fetchAllRange<{ listing_id: string; category_id: string }>(async (from, to) =>
          await supabase.from("listing_categories").select("listing_id, category_id").range(from, to)
        ),
        fetchAllRange<{ id: string; category_id: string | null }>(async (from, to) =>
          await supabase.from("listings").select("id, category_id").eq("is_active", true).range(from, to)
        ),
      ]);

      const pairs = new Set<string>();
      junctions.forEach((r) => {
        if (r.listing_id && r.category_id) pairs.add(`${r.listing_id}::${r.category_id}`);
      });
      listingRows.forEach((r) => {
        if (r.id && r.category_id) pairs.add(`${r.id}::${r.category_id}`);
      });

      const counts: Record<string, number> = {};
      pairs.forEach((key) => {
        const cat = key.split("::")[1];
        counts[cat] = (counts[cat] || 0) + 1;
      });
      return {
        counts,
        totalListings: countUniqueBusinesses(listingRows.map((listing) => listing.id)),
      };
    },
  });
  const listingCounts = listingCountData?.counts;
  const totalListings = listingCountData?.totalListings ?? 0;

  const { data: savedIds } = useQuery({
    queryKey: ["user-saved-listings", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("favourites" as any)
        .select("item_id")
        .eq("user_id", user!.id)
        .eq("item_type", "listing");
      if (error) throw error;
      return new Set((data as any[]).map((r) => r.item_id as string));
    },
    enabled: !!user,
  });

  const savedActive = activeQuick.includes("Saved");
  // Stable, order-independent signature of the saved set so the query below
  // refetches when the user saves/unsaves while the filter is open.
  const savedListArray = useMemo(
    () => (savedIds ? Array.from(savedIds).sort() : []),
    [savedIds]
  );

  const { data: filteredListings, isLoading: filteredLoading } = useQuery({
    queryKey: ["explore-quick-filter-listings", savedActive, savedActive ? savedListArray : "all"],
    queryFn: async () => withHoursColumns(async (hoursCols) => {
      const cols =
        `id, title, title_override, ${LISTING_IMAGE_COLUMNS}, location, category_id, ${hoursCols}, child_friendly, good_for_kids, pets_allowed, wheelchair_friendly, wheelchair_car_park`;

      // When "Saved" is active the result can only ever be a subset of the
      // user's saved listings, so fetch those rows directly by id. This is
      // bounded and — unlike a top-N featured slice — never drops a saved
      // listing just because it isn't near the top of the full list.
      if (savedActive) {
        if (savedListArray.length === 0) return [];
        const CHUNK = 200; // keep each `in(...)` URL comfortably short
        const rows: any[] = [];
        for (let i = 0; i < savedListArray.length; i += CHUNK) {
          const chunk = savedListArray.slice(i, i + CHUNK);
          const { data, error } = await supabase.from("listings").select(cols).eq("is_active", true).in("id", chunk);
          if (error) throw error;
          rows.push(...(data || []));
        }
        return rows;
      }

      // Otherwise scan the full listing set (paginated) so Open Now / Kid
      // Friendly / Pet Friendly cover every listing, not just the first page.
      const PAGE = 1000;
      const all: any[] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await supabase
          .from("listings")
          .select(cols)
          .eq("is_active", true)
          .order("is_featured", { ascending: false })
          .range(from, from + PAGE - 1);
        if (error) throw error;
        if (!data || data.length === 0) break;
        all.push(...data);
        if (data.length < PAGE) break;
      }
      return all;
    }),
    // Wait for the saved set to load before running the "Saved" branch so we
    // never fetch against a half-loaded id list.
    enabled: activeQuick.length > 0 && (!savedActive || savedIds !== undefined),
  });

  const quickFilteredResults = useMemo(() => {
    if (!filteredListings) return [];
    return filteredListings.filter((l: any) => {
      if (hasQuickFilter(OPEN_NOW) && !isAnyOpenNow(l)) return false;
      if (hasQuickFilter("Saved") && !(savedIds?.has(l.id))) return false;
      if (hasQuickFilter("Child-Friendly") && !l.child_friendly && !l.good_for_kids) return false;
      if (hasQuickFilter("Pet-Friendly") && !l.pets_allowed) return false;
      if (hasQuickFilter("Wheelchair Accessible") && !l.wheelchair_friendly && !l.wheelchair_car_park) return false;
      return true;
    });
  }, [filteredListings, activeQuick, savedIds]);

  // Category names for the quick-filter result cards. A listing can sit in
  // several categories (junction rows) on top of its legacy `category_id`, so
  // both sources feed the same map. Only runs once a quick filter is open.
  const { data: categoryIndex } = useQuery({
    queryKey: ["explore-listing-category-titles"],
    queryFn: async () => {
      const PAGE = 1000;
      const junctions: { listing_id: string; category_id: string }[] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await supabase
          .from("listing_categories")
          .select("listing_id, category_id")
          .range(from, from + PAGE - 1);
        if (error) throw error;
        if (!data || data.length === 0) break;
        junctions.push(...(data as any[]));
        if (data.length < PAGE) break;
      }

      // Quick categories are excluded from the Explore grid, so they'd name a
      // category the reader can't actually browse to from here.
      const { data: cats, error: catError } = await supabase
        .from("categories")
        .select("id, title")
        .eq("is_quick_category", false)
        .order("sort_order");
      if (catError) throw catError;

      const titleById = new Map<string, string>();
      const rankById = new Map<string, number>();
      (cats || []).forEach((c: any, i: number) => {
        titleById.set(c.id, c.title);
        rankById.set(c.id, i);
      });

      const byListing = new Map<string, string[]>();
      junctions.forEach((r) => {
        if (!r.listing_id || !r.category_id || !titleById.has(r.category_id)) return;
        const ids = byListing.get(r.listing_id) || [];
        if (!ids.includes(r.category_id)) ids.push(r.category_id);
        byListing.set(r.listing_id, ids);
      });

      return { titleById, rankById, byListing };
    },
    enabled: activeQuick.length > 0,
  });

  // Category titles for one listing, in the same order the Explore grid lists
  // them so a listing always reads its categories the same way round.
  const categoryTitlesFor = (listing: any): string[] => {
    if (!categoryIndex) return [];
    const ids = [...(categoryIndex.byListing.get(listing.id) || [])];
    if (listing.category_id && !ids.includes(listing.category_id)) ids.push(listing.category_id);
    return ids
      .filter((cid) => categoryIndex.titleById.has(cid))
      .sort((a, b) => (categoryIndex.rankById.get(a) ?? 0) - (categoryIndex.rankById.get(b) ?? 0))
      .map((cid) => categoryIndex.titleById.get(cid)!);
  };

  // Wheelchair Accessible: restaurants, cafes and accommodation count when
  // wheelchair_friendly is yes; shopping counts when wheelchair_car_park is yes.
  const wheelchairOk = (listing: any): boolean => {
    const titles = categoryTitlesFor(listing).map((t) => t.toLowerCase());
    const dining = titles.some((t) => /restaurant|caf|accommodation|stay/.test(t));
    const shopping = titles.some((t) => /shop/.test(t));
    return (dining && !!listing.wheelchair_friendly) || (shopping && !!listing.wheelchair_car_park);
  };
  const quickResults = hasQuickFilter("Wheelchair Accessible")
    ? (categoryIndex ? quickFilteredResults.filter(wheelchairOk) : [])
    : quickFilteredResults;

  // Treat "waiting for the saved set" as loading too, otherwise the empty
  // state flashes before the saved ids resolve.
  const quickLoading = filteredLoading || (savedActive && savedIds === undefined);

  const debouncedSearch = search.trim();

  const matchingCategoryIds = useMemo(() => {
    if (!categories || !debouncedSearch) return [];
    const q = debouncedSearch.toLowerCase();
    return categories.filter((c) => categoryMatchesTerm(q, c.title)).map((c) => c.id);
  }, [categories, debouncedSearch]);

  const { data: searchedListings } = useQuery({
    queryKey: ["explore-listing-search", debouncedSearch, matchingCategoryIds],
    queryFn: async () => {
      if (!debouncedSearch) return [];
      const escaped = debouncedSearch.replace(/[%,]/g, " ");
      const titleQ = supabase
        .from("listings")
        .select("id, title, title_override, image_url, location, category_id, is_featured")
        .eq("is_active", true)
        .filter("title", "imatch", titleSearchRegex(escaped) || ".")
        .limit(20);

      const catDirectQ = matchingCategoryIds.length
        ? supabase
            .from("listings")
            .select("id, title, title_override, image_url, location, category_id, is_featured")
            .eq("is_active", true)
            .in("category_id", matchingCategoryIds)
            .limit(50)
        : null;

      const junctionQ = matchingCategoryIds.length
        ? supabase
            .from("listing_categories")
            .select("listing_id")
            .in("category_id", matchingCategoryIds)
            .limit(200)
        : null;

      const [titleRes, catRes, juncRes] = await Promise.all([titleQ, catDirectQ, junctionQ]);
      if (titleRes.error) throw titleRes.error;

      const map = new Map<string, any>();
      (catRes?.data || []).forEach((l) => map.set(l.id, l));

      const junctionIds = (juncRes?.data || []).map((r: any) => r.listing_id).filter(Boolean);
      const missingIds = junctionIds.filter((id) => !map.has(id));
      if (missingIds.length) {
        const { data: extra } = await supabase
          .from("listings")
          .select("id, title, title_override, image_url, location, category_id, is_featured")
          .eq("is_active", true)
          .in("id", missingIds);
        (extra || []).forEach((l) => map.set(l.id, l));
      }
      // Title matches lead (featured first), then category matches.
      const titled = pinFeatured(titleRes.data || []);
      return rankSmartResults(titled, pinFeatured(Array.from(map.values()))).slice(0, 40);
    },
    enabled: debouncedSearch.length >= 2,
  });

  const filteredCategories = useMemo(() => {
    if (!categories) return [];
    if (!debouncedSearch) return categories;
    const q = debouncedSearch.toLowerCase();
    return categories.filter((c) => categoryMatchesTerm(q, c.title));
  }, [categories, debouncedSearch]);

  const hasSearch = debouncedSearch.length >= 2;
  const listingResults = hasSearch ? (searchedListings || []) : [];
  // One request covers whichever rows are on screen, never one per card.
  const verifiedIds = useVerifiedListingIds([...listingResults, ...quickResults].map((l: any) => l.id));

  const visibleCategories = useMemo(
    () => filteredCategories.filter((c) => (listingCounts?.[c.id] || 0) > 0),
    [filteredCategories, listingCounts]
  );

  const FEATURED_TITLES = ["Emergency Services"];
  const normalizeTitle = (t: string) => t.trim().toLowerCase();
  const featuredSet = new Set(FEATURED_TITLES.map(normalizeTitle));
  const featuredCategories = useMemo(() => {
    const matched = visibleCategories.filter((c) => featuredSet.has(normalizeTitle(c.title)));
    const order = FEATURED_TITLES.map(normalizeTitle);
    return matched.sort(
      (a, b) => order.indexOf(normalizeTitle(a.title)) - order.indexOf(normalizeTitle(b.title))
    );
  }, [visibleCategories]);
  // The featured shortcut already has its own card above, so All Categories
  // leaves it out; a search still finds it.
  const gridCategories = useMemo(
    () => (debouncedSearch ? visibleCategories : visibleCategories.filter((c) => !featuredSet.has(normalizeTitle(c.title)))),
    [visibleCategories, debouncedSearch]
  );

  const sortedGrid = useMemo(() => {
    const arr = [...gridCategories];
    if (sortMode === "default") {
      return arr;
    }
    if (sortMode === "az") {
      arr.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      arr.sort((a, b) => (listingCounts?.[b.id] || 0) - (listingCounts?.[a.id] || 0));
    }
    return arr;
  }, [gridCategories, sortMode, listingCounts]);

  return (
    <div
      style={{
        minHeight: "100dvh",
        backgroundColor: COLORS.bg,
        fontFamily: FONT_BODY,
        paddingBottom: "var(--nav-clearance)",
      }}
    >
      <Seo
        title="Explore Hoedspruit — Categories"
        description="Browse every category of local listings in Hoedspruit: places to eat, stay, shop, things to do, services and more."
        path="/categories"
      />
      <style>{`.cats-scroll::-webkit-scrollbar{display:none}.cats-scroll{scrollbar-width:none}`}</style>
      {/* Top bar: centered title */}
      <PageHeader
        title="Explore"
        showBack={false}
        left={
          fromSearch ? (
            <button
              onClick={() => navigate("/search")}
              aria-label="Back to search"
              style={{
                width: 40,
                height: 40,
                borderRadius: 999,
                background: "#FFFFFF",
                border: "1px solid rgba(0,0,0,0.06)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <ArrowLeft size={18} strokeWidth={1.8} color="#1A1A1A" />
            </button>
          ) : null
        }
      />

      {/* Inline search input */}
      <div style={{ padding: "16px 20px 0" }}>
        <div
          style={{
            height: 44,
            background: "#FFFFFF",
            borderRadius: 999,
            padding: "0 18px",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <Search size={16} strokeWidth={1.8} color={COLORS.ink} />
          <input
            type="text"
            placeholder="Search categories, places or services"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              fontFamily: FONT_BODY,
              fontSize: 14,
              color: COLORS.ink,
            }}
          />
        </div>
      </div>

      {/* Listing search results */}
      {listingResults.length > 0 && (
        <div style={{ padding: "20px 20px 0", display: "flex", flexDirection: "column", gap: 8 }}>
          {listingResults.map((listing) => (
            <Link
              key={listing.id}
              to={`/listing/${listing.id}`}
              style={{
                display: "flex",
                alignItems: "stretch",
                background: COLORS.card,
                borderRadius: 16,
                overflow: "hidden",
                textDecoration: "none",
              }}
            >
              <div style={{ position: "relative", width: 88, alignSelf: "stretch", background: "#e6e0d2", flexShrink: 0 }}>
                {listing.image_url && (
                  <img
                    src={listing.image_url}
                    alt={listing.title}
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                  />
                )}
                {verifiedIds.has(listing.id) && <VerifiedCardMark size="row" />}
              </div>
              <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 12, padding: "12px 14px 12px 14px" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p {...noTitleCaseProps(listing)} style={{ ...type.cardTitleM, margin: 0, wordBreak: "break-word" }}>
                    {getDisplayTitle(listing)}
                  </p>
                  {listing.location && (
                    <p style={{ ...type.meta, display: "flex", alignItems: "center", margin: 0, marginTop: 2, gap: 4 }}>
                      <MapPin size={11} strokeWidth={1.8} />
                      {listing.location}
                    </p>
                  )}
                </div>
                <ArrowUpRight size={18} color="#1A1A1A" style={{ flexShrink: 0 }} />
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Emergency Services */}
      {featuredCategories.length > 0 && (
        <div style={{ padding: "18px 20px 0", display: "flex", flexDirection: "column", gap: 10 }}>
          {featuredCategories.map((featured) => (
            <Link
              key={featured.id}
              to={`/category/${featured.id}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                background: COLORS.emergencyInk,
                borderRadius: 16,
                padding: "14px 16px",
                textDecoration: "none",
                border: "none",
                boxShadow: "0 6px 16px rgba(192,57,43,0.25)",
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 999,
                  background: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Siren size={24} strokeWidth={1.8} color={COLORS.emergencyInk} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <span
                  style={{
                    fontFamily: FONT_BODY,
                    fontWeight: 700,
                    fontSize: 17,
                    color: "#FFFFFF",
                  }}
                >
                  {featured.title}
                </span>
              </div>
              <ArrowUpRight size={18} color="#FFFFFF" strokeWidth={1.5} style={{ flexShrink: 0 }} />
            </Link>
          ))}
          <div data-testid="explore-atm-fuel-cards" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
            <Link to="/atms" style={{ display: "flex", flexDirection: "column", gap: 14, padding: 14, background: COLORS.card, borderRadius: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ width: 44, height: 44, borderRadius: "50%", background: COLORS.dark, display: "flex", alignItems: "center", justifyContent: "center" }}><Banknote size={22} color="#FFFFFF" strokeWidth={1.8} /></span>
                <ArrowUpRight size={18} color={COLORS.ink} strokeWidth={1.5} />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: COLORS.ink }}>ATMs</p>
                <p style={{ ...type.meta, margin: "3px 0 0" }}>{activeAtmCount === undefined ? (atmCountError ? "Count unavailable" : "Loading…") : `${activeAtmCount} ${activeAtmCount === 1 ? "Listing" : "Listings"}`}</p>
              </div>
            </Link>
            <Link to="/fuel-stations" style={{ display: "flex", flexDirection: "column", gap: 14, padding: 14, background: COLORS.card, borderRadius: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ width: 44, height: 44, borderRadius: "50%", background: COLORS.dark, display: "flex", alignItems: "center", justifyContent: "center" }}><Fuel size={22} color="#FFFFFF" strokeWidth={1.8} /></span>
                <ArrowUpRight size={18} color={COLORS.ink} strokeWidth={1.5} />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: COLORS.ink }}>Fuel Stations</p>
                <p style={{ ...type.meta, margin: "3px 0 0" }}>{activeFuelCount === undefined ? (fuelCountError ? "Count unavailable" : "Loading…") : `${activeFuelCount} ${activeFuelCount === 1 ? "Listing" : "Listings"}`}</p>
              </div>
            </Link>
          </div>
          <Link
            to="/tourists-corner"
            aria-label="Visiting Hoedspruit? Browse the Tourists Corner guides"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              background: "#F5F0E8",
              border: "1.5px solid #423324",
              borderRadius: 16,
              padding: "14px 16px",
              textDecoration: "none",
            }}
          >
            <div
              aria-hidden="true"
              style={{
                width: 48,
                height: 48,
                borderRadius: 999,
                background: COLORS.dark,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Luggage size={24} strokeWidth={1.8} color="#FFFFFF" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p
                style={{
                  fontFamily: FONT_BODY,
                  fontWeight: 700,
                  fontSize: 17,
                  color: COLORS.ink,
                  margin: 0,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                Visiting Hoedspruit?
              </p>
              <p
                style={{
                  ...type.meta,
                  margin: "3px 0 0",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                Browse the Tourists Corner guides
              </p>
            </div>
            <ArrowUpRight size={18} color={COLORS.ink} strokeWidth={1.5} style={{ flexShrink: 0 }} />
          </Link>
        </div>
      )}

      {/* Quick filters */}
      <div style={{ padding: "22px 0 0" }}>
        <p
          style={{
            padding: "0 20px",
            margin: "0 0 12px",
            ...type.eyebrow,
            textTransform: "uppercase",
            color: type.pageTitle.color,
          }}
        >
          Quick Filters
        </p>
        <div className="cats-scroll" style={{ overflowX: "auto", paddingLeft: 20 }}>
          <div style={{ display: "flex", gap: 8, paddingRight: 20 }}>
            {QUICK_FILTERS.map((label) => {
              const active = activeQuick.includes(label);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => toggleQuick(label)}
                  style={{
                    flexShrink: 0,
                    height: 32,
                    padding: "0 14px",
                    borderRadius: 999,
                    background: active ? COLORS.dark : COLORS.card,
                    color: active ? "#FFFFFF" : COLORS.ink,
                    border: active ? "none" : `1px solid ${COLORS.chipBorder}`,
                    fontFamily: FONT_BODY,
                    fontSize: 12,
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    cursor: "pointer",
                    transition: "background 150ms ease, color 150ms ease",
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <div style={{ padding: "14px 20px 0" }}>
          <OpenNowSwitch checked={hasQuickFilter(OPEN_NOW)} onCheckedChange={() => toggleQuick(OPEN_NOW)} />
        </div>
      </div>

      {/* Quick filter results */}
      {activeQuick.length > 0 && (
        <div style={{ padding: "22px 20px 0" }}>
          <div
            style={{
              padding: "0 0 12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <div>
              <h2
                style={{ ...type.sectionTitle, margin: 0 }}
              >
                {activeQuick.join(" + ")}
              </h2>
              <p style={{ ...type.meta, margin: "4px 0 0" }}>
                {quickLoading
                  ? "Loading..."
                  : `${quickResults.length} ${quickResults.length === 1 ? "Result" : "Results"}`}
              </p>
            </div>
            <button
              type="button"
              onClick={clearQuickFilters}
              style={{
                height: 32,
                padding: "0 12px",
                borderRadius: 999,
                background: "transparent",
                color: "#715A3D",
                border: `1px solid ${COLORS.chipBorder}`,
                fontFamily: FONT_BODY,
                fontSize: 12,
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                cursor: "pointer",
              }}
            >
              <X size={14} strokeWidth={2} />
              Clear
            </button>
          </div>

          {quickLoading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} style={{ width: "100%", height: QUICK_RESULT_HEIGHT, borderRadius: 16, background: "rgba(2,2,2,0.06)" }} />
              ))}
            </div>
          ) : quickResults.length === 0 ? (
            <div
              style={{
                background: COLORS.card,
                borderRadius: 16,
                padding: "22px 18px",
                textAlign: "center",
              }}
            >
              <p style={{ fontFamily: FONT_BODY, fontWeight: 700, fontSize: 16, color: COLORS.ink, margin: 0 }}>
                No matches found
              </p>
              <p style={{ fontFamily: FONT_BODY, fontSize: 13, color: COLORS.muted, margin: "4px 0 0" }}>
                Try a different combination of filters.
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {quickResults.map((listing) => (
                <QuickResultCard
                  key={listing.id}
                  listing={listing}
                  cardCategories={categoryTitlesFor(listing)}
                  verified={verifiedIds.has(listing.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* All Categories header + view toggle */}
      {activeQuick.length === 0 && (<>
      <div
        style={{
          padding: "26px 20px 0",
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <h2
            style={{ ...type.sectionTitle, margin: 0 }}
          >
            All Categories
          </h2>
          {isLoading || countsLoading ? (
            // Never "0 Categories · 0 Listings" while the counts are still on their way.
            <div data-testid="category-count-skeleton" aria-hidden style={{ ...type.meta, margin: "6px 0 0", display: "flex", alignItems: "center" }}>
              <Skeleton style={{ width: 170, height: "0.85em", borderRadius: 6 }} />
              {"\u200b"}
            </div>
          ) : (
            <p style={{ ...type.meta, margin: "6px 0 0" }}>
              {sortedGrid.length}&nbsp;{sortedGrid.length === 1 ? "Category" : "Categories"} · {totalListings}&nbsp;Listings
            </p>
          )}
        </div>

        {/* View toggle */}
        <div
          style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            gap: 4,
            background: COLORS.toggleTrack,
            borderRadius: 999,
            padding: 4,
          }}
        >
          {([
            { mode: "grid" as ViewMode, Icon: LayoutGrid, label: "Grid view" },
            { mode: "list" as ViewMode, Icon: List, label: "List view" },
          ]).map(({ mode, Icon, label }) => {
            const active = viewMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => selectViewMode(mode)}
                aria-label={label}
                aria-pressed={active}
                style={{
                  width: 40,
                  height: 32,
                  borderRadius: 999,
                  border: "none",
                  background: active ? COLORS.dark : "transparent",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  transition: "background 150ms ease",
                }}
              >
                <Icon size={18} strokeWidth={2} color={active ? "#FFFFFF" : COLORS.ink} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Sort toggle */}
      <div style={{ padding: "16px 20px 0", display: "flex", gap: 10 }}>
        {([
          { mode: "default" as SortMode, label: "Suggested" },
          { mode: "count" as SortMode, label: "Most Listings" },
          { mode: "az" as SortMode, label: "A – Z" },
        ]).map(({ mode, label }) => {
          const active = sortMode === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => setSortMode(mode)}
              style={{
                height: 32,
                padding: "0 14px",
                borderRadius: 999,
                background: active ? COLORS.dark : COLORS.card,
                color: active ? "#FFFFFF" : COLORS.ink,
                border: active ? "none" : `1px solid ${COLORS.chipBorder}`,
                fontFamily: FONT_BODY,
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                transition: "background 150ms ease, color 150ms ease",
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Categories grid / list */}
      {isLoading || countsLoading ? (
        <div style={{ padding: "18px 20px 0" }} aria-busy="true" aria-label="Loading categories">
          {viewMode === "grid" ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton
                  key={i}
                  data-testid="category-card-skeleton"
                  style={{ width: "100%", aspectRatio: "1 / 1", borderRadius: 16 }}
                />
              ))}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} data-testid="category-card-skeleton" style={{ display: "flex", background: COLORS.card, borderRadius: 16, overflow: "hidden" }}>
                  <Skeleton style={{ width: 96, height: 96, borderRadius: 0, flexShrink: 0 }} />
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 8, padding: 14 }}>
                    <Skeleton style={{ width: "60%", height: 13, borderRadius: 6 }} />
                    <Skeleton style={{ width: "34%", height: 11, borderRadius: 6 }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : sortedGrid.length === 0 && listingResults.length === 0 ? (
        <div style={{ textAlign: "center", paddingTop: 60, color: COLORS.ink }}>
          <p style={{ ...type.sectionTitle, marginBottom: 6 }}>Nothing here.</p>
          <p style={type.meta}>Try another search term</p>
        </div>
      ) : viewMode === "grid" ? (
        <div style={{ padding: "18px 20px 0" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {sortedGrid.map((cat) => {
              const count = listingCounts?.[cat.id] || 0;
              return (
                <Link
                  key={cat.id}
                  to={`/category/${cat.id}`}
                  aria-label={`${cat.title}, ${count} ${count === 1 ? "Listing" : "Listings"}`}
                  style={{
                    position: "relative",
                    display: "block",
                    width: "100%",
                    aspectRatio: "1 / 1",
                    background: "#e6e0d2",
                    borderRadius: 16,
                    overflow: "hidden",
                    textDecoration: "none",
                    transition: "transform 150ms ease-out",
                  }}
                  onPointerDown={(e) => (e.currentTarget.style.transform = "scale(0.98)")}
                  onPointerUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
                  onPointerLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
                >
                  {cat.image_url && <SkeletonImage src={cat.image_url} alt="" />}
                  <div aria-hidden style={{ position: "absolute", inset: 0, background: CATEGORY_GRID_FADE, pointerEvents: "none" }} />
                  <div style={{ position: "absolute", left: 14, right: 12, bottom: 12 }}>
                    <p
                      style={{
                        ...type.overlayTitle,
                        color: "#FFFFFF",
                        margin: 0,
                        lineHeight: 1.15,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflowWrap: "anywhere",
                        overflow: "hidden",
                      }}
                    >
                      {cat.title}
                    </p>
                    <p style={{ ...type.meta, margin: "4px 0 0", color: "rgba(255,255,255,0.88)" }}>
                      {count}&nbsp;{count === 1 ? "Listing" : "Listings"}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      ) : (
        <div style={{ padding: "18px 20px 0", display: "flex", flexDirection: "column", gap: 12 }}>
          {sortedGrid.map((cat) => {
            const count = listingCounts?.[cat.id] || 0;
            return (
              <Link
                key={cat.id}
                to={`/category/${cat.id}`}
                style={{
                  display: "flex",
                  alignItems: "stretch",
                  height: 96,
                  background: COLORS.card,
                  borderRadius: 16,
                  padding: 0,
                  textDecoration: "none",
                  transition: "transform 150ms ease-out",
                  overflow: "hidden",
                }}
                onPointerDown={(e) => (e.currentTarget.style.transform = "scale(0.99)")}
                onPointerUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
                onPointerLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
              >
                <div
                  style={{
                    position: "relative",
                    width: 96,
                    height: 96,
                    overflow: "hidden",
                    background: "#e6e0d2",
                    flexShrink: 0,
                  }}
                >
                  {cat.image_url && <SkeletonImage src={cat.image_url} alt={cat.title} />}
                </div>
                <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 14, padding: 14 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p
                      style={{
                        ...type.cardTitleM,
                        color: COLORS.ink,
                        margin: 0,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {cat.title}
                    </p>
                    <p
                      style={{
                        margin: "3px 0 0",
                        ...type.meta,
                        color: COLORS.muted,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {count}&nbsp;{count === 1 ? "Listing" : "Listings"}
                    </p>
                  </div>
                  <ArrowUpRight size={20} color="#715A3D" strokeWidth={1.8} style={{ flexShrink: 0 }} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
      </>)}
    </div>
  );
};

export default Categories;
