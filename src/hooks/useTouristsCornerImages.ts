import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TOURISTS_CORNER_QUERY_KEY, TOURISTS_CORNER_SECTION, readTouristsImages, type TouristsCornerImages } from "@/lib/touristsCorner";

/** Admin-saved pictures for the Tourists Corner cards (empty when none saved). */
export const useTouristsCornerImages = () =>
  useQuery({
    queryKey: TOURISTS_CORNER_QUERY_KEY,
    queryFn: async (): Promise<TouristsCornerImages> => {
      const { data, error } = await supabase
        .from("site_content")
        .select("content")
        .eq("section", TOURISTS_CORNER_SECTION)
        .maybeSingle();
      if (error) throw error;
      return readTouristsImages(data?.content);
    },
  });
