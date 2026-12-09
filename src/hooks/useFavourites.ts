import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

type ItemType = "listing" | "event" | "special" | "resource" | "occasion";

const KEY = (userId: string | undefined) => ["favourites-set", userId];

/**
 * Loads ALL of the current user's favourites once and caches them as a Set
 * keyed by `${type}:${id}`. Cards then check membership in O(1) without
 * issuing a network request per heart icon.
 */
export const useFavouritesSet = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: KEY(user?.id),
    queryFn: async () => {
      if (!user) return new Set<string>();
      const { data } = await supabase
        .from("favourites" as any)
        .select("item_id, item_type")
        .eq("user_id", user.id);
      return new Set<string>(
        ((data as any[]) || []).map((r) => `${r.item_type}:${r.item_id}`),
      );
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });
};

export const useIsFavourited = (itemId: string, itemType: ItemType) => {
  const { data } = useFavouritesSet();
  return data?.has(`${itemType}:${itemId}`) ?? false;
};

export const useListingFavouriteCount = (listingId: string | undefined) => useQuery({
  queryKey: ["listing-favourite-count", listingId],
  queryFn: async () => {
    if (!listingId) return 0;
    const { data, error } = await supabase.rpc("get_listing_favourite_count", { _listing_id: listingId });
    if (error) throw error;
    return data ?? 0;
  },
  enabled: !!listingId,
  // Override the app's long-lived caches: totals belong to all users.
  staleTime: 0,
  refetchOnMount: "always",
  refetchOnWindowFocus: true,
  refetchOnReconnect: true,
  refetchInterval: 30_000,
});

export const useToggleFavourite = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      itemId,
      itemType,
      currentlyFavourited,
    }: {
      itemId: string;
      itemType: ItemType;
      currentlyFavourited: boolean;
    }) => {
      if (!user) return;
      if (currentlyFavourited) {
        const { error } = await supabase
          .from("favourites" as any)
          .delete()
          .eq("user_id", user.id)
          .eq("item_id", itemId)
          .eq("item_type", itemType);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("favourites" as any)
          .insert({ user_id: user.id, item_id: itemId, item_type: itemType });
        // 23505 = already saved; treat as success.
        if (error && (error as any).code !== "23505") throw error;
      }
    },
    onMutate: async ({ itemId, itemType, currentlyFavourited }) => {
      await qc.cancelQueries({ queryKey: KEY(user?.id) });
      const prev = qc.getQueryData<Set<string>>(KEY(user?.id));
      const next = new Set(prev ?? []);
      const k = `${itemType}:${itemId}`;
      if (currentlyFavourited) next.delete(k);
      else next.add(k);
      qc.setQueryData(KEY(user?.id), next);
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(KEY(user?.id), ctx.prev);
    },
    onSuccess: (_data, { itemId, itemType }) => {
      if (itemType === "listing") {
        qc.invalidateQueries({ queryKey: ["listing-favourite-count", itemId], refetchType: "all" });
      }
      // Refresh the saved lists and counts (not the heart set, which is
      // already updated optimistically) so Saved pages show the change.
      //
      // refetchType "all", not the default "active": you save from a detail
      // page, so the profile's Saved lists are cached but not on screen. The
      // default only marks those stale, and the app's QueryClient sets
      // refetchOnMount: false, so reopening the profile served the pre-save
      // cache and the new special or event never appeared. The web hid this
      // behind page reloads; the native app keeps its cache for as long as it
      // runs. Only lists already cached are refetched, so this stays cheap.
      const keys = ["my-saved-listings","my-saved-events","my-saved-specials","my-saved-resources","my-saved-count","user-saved-listings","my-saved-occasions","user-saved-occasions","user-saved-occasions-full","user-saved-events","user-saved-specials","user-saved-resources","user-saved-listings-full","user-saved-events-full","user-saved-specials-full","user-saved-resources-full","favourites","saved-resource-ids"];
      keys.forEach((k) => qc.invalidateQueries({ queryKey: [k], refetchType: "all" }));
    },
    // No global invalidate-everything — the optimistic cache update is
    // sufficient and avoids cascading refetches that cause UI flicker.
  });
};
