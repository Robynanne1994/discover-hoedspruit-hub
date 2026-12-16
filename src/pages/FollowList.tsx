import { useParams, useNavigate, Link, useSearchParams } from "react-router-dom";
import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, Lock, MoreVertical, Search, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  useFollowersList,
  useFollowingList,
  useFollowMutation,
  useRemoveFollower,
  useMyFollowingIds,
  useFollowCounts,
  useIsFollowing,
  type FollowStatus,
} from "@/hooks/useFollows";
import { useAuth } from "@/hooks/useAuth";
import { useShare } from "@/hooks/useShare";
import { Skeleton } from "@/components/ui/skeleton";
import PageHeader from "@/components/PageHeader";
import ConnectionSheet, { ConnectionAvatar } from "@/components/follow/ConnectionSheet";
import { filterFollowUsers, followButton, unfollowBody, unfollowToastHasUndo } from "@/lib/followList";

const COLOR = {
  page: "#E6E0CC",
  card: "#FFFFFF",
  cream: "#F5F0E4",
  ink: "#1A1A1A",
  muted: "#8A8275",
  handle: "#6E675B",
  line: "rgba(26,26,26,0.10)",
  rowLine: "#EFEAE0",
  track: "#D6CFBC",
  brown: "#423324",
  soft: "#F2EFE5",
};

const HEAD = "'Nohemi', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";

type RowUser = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  username?: string | null;
  location?: string | null;
  is_private?: boolean | null;
};

const handleOf = (user: RowUser) =>
  user.username
    ? `@${user.username.toLowerCase()}`
    : `@${(user.display_name || "user").toLowerCase().replace(/\s+/g, "")}`;

// Shown at the top so the bottom nav never covers the message or its Undo.
const CONNECTION_TOAST = { duration: 5000, position: "top-center" as const };

const ActionButton = ({
  variant,
  label,
  onClick,
  disabled,
}: {
  variant: "outlined" | "solid";
  label: string;
  onClick: (e: React.MouseEvent) => void;
  disabled?: boolean;
}) => {
  const isSolid = variant === "solid";
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        height: 36,
        padding: "0 16px",
        borderRadius: 999,
        fontFamily: SANS,
        fontWeight: 500,
        fontSize: 14,
        whiteSpace: "nowrap",
        cursor: disabled ? "default" : "pointer",
        flexShrink: 0,
        opacity: disabled ? 0.6 : 1,
        background: isSolid ? COLOR.brown : "#FFFFFF",
        border: isSolid ? "1px solid transparent" : `1px solid ${COLOR.track}`,
        color: isSolid ? "#FFFFFF" : COLOR.ink,
      }}
    >
      {label}
    </button>
  );
};

const RowWithMutation = ({
  user,
  index,
  isFollowedInitially,
  isOwnFollowingPage,
  isFollowersOfSelf,
  followsMe,
  isSelf,
}: {
  user: RowUser;
  index: number;
  isFollowedInitially: boolean;
  isOwnFollowingPage: boolean;
  isFollowersOfSelf: boolean;
  followsMe: boolean;
  isSelf?: boolean;
}) => {
  const navigate = useNavigate();
  const { follow, unfollow } = useFollowMutation(user.id);
  const removeFollower = useRemoveFollower(user.id);
  const { data: followStatus, isFetched } = useIsFollowing(user.id);
  const [sheet, setSheet] = useState<"unfollow" | "remove" | null>(null);

  // Both list RPCs only return accepted follows, so the page the row is on
  // already tells us the answer. Use that until the per-row status query has
  // resolved, otherwise every row flashes "Follow" on first paint — then hand
  // over to the live status so the button keeps up with the actual relationship.
  const assumedStatus: FollowStatus =
    isOwnFollowingPage || isFollowedInitially ? "accepted" : null;
  const status = isFetched ? followStatus ?? null : assumedStatus;

  const { label, solid } = followButton(status, followsMe);
  const name = user.display_name?.trim() || handleOf(user);
  const isPrivate = !!user.is_private;
  const busy = follow.isPending || unfollow.isPending || removeFollower.isPending;

  const handleToggle = () => {
    if (status === "accepted") setSheet("unfollow");
    else if (status === "pending") unfollow.mutate();
    else follow.mutate();
  };

  const confirmUnfollow = () =>
    unfollow.mutate(undefined, {
      onSuccess: () =>
        toast(`Unfollowed ${name}`, {
          ...CONNECTION_TOAST,
          // No Undo on a private account: it would send them a new request.
          action: unfollowToastHasUndo(isPrivate)
            ? { label: "Undo", onClick: () => follow.mutate() }
            : undefined,
        }),
    });

  const confirmRemove = () =>
    removeFollower.mutate(undefined, {
      onSuccess: () => toast(`Removed ${name}`, CONNECTION_TOAST),
    });

  return (
    <>
      <div
        onClick={() => navigate(`/profile/${user.id}`)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "14px 0",
          borderTop: index === 0 ? "none" : `1px solid ${COLOR.rowLine}`,
          cursor: "pointer",
        }}
      >
        <ConnectionAvatar userId={user.id} name={user.display_name} avatarUrl={user.avatar_url} />

        <div style={{ flex: 1, minWidth: 0 }}>
          <p
            style={{
              margin: "0 0 2px",
              fontFamily: SANS,
              fontWeight: 500,
              fontSize: 16,
              lineHeight: 1.2,
              color: COLOR.ink,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {user.display_name || "User"}
          </p>
          <p
            style={{
              margin: 0,
              fontFamily: SANS,
              fontWeight: 400,
              fontSize: 13,
              color: COLOR.handle,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {handleOf(user)}
          </p>
          {isOwnFollowingPage && followsMe && (
            <span
              style={{
                display: "inline-block",
                marginTop: 6,
                fontFamily: SANS,
                fontSize: 12,
                lineHeight: 1.4,
                background: COLOR.cream,
                color: COLOR.brown,
                borderRadius: 8,
                padding: "2px 8px",
              }}
            >
              Follows you
            </span>
          )}
        </div>

        {!isSelf && (
          <ActionButton
            variant={solid ? "solid" : "outlined"}
            label={label}
            onClick={(e) => {
              e.stopPropagation();
              handleToggle();
            }}
            disabled={busy}
          />
        )}

        {isFollowersOfSelf && (
          <button
            aria-label={`More options for ${name}`}
            onClick={(e) => {
              e.stopPropagation();
              setSheet("remove");
            }}
            style={{
              width: 44,
              height: 44,
              margin: "0 -14px 0 -10px",
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "transparent",
              border: "none",
              cursor: "pointer",
            }}
          >
            <MoreVertical size={20} strokeWidth={1.75} color={COLOR.ink} />
          </button>
        )}
      </div>

      <ConnectionSheet
        open={sheet === "unfollow"}
        onClose={() => setSheet(null)}
        user={user}
        title={`Unfollow ${name}?`}
        body={unfollowBody(name, isPrivate)}
        confirmLabel="Unfollow"
        onConfirm={confirmUnfollow}
      />
      <ConnectionSheet
        open={sheet === "remove"}
        onClose={() => setSheet(null)}
        user={user}
        title={`Remove ${name}?`}
        body="They won't be told. They can follow you again later."
        confirmLabel="Remove Follower"
        onConfirm={confirmRemove}
      />
    </>
  );
};


const FollowList = () => {
  const { id, type } = useParams<{ id: string; type: string }>();
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const isFollowers = type === "followers";
  const isOwnPage = !!authUser && authUser.id === id;

  const { data: myFollowingIds } = useMyFollowingIds();
  const { data: counts } = useFollowCounts(id);
  const share = useShare();

  // Who this page is about. It used to read `profiles` directly, which RLS
  // only ever answers for your own row — so every other user's name came back
  // null and the empty state said "This user". get_public_profiles is the
  // supported way to resolve someone else, and it also carries the is_private
  // flag this page needs.
  const { data: viewedProfile } = useQuery({
    queryKey: ["follow-list-profile", id],
    enabled: !!id && !isOwnPage,
    queryFn: async () => {
      const { data } = await supabase.rpc("get_public_profiles", { _ids: [id!] });
      return ((data && data[0]) || null) as
        | { display_name: string | null; username: string | null; is_private: boolean | null }
        | null;
    },
  });
  const viewedName =
    viewedProfile?.display_name?.trim() ||
    (viewedProfile?.username ? `@${viewedProfile.username}` : "This user");

  // A private account's connections are for its approved followers only.
  // The RPCs behind this page now refuse a locked profile outright, so without
  // this the page would just render a permanently empty list with no
  // explanation — someone typing the URL in deserves to be told why.
  const { data: viewerFollowStatus } = useIsFollowing(isOwnPage ? undefined : id);
  const isLocked =
    !isOwnPage && !!viewedProfile?.is_private && viewerFollowStatus !== "accepted";

  const { data: followers, isLoading: loadingFollowers } = useFollowersList(
    isFollowers && !isLocked ? id : undefined,
  );
  const { data: following, isLoading: loadingFollowing } = useFollowingList(
    !isFollowers && !isLocked ? id : undefined,
  );

  const users = (isFollowers ? followers : following) as RowUser[] | undefined;
  const isLoading = isFollowers ? loadingFollowers : loadingFollowing;
  const count = users?.length ?? 0;

  // Who follows me, loaded once for the whole list: it drives "Follow Back"
  // and the "Follows you" tag without a lookup per row.
  const { data: myFollowers } = useFollowersList(authUser?.id);
  const followsMeIds = useMemo(
    () => new Set(((myFollowers ?? []) as RowUser[]).map((u) => u.id)),
    [myFollowers],
  );

  // The search lives in the address, so switching tabs (a link to the other
  // list, without it) clears it.
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const setQuery = (value: string) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set("q", value);
        else next.delete("q");
        return next;
      },
      { replace: true },
    );
  const shown = useMemo(() => filterFollowUsers(users ?? [], query), [users, query]);
  const canSearch = !isLocked && !isLoading && count > 0;

  const handlePrimaryCta = () => {
    if (!isFollowers) {
      // Search reads this state and opens straight on the People tab, which
      // shows suggested users when the query is empty.
      navigate("/search?tab=people", { state: { fromProfile: true, profileId: id } });
      return;
    }
    // "Share Profile" opens the phone's own share sheet — copy link plus the
    // user's messaging apps — falling back to the in-app sheet on desktop.
    share({
      title: "My profile on Hello Hoedspruit",
      text: "Follow my finds around Hoedspruit.",
      url: `/profile/${id}`,
    });
  };

  return (
    <div style={{ minHeight: "100vh", background: COLOR.page, paddingBottom: "var(--nav-clearance)" }}>
      {/* Top bar */}
      <PageHeader title="Connections" />

      {/* Tabs */}
      <div style={{ padding: "18px 20px 0" }}>
        <div
          style={{
            display: "flex",
            background: COLOR.track,
            padding: 4,
            borderRadius: 999,
          }}
        >
          {/* The counts come back null for a profile we are not allowed to
              see, so the tab shows the plain label rather than a made-up 0. */}
          {[
            { key: "followers", label: "Followers", count: counts?.followers ?? null },
            { key: "following", label: "Following", count: counts?.following ?? null },
          ].map((tab) => {
            const active = (tab.key === "followers") === isFollowers;
            return (
              <Link
                key={tab.key}
                to={`/profile/${id}/${tab.key}`}
                replace
                aria-current={active ? "page" : undefined}
                style={{
                  flex: 1,
                  height: 44,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  borderRadius: 999,
                  fontFamily: SANS,
                  fontWeight: 600,
                  fontSize: 15,
                  letterSpacing: "0.01em",
                  textDecoration: "none",
                  background: active ? COLOR.brown : "transparent",
                  color: active ? "#FFFFFF" : COLOR.brown,
                }}
              >
                {tab.label}
                {tab.count !== null && (
                  <span style={{ fontSize: 13, fontWeight: 400, opacity: 0.75 }}>{tab.count}</span>
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Search */}
      {canSearch && (
        <div style={{ padding: "12px 20px 0" }}>
          <div
            style={{
              height: 48,
              borderRadius: 999,
              background: COLOR.cream,
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "0 16px",
            }}
          >
            <Search size={18} strokeWidth={1.75} color={COLOR.handle} style={{ flexShrink: 0 }} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isFollowers ? "Search followers" : "Search following"}
              aria-label={isFollowers ? "Search followers" : "Search following"}
              style={{
                flex: 1,
                minWidth: 0,
                height: "100%",
                border: "none",
                outline: "none",
                background: "transparent",
                fontFamily: SANS,
                fontSize: 16,
                color: COLOR.ink,
              }}
            />
            {query && (
              <button
                aria-label="Clear search"
                onClick={() => setQuery("")}
                style={{
                  width: 28,
                  height: 28,
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                }}
              >
                <X size={16} strokeWidth={1.75} color={COLOR.handle} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* List card */}
      <div style={{ paddingLeft: 20, paddingRight: 20, marginTop: 16, marginBottom: 16 }}>
        {isLocked ? (
          <div
            style={{
              background: COLOR.card,
              borderRadius: 18,
              padding: "36px 24px",
              textAlign: "center",
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                background: COLOR.soft,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 14,
              }}
            >
              <Lock size={18} strokeWidth={1.8} color={COLOR.ink} />
            </div>
            <p
              style={{
                margin: "0 0 8px",
                fontFamily: SANS,
                fontWeight: 700,
                fontSize: 15,
                color: COLOR.ink,
              }}
            >
              This account is private
            </p>
            <p
              style={{
                margin: "0 auto 18px",
                maxWidth: 280,
                fontFamily: SANS,
                fontSize: 13.5,
                lineHeight: 1.5,
                color: COLOR.muted,
              }}
            >
              {viewerFollowStatus === "pending"
                ? `${viewedName} still has to approve your follow request before you can see who they follow.`
                : `Follow ${viewedName} to see their followers and who they follow.`}
            </p>
            <Link
              to={`/profile/${id}`}
              style={{
                display: "inline-block",
                background: COLOR.brown,
                color: "#FFFFFF",
                textDecoration: "none",
                borderRadius: 999,
                padding: "11px 22px",
                fontFamily: SANS,
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              View profile
            </Link>
          </div>
        ) : isLoading ? (
          <div
            style={{
              background: COLOR.card,
              borderRadius: 24,
              padding: "4px 16px",
              overflow: "hidden",
            }}
          >
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "14px 0",
                  borderTop: i === 0 ? "none" : `1px solid ${COLOR.rowLine}`,
                }}
              >
                <Skeleton className="h-12 w-12 rounded-full" />
                <div style={{ flex: 1 }}>
                  <Skeleton className="h-4 w-28 mb-2 rounded" />
                  <Skeleton className="h-3 w-20 rounded" />
                </div>
                <Skeleton className="h-8 w-24 rounded-full" />
              </div>
            ))}
          </div>
        ) : count === 0 ? (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <p
              style={{
                margin: 0,
                marginBottom: 12,
                fontFamily: SANS,
                fontStyle: "italic",
                fontWeight: 500,
                fontSize: 15,
                color: COLOR.ink,
              }}
            >
              {isOwnPage
                ? isFollowers
                  ? "No followers yet."
                  : "You're not following anyone yet."
                : isFollowers
                ? `${viewedName} does not have any followers yet.`
                : `${viewedName} is not following anyone yet.`}
            </p>
            {isOwnPage && (
              <p
                style={{
                  margin: "0 auto",
                  fontFamily: SANS,
                  fontWeight: 400,
                  fontSize: 14,
                  lineHeight: 1.55,
                  color: COLOR.muted,
                  maxWidth: 260,
                }}
              >
                {isFollowers
                  ? "Share your profile to grow your circle."
                  : "Find people whose taste you trust."}
              </p>
            )}
          </div>
        ) : (
          <div
            style={{
              background: COLOR.card,
              borderRadius: 24,
              padding: "4px 16px",
              overflow: "hidden",
            }}
          >
            {shown.length === 0 ? (
              <p
                style={{
                  margin: 0,
                  padding: "22px 0",
                  textAlign: "center",
                  fontFamily: SANS,
                  fontSize: 14,
                  color: COLOR.handle,
                  overflowWrap: "anywhere",
                }}
              >
                No one called "{query.trim()}" here.
              </p>
            ) : (
              shown.map((u, i) => (
                <RowWithMutation
                  key={u.id}
                  user={u}
                  index={i}
                  isFollowedInitially={myFollowingIds?.has(u.id) ?? false}
                  isOwnFollowingPage={!isFollowers && isOwnPage}
                  isFollowersOfSelf={isFollowers && isOwnPage}
                  followsMe={followsMeIds.has(u.id)}
                  isSelf={!!authUser && authUser.id === u.id}
                />
              ))
            )}
          </div>
        )}
      </div>

      {/* Bottom card — only on your own page */}
      {isOwnPage && isFollowers && (
        <div style={{ padding: "0 20px", marginBottom: 24 }}>
          <div style={{ background: COLOR.brown, borderRadius: 24, padding: 20 }}>
            <h2
              style={{
                margin: "0 0 8px",
                fontFamily: HEAD,
                fontWeight: 550,
                fontSize: 22,
                lineHeight: 1.15,
                letterSpacing: "-0.02em",
                color: "#FFFFFF",
                textTransform: "none",
              }}
            >
              Get More Followers
            </h2>
            <p
              style={{
                margin: "0 0 16px",
                fontFamily: SANS,
                fontSize: 14,
                lineHeight: 1.5,
                color: "rgba(255,255,255,0.8)",
              }}
            >
              Send your profile to friends so they can see what you save and where you're going.
            </p>
            <button
              onClick={handlePrimaryCta}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                height: 44,
                padding: "0 20px",
                borderRadius: 999,
                border: "none",
                background: "#FFFFFF",
                color: COLOR.brown,
                fontFamily: SANS,
                fontWeight: 600,
                fontSize: 15,
                cursor: "pointer",
              }}
            >
              Share Profile
              <ArrowUpRight size={18} strokeWidth={2} color={COLOR.brown} />
            </button>
          </div>
        </div>
      )}
      {isOwnPage && !isFollowers && (
        <div style={{ padding: "0 20px", marginBottom: 24 }}>
          <button
            onClick={handlePrimaryCta}
            aria-label="Find People"
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              gap: 14,
              textAlign: "left",
              background: COLOR.card,
              border: "none",
              borderRadius: 24,
              padding: 20,
              cursor: "pointer",
            }}
          >
            <span
              style={{
                width: 48,
                height: 48,
                borderRadius: "50%",
                background: COLOR.cream,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <UserPlus size={22} strokeWidth={1.75} color={COLOR.brown} />
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span
                style={{
                  display: "block",
                  fontFamily: SANS,
                  fontWeight: 700,
                  fontSize: 16,
                  color: COLOR.ink,
                  marginBottom: 2,
                }}
              >
                Find People
              </span>
              <span style={{ display: "block", fontFamily: SANS, fontSize: 13, color: COLOR.handle }}>
                Search by name or handle
              </span>
            </span>
            <span
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                background: COLOR.brown,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <ArrowRight size={20} strokeWidth={2} color="#FFFFFF" />
            </span>
          </button>
        </div>
      )}

    </div>
  );
};

export default FollowList;
