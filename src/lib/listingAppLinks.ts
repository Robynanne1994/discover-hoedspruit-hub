import { isUsableSocialLink, websiteHref } from "@/lib/contacts";

export type AppLink = { platform: "ios" | "android" | "huawei"; label: string; href: string };

const LABELS: Record<AppLink["platform"], string> = {
  ios: "Download App on iOS / Apple",
  android: "Download App on Android / Google Play",
  huawei: "Download App on Huawei / AppGallery",
};
const ORDER: AppLink["platform"][] = ["ios", "android", "huawei"];

/** Which store a download link points at, read from the link itself. */
export function appPlatform(url: string): AppLink["platform"] | null {
  const u = url.toLowerCase();
  if (/appgallery|huawei/.test(u)) return "huawei";
  if (/apps\.apple\.com|itunes\.apple\.com|apple\.com/.test(u)) return "ios";
  if (/play\.google\.com|android/.test(u)) return "android";
  return null;
}

/** The listing's app store links, one per store, in iOS, Android, Huawei order. */
export function listingAppLinks(raw: unknown): AppLink[] {
  const list = Array.isArray(raw) ? raw : typeof raw === "string" ? raw.split("|") : [];
  const found = new Map<AppLink["platform"], string>();
  for (const v of list) {
    const url = String(v ?? "").trim();
    if (!url || !isUsableSocialLink(url)) continue;
    const p = appPlatform(url);
    if (p && !found.has(p)) found.set(p, websiteHref(url));
  }
  return ORDER.filter((p) => found.has(p)).map((p) => ({ platform: p, label: LABELS[p], href: found.get(p)! }));
}
