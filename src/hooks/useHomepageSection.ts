import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { mergeFeaturedFirst } from "@/lib/featuredFirst";
import { LISTING_IMAGE_COLUMNS } from "@/lib/imageFallback";
import { applyPaidFeatures } from "@/lib/featuring";

const COLUMNS =
  `id, title, title_override, google_rating, google_reviews_count, location, is_featured, ${LISTING_IMAGE_COLUMNS}`;

export const useHomepageSection = (
  sectionKey: string,
  categorySearch: string | string[]
) => {
  return useQuery({
    queryKey: [`homepage-${sectionKey}`],
    queryFn: async () => {
      const TARGET = 8;

      // 1. Get curated picks (if any)
      const { data: siteContent } = await supabase
        .from("site_content")
        .select("content")
        .eq("section", `homepage-${sectionKey}`)
        .maybeSingle();

      const curatedIds: string[] =
        siteContent?.content && Array.isArray(siteContent.content)
          ? (siteContent.content as string[])
          : [];

      let curatedListings: any[] = [];
      if (curatedIds.length > 0) {
        const { data } = await supabase
          .from("listings")
          .select(COLUMNS)
          .eq("is_active", true)
          .in("id", curatedIds);
        const map = new Map((data || []).map((l) => [l.id, l]));
        curatedListings = curatedIds.map((id) => map.get(id)).filter(Boolean);
      }

      // 2. Resolve the section's category — needed both for the featured pins
      //    and for the auto-picks that fill any leftover slots.
      let categoryQuery;
      if (Array.isArray(categorySearch)) {
        categoryQuery = supabase
          .from("categories")
          .select("id")
          .or(categorySearch.map((s) => `title.ilike.${s}`).join(","))
          .limit(1);
      } else {
        categoryQuery = supabase
          .from("categories")
          .select("id")
          .ilike("title", categorySearch)
          .limit(1);
      }

      const { data: categories } = await categoryQuery;
      if (!categories?.length) return mergeFeaturedFirst([curatedListings], TARGET);

      const categoryId = categories[0].id;

      const { data: linkedIds } = await supabase
        .from("listing_categories")
        .select("listing_id")
        .eq("category_id", categoryId);

      const ids = linkedIds?.map((l) => l.listing_id) || [];
      const inCategory = `category_id.eq.${categoryId}${ids.length ? `,id.in.(${ids.join(",")})` : ""}`;

      // 3. Featured listings in this category outrank the curated picks: they
      //    take the top slots even when the admin has filled the row by hand.
      const { data: featured } = await supabase
        .from("listings")
        .select(COLUMNS)
        .eq("is_active", true)
        .or(inCategory)
        .eq("is_featured", true)
        .limit(TARGET);

      // Paid home-page featuring (empty while the business switch is off, so the
      // row is unchanged). Paid listings from this section's category join the row.
      const { data: paidRows } = await supabase.rpc("active_paid_features", { _placement: "home", _category: null as unknown as string });
      const paidIds = ((paidRows ?? []) as { item_id: string }[]).map((r) => r.item_id);
      let paidListings: any[] = [];
      if (paidIds.length) {
        const { data } = await supabase.from("listings").select(COLUMNS).eq("is_active", true).or(inCategory).in("id", paidIds);
        paidListings = data ?? [];
      }
      const withPaid = (rows: any[]) => {
        if (!paidListings.length) return rows;
        const ids = paidIds.filter((id) => paidListings.some((l) => l.id === id));
        const all = mergeFeaturedFirst([featured, paidListings, rows]);
        return applyPaidFeatures(all, ids).slice(0, TARGET).map((l) => (ids.includes(l.id) ? { ...l, _paidFeatured: true } : l));
      };

      const pinned = mergeFeaturedFirst([featured, curatedListings], TARGET);
      if (pinned.length >= TARGET && !paidListings.length) return pinned;

      // 4. Anything still empty falls back to automatic category picks.
      const { data: autoPicks } = await supabase
        .from("listings")
        .select(COLUMNS)
        .eq("is_active", true)
        .or(inCategory)
        .order("is_featured", { ascending: false })
        .limit(TARGET + curatedIds.length);

      if (paidListings.length) return withPaid(mergeFeaturedFirst([featured, curatedListings, autoPicks]));
      return mergeFeaturedFirst([featured, curatedListings, autoPicks], TARGET);

    },

  });
};

export const useHomepageSectionTitle = (sectionKey: string, defaultTitle: string) => {
  return useQuery({
    queryKey: [`homepage-${sectionKey}-title`],
    queryFn: async () => {
      const { data } = await supabase
        .from("site_content")
        .select("content")
        .eq("section", `homepage-${sectionKey}-title`)
        .maybeSingle();

      if (data?.content && typeof data.content === "string" && data.content.trim()) {
        return data.content;
      }
      // Handle case where content is stored as JSON string
      if (data?.content && typeof data.content === "object") {
        const val = (data.content as any);
        if (typeof val === "string" && val.trim()) return val;
      }
      return defaultTitle;
    },
  });
};
