import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Subscription } from "@/lib/payments";

/** The listing's newest plan, if any. */
export function useListingPlan(listingId: string | undefined) {
  return useQuery({
    queryKey: ["listing-plan", listingId],
    enabled: !!listingId,
    queryFn: async () => {
      const { data, error } = await supabase.from("business_subscriptions").select("*")
        .eq("listing_id", listingId!).order("created_at", { ascending: false }).limit(1);
      if (error) throw error;
      return ((data ?? []) as unknown as Subscription[])[0] ?? null;
    },
  });
}
