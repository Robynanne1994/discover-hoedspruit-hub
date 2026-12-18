import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import {
  Search as SearchIcon,
  X,
  Folder,
  Calendar,
  Tag,
  User as UserIcon,
  Radio,
  ArrowUpRight,
  UserCircle,
  LayoutGrid,
  ChevronRight,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { formatEventDateRange } from "@/lib/eventDates";
import { mergeFeaturedFirst } from "@/lib/featuredFirst";
import { categoryMatchesTerm, titleSearchRegex } from "@/lib/smartSearch";
import {
  POPULAR_SEARCHES,
  SEARCH_DEBOUNCE_MS,
  SEARCH_PLACEHOLDER,
  capGroupRows,
  foundLabel,
  listingSubtitle,
  matchChipLabel,
  seeAllLabel,
  specialSubtitle,
  sumCounts,
  totalOf,
} from "@/lib/searchResults";
import { SUBMIT_LISTING_URL } from "@/lib/appLinks";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useRequireAuth } from "@/hooks/useGuestAuth";
import { useIsFollowing, useFollowMutation } from "@/hooks/useFollows";
import { useBlockedUsers } from "@/hooks/useBlockedUsers";
import Seo from "@/components/Seo";
import PageHeader from "@/components/PageHeader";
import { ArrowCta } from "@/components/ArrowCta";

import {
  channelImage,
  eventImage,
  listingImage,
  specialSurfaceImage,
  CHANNEL_IMAGE_COLUMNS,
  EVENT_IMAGE_COLUMNS,
  LISTING_IMAGE_COLUMNS,
  SPECIAL_IMAGE_COLUMNS,
} from "@/lib/imageFallback";
import { MUTED as TOKEN_MUTED, type } from "@/lib/type";

const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const INK = "#1A1A1A";
const PAGE_BG = "#E6E0CC";
const WHITE = "#FFFFFF";
const DARK = "#423324";
const PANEL = "#F5F0E8";
const DARK_FG = "hsl(40 25% 98%)";
const MUTED = TOKEN_MUTED;
const ROW_DIVIDER = "hsl(37 20% 93%)";
const AVATAR_BG = "hsl(37 39% 92%)";
const AVATAR_FG = "hsl(27 30% 34%)";
const CARD: React.CSSProperties = {
  background: WHITE,
  borderRadius: 18,
  overflow: "hidden",
  boxShadow: "0 2px 8px rgba(61,51,41,0.07)",
};
const EYEBROW: React.CSSProperties = { margin: 0, ...type.eyebrow, textTransform: "uppercase", color: INK };

const pressScale = (s = "0.98") => ({
  onPointerDown: (e: React.PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = `scale(${s})`),
  onPointerUp: (e: React.PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = "scale(1)"),
  onPointerLeave: (e: React.PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = "scale(1)"),
});

type Scope = "all" | "listings" | "specials" | "events" | "people" | "channels";

const SCOPES: { id: Scope; label: string; icon: React.ComponentType<any> }[] = [
  { id: "all", label: "All", icon: LayoutGrid },
  { id: "listings", label: "Listings", icon: Folder },
  { id: "specials", label: "Specials", icon: Tag },
  { id: "events", label: "Events", icon: Calendar },
  { id: "people", label: "People", icon: UserIcon },
  { id: "channels", label: "Local Channels", icon: Radio },
];

const isScope = (v: string | null): v is Scope => SCOPES.some((s) => s.id === v);

const initialsOf = (displayName?: string | null, username?: string | null): string => {
  if (displayName?.trim()) {
    const parts = displayName.trim().split(/\s+/).filter((w) => /^[a-z0-9]/i.test(w));
    const first = parts[0]?.[0] ?? "";
    const second = parts[1]?.[0] ?? "";
    return `${first}${second}`.toUpperCase();
  }
  if (username?.trim()) return username.trim().replace(/^@/, "")[0]?.toUpperCase() ?? "";
  return "";
};

/**
 * Always renders event dates as "22 Aug 2026" / "29 – 30 Aug 2026", never as
 * raw ISO. Falls back to the legacy free-text `date` field, but if that text is
 * itself ISO (one date or a range) it gets reformatted too.
 */
const eventDateLabel = (e: { date?: string | null; start_date?: string | null; end_date?: string | null }): string | null => {
  if (e.start_date) return formatEventDateRange(e) || null;
  const text = (e.date || "").replace(/<[^>]*>/g, "").trim();
  if (!text) return null;
  const isos = text.match(/\d{4}-\d{2}-\d{2}/g);
  if (isos?.length) {
    return formatEventDateRange({ start_date: isos[0], end_date: isos[1] ?? isos[0] }) || null;
  }
  return text;
};



/* -------------------- Data -------------------- */

const SEARCH_COLUMNS = `id, title, title_override, location, is_featured, ${LISTING_IMAGE_COLUMNS}`;
const SUGGESTED_LIMIT = 15;
const RESULT_LIMIT = 100;

/** With a term: the wider database search. Without one: the suggested list. */
const useListingSearch = (term: string, on = true) => {
  const cats = useQuery({
    queryKey: ["search-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("id, title");
      if (error) throw error;
      return data || [];
    },
    staleTime: 10 * 60 * 1000,
  });
  return useQuery({
    queryKey: ["search-listings", term],
    enabled: on && (!term || cats.data !== undefined || cats.isError),
    queryFn: async (): Promise<any[]> => {
      if (term) {
        // Category matching stays with smartSearch, the rule Explore shares.
        const catIds = (cats.data || []).filter((c) => categoryMatchesTerm(term, c.title)).map((c) => c.id);
        const { data, error } = await supabase.rpc("search_listings", {
          _term: term,
          _category_ids: catIds,
          _limit: RESULT_LIMIT,
        });
        if (error) throw error;
        return data || [];
      }
      // When there's no query, prefer admin-curated suggestions if any —
      // but featured listings still take the top slots ahead of them.
      {
        const { data: curated } = await supabase
          .from("site_content")
          .select("content")
          .eq("section", "search-suggested-listings")
          .maybeSingle();
        const ids = Array.isArray(curated?.content) ? (curated!.content as string[]) : [];
        if (ids.length) {
          const [{ data, error }, { data: featured }] = await Promise.all([
            supabase
              .from("listings")
              .select(SEARCH_COLUMNS)
              .eq("is_active", true)
              .in("id", ids),
            supabase
              .from("listings")
              .select(SEARCH_COLUMNS)
              .eq("is_active", true)
              .eq("is_featured", true)
              .order("created_at", { ascending: false })
              .limit(SUGGESTED_LIMIT),
          ]);
          if (error) throw error;
          const map = new Map((data || []).map((l) => [l.id, l]));
          const curatedListings = ids.map((id) => map.get(id)).filter(Boolean) as any[];
          return mergeFeaturedFirst([featured, curatedListings], SUGGESTED_LIMIT);
        }
      }
      const { data, error } = await supabase
        .from("listings")
        .select(SEARCH_COLUMNS)
        .eq("is_active", true)
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(SUGGESTED_LIMIT);
      if (error) throw error;
      return data || [];
    },
  });
};

const useEventSearch = (term: string, on = true) =>
  useQuery({
    queryKey: ["search-events", term],
    enabled: on,
    queryFn: async (): Promise<any[]> => {
      if (term) {
        const { data, error } = await supabase.rpc("search_events", { _term: term, _limit: RESULT_LIMIT });
        if (error) throw error;
        return data || [];
      }
      const today = new Date().toISOString().slice(0, 10);
      const { data, error } = await supabase
        .from("events")
        .select(`id, title, title_override, location, date, start_date, end_date, is_featured, ${EVENT_IMAGE_COLUMNS}`)
        .eq("is_active", true)
        .or(`start_date.is.null,start_date.gte.${today}`)
        // Featured events pin to the top, then the soonest first
        .order("is_featured", { ascending: false })
        .order("start_date", { ascending: true, nullsFirst: false })
        .limit(10);
      if (error) throw error;
      return data || [];
    },
  });

const useSpecialSearch = (term: string, on = true) =>
  useQuery({
    queryKey: ["search-specials", term],
    enabled: on,
    queryFn: async (): Promise<any[]> => {
      if (term) {
        const { data, error } = await supabase.rpc("search_specials", { _term: term, _limit: RESULT_LIMIT });
        if (error) throw error;
        return data || [];
      }
      const today = new Date().toISOString().slice(0, 10);
      const { data, error } = await supabase
        .from("specials")
        .select(`id, title, title_override, business_name, valid_until, is_featured, ${SPECIAL_IMAGE_COLUMNS}`)
        .eq("is_active", true)
        .or(`valid_until.is.null,valid_until.gte.${today}`)
        // Featured deals pin to the top, then the most recently added
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data || [];
    },
  });

const useChannelSearch = (term: string, on = true) =>
  useQuery({
    queryKey: ["search-channels", term],
    enabled: on,
    queryFn: async (): Promise<any[]> => {
      let q = supabase
        .from("bush_telegraph_resources")
        .select(`id, title, title_override, slug, url, platform, meta, is_featured, sort_order, ${CHANNEL_IMAGE_COLUMNS}`)
        .eq("is_active", true)
        // Same order as the Local Channels page: featured first, then the
        // admin's own arrangement.
        .order("is_featured", { ascending: false })
        .order("sort_order", { ascending: true })
        .limit(term ? 50 : SUGGESTED_LIMIT);
      if (term) q = titleSearchRegex(term) ? q.filter("title", "imatch", titleSearchRegex(term)) : q.ilike("title", `%${term}%`);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    },
  });

const usePeopleSearch = (term: string, on = true) => {
  const { user } = useAuth();
  const currentUserId = user?.id;

  const { data: blocks } = useBlockedUsers();
  const iBlocked = blocks?.iBlocked;
  const blockedMe = blocks?.blockedMe;

  return useQuery({
    queryKey: [
      "search-people",
      term,
      currentUserId,
      Array.from(iBlocked ?? []).sort().join(","),
      Array.from(blockedMe ?? []).sort().join(","),
    ],
    queryFn: async () => {
      // Keep a profile if (a) they did not block me, and (b) for passive
      // discovery, I did not block them. When the user types a search term
      // we still hide users who blocked me, but we allow users I blocked
      // through so I can still look them up by name/username.
      const applyBlocks = (list: any[]) => {
        const t = term.toLowerCase();
        return list.filter((p: any) => {
          if (blockedMe?.has(p.id)) return false;
          if (iBlocked?.has(p.id)) {
            if (!t) return false;
            const name = (p.display_name || "").toLowerCase();
            const handle = (p.username || "").toLowerCase();
            return name.includes(t) || handle.includes(t);
          }
          return true;
        });
      };

      let followingIds: string[] = [];
      let followerIds: string[] = [];
      if (currentUserId) {
        const [outRes, inRes] = await Promise.all([
          supabase.from("follows").select("following_id").eq("follower_id", currentUserId),
          supabase
            .from("follows")
            .select("follower_id")
            .eq("following_id", currentUserId)
            .eq("status", "accepted"),
        ]);
        followingIds = (outRes.data || []).map((r: any) => r.following_id);
        followerIds = (inRes.data || []).map((r: any) => r.follower_id);
      }
      const { data: discover, error: discoverErr } = await supabase.rpc("search_public_profiles", {
        _term: term || "",
        _limit: 50,
      });
      if (discoverErr) throw discoverErr;
      // Merge in followers (people who follow me) that I don't follow back,
      // so they surface as suggested.
      const notFollowedBackIds = followerIds.filter((id) => !followingIds.includes(id));
      let followerProfiles: any[] = [];
      if (notFollowedBackIds.length) {
        const { data, error } = await supabase.rpc("get_public_profiles", { _ids: notFollowedBackIds });
        if (error) throw error;
        followerProfiles = data || [];
      }
      // Without a search term this is passive discovery: skip people I
      // already follow. With a term, let anyone match so I can look up
      // people I follow too.
      const excluded = new Set<string>(term ? [] : followingIds);
      if (currentUserId) excluded.add(currentUserId);
      const merged: any[] = [];
      const seen = new Set<string>();
      for (const p of [...followerProfiles, ...(discover || [])]) {
        if (excluded.has(p.id) || seen.has(p.id)) continue;
        if (term) {
          const t = term.toLowerCase();
          const name = (p.display_name || "").toLowerCase();
          const handle = (p.username || "").toLowerCase();
          if (!name.includes(t) && !handle.includes(t)) continue;
        }
        seen.add(p.id);
        merged.push(p);
      }
      return applyBlocks(merged);
    },
    enabled: on && (!currentUserId || blocks !== undefined),
    // Who is discoverable changes as blocks, unblocks and follows happen, and
    // the global cache would otherwise hand back a list built while a block was
    // still in place (see App.tsx defaults).
    staleTime: 0,
    refetchOnMount: "always",
  });

};

/* -------------------- Rows by type -------------------- */

const ListingRow = ({ l }: { l: any }) => (
  <ResultRow
    to={`/listing/${l.id}`}
    image={listingImage(l, "search")}
    title={l.title}
    titleOverride={l.title_override}
    subtitle={listingSubtitle(l.category_title, l.location)}
    subtitleSize={13}
    chip={matchChipLabel(l.match_field, l.match_value)}
    initials={initialsOf(l.title_override || l.title)}
  />
);

const SpecialRow = ({ s }: { s: any }) => (
  <ResultRow
    to={`/specials/${s.id}`}
    image={specialSurfaceImage(s, "search")}
    title={s.title}
    titleOverride={s.title_override}
    subtitle={specialSubtitle(s.business_name)}
    initials={initialsOf(s.title_override || s.title)}
  />
);

const EventRow = ({ e }: { e: any }) => (
  <ResultRow
    to={`/events/${e.id}`}
    image={eventImage(e, "search")}
    title={e.title}
    titleOverride={e.title_override}
    subtitle={[eventDateLabel(e), e.location].filter(Boolean).join(" · ") || null}
    initials={initialsOf(e.title_override || e.title)}
  />
);

const ChannelRow = ({ c }: { c: any }) => (
  <ResultRow
    // A channel without a page of its own opens at its platform, exactly
    // as its card does on the Local Channels list.
    to={c.slug ? `/local-channels/${c.slug}` : c.url || "/local-channels"}
    image={channelImage(c, "search")}
    title={c.title}
    titleOverride={c.title_override}
    subtitle={[c.platform, c.meta].filter(Boolean).join(" · ") || null}
    initials={initialsOf(c.title_override || c.title)}
  />
);

const PersonRow = ({ u }: { u: any }) => (
  <ResultRow
    to={`/profile/${u.id}`}
    image={u.avatar_url}
    title={u.display_name || u.username || "User"}
    titleOverride={u.display_name || u.username}
    subtitle={u.username ? `@${u.username}` : null}
    initials={initialsOf(u.display_name, u.username)}
    dark
    action={<RowFollowButton targetUserId={u.id} />}
  />
);

const GROUPS = [
  { id: "listings", label: "Listings", render: (r: any) => <ListingRow key={r.id} l={r} /> },
  { id: "specials", label: "Specials", render: (r: any) => <SpecialRow key={r.id} s={r} /> },
  { id: "events", label: "Events", render: (r: any) => <EventRow key={r.id} e={r} /> },
  { id: "channels", label: "Local Channels", render: (r: any) => <ChannelRow key={r.id} c={r} /> },
  { id: "people", label: "People", render: (r: any) => <PersonRow key={r.id} u={r} /> },
] as const;

const FALLBACK: Record<string, string> = {
  listings: "No listings yet",
  specials: "No active specials",
  events: "No upcoming events",
  channels: "No local channels yet",
  people: "No people to suggest",
};

/* -------------------- Page -------------------- */

const Search = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const fromProfileState = (location.state as { fromProfile?: boolean; profileId?: string } | null) ?? null;
  const fromProfile = !!fromProfileState?.fromProfile;
  const profileId = fromProfileState?.profileId;

  // The active tab lives in the URL (?tab=…) so it survives back-navigation:
  // tapping a result, opening its detail page and hitting back restores the
  // same tab instead of resetting to the first pill.
  const tabParam = searchParams.get("tab");
  const scope: Scope = isScope(tabParam) ? tabParam : fromProfile ? "people" : "all";
  const setScope = (next: Scope) => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        params.set("tab", next);
        return params;
      },
      { replace: true },
    );
  };

  const [query, setQuery] = useState("");
  // The term the searches run on: it trails the typing by a short rest so a
  // search is not sent for every keystroke.
  const [term, setTerm] = useState("");
  useEffect(() => {
    const next = query.trim();
    if (!next) {
      setTerm("");
      return;
    }
    const id = window.setTimeout(() => setTerm(next), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [query]);
  const hasTerm = term.length > 0;

  const runPopular = (word: string) => {
    setQuery(word);
    setTerm(word);
    setScope("all");
  };

  // Looking people up needs an account, so a guest's All tab leaves them out;
  // the People tab itself behaves as it always has.
  const { user } = useAuth();
  const peopleOn = scope === "people" || (hasTerm && !!user);

  // Every type is searched once per term; the pills, the All tab and the
  // single tabs all read the same results.
  const results = {
    listings: useListingSearch(term, hasTerm || scope === "listings" || scope === "all"),
    specials: useSpecialSearch(term, hasTerm || scope === "specials"),
    events: useEventSearch(term, hasTerm || scope === "events"),
    channels: useChannelSearch(term, hasTerm || scope === "channels"),
    people: usePeopleSearch(term, peopleOn),
  };
  const countOf = (id: keyof typeof results): number | undefined => {
    if (id === "people" && !peopleOn) return 0;
    const d = results[id].data;
    if (!d) return results[id].isError ? 0 : undefined;
    return id === "listings" || id === "specials" || id === "events" ? totalOf(d) : d.length;
  };
  const allSettled = GROUPS.every((g) => countOf(g.id) !== undefined);
  const pillCount = (id: Scope): number | undefined => {
    if (!hasTerm) return undefined;
    if (id === "all") return allSettled ? sumCounts(GROUPS.map((g) => countOf(g.id))) : undefined;
    if (id === "listings" || id === "specials" || id === "events") return countOf(id);
    return undefined;
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: PAGE_BG,
        paddingBottom: "calc(env(safe-area-inset-bottom) + 110px)",
      }}
    >
      <style>{`
        .hh-search-input::placeholder { color: hsl(25 8% 42%); }
        .hh-search-scopes { scrollbar-width: none; }
        .hh-search-scopes::-webkit-scrollbar { display: none; }
        .hh-search-row:hover { background: hsl(37 39% 97%); }
        .hh-search-row:last-child { border-bottom: none !important; }
        .hh-search-focus:focus-visible { outline: 2px solid ${DARK}; outline-offset: 2px; }
      `}</style>
      <Seo
        title="Search — Hello Hoedspruit"
        description="Search Hello Hoedspruit listings, events, specials, people and local channels across the Lowveld."
        path="/search"
        noIndex
      />

      <PageHeader
        title="Search"
        onBack={() => {
          if (fromProfile && profileId) navigate("/my-profile");
          else navigate(-1);
        }}
      />

      {/* Search input */}
      <div style={{ padding: "16px 20px 12px" }}>
        <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
          <SearchIcon
            size={16}
            strokeWidth={1.8}
            color={MUTED}
            style={{ position: "absolute", left: 16, pointerEvents: "none" }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={SEARCH_PLACEHOLDER}
            aria-label="Search"
            className="hh-search-input"
            autoFocus
            style={{
              width: "100%",
              boxSizing: "border-box",
              height: 48,
              border: "none",
              borderRadius: 24,
              background: WHITE,
              padding: "0 42px",
              ...type.cardTitleM,
              fontWeight: 400,
              color: INK,
              outline: "none",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
            }}
          />
          {query.length > 0 && (
            <button
              type="button"
              aria-label="Clear"
              onClick={() => setQuery("")}
              style={{
                position: "absolute",
                right: 2,
                width: 44,
                height: 44,
                border: "none",
                background: "transparent",
                padding: 0,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <span
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: "50%",
                  background: "hsl(35 15% 88%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <X size={11} strokeWidth={2.5} color={INK} />
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Scope chips */}
      <div
        className="hh-search-scopes"
        style={{ padding: "2px 16px 14px", display: "flex", gap: 8, overflowX: "auto" }}
      >
        {SCOPES.map((s) => {
          const active = scope === s.id;
          const Icon = s.icon;
          const count = pillCount(s.id);
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={active}
              data-testid={`search-pill-${s.id}`}
              onClick={() => setScope(s.id)}
              className="hh-search-focus"
              style={{
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                gap: 6,
                height: 44,
                boxSizing: "border-box",
                padding: "0 16px",
                border: "none",
                borderRadius: 22,
                background: active ? DARK : WHITE,
                ...type.meta,
                fontSize: 13,
                color: active ? DARK_FG : INK,
                whiteSpace: "nowrap",
                cursor: "pointer",
                boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                transition: "transform 150ms ease-out",
              }}
              {...pressScale()}
            >
              <Icon size={14} strokeWidth={1.8} color={active ? DARK_FG : INK} style={{ flexShrink: 0 }} />
              {s.label}
              {count !== undefined && (
                <span
                  data-testid={`search-pill-count-${s.id}`}
                  style={{
                    fontWeight: 700,
                    color: active ? DARK_FG : count === 0 ? MUTED : DARK,
                    opacity: active && count === 0 ? 0.7 : 1,
                    ...(count === 0 ? { fontWeight: 400 } : {}),
                  }}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Results */}
      <div style={{ padding: "0 16px", display: "flex", flexDirection: "column", gap: 8 }}>
        {scope === "all" ? (
          hasTerm ? (
            <AllResults term={term} results={results} countOf={countOf} allSettled={allSettled} onSeeAll={setScope} />
          ) : (
            <>
              <p style={{ ...EYEBROW, margin: "6px 2px 2px" }}>Popular Searches</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                {POPULAR_SEARCHES.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => runPopular(word)}
                    className="hh-search-focus"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      height: 44,
                      boxSizing: "border-box",
                      padding: "0 14px",
                      background: "transparent",
                      border: `1.5px solid ${DARK}`,
                      borderRadius: 22,
                      fontFamily: FONT,
                      fontSize: 13,
                      fontWeight: 500,
                      color: DARK,
                      cursor: "pointer",
                      transition: "transform 150ms ease-out",
                    }}
                    {...pressScale()}
                  >
                    <SearchIcon size={13} strokeWidth={2} color={DARK} style={{ flexShrink: 0 }} aria-hidden />
                    {word}
                  </button>
                ))}
              </div>
              <p style={{ ...EYEBROW, margin: "6px 2px 2px" }}>Suggested</p>
              <div style={CARD}>
                <SingleResults id="listings" term="" result={results.listings} />
              </div>
              <ArrowCta to="/categories" label="Discover More" />
            </>
          )
        ) : (
          <>
            <p style={{ ...EYEBROW, margin: "6px 2px 2px" }}>{hasTerm ? "Results" : "Suggested"}</p>
            <div style={CARD}>
              <SingleResults id={scope} term={term} result={results[scope]} />
            </div>
            {!hasTerm && scope !== "people" && (
              <ArrowCta
                to={
                  scope === "listings"
                    ? "/categories"
                    : scope === "events"
                      ? "/events"
                      : scope === "channels"
                        ? "/local-channels"
                        : "/specials"
                }
                label="Discover More"
              />
            )}
          </>
        )}
      </div>
    </div>
  );
};

/* -------------------- Card states -------------------- */

const LoadingRow = () => (
  <div style={{ ...type.meta, padding: "32px 20px", textAlign: "center" }}>
    Loading…
  </div>
);


const EmptyState = ({ term, fallback }: { term: string; fallback: string }) => (
  <div style={{ padding: "32px 20px", textAlign: "center", display: "flex", flexDirection: "column", gap: 6 }}>
    <span style={type.cardTitleM}>{term ? <>No results for &ldquo;{term}&rdquo;</> : fallback}</span>
    <span style={type.meta}>Try a different word, or switch to All above.</span>
  </div>
);

const ErrorRow = ({ onRetry, isFetching }: { onRetry: () => void; isFetching?: boolean }) => (
  <div style={{ padding: "28px 20px", textAlign: "center" }}>
    <p style={{ ...type.body, margin: "0 0 14px" }}>
      Something went wrong. Please check your connection and try again.
    </p>
    <button
      onClick={onRetry}
      disabled={isFetching}
      style={{ background: DARK, color: "#fff", border: "none", borderRadius: 999, height: 40, padding: "0 22px", ...type.button, cursor: isFetching ? "default" : "pointer", opacity: isFetching ? 0.6 : 1 }}
    >
      {isFetching ? "Trying…" : "Try again"}
    </button>
  </div>
);


/* -------------------- One type -------------------- */

type GroupId = (typeof GROUPS)[number]["id"];
type Result = { data?: any[]; isError: boolean; isFetching: boolean; refetch: () => unknown };

const SingleResults = ({ id, term, result }: { id: GroupId; term: string; result: Result }) => {
  const group = GROUPS.find((g) => g.id === id)!;
  if (result.isError) return <ErrorRow onRetry={() => result.refetch()} isFetching={result.isFetching} />;
  if (!result.data) return <LoadingRow />;
  if (result.data.length === 0) return <EmptyState term={term} fallback={FALLBACK[id]} />;
  return <>{result.data.map((r) => group.render(r))}</>;
};

/* -------------------- All types -------------------- */

const AllResults = ({
  term,
  results,
  countOf,
  allSettled,
  onSeeAll,
}: {
  term: string;
  results: Record<GroupId, Result>;
  countOf: (id: GroupId) => number | undefined;
  allSettled: boolean;
  onSeeAll: (id: GroupId) => void;
}) => {
  const shown = GROUPS.filter((g) => (results[g.id].data?.length ?? 0) > 0);
  if (shown.length === 0) {
    if (!allSettled) return <div style={CARD}><LoadingRow /></div>;
    const failed = GROUPS.filter((g) => results[g.id].isError);
    if (failed.length === GROUPS.length) {
      return (
        <div style={CARD}>
          <ErrorRow
            onRetry={() => failed.forEach((g) => results[g.id].refetch())}
            isFetching={failed.some((g) => results[g.id].isFetching)}
          />
        </div>
      );
    }
    return <NothingFound term={term} />;
  }
  return (
    <>
      {shown.map((g) => {
        const rows = results[g.id].data!;
        const total = countOf(g.id) ?? rows.length;
        const { shown: top, hasMore } = capGroupRows(rows, total);
        return (
          <section key={g.id} data-testid={`search-group-${g.id}`} style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 8 }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", margin: "6px 2px 2px" }}>
              <h2 style={{ ...EYEBROW }}>{g.label}</h2>
              <span style={{ ...type.meta, fontSize: 12, color: MUTED }}>{foundLabel(total)}</span>
            </div>
            <div style={CARD}>
              {top.map((r) => g.render(r))}
              {hasMore && (
                <button
                  type="button"
                  onClick={() => onSeeAll(g.id)}
                  className="hh-search-focus"
                  style={{
                    width: "100%",
                    height: 48,
                    boxSizing: "border-box",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    padding: "0 14px",
                    border: "none",
                    background: PANEL,
                    fontFamily: FONT,
                    fontSize: 14,
                    fontWeight: 700,
                    color: DARK,
                    cursor: "pointer",
                    outlineOffset: -2,
                  }}
                >
                  {seeAllLabel(total, g.label)}
                  <ChevronRight size={18} strokeWidth={2} color={DARK} style={{ flexShrink: 0 }} aria-hidden />
                </button>
              )}
            </div>
          </section>
        );
      })}
    </>
  );
};

/* -------------------- Nothing found -------------------- */

const NothingFound = ({ term }: { term: string }) => {
  const { data: cats } = useQuery({
    queryKey: ["search-top-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("search_top_categories", { _limit: 4 });
      if (error) throw error;
      return data || [];
    },
    staleTime: 10 * 60 * 1000,
  });
  return (
    <div data-testid="search-nothing-found" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ ...CARD, padding: "28px 20px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <span
          aria-hidden
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: PANEL,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 14,
          }}
        >
          <SearchIcon size={20} strokeWidth={1.8} color={DARK} />
        </span>
        <h2 data-no-title-case="true" style={{ ...type.cardTitleM, fontSize: 16, fontWeight: 700, color: INK, margin: "0 0 6px", overflowWrap: "anywhere" }}>
          Nothing for &ldquo;{term}&rdquo; yet
        </h2>
        <p style={{ ...type.body, fontSize: 15, margin: 0 }}>
          We looked in listings, events, specials and local channels. Check the spelling or try a simpler word.
        </p>
      </div>

      {!!cats?.length && (
        <>
          <p style={{ ...EYEBROW, margin: "10px 2px 2px" }}>Try a Category</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {cats.map((c: any) => (
              <Link
                key={c.id}
                to={`/category/${c.id}`}
                className="hh-search-focus"
                style={{
                  display: "flex",
                  alignItems: "center",
                  height: 44,
                  boxSizing: "border-box",
                  padding: "0 16px",
                  borderRadius: 22,
                  background: WHITE,
                  boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                  ...type.meta,
                  fontSize: 13,
                  color: INK,
                  textDecoration: "none",
                  whiteSpace: "nowrap",
                }}
              >
                {c.title}
              </Link>
            ))}
          </div>
        </>
      )}

      <Link
        to="/categories"
        className="hh-search-focus"
        style={{
          marginTop: 10,
          height: 48,
          boxSizing: "border-box",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 9999,
          background: DARK,
          color: WHITE,
          fontFamily: FONT,
          fontSize: 15,
          fontWeight: 600,
          textDecoration: "none",
        }}
        {...pressScale("0.97")}
      >
        Browse All Categories
      </Link>

      <p style={{ fontFamily: FONT, fontSize: 13, color: MUTED, textAlign: "center", margin: "0" }}>
        Know a place we are missing?{" "}
        <button
          type="button"
          onClick={() => window.open(SUBMIT_LISTING_URL, "_blank", "noopener,noreferrer")}
          className="hh-search-focus"
          style={{
            minHeight: 44,
            padding: "0 2px",
            border: "none",
            background: "transparent",
            fontFamily: FONT,
            fontSize: 13,
            fontWeight: 600,
            color: "#715A3D",
            textDecoration: "underline",
            cursor: "pointer",
          }}
        >
          Tell us about it
        </button>
      </p>
    </div>
  );
};

/* -------------------- Follow action -------------------- */

const RowFollowButton = ({ targetUserId }: { targetUserId: string }) => {
  const { user } = useAuth();
  const requireAuth = useRequireAuth();
  const { data: status, isLoading } = useIsFollowing(targetUserId);
  const { follow, unfollow } = useFollowMutation(targetUserId);

  const { data: followsMe } = useQuery({
    queryKey: ["follows-me", user?.id, targetUserId],
    queryFn: async () => {
      const { data } = await supabase
        .from("follows")
        .select("status")
        .eq("follower_id", targetUserId)
        .eq("following_id", user!.id)
        .eq("status", "accepted")
        .maybeSingle();
      return !!data;
    },
    enabled: !!user && !!targetUserId && user.id !== targetUserId,
  });

  if (user && user.id === targetUserId) return null;

  const isAccepted = status === "accepted";
  const isPending = status === "pending";
  const busy = follow.isPending || unfollow.isPending;
  const label = isAccepted ? "Unfollow" : isPending ? "Requested" : followsMe ? "Follow Back" : "Follow";
  const outlined = isAccepted || isPending;

  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!requireAuth("follow people")) return;
        if (isAccepted || isPending) unfollow.mutate();
        else follow.mutate();
      }}
      disabled={isLoading || busy}
      {...pressScale()}
      style={{
        flexShrink: 0,
        height: 32,
        padding: "0 14px",
        borderRadius: 999,
        ...type.meta,
        cursor: "pointer",
        transition: "transform 0.12s ease",
        background: outlined ? "transparent" : DARK,
        color: outlined ? "#715A3D" : "#FFFFFF",
        border: outlined ? "1.5px solid #715A3D" : "none",
        opacity: busy ? 0.6 : 1,
      }}
    >
      {label}
    </button>
  );
};

/* -------------------- Row -------------------- */

interface RowProps {
  /** An in-app path, or an `http…` address for a channel with no page of its own. */
  to: string;
  image?: string | null;
  title: string;
  titleOverride?: string | null;
  subtitle?: string | null;
  initials?: string;
  /** People rows use the dark avatar treatment from the design. */
  dark?: boolean;
  /** Replaces the trailing arrow (used for follow buttons). */
  action?: React.ReactNode;
  /** Why the row matched, when it was not its title. */
  chip?: string | null;
  /** Listing rows set their second line at 13px. */
  subtitleSize?: number;
}
const ResultRow = ({ to, image, title, titleOverride, subtitle, initials, dark, action, chip, subtitleSize }: RowProps) => {
  const hasOverride = !!(titleOverride && titleOverride.trim());
  const display = hasOverride ? titleOverride!.trim() : title;
  // A Local Channel with no page of its own opens straight at its platform,
  // the same as tapping its card on the Local Channels list.
  const external = /^https?:\/\//i.test(to);
  const rowStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "12px 14px",
    borderBottom: `1px solid ${ROW_DIVIDER}`,
    textDecoration: "none",
  };
  const Row = external
    ? ({ children }: { children: React.ReactNode }) => (
        <a href={to} target="_blank" rel="noopener noreferrer" className="hh-search-row" style={rowStyle}>
          {children}
        </a>
      )
    : ({ children }: { children: React.ReactNode }) => (
        <Link to={to} className="hh-search-row" style={rowStyle}>
          {children}
        </Link>
      );
  return (
    <Row>
      <div
        style={{
          width: 42,
          height: 42,
          flexShrink: 0,
          borderRadius: "50%",
          background: dark ? DARK : AVATAR_BG,
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {image ? (
          <img src={image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : initials ? (
          <span
            style={{
              ...type.cardTitleS,
              color: dark ? DARK_FG : AVATAR_FG,
              textTransform: "uppercase",
            }}
          >
            {initials}
          </span>
        ) : (
          <UserCircle size={26} color={dark ? DARK_FG : AVATAR_FG} strokeWidth={1.6} />
        )}
      </div>

      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        <span
          {...(hasOverride ? { "data-no-title-case": "true" } : {})}
          style={{
            ...type.cardTitleM,
            color: INK,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {display}
        </span>
        {subtitle && (
          <span
            style={{
              ...type.meta,
              ...(subtitleSize ? { fontSize: subtitleSize } : {}),
              color: MUTED,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {subtitle}
          </span>
        )}
        {chip && (
          <span
            data-testid="search-match-chip"
            style={{
              alignSelf: "flex-start",
              maxWidth: "100%",
              marginTop: 3,
              padding: "3px 8px",
              borderRadius: 999,
              background: PANEL,
              color: DARK,
              fontFamily: FONT,
              fontSize: 12,
              fontWeight: 500,
              lineHeight: 1.3,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {chip}
          </span>
        )}
      </div>
      {action ?? (
        <ArrowUpRight size={18} strokeWidth={2} color="#715A3D" style={{ flexShrink: 0 }} />
      )}
    </Row>
  );
};




export default Search;
