import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { FeaturePlacement } from "@/lib/featuring";

/** Item ids paid-featured today in one place. Empty while the business switch is off. */
export const usePaidFeatures = (placement: FeaturePlacement, categoryId?: string | null, enabled = true) =>
  useQuery({
    queryKey: ["paid-features", placement, categoryId ?? null],
    enabled: enabled && (placement !== "category" || !!categoryId),
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("active_paid_features", { _placement: placement, _category: (categoryId ?? null) as string });
      if (error) return [] as string[];
      return ((data ?? []) as { item_id: string }[]).map((r) => r.item_id);
    },
  }).data ?? EMPTY;
const EMPTY: string[] = [];
