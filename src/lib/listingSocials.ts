import { isUsableSocialLink, websiteHref, websiteKind } from "@/lib/contacts";

/**
 * The social media links a listing can actually be taken to.
 *
 * Social pages reach the app through three places: the dedicated Instagram and
 * Facebook columns, a website column that holds a social page, and the
 * "other socials" list. This module merges them into one ordered list so the
 * Contact tab's Socials card and any later entry point show the same links,
 * once each, in the same order.
 */

export type SocialLinkRow = {
  /** Picks the glyph in the UI: instagram, facebook, or anything else. */
  kind: "facebook" | "instagram" | "website";
  /** The text shown on the row. */
  label: string;
  /** Absolute href, ready for an anchor. */
  href: string;
};

/** A website column entry that is a plain website, not a social page. */
export type WebsiteRow = {
  label: string;
  href: string;
};

type ListingLike = Record<string, any>;

const clean = (v: unknown) => (isUsableSocialLink(v as string) ? String(v).trim() : "");

/** Compare links without the scheme, "www." or a trailing slash. */
const linkKey = (url: string) =>
  url
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");

/** The website column and its extras, usable links only, in saved order. */
function websitePairs(listing: ListingLike): { url: string; label: string }[] {
  const urls = [listing.website || "", ...(((listing.additional_websites as string[] | null) ?? []))];
  const labels = [
    ((listing.website_label as string | null) || "").trim(),
    ...((((listing.additional_website_labels as string[] | null) ?? [])) as string[]).map((s) => (s || "").trim()),
  ];
  const seen = new Set<string>();
  const out: { url: string; label: string }[] = [];
  urls.forEach((raw, i) => {
    const url = clean(raw);
    if (!url) return;
    const key = linkKey(url);
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ url, label: labels[i] || "" });
  });
  return out;
}

/** Instagram, then Facebook, then every other social link the listing carries. */
export function listingSocialRows(listing: ListingLike): SocialLinkRow[] {
  const out: SocialLinkRow[] = [];
  const seen = new Set<string>();
  const push = (row: SocialLinkRow) => {
    const key = linkKey(row.href);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(row);
  };

  const websites = websitePairs(listing);
  const instagram = clean(listing.instagram);
  const facebook = clean(listing.facebook);
  const siteInstagram = websites.find((w) => websiteKind(w.url) === "instagram");
  const siteFacebook = websites.find((w) => websiteKind(w.url) === "facebook");

  // A page saved in its own column wins over the same page in the website
  // column; a social page only in the website column still counts as a social.
  if (instagram) push({ kind: "instagram", label: "Instagram", href: websiteHref(instagram) });
  else if (siteInstagram)
    push({ kind: "instagram", label: siteInstagram.label || "Instagram", href: websiteHref(siteInstagram.url) });

  if (facebook) push({ kind: "facebook", label: "Facebook", href: websiteHref(facebook) });
  else if (siteFacebook)
    push({ kind: "facebook", label: siteFacebook.label || "Facebook", href: websiteHref(siteFacebook.url) });

  const others = ((listing.other_socials as string[] | null) ?? []) as string[];
  const otherLabels = ((listing.other_socials_labels as string[] | null) ?? []) as string[];
  others.forEach((raw, i) => {
    const url = clean(raw);
    if (!url) return;
    const saved = (otherLabels[i] || "").trim();
    push({
      kind: websiteKind(url),
      label: saved && saved !== "-" ? saved : "Social",
      href: websiteHref(url),
    });
  });

  return out;
}

/** The website column's plain websites: a social page belongs under Socials. */
export function listingWebsiteRows(listing: ListingLike): WebsiteRow[] {
  return websitePairs(listing)
    .filter((w) => websiteKind(w.url) === "website")
    .map((w) => ({ label: w.label || "Website", href: websiteHref(w.url) }));
}
