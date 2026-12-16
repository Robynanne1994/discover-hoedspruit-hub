import { useState } from "react";
import { fetchSavedOccasions, isOccasionOver } from "@/lib/savedOccasions";
import { compareChannels } from "@/lib/channelOrder";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  CHANNEL_IMAGE_COLUMNS,
  EVENT_IMAGE_COLUMNS,
  LISTING_IMAGE_COLUMNS,
  SPECIAL_IMAGE_COLUMNS,
  channelImage,
  listingImage,
  specialSurfaceImage,
} from "@/lib/imageFallback";
import { useAuth } from "@/hooks/useAuth";
import {
  useIsFollowing,
  useFollowMutation,
  useFollowCounts,
} from "@/hooks/useFollows";
import { MoreHorizontal, X, Share2, Flag, Ban, ChevronRight, Lock, MapPin, Check, Bookmark, Calendar } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { toast } from "sonner";
import BottomNav from "@/components/BottomNav";
import PageHeader from "@/components/PageHeader";
import ReportUserDialog from "@/components/ReportUserDialog";
import BackArrowIcon from "@/components/ui/BackArrowIcon";
import { getNextOccurrence } from "@/lib/eventSchedule";
import { emptySavesLine, eventDateBlock, firstName, followerLabel, savedLine, savesHeading } from "@/lib/publicProfile";
import { useRequireAuth } from "@/hooks/useGuestAuth";
import { useShare } from "@/hooks/useShare";
import { invalidateBlockQueries, useBlockedUsers } from "@/hooks/useBlockedUsers";
import { useBlockCooldown, fetchBlockCooldown } from "@/hooks/useBlockCooldown";
import BlockActionSheet from "@/components/BlockActionSheet";
import { residencyBadge } from "@/lib/residencyBadge";
import { ConnectionAvatar } from "@/components/follow/ConnectionSheet";
import { MUTED as TOKEN_MUTED } from "@/lib/type";
import { isMissingHoursColumn, withHoursColumns } from "@/lib/openHours";
import {
  blockCooldownBlockedMessage,
  blockCooldownNotice,
  isBlockCooldownError,
  unblockCooldownWarning,
  unblockedCooldownToast,
} from "@/lib/blockCooldown";

const PAGE_BG = "#E6E0CC";
const CREAM = "#f5f0e8";
const INK = "#1A1A1A";
const BODY = "#2b2420";
const MUTED = "#6b5d4a";
const LINE = "rgba(0,0,0,0.08)";
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const HEAD = "'Nohemi', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const SERIF = "'Helvetica Neue', Helvetica, Arial, sans-serif";

const titleCase = (s?: string | null) =>
  (s || "")
    .toLowerCase()
    .replace(/(^|[^\p{L}\p{N}'’])(\p{L})/gu, (_m, sep, ch) => sep + ch.toUpperCase());

const fmtCount = (n: number) => n.toLocaleString("en-US");

// Saved-items tab styling — mirrors MyProfile for an identical look
const TAB_INK = "#1A1A1A";
const TAB_SUBTLE = TOKEN_MUTED;
const TAB_LINE = "rgba(26,26,26,0.10)";

type Tab = "listings" | "deals" | "events" | "resources";

function SubTabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string }[];
}) {
  return (
    <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            style={{
              background: active ? "#423324" : "transparent",
              color: active ? "#fff" : TAB_INK,
              border: `1px solid ${active ? "#423324" : TAB_LINE}`,
              borderRadius: 999,
              padding: "6px 14px",
              cursor: "pointer",
              fontFamily: SANS,
              fontSize: 13,
              fontWeight: active ? 600 : 400,
              letterSpacing: "0.02em",
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

// Public profile look. One place for the page's colours so they can be swapped together.
const BROWN = "#423324";
const SUB = TOKEN_MUTED;
const SOFT = "#F5F0E8";
const ROW_LINE = "rgba(26,26,26,0.08)";
const SIDE = 24;

const ROUND_BTN: React.CSSProperties = {
  width: 44,
  height: 44,
  borderRadius: "50%",
  background: "#FFFFFF",
  border: "none",
  padding: 0,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  flexShrink: 0,
};

type SaveRow = {
  key: string;
  href: string;
  title: string;
  meta: string;
  image?: string | null;
  date?: { day: string; date: string } | null;
  isEvent?: boolean;
};

// The date an event's block shows: its next real occurrence when it still has
// one (recurring events), otherwise the date it was held.
const eventDateOf = (it: any): string | null => {
  try {
    const next = getNextOccurrence(it);
    if (next?.date) {
      const d = next.date;
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }
  } catch {
    // fall through to the stored date
  }
  return it.start_date || it.date || null;
};

const SaveRowLink = ({ row, last }: { row: SaveRow; last: boolean }) => {
  const tile: React.CSSProperties = {
    width: 56,
    height: 56,
    borderRadius: 16,
    flexShrink: 0,
    background: SOFT,
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    color: BROWN,
    fontFamily: SANS,
  };
  return (
    <Link
      to={row.href}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "12px 0",
        textDecoration: "none",
        borderBottom: last ? "none" : `1px solid ${ROW_LINE}`,
      }}
    >
      {row.isEvent ? (
        <div style={tile} data-testid="event-date-block">
          {row.date ? (
            <>
              <span style={{ fontSize: 12, lineHeight: 1.2, textTransform: "none" }}>{row.date.day}</span>
              <span style={{ fontSize: 20, fontWeight: 500, lineHeight: 1.15 }}>{row.date.date}</span>
            </>
          ) : (
            <Calendar size={22} strokeWidth={1.75} />
          )}
        </div>
      ) : row.image ? (
        <img src={row.image} alt="" loading="lazy" style={{ ...tile, objectFit: "cover" }} />
      ) : (
        <div style={tile}>
          <Bookmark size={20} strokeWidth={1.75} />
        </div>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          data-no-title-case="true"
          style={{
            fontFamily: SANS,
            fontSize: 16,
            fontWeight: 500,
            color: INK,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {row.title}
        </div>
        {row.meta && (
          <div
            style={{
              fontFamily: SANS,
              fontSize: 13,
              fontWeight: 400,
              color: SUB,
              marginTop: 3,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {row.meta}
          </div>
        )}
      </div>
      <ChevronRight size={20} strokeWidth={1.75} color={SUB} style={{ flexShrink: 0 }} />
    </Link>
  );
};

const UserProfile = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const requireAuth = useRequireAuth();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [unfollowOpen, setUnfollowOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [unblockOpen, setUnblockOpen] = useState(false);
  const [cooldownOpen, setCooldownOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("listings");
  const [eventsSub, setEventsSub] = useState<"upcoming" | "past">("upcoming");
  const [dealsSub, setDealsSub] = useState<"active" | "expired">("active");
  const queryClient = useQueryClient();

  // Is the signed-in user currently blocking this profile?
  const { data: isBlocked } = useQuery({
    queryKey: ["user-blocked", user?.id, id],
    enabled: !!user?.id && !!id && user!.id !== id,
    queryFn: async () => {
      const { data } = await supabase
        .from("user_blocks" as any)
        .select("id")
        .eq("blocker_id", user!.id)
        .eq("blocked_id", id!)
        .maybeSingle();
      return !!data;
    },
  });

  // Has this profile blocked the signed-in viewer? Reading user_blocks
  // directly cannot answer that — its RLS policy only exposes the blocks you
  // created yourself, so the old query here always came back false and the
  // viewer saw the full profile of someone who had blocked them. get_block_state()
  // is the supported way to ask.
  const { data: blocks } = useBlockedUsers();
  const blockedByThem = !!id && !!blocks?.blockedMe.has(id);

  // Blocking again is barred for a while after an unblock — see
  // src/lib/blockCooldown.ts. Read it up front so the menu can explain the wait
  // instead of letting the insert fail. While they are still blocked there is
  // nothing to check, so skip the lookup.
  const { data: blockCooldown } = useBlockCooldown(id, !isBlocked);

  const handleBlock = async () => {
    if (!user || !id) return;
    const { error } = await supabase
      .from("user_blocks" as any)
      .insert({ blocker_id: user.id, blocked_id: id } as any);
    if (error) {
      if (isBlockCooldownError(error)) {
        // Refused by the cooldown trigger: fetch the exact dates and explain,
        // rather than telling them to try again on something that cannot work.
        await fetchBlockCooldown(queryClient, user.id, id);
        setCooldownOpen(true);
        return;
      }
      toast.error("Could not block user. Please try again.");
      return;
    }
    // Blocking implies unfollowing in both directions, and clears the
    // notifications the two of them have about each other. A database trigger
    // now does both the moment the block row lands (so it also holds for
    // admin tooling and any other caller); these deletes are kept as a
    // no-op belt for a client running against an older database.
    await Promise.all([
      supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", id),
      supabase.from("follows").delete().eq("follower_id", id).eq("following_id", user.id),
    ]);
    queryClient.setQueryData(["user-blocked", user.id, id], true);
    // null, not false: this cache holds a FollowStatus ('accepted' | 'pending'
    // | null), and the block just tore the follow down in both directions.
    queryClient.setQueryData(["is-following", user.id, id], null);
    await invalidateBlockQueries(queryClient);
    toast.success("User blocked");
  };


  const handleUnblock = async () => {
    if (!user || !id) return;
    const { error } = await supabase
      .from("user_blocks" as any)
      .delete()
      .eq("blocker_id", user.id)
      .eq("blocked_id", id);
    if (error) {
      toast.error("Could not unblock user. Please try again.");
      return;
    }
    // Unblocking only lifts the hiding: they show up in search, suggestions and
    // follow lists again. It deliberately does not restore any follow that the
    // block tore down — that is the other person's / this user's choice to make.
    queryClient.setQueryData(["user-blocked", user.id, id], false);
    await invalidateBlockQueries(queryClient);
    toast.success(`User unblocked. ${unblockedCooldownToast()}`);
  };

  const { data: profile, isLoading } = useQuery({
    queryKey: ["user-profile", id],
    queryFn: async () => {
      const { data } = await supabase.rpc("get_public_profiles", { _ids: [id!] });
      return (data && data[0]) || null;
    },
    enabled: !!id,
  });

  // How this person is referred to in the block / unblock copy.
  const personName =
    titleCase(profile?.display_name) ||
    (profile?.username ? `@${profile.username}` : "this user");

  const share = useShare();

  const { data: counts } = useFollowCounts(id);
  const { data: isFollowing } = useIsFollowing(id);
  const { follow, unfollow } = useFollowMutation(id!);

  // Whether this profile is locked to us decides what the rest of the screen
  // is even allowed to ask for, so it is derived here, before the queries.
  // `isOwnProfile` has to be part of it: your own private profile is not
  // locked to you.
  const isOwnProfile = user?.id === id;
  const followStatus = isFollowing ?? null; // 'accepted' | 'pending' | null
  const following = followStatus === "accepted";
  const requested = followStatus === "pending";
  const isPending = follow.isPending || unfollow.isPending;
  const isPrivateLocked =
    !isOwnProfile && !!(profile as any)?.is_private && !following;
  // Don't fetch what we are not going to show. The RPCs refuse a locked
  // profile anyway (see the 20260804160000 migration); this just avoids four
  // pointless round trips on every private profile that gets opened.
  const canSeeActivity = !!id && !isPrivateLocked;

  // Saved listings (favourites of type "listing")
  const { data: saved } = useQuery({
    queryKey: ["user-saved-listings", id],
    queryFn: async () => {
      const { data: favs } = await supabase.rpc("get_user_favourites", {
        _user_id: id!,
        _item_type: "listing",
      });
      if (!favs?.length) return [];
      const ids = favs.map((f: any) => f.item_id);
      const listings = await withHoursColumns(async (hoursCols) => {
        const { data, error } = await supabase
          .from("listings")
          .select(`id, title, title_override, location, google_rating, google_reviews_count, ${hoursCols}, categories(title), ${LISTING_IMAGE_COLUMNS}`)
          .eq("is_active", true)
          .in("id", ids);
        // Only a missing hours column is worth retrying for.
        if (error && isMissingHoursColumn(error)) throw error;
        return data;
      });
      const map = Object.fromEntries(
        (listings || []).map((l: any) => [l.id, l]),
      );
      return favs
        .map((f: any) => ({ ...map[f.item_id], created_at: f.created_at }))
        .filter((l: any) => l.id);
    },
    enabled: canSeeActivity,
  });

  // Saved events
  const { data: savedEvents } = useQuery({
    queryKey: ["user-saved-events", id],
    queryFn: async () => {
      const { data: favs } = await supabase.rpc("get_user_favourites", {
        _user_id: id!,
        _item_type: "event",
      });
      if (!favs?.length) return [];
      const ids = favs.map((f: any) => f.item_id);
      const { data: events } = await supabase
        .from("events")
        .select(`id, title, title_override, location, start_date, end_date, start_time, date, ${EVENT_IMAGE_COLUMNS}`)
        .eq("is_active", true)
        .in("id", ids);
      const map = Object.fromEntries((events || []).map((e: any) => [e.id, e]));
      return favs.map((f: any) => ({ ...map[f.item_id], created_at: f.created_at })).filter((e: any) => e.id);
    },
    enabled: canSeeActivity,
  });

  // Saved specials
  const { data: savedOccasions } = useQuery({
    queryKey: ["user-saved-occasions", id],
    queryFn: async () => {
      const { data: favs } = await supabase.rpc("get_user_favourites", {
        _user_id: id!,
        _item_type: "occasion",
      });
      if (!favs?.length) return [];
      const map = await fetchSavedOccasions(favs.map((f: any) => f.item_id));
      return favs.map((f: any) => ({ ...map[f.item_id], created_at: f.created_at })).filter((o: any) => o.id);
    },
    enabled: canSeeActivity,
  });

  const { data: savedSpecials } = useQuery({
    queryKey: ["user-saved-specials", id],
    queryFn: async () => {
      const { data: favs } = await supabase.rpc("get_user_favourites", {
        _user_id: id!,
        _item_type: "special",
      });
      if (!favs?.length) return [];
      const ids = favs.map((f: any) => f.item_id);
      const { data: specials } = await supabase
        .from("specials")
        .select(`id, title, title_override, business_name, valid_until, badge_override, day_of_week, discount_type, discount_value, freebie_text, card_deal_text, redemption_note, card_footer_text, price, price_label, original_price, savings, ${SPECIAL_IMAGE_COLUMNS}`)
        .eq("is_active", true)
        .in("id", ids);
      const map = Object.fromEntries((specials || []).map((s: any) => [s.id, s]));
      return favs.map((f: any) => ({ ...map[f.item_id], created_at: f.created_at })).filter((s: any) => s.id);
    },
    enabled: canSeeActivity,
  });

  // Saved resources
  const { data: savedResources } = useQuery({
    queryKey: ["user-saved-resources", id],
    queryFn: async () => {
      const { data: favs } = await supabase.rpc("get_user_favourites", {
        _user_id: id!,
        _item_type: "resource",
      });
      if (!favs?.length) return [];
      const ids = favs.map((f: any) => f.item_id);
      const { data: resources } = await supabase
        .from("bush_telegraph_resources")
        .select(`id, title, title_override, platform, meta, meta_2, slug, is_featured, sort_order, ${CHANNEL_IMAGE_COLUMNS}`)
        .eq("is_active", true)
        .in("id", ids);
      const map = Object.fromEntries((resources || []).map((r: any) => [r.id, r]));
      return favs.map((f: any) => ({ ...map[f.item_id], created_at: f.created_at })).filter((r: any) => r.id).sort(compareChannels);
    },
    enabled: canSeeActivity,
  });

  // SAVED stat — derived from the same data that renders the cards so the
  // number always matches the total cards shown across the tabs. Counting the
  // raw favourites rows drifted out of sync (it included deleted items, types
  // with no tab, and items hidden by privacy).
  const savedCount =
    (saved?.length ?? 0) +
    (savedEvents?.length ?? 0) +
    (savedOccasions?.length ?? 0) +
    (savedSpecials?.length ?? 0) +
    (savedResources?.length ?? 0);

  // Show the button and the follower number change the moment it is tapped;
  // the reply then confirms it, or resyncFollow puts the real state back.
  const showFollowNow = (status: "accepted" | null, delta: number) => {
    queryClient.setQueryData(["is-following", user?.id, id], status);
    queryClient.setQueryData(["follow-counts", id], (old: any) =>
      old && typeof old.followers === "number"
        ? { ...old, followers: Math.max(0, old.followers + delta) }
        : old,
    );
  };
  const resyncFollow = () => {
    queryClient.invalidateQueries({ queryKey: ["is-following", user?.id, id] });
    queryClient.invalidateQueries({ queryKey: ["follow-counts"] });
  };

  const handleFollowClick = () => {
    // Guests get a dismissable bottom sheet, not a full-screen redirect.
    if (!requireAuth("follow people")) return;
    if (following) {
      // Only a private account needs a warning: re-following means requesting
      // approval again. Public accounts unfollow straight away.
      if ((profile as any)?.is_private) setUnfollowOpen(true);
      else {
        showFollowNow(null, -1);
        unfollow.mutate(undefined, { onError: resyncFollow });
      }
    } else if (requested) {
      // Cancel pending request — no confirmation needed
      unfollow.mutate();
    } else {
      // A private account answers with a request, so only a public one can be
      // shown as followed before the reply comes back.
      if (!(profile as any)?.is_private) showFollowNow("accepted", 1);
      follow.mutate(undefined, { onError: resyncFollow });
    }
  };

  // Opens the phone's own share sheet (copy link + the user's apps); falls back
  // to the in-app sheet on desktop browsers that have none.
  const handleShare = () => {
    setMenuOpen(false);
    const named = personName !== "this user";
    share({
      title: named ? personName : "A profile on Hello Hoedspruit",
      text: named
        ? `${personName} on Hello Hoedspruit — see their saved finds.`
        : "See their saved finds on Hello Hoedspruit.",
      url: `/profile/${id}`,
    });
  };

  const viewedFirstName = firstName(profile?.display_name);
  const outlined = following || requested;

  // Somebody who has been blocked must not be able to tell that they were:
  // this is the same dead end an account that no longer exists gives, worded
  // so it could be either. get_public_profiles() also refuses to return the
  // blocker to them, so `profile` is empty here too — nothing to leak even if
  // this screen were reached some other way.
  const profileUnavailable = blockedByThem || (!isLoading && !profile);

  if (profileUnavailable) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: PAGE_BG,
          paddingBottom: "var(--nav-clearance)",
          fontFamily: SANS,
          color: BODY,
        }}
      >
        <PageHeader title="Profile" />
        <div style={{ padding: "40px 20px" }}>
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 18,
              padding: "32px 20px",
              textAlign: "center",
            }}
          >
            <h2
              style={{
                fontFamily: HEAD,
                fontWeight: 400,
                fontSize: 16,
                letterSpacing: "0.01em",
                textTransform: "uppercase",
                color: INK,
                margin: "0 0 8px",
              }}
            >
              Account unavailable
            </h2>
            <p
              style={{
                fontFamily: SANS,
                fontSize: 13.5,
                lineHeight: 1.5,
                color: MUTED,
                margin: 0,
              }}
            >
              This account is no longer available.
            </p>
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: PAGE_BG,
        paddingBottom: "var(--nav-clearance)",
        fontFamily: SANS,
        color: BODY,
      }}
    >
      {/* Top bar — sits straight on the page background, no title or divider */}
      <div
        style={{
          padding: `var(--header-top) ${SIDE}px 0`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <button type="button" aria-label="Back" onClick={() => navigate(-1)} style={ROUND_BTN}>
          <BackArrowIcon size={20} color={INK} />
        </button>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" aria-label="Share profile" onClick={handleShare} style={ROUND_BTN}>
            <Share2 size={19} strokeWidth={1.75} color={INK} />
          </button>
          <button type="button" aria-label="More options" onClick={() => setMenuOpen(true)} style={ROUND_BTN}>
            <MoreHorizontal size={20} strokeWidth={1.75} color={INK} />
          </button>
        </div>
      </div>

      {/* Blocked banner */}
      {isBlocked && (
        <div style={{ padding: `16px ${SIDE}px 0` }}>
          <div
            style={{
              background: "#FFFFFF",
              border: `1px solid ${LINE}`,
              borderRadius: 14,
              padding: "14px 16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <span
              style={{
                fontFamily: SANS,
                fontSize: 13.5,
                color: INK,
                lineHeight: 1.4,
              }}
            >
              You have blocked{" "}
              <strong style={{ fontWeight: 600 }}>
                {titleCase(profile?.display_name) ||
                  (profile?.username ? `@${profile.username}` : "this user")}
              </strong>
              .
            </span>
            <button
              onClick={() => setUnblockOpen(true)}
              style={{
                flexShrink: 0,
                height: 32,
                padding: "0 14px",
                borderRadius: 999,
                background: "#423324",
                color: "#fff",
                border: "none",
                fontFamily: SANS,
                fontSize: 12.5,
                fontWeight: 600,
                letterSpacing: "0.04em",
                cursor: "pointer",
              }}
            >
              Unblock
            </button>
          </div>
        </div>
      )}

      {!isBlocked && (<>
      {/* Identity */}
      <div style={{ padding: `20px ${SIDE}px 0` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <ConnectionAvatar
            userId={id || ""}
            name={profile?.display_name || profile?.username}
            avatarUrl={profile?.avatar_url}
            size={92}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            {isLoading ? (
              <Skeleton className="h-8 w-40" />
            ) : (
              <>
                <h1
                  style={{
                    fontFamily: HEAD,
                    fontWeight: 500,
                    fontSize: 30,
                    lineHeight: 1.1,
                    letterSpacing: "-0.8px",
                    color: INK,
                    margin: 0,
                    overflowWrap: "anywhere",
                  }}
                >
                  {titleCase(profile?.display_name) || "User"}
                </h1>
                {(() => {
                  const handle = profile?.username
                    ? profile.username.toLowerCase()
                    : (profile?.display_name || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
                  if (!handle) return null;
                  return (
                    <div
                      style={{
                        fontFamily: SANS,
                        fontSize: 15,
                        color: SUB,
                        marginTop: 4,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      @{handle}
                    </div>
                  );
                })()}
                {/* Residency badge: visible on public profiles, and on
                    private ones only once you follow them. */}
                {!isPrivateLocked &&
                  (() => {
                    const badge = residencyBadge((profile as any)?.location, true);
                    if (!badge) return null;
                    return (
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          marginTop: 10,
                          background: BROWN,
                          borderRadius: 999,
                          padding: "5px 11px 5px 9px",
                          fontFamily: SANS,
                          fontSize: 12,
                          fontWeight: 500,
                          color: "#FFFFFF",
                          lineHeight: 1.2,
                        }}
                      >
                        <MapPin size={12} strokeWidth={1.75} color="#FFFFFF" />
                        {titleCase(badge)}
                      </div>
                    );
                  })()}
              </>
            )}
          </div>
        </div>

        {/* Stats — a private account shows nobody its follower, following or
            saved numbers until they approve them. */}
        {!isPrivateLocked && (
          <div style={{ display: "flex", flexWrap: "wrap", columnGap: 24, marginTop: 14 }}>
            {[
              { key: "followers", value: counts?.followers ?? 0, label: followerLabel(counts?.followers ?? 0), to: `/profile/${id}/followers` },
              { key: "following", value: counts?.following ?? 0, label: "following", to: `/profile/${id}/following` },
              { key: "saved", value: savedCount ?? 0, label: "saved", to: "" },
            ].map((s) => {
              const inner = (
                <>
                  <span style={{ fontSize: 17, fontWeight: 500, color: INK }}>{fmtCount(s.value)}</span>
                  <span style={{ fontSize: 14, fontWeight: 400, color: SUB }}>{s.label}</span>
                </>
              );
              const style: React.CSSProperties = {
                display: "inline-flex",
                alignItems: "baseline",
                gap: 5,
                minHeight: 44,
                padding: "12px 0",
                background: "transparent",
                border: "none",
                textDecoration: "none",
                fontFamily: SANS,
                cursor: "pointer",
                textTransform: "none",
              };
              return s.to ? (
                <Link key={s.key} to={s.to} style={style} data-testid={`stat-${s.key}`}>{inner}</Link>
              ) : (
                <button
                  key={s.key}
                  type="button"
                  style={style}
                  data-testid={`stat-${s.key}`}
                  onClick={() =>
                    document.getElementById("user-saved-section")?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }
                >
                  {inner}
                </button>
              );
            })}
          </div>
        )}

        {!isOwnProfile && (
          <button
            onClick={handleFollowClick}
            disabled={isPending}
            aria-label={following ? "Unfollow" : requested ? "Cancel follow request" : "Follow"}
            style={{
              marginTop: isPrivateLocked ? 20 : 6,
              width: "100%",
              height: 48,
              borderRadius: 999,
              background: outlined ? "transparent" : BROWN,
              color: outlined ? BROWN : "#FFFFFF",
              border: outlined ? `1.5px solid ${BROWN}` : "none",
              fontFamily: SANS,
              fontWeight: 600,
              fontSize: 15,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            {following && <Check size={18} strokeWidth={1.75} />}
            {following ? "Following" : requested ? "Requested" : "Follow"}
          </button>
        )}
      </div>

      {isPrivateLocked ? (
        <div style={{ padding: `20px ${SIDE}px 0` }}>
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 24,
              padding: "28px 20px",
              textAlign: "center",
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: "50%",
                background: SOFT,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 14,
              }}
            >
              <Lock size={22} strokeWidth={1.75} color={BROWN} />
            </div>
            <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 17, color: INK, marginBottom: 6 }}>
              This account is private
            </div>
            <p style={{ fontFamily: SANS, fontSize: 14, lineHeight: 1.5, color: SUB, margin: 0 }}>
              {requested
                ? `${personName === "this user" ? "They" : personName} still has to approve your follow request. You'll be notified when they do.`
                : "Send a follow request to see their followers, who they follow and everything they've saved. They'll need to approve it first."}
            </p>
          </div>
        </div>
      ) : (
      <div id="user-saved-section" style={{ scrollMarginTop: 16, padding: `36px ${SIDE}px 0` }}>
        <h2
          style={{
            fontFamily: HEAD,
            fontWeight: 500,
            fontSize: 22,
            lineHeight: 1.15,
            letterSpacing: "-0.02em",
            color: INK,
            margin: "0 0 14px",
            textTransform: "none",
          }}
        >
          {savesHeading(viewedFirstName)}
        </h2>

        {/* Segmented tabs */}
        <div
          role="tablist"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            background: SOFT,
            borderRadius: 999,
            padding: 4,
          }}
        >
          {(["listings", "deals", "events", "resources"] as Tab[]).map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t)}
                style={{
                  height: 40,
                  minWidth: 0,
                  borderRadius: 999,
                  border: "none",
                  padding: 0,
                  background: active ? BROWN : "transparent",
                  color: active ? "#FFFFFF" : INK,
                  fontFamily: SANS,
                  fontSize: 13.5,
                  fontWeight: 500,
                  cursor: "pointer",
                  textTransform: "capitalize",
                }}
              >
                {t}
              </button>
            );
          })}
        </div>

        {(() => {
          const now = Date.now();
          let rows: SaveRow[] = [];
          let sub: React.ReactNode = null;

          if (tab === "listings") {
            rows = (saved ?? []).map((it: any) => ({
              key: it.id,
              href: `/listing/${it.id}`,
              title: it.title_override?.trim() || titleCase(it.title),
              meta: [it.categories?.title ? titleCase(it.categories.title) : null, it.location].filter(Boolean).join(" · "),
              image: listingImage(it, "saved"),
            }));
          }

          if (tab === "deals") {
            rows = (savedSpecials ?? [])
              .filter((it: any) => {
                const expired = it.valid_until && new Date(it.valid_until).getTime() < now;
                return dealsSub === "active" ? !expired : expired;
              })
              .map((it: any) => ({
                key: it.id,
                href: `/special/${it.id}`,
                title: it.title_override?.trim() || titleCase(it.title),
                meta: it.business_name ? titleCase(it.business_name) : "",
                image: specialSurfaceImage(it, "saved"),
              }));
            sub = (
              <SubTabs<"active" | "expired">
                value={dealsSub}
                onChange={setDealsSub}
                options={[
                  { id: "active", label: "Active" },
                  { id: "expired", label: "Expired" },
                ]}
              />
            );
          }

          if (tab === "events") {
            const events = (savedEvents ?? []).filter((it: any) => {
              const ref = it.end_date || it.start_date;
              if (!ref) return eventsSub === "upcoming";
              const past = new Date(ref).getTime() < now;
              return eventsSub === "upcoming" ? !past : past;
            });
            const occasions = (savedOccasions ?? []).filter((it: any) =>
              eventsSub === "upcoming" ? !isOccasionOver(it) : isOccasionOver(it),
            );
            const toRow = (it: any, href: string, rawTitle: boolean): SaveRow => {
              const block = eventDateBlock(eventDateOf(it));
              return {
                key: it.id,
                href,
                title: rawTitle ? it.title || "" : it.title_override?.trim() || titleCase(it.title),
                meta: [block ? `${block.date} ${block.month}` : null, it.location].filter(Boolean).join(" · "),
                date: block,
                isEvent: true,
              };
            };
            rows = [
              ...events.map((it: any) => toRow(it, `/event/${it.id}`, false)),
              ...occasions.map((it: any) => toRow(it, `/occasions/${it.id}`, true)),
            ];
            sub = (
              <SubTabs<"upcoming" | "past">
                value={eventsSub}
                onChange={setEventsSub}
                options={[
                  { id: "upcoming", label: "Upcoming" },
                  { id: "past", label: "Past" },
                ]}
              />
            );
          }

          if (tab === "resources") {
            rows = (savedResources ?? []).map((it: any) => ({
              key: it.id,
              href: it.slug ? `/local-channels/${it.slug}` : `/local-channels`,
              title: it.title_override?.trim() || it.title,
              meta:
                [it.meta, it.meta_2].filter((m: string | null) => m && m.trim()).join(" · ") ||
                titleCase(it.platform),
              image: channelImage(it, "saved"),
            }));
          }

          return (
            <>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  minHeight: 32,
                  margin: "12px 0",
                }}
              >
                <div data-testid="saved-count-line" style={{ fontFamily: SANS, fontSize: 13, color: SUB, textTransform: "none" }}>
                  {savedLine(rows.length, tab)}
                </div>
                {sub}
              </div>

              <div style={{ background: "#FFFFFF", borderRadius: 24, padding: "0 16px" }} data-testid="saves-card">
                {rows.length ? (
                  rows.map((r, i) => <SaveRowLink key={r.key} row={r} last={i === rows.length - 1} />)
                ) : (
                  <div style={{ padding: "36px 8px", textAlign: "center" }}>
                    <div
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: "50%",
                        background: SOFT,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginBottom: 14,
                      }}
                    >
                      <Bookmark size={22} strokeWidth={1.75} color={BROWN} />
                    </div>
                    <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 17, color: INK, marginBottom: 6, textTransform: "none" }}>
                      Nothing saved yet
                    </div>
                    <p style={{ fontFamily: SANS, fontSize: 14, lineHeight: 1.5, color: SUB, margin: 0 }}>
                      {emptySavesLine(viewedFirstName, tab)}
                    </p>
                  </div>
                )}
              </div>
            </>
          );
        })()}
      </div>
      )}

      </>)}

      {/* Three-dots action sheet */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent
          side="bottom"
          className="[&>button]:hidden"
          aria-describedby={undefined}
          style={{
            background: CREAM,
            borderRadius: "20px 20px 0 0",
            border: "none",
            left: 0,
            right: 0,
            bottom: 0,
            width: "100%",
            padding: "16px 20px calc(20px + var(--safe-bottom))",
            boxShadow: "none",
          }}
        >
          <div
            style={{
              width: 40,
              height: 5,
              borderRadius: 999,
              background: "#E6E0CC",
              margin: "0 auto 14px",
            }}
          />
          <SheetHeader style={{ padding: 0 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <SheetTitle
                style={{
                  fontFamily: HEAD,
                  fontWeight: 550,
                  fontSize: 24,
                  letterSpacing: "-0.02em",
                  color: INK,
                  textTransform: "none",
                }}
              >
                Options
              </SheetTitle>
              <button
                onClick={() => setMenuOpen(false)}
                aria-label="Close"
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 999,
                  background: "transparent",
                  border: "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <X size={20} strokeWidth={1.75} color={INK} />
              </button>
            </div>
          </SheetHeader>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 8 }}>
            {[
              { label: "Share This Profile", icon: Share2, danger: false, onClick: handleShare },
              {
                label: "Report User",
                icon: Flag,
                danger: false,
                onClick: () => {
                  setMenuOpen(false);
                  if (!requireAuth("report users")) return;
                  setReportOpen(true);
                },
              },
              {
                label: isBlocked ? "Unblock User" : "Block User",
                icon: Ban,
                danger: true,
                onClick: () => {
                  setMenuOpen(false);
                  if (!requireAuth(isBlocked ? "unblock users" : "block users")) return;
                  if (isBlocked) {
                    setUnblockOpen(true);
                  } else if (blockCooldown?.isActive) {
                    // Still inside the wait from the last unblock — say so up
                    // front rather than letting the insert be refused.
                    setCooldownOpen(true);
                  } else {
                    setBlockOpen(true);
                  }
                },
              },
            ].map((o, i) => (
              <button
                key={o.label}
                onClick={o.onClick}
                style={{
                  textAlign: "left",
                  padding: "12px 2px",
                  minHeight: 56,
                  borderTop: i === 0 ? "none" : `1px solid ${LINE}`,
                  background: "transparent",
                  border: "none",
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopStyle: "solid",
                  borderTopColor: i === 0 ? "transparent" : LINE,
                  fontFamily: SANS,
                  fontSize: 16,
                  fontWeight: 600,
                  color: INK,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  width: "100%",
                }}
              >
                <o.icon size={20} strokeWidth={1.75} color="#423324" />
                <span style={{ flex: 1 }}>{o.label}</span>
                <ChevronRight size={18} strokeWidth={1.75} color={TOKEN_MUTED} />
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>


      {/* Unfollow confirmation */}
      <Dialog open={unfollowOpen} onOpenChange={setUnfollowOpen}>
        <DialogContent
          style={{
            background: "#FFFFFF",
            border: "none",
            borderRadius: 28,
            padding: "28px 24px 24px",
            maxWidth: 340,
          }}
        >
          <DialogHeader style={{ padding: 0, gap: 10 }}>
            <DialogTitle
              style={{
                fontFamily: SANS,
                fontWeight: 700,
                fontSize: 22,
                letterSpacing: "-0.02em",
                lineHeight: 1.1,
                color: INK,
              }}
            >
              Unfollow {titleCase(profile?.display_name) || "this user"}?
            </DialogTitle>
            <p
              style={{
                fontFamily: SANS,
                fontWeight: 400,
                fontSize: 14,
                lineHeight: 1.45,
                color: MUTED,
                margin: "4px 0 0",
              }}
            >
              Their profile is private, so you'll have to request to follow them
              again and wait for them to approve it.
            </p>

          </DialogHeader>
          <DialogFooter
            style={{
              display: "flex",
              flexDirection: "row",
              gap: 12,
              marginTop: 24,
              padding: 0,
            }}
          >
            <button
              onClick={() => setUnfollowOpen(false)}
              style={{
                flex: 1,
                height: 48,
                borderRadius: 999,
                background: "transparent",
                border: `1.5px solid ${LINE}`,
                color: INK,
                fontFamily: SANS,
                fontSize: 15,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              onClick={() => {
                unfollow.mutate();
                setUnfollowOpen(false);
              }}
              style={{
                flex: 1,
                height: 48,
                borderRadius: 999,
                background: INK,
                border: "none",
                color: "#FFFFFF",
                fontFamily: SANS,
                fontSize: 15,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Unfollow
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Block confirmation — bottom sheet matching the app's other modals */}
      <BlockActionSheet
        open={blockOpen}
        onClose={() => setBlockOpen(false)}
        title={`Block ${personName}?`}
        body="You will unfollow each other, and they won't be able to follow you or see your profile. You can unblock them at a later stage through your account privacy settings."
        note={blockCooldownNotice()}
        confirmLabel="Block User"
        onConfirm={() => {
          setBlockOpen(false);
          handleBlock();
        }}
      />

      {/* Unblock confirmation — this is where the cooldown starts, so say so */}
      <BlockActionSheet
        open={unblockOpen}
        onClose={() => setUnblockOpen(false)}
        title={`Unblock ${personName}?`}
        body="They'll be able to find your profile and follow you again. Any follows the block removed are not restored."
        note={unblockCooldownWarning(personName)}
        confirmLabel="Unblock"
        onConfirm={() => {
          setUnblockOpen(false);
          handleUnblock();
        }}
      />

      {/* Cooldown explainer — shown instead of a block they cannot make yet */}
      <BlockActionSheet
        open={cooldownOpen}
        onClose={() => setCooldownOpen(false)}
        title="You can't block them just yet"
        body={
          blockCooldown
            ? blockCooldownBlockedMessage(personName, blockCooldown)
            : `There's a wait before you can block ${personName} again after unblocking them. Please try again later.`
        }
      />


      {id && (
        <ReportUserDialog
          open={reportOpen}
          onOpenChange={setReportOpen}
          reportedUserId={id}
          reportedUserName={titleCase(profile?.display_name)}
          reportedUserHandle={profile?.username ?? null}
        />
      )}

      <BottomNav />
    </div>
  );
};

export default UserProfile;
