import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

// Imports listing, event and special gallery images from the Hello Hoedspruit
// Hub submissions project into the listing-images bucket. Protected by
// x-import-key, which must match internal_secrets.gallery_import_key.
// The Hub website's submission storage moved to the lovable.cloud host around
// 11 Dec 2026. The old supabase.co host stays allowed.
const OLD_SUBMISSION_HOST = "astdkcqcnbdnecalgqps.supabase.co";
const NEW_SUBMISSION_HOST = "c--6c170973-fc58-4e80-912c-625cc1480720-prod.lovable.cloud";
const SUBMISSION_BUCKET = "submission-uploads";
const OBJECT_PATH_PREFIX = "/storage/v1/object/";
const BUCKET = "listing-images";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Signed and public storage URLs carry a delivery mode segment before the
// bucket name, e.g. /storage/v1/object/sign/submission-uploads/<file>.
function isSubmissionObjectPath(pathname: string): boolean {
  if (!pathname.startsWith(OBJECT_PATH_PREFIX)) return false;
  const withoutMode = pathname.slice(OBJECT_PATH_PREFIX.length).replace(/^(sign|public|auth)\//, "");
  return withoutMode.startsWith(`${SUBMISSION_BUCKET}/`);
}

function isAllowedSource(parsed: URL): boolean {
  if (parsed.protocol !== "https:") return false;
  if (parsed.hostname === OLD_SUBMISSION_HOST) return true;
  return parsed.hostname === NEW_SUBMISSION_HOST && isSubmissionObjectPath(parsed.pathname);
}

const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg", "image/jpg": "jpg", "image/png": "png", "image/webp": "webp",
  "image/gif": "gif", "image/heic": "heic", "image/heif": "heif", "image/avif": "avif",
};
const TYPE_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
  gif: "image/gif", heic: "image/heic", heif: "image/heif", avif: "image/avif",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  const provided = req.headers.get("x-import-key") ?? "";
  const { data: secret } = await admin.from("internal_secrets").select("value").eq("key", "gallery_import_key").maybeSingle();
  if (!provided || !secret?.value || provided !== secret.value) return json({ error: "Unauthorized" }, 401);

  let body: any;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const target = body?.target ?? "listing";
  if (target !== "listing" && target !== "event" && target !== "special") return json({ error: "target must be listing, event or special" }, 400);
  const isEvent = target === "event";
  const isSpecial = target === "special";
  const table = isEvent ? "events" : isSpecial ? "specials" : "listings";
  const idField = isEvent ? "event_id" : isSpecial ? "special_id" : "listing_id";
  const targetId = isEvent ? (body?.event_id ?? body?.listing_id) : isSpecial ? body?.special_id : body?.listing_id;
  const imageUrls = body?.image_urls;
  const mode = body?.mode ?? "append";
  if (typeof targetId !== "string" || !UUID_RE.test(targetId)) return json({ error: `${idField} must be a uuid` }, 400);
  if (!Array.isArray(imageUrls) || imageUrls.some((u) => typeof u !== "string")) return json({ error: "image_urls must be an array of strings" }, 400);
  if (mode !== "append" && mode !== "replace") return json({ error: "mode must be append or replace" }, 400);

  const { data: listing, error: lErr } = await admin.from(table).select("id, gallery_images").eq("id", targetId).maybeSingle();
  if (lErr) return json({ error: lErr.message }, 500);
  if (!listing) return json({ error: isEvent ? "Event not found" : isSpecial ? "Special not found" : "Listing not found" }, 404);

  const errors: { url: string; reason: string }[] = [];
  const newUrls: string[] = [];

  for (const raw of imageUrls as string[]) {
    const src = raw.trim();
    let parsed: URL;
    try { parsed = new URL(src); } catch { errors.push({ url: src, reason: "skipped: invalid url" }); continue; }
    if (!isAllowedSource(parsed)) {
      errors.push({ url: src, reason: "skipped: host not allowed" });
      continue;
    }
    try {
      const res = await fetch(src);
      if (!res.ok) { errors.push({ url: src, reason: `download failed: ${res.status}` }); await res.body?.cancel(); continue; }
      const headerType = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
      const pathExt = (parsed.pathname.split(".").pop() ?? "").toLowerCase();
      let ext = EXT_BY_TYPE[headerType] ?? (TYPE_BY_EXT[pathExt] ? (pathExt === "jpeg" ? "jpg" : pathExt) : "");
      if (!ext) { errors.push({ url: src, reason: `not an image (${headerType || "unknown type"})` }); await res.body?.cancel(); continue; }
      const contentType = EXT_BY_TYPE[headerType] ? headerType : TYPE_BY_EXT[ext];
      if (contentType === "image/jpg") ext = "jpg";
      const bytes = new Uint8Array(await res.arrayBuffer());
      const path = `${isEvent ? "events" : isSpecial ? "specials" : "gallery"}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: upErr } = await admin.storage.from(BUCKET).upload(path, bytes, { contentType: contentType === "image/jpg" ? "image/jpeg" : contentType });
      if (upErr) { errors.push({ url: src, reason: `upload failed: ${upErr.message}` }); continue; }
      newUrls.push(admin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
    } catch (e) {
      errors.push({ url: src, reason: `error: ${e instanceof Error ? e.message : String(e)}` });
    }
  }

  if (newUrls.length > 0 || mode === "replace") {
    const existing: string[] = Array.isArray(listing.gallery_images) ? listing.gallery_images : [];
    const next = mode === "replace" ? newUrls : [...existing, ...newUrls.filter((u) => !existing.includes(u))];
    const { error: updErr } = await admin.from(table).update({ gallery_images: next }).eq("id", targetId);
    if (updErr) errors.push({ url: "", reason: `${target} update failed: ${updErr.message}` });
  }

  const result = {
    target,
    listing_id: target === "listing" ? targetId : null,
    event_id: isEvent ? targetId : null,
    special_id: isSpecial ? targetId : null,
    mode,
    requested_count: imageUrls.length,
    imported_count: newUrls.length,
    new_urls: newUrls,
    errors,
  };
  const { data: log } = await admin.from("gallery_import_log").insert(result).select("id, created_at").maybeSingle();
  return json({ ...result, log_id: log?.id ?? null, created_at: log?.created_at ?? null });
});
