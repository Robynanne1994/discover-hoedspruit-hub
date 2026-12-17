import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { PublicAtm } from "@/lib/atms";

const PAGE_SIZE = 200;
const COLUMNS = "id, atm_name, bank, address, area, google_place_id, google_maps_link";

/** Exact public count without downloading the ATM records on Explore. */
export const useActiveAtmCount = () => useQuery({
  queryKey: ["active-atm-count"],
  queryFn: async () => {
    const { count, error } = await supabase.from("atms")
      .select("id", { count: "exact", head: true }).eq("is_active", true);
    if (error) throw error;
    return count ?? 0;
  },
});

/** Every active ATM for the public guide, read in deterministic pages. */
export const useActiveAtms = () =>
  useQuery({
    // The selected fields identify the cache shape, so older bank-only rows
    // cannot be reused after adding ATM names to the public display.
    queryKey: ["tourists-corner-active-atms", COLUMNS],
    queryFn: async (): Promise<PublicAtm[]> => {
      const rows: PublicAtm[] = [];
      for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error } = await supabase
          .from("atms")
          .select(COLUMNS)
          .eq("is_active", true)
          .order("area")
          .order("address")
          .order("bank")
          .order("id")
          .range(from, from + PAGE_SIZE - 1);
        if (error) throw error;
        rows.push(...(data ?? []));
        if (!data || data.length < PAGE_SIZE) return rows;
      }
    },
  });

export const useAtmBankImages = () => useQuery({
  queryKey: ["public-atm-bank-images"],
  queryFn: async () => {
    const images: { bank: string; image_url: string }[] = [];
    for (let from = 0; ; ) {
      const { data, error } = await supabase.from("atm_bank_images")
        .select("bank, image_url").order("bank").range(from, from + PAGE_SIZE - 1);
      if (error) throw error;
      if (!data?.length) return images;
      images.push(...data);
      from += data.length;
    }
  },
});
