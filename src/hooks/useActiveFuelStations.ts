import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { PublicFuelStation } from "@/lib/fuelStations";

const PAGE_SIZE = 200;
const COLUMNS = "id, title, brand, area, location, distance_from_hoedspruit_km, phone, google_maps_link, image_url";

/** Exact public count without downloading the stations on Explore. */
export const useActiveFuelStationCount = () => useQuery({
  queryKey: ["active-fuel-station-count"],
  queryFn: async () => {
    const { count, error } = await supabase.from("fuel_stations")
      .select("id", { count: "exact", head: true }).eq("is_active", true);
    if (error) throw error;
    return count ?? 0;
  },
});

/** Every active fuel station, nearest to town first, read in deterministic pages. */
export const useActiveFuelStations = () => useQuery({
  queryKey: ["active-fuel-stations", COLUMNS],
  queryFn: async (): Promise<PublicFuelStation[]> => {
    const rows: PublicFuelStation[] = [];
    for (let from = 0; ; ) {
      const { data, error } = await supabase.from("fuel_stations")
        .select(COLUMNS).eq("is_active", true)
        .order("distance_from_hoedspruit_km", { nullsFirst: false }).order("id")
        .range(from, from + PAGE_SIZE - 1);
      if (error) throw error;
      if (!data?.length) return rows;
      rows.push(...data);
      from += data.length;
    }
  },
});
