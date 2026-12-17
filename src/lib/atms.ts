import type { Tables } from "@/integrations/supabase/types";
import type { GuideMapRow } from "./touristsGuides";

export type PublicAtm = Pick<
  Tables<"atms">,
  "id" | "bank" | "address" | "area" | "google_place_id" | "google_maps_link"
>;

export type AtmAreaGroup = { area: string; rows: GuideMapRow[] };

const text = (value: string | null) => value?.trim() ?? "";

/** Prefer the supplied Maps link; a Place ID is the fallback when that link is blank. */
export const atmMapsHref = (atm: Pick<PublicAtm, "google_maps_link" | "google_place_id">): string | null => {
  const link = text(atm.google_maps_link);
  if (link) {
    try {
      const url = new URL(link);
      if (url.protocol === "https:" || url.protocol === "http:") return link;
    } catch {
      // An invalid stored link falls through to the Place ID.
    }
  }
  const placeId = text(atm.google_place_id);
  return placeId ? `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(placeId)}` : null;
};

/** Hoedspruit Town leads, Driehoek follows, then other areas and each card's rows sort alphabetically. */
export const groupAtmsByArea = (atms: PublicAtm[], order: "guide" | "alphabetical" = "guide"): AtmAreaGroup[] => {
  const groups = new Map<string, AtmAreaGroup>();

  for (const atm of atms) {
    const rawArea = text(atm.area) || "Other";
    const area = rawArea.toLocaleLowerCase() === "hoedspruit" ? "HOEDSPRUIT TOWN" : rawArea;
    const key = area.toLocaleLowerCase();
    if (!groups.has(key)) groups.set(key, { area, rows: [] });
    groups.get(key)!.rows.push({
      id: atm.id,
      title: text(atm.bank),
      meta: text(atm.address) || undefined,
      href: atmMapsHref(atm),
    });
  }

  return [...groups.values()]
    .sort((a, b) => {
      const priority = (area: string) => {
        const normalised = area.toLocaleLowerCase();
        if (normalised === "hoedspruit" || normalised === "hoedspruit town") return 0;
        if (order === "guide" && normalised === "driehoek") return 1;
        return 2;
      };
      const priorityDifference = priority(a.area) - priority(b.area);
      return priorityDifference || a.area.localeCompare(b.area, undefined, { sensitivity: "base" });
    })
    .map((group) => ({
      ...group,
      rows: group.rows.sort((a, b) =>
        (a.meta ?? "").localeCompare(b.meta ?? "", undefined, { sensitivity: "base" })
        || a.title.localeCompare(b.title, undefined, { sensitivity: "base" })
        || a.id.localeCompare(b.id),
      ),
    }));
};

export const atmBanks = (atms: PublicAtm[]): string[] =>
  [...new Set(atms.map((atm) => text(atm.bank)).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));

export const filterAtmsByBank = (atms: PublicAtm[], bank: string): PublicAtm[] =>
  bank ? atms.filter((atm) => text(atm.bank) === bank) : atms;
