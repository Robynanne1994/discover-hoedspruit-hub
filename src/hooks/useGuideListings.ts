import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { LISTING_IMAGE_COLUMNS } from "@/lib/imageFallback";
import { guideViewAllHref, matchingIds, pickGuideListings, type GuideListingRule } from "@/lib/touristsGuides";

const COLUMNS = `id, title, title_override, category_id, is_active, ${LISTING_IMAGE_COLUMNS}`;
const ilikeAny = (terms: string[]) => terms.map((t) => `title.ilike.%${t}%`).join(",");

/** Real listings for a guide page's tile row, plus where its View All goes. */
export const useGuideListings = (rule: GuideListingRule) =>
  useQuery({
    queryKey: ["tourists-guide-listings", rule.key],
    queryFn: async () => {
      const [cats, subs] = await Promise.all([
        supabase.from("categories").select("id, title").or(ilikeAny(rule.categoryTerms)),
        supabase.from("subcategories").select("id, title").or(ilikeAny([...rule.categoryTerms, ...(rule.excludeTerms ?? [])])),
      ]);
      if (cats.error) throw cats.error;
      if (subs.error) throw subs.error;
      const categoryIds = matchingIds(cats.data, rule.category);
      const subIds = matchingIds(subs.data, rule.subcategory);
      const outIds = rule.excludeSubcategory ? matchingIds(subs.data, rule.excludeSubcategory) : [];

      const [catLinks, subLinks, outLinks] = await Promise.all([
        categoryIds.length
          ? supabase.from("listing_categories").select("listing_id").in("category_id", categoryIds).order("listing_id").limit(300)
          : Promise.resolve({ data: [], error: null }),
        subIds.length
          ? supabase.from("listing_subcategories").select("listing_id").in("subcategory_id", subIds).order("listing_id").limit(300)
          : Promise.resolve({ data: [], error: null }),
        outIds.length
          ? supabase.from("listing_subcategories").select("listing_id").in("subcategory_id", outIds).order("listing_id").limit(300)
          : Promise.resolve({ data: [], error: null }),
      ]);
      if (catLinks.error) throw catLinks.error;
      if (subLinks.error) throw subLinks.error;
      if (outLinks.error) throw outLinks.error;
      const excluded = (outLinks.data ?? []).map((r: any) => r.listing_id as string);
      const inCategory = (catLinks.data ?? []).map((r: any) => r.listing_id as string);
      const inSubcategory = (subLinks.data ?? []).map((r: any) => r.listing_id as string);

      // Closest matches are fetched on their own so a busy category can't crowd them out.
      const closeFilter = [
        inSubcategory.length ? `id.in.(${inSubcategory.join(",")})` : "",
        rule.titleTerms.length ? ilikeAny(rule.titleTerms) : "",
      ].filter(Boolean).join(",");
      const wideFilter = [
        categoryIds.length ? `category_id.in.(${categoryIds.join(",")})` : "",
        inCategory.length ? `id.in.(${inCategory.join(",")})` : "",
      ].filter(Boolean).join(",");
      const read = async (filter: string) => {
        if (!filter) return [];
        const { data, error } = await supabase
          .from("listings").select(COLUMNS).eq("is_active", true).or(filter).order("title").order("id").limit(40);
        if (error) throw error;
        return data ?? [];
      };
      const [close, wide] = await Promise.all([read(closeFilter), read(wideFilter)]);

      return {
        listings: pickGuideListings(rule, [...close, ...wide] as any[], { categoryIds, inCategory, inSubcategory, excluded }),
        viewAllHref: guideViewAllHref(rule, cats.data),
      };
    },
  });
