import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { PublicAtm } from "@/lib/atms";

const PAGE_SIZE = 200;
const COLUMNS = "id, bank, address, area, google_place_id, google_maps_link";

/** Every active ATM for the public guide, read in deterministic pages. */
export const useActiveAtms = () =>
  useQuery({
    queryKey: ["tourists-corner-active-atms"],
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
