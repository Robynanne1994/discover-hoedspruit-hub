import { isUsableSocialLink, websiteHref } from "@/lib/contacts";

export type MenuLink = { label: string; href: string };

/** Menu links paired with their labels by position; unusable links are skipped. */
export function listingMenus(links: unknown, labels: unknown): MenuLink[] {
  const ls = Array.isArray(links) ? links : [];
  const lb = Array.isArray(labels) ? labels : [];
  const out: MenuLink[] = [];
  ls.forEach((raw, i) => {
    const url = String(raw ?? "").trim();
    if (!url || !isUsableSocialLink(url)) return;
    const label = String(lb[i] ?? "").trim();
    out.push({ label: label && label !== "-" ? label : "Menu", href: websiteHref(url) });
  });
  return out;
}

export const menuCardTitle = (n: number) => (n > 1 ? "Menus" : "Menu");
