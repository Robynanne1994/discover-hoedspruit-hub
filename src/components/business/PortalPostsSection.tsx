import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import PrimaryButton from "@/components/ui/PrimaryButton";
import { Button } from "@/components/ui/button";
import { tab as tabStyle, type } from "@/lib/type";
import { supabase } from "@/integrations/supabase/client";
import { cardStyle, fieldLabel, INK, inputStyle, LINE, MUTED, TAN, textareaStyle } from "@/components/listing-editor/portalStyles";
import {
  EMPTY_POST, POST_KIND_LABEL, POST_STATUS_LABEL, billingFor, billingLabel, postFields, postPayload, usageLine, validatePost,
  type PostForm, type PostKind, type Quota,
} from "@/lib/portalPosts";

type Post = { kind: PostKind; id: string; status: string; billing: string | null; payload: Record<string, string>; admin_note: string | null; poster_path: string | null; created_at: string };
const LABELS: Record<keyof PostForm, string> = {
  title: "Title", description: "Description", start_date: "Start Date", end_date: "End Date", start_time: "Start Time", end_time: "End Time",
  price: "Price", booking_link: "Booking Link", contact_phone: "Contact Phone", contact_email: "Contact Email", location: "Location",
};
const MAX_POSTER = 10 * 1024 * 1024;

export default function PortalPostsSection({ listing }: { listing: Record<string, unknown> & { id: string } }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<{ kind: PostKind; post?: Post } | null>(null);
  const [activeKind, setActiveKind] = useState<PostKind>("event");
  const quota = useQuery({
    queryKey: ["portal-quota", listing.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("portal_submission_quota", { _listing_id: listing.id });
      if (error) throw error;
      return (data as unknown as Quota[])[0];
    },
  });
  const posts = useQuery({
    queryKey: ["portal-posts", listing.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_portal_posts", { _listing_id: listing.id });
      if (error) throw error;
      return (data ?? []) as unknown as Post[];
    },
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["portal-quota", listing.id] }); qc.invalidateQueries({ queryKey: ["portal-posts", listing.id] }); };
  const withdraw = async (p: Post) => {
    const { error } = await supabase.rpc("withdraw_portal_post", { _kind: p.kind, _id: p.id });
    if (error) return toast.error("That did not work. Please try again.");
    if (p.poster_path) await supabase.storage.from("portal-submissions").remove([p.poster_path]);
    toast.success("Withdrawn.");
    refresh();
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3.5">
        <h2 style={{ ...type.sectionTitle, textTransform: "none", margin: 0 }}>Add Happening</h2>
      <div style={cardStyle}>
        {quota.data && <p style={{ margin: 0, fontSize: 14, color: MUTED }}>{usageLine(quota.data)}</p>}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {(["event", "special", "occasion"] as PostKind[]).map((k) => (
            <PrimaryButton key={k} type="button" style={{ height: 36, padding: "6px 20px" }} onClick={() => setEditing({ kind: k })}>
              Add {POST_KIND_LABEL[k]}
            </PrimaryButton>
          ))}
        </div>
        {editing && quota.data && (
          <PostForm key={editing.post?.id ?? editing.kind} kind={editing.kind} post={editing.post} listing={listing}
            billing={editing.post?.billing ?? billingFor(editing.kind, quota.data)}
            onDone={() => { setEditing(null); refresh(); }} onCancel={() => setEditing(null)} />
        )}
      </div>
      </section>
      <nav aria-label="Post Types" className="scrollbar-hide flex overflow-x-auto" style={{ borderBottom: `1px solid ${LINE}` }}>
        {(["event", "special", "occasion"] as PostKind[]).map((kind) => {
          const active = activeKind === kind;
          return (
            <Button key={kind} variant="ghost" type="button" aria-pressed={active} onClick={() => setActiveKind(kind)}
              className="h-auto flex-1 rounded-none hover:bg-transparent"
              style={{ ...tabStyle(active), background: "none", padding: "14px 10px", fontSize: 16, fontWeight: active ? 700 : 500,
                color: active ? INK : MUTED, borderBottom: `2px solid ${active ? INK : "transparent"}`, marginBottom: 0 }}>
              {POST_KIND_LABEL[kind]}s
            </Button>
          );
        })}
      </nav>
      <section className="flex flex-col gap-3.5">
        <h2 style={{ ...type.sectionTitle, textTransform: "none", margin: 0 }}>My {POST_KIND_LABEL[activeKind]}s</h2>
        <div className="flex flex-col gap-3">
            {(posts.data ?? []).filter((p) => p.kind === activeKind).map((p) => (
              <div key={p.id} style={cardStyle} className="text-sm">
                <div style={{ fontWeight: 700, color: INK }}>{p.payload.title}</div>
                <div style={{ color: MUTED }}>
                  {[p.payload.start_date, p.payload.end_date].filter(Boolean).join(" to ") || "No dates"} · {POST_STATUS_LABEL[p.status] ?? p.status} · {p.billing === "included" ? "Included" : "Extra"}
                </div>
                {p.status === "changes_requested" && p.admin_note && (
                  <div style={{ background: "#F5F0E8", borderRadius: 12, padding: 12, marginTop: 6, color: INK }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>Changes Requested</div>{p.admin_note}
                  </div>
                )}
                {p.status === "rejected" && p.admin_note && <div style={{ color: "#2B2420", marginTop: 4 }}>{p.admin_note}</div>}
                {p.status === "pending" && <button type="button" onClick={() => withdraw(p)} style={{ color: TAN, fontWeight: 600, background: "none", border: 0, padding: 0, marginTop: 4 }}>Withdraw</button>}
                {p.status === "changes_requested" && <button type="button" onClick={() => setEditing({ kind: p.kind, post: p })} style={{ color: TAN, fontWeight: 600, background: "none", border: 0, padding: 0, marginTop: 6 }}>Edit and Resubmit</button>}
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}

function PostForm({ kind, post, listing, billing, onDone, onCancel }: {
  kind: PostKind; post?: Post; listing: Record<string, unknown>; billing: string | null; onDone: () => void; onCancel: () => void;
}) {
  const s = (k: string) => (typeof listing[k] === "string" ? (listing[k] as string) : "");
  const [form, setForm] = useState<PostForm>(() => post
    ? { ...EMPTY_POST, ...post.payload }
    : { ...EMPTY_POST, location: s("location"), contact_phone: s("phone"), contact_email: s("email") });
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const problems = validatePost(kind, form);
    if (file && !["image/jpeg", "image/png"].includes(file.type)) problems.push("The poster must be a JPG or PNG.");
    if (file && file.size > MAX_POSTER) problems.push("The poster must be under 10 MB.");
    setErrors(problems);
    if (problems.length) return;
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    let poster = post?.poster_path ?? null;
    if (file && u.user) {
      const path = `${u.user.id}/${crypto.randomUUID()}/poster.${file.type === "image/png" ? "png" : "jpg"}`;
      const up = await supabase.storage.from("portal-submissions").upload(path, file, { contentType: file.type });
      if (up.error) { setBusy(false); return setErrors(["The poster did not upload. Please try again."]); }
      poster = path;
    }
    const payload = postPayload(kind, form);
    const res = post
      ? await supabase.rpc("resubmit_portal_post", { _kind: kind, _id: post.id, _payload: payload, _poster_path: poster as string })
      : await supabase.rpc("submit_portal_post", { _listing_id: listing.id as string, _kind: kind, _payload: payload, _poster_path: poster as string });
    setBusy(false);
    if (res.error) return setErrors([res.error.message || "That did not send. Please try again."]);
    if (post && typeof res.data === "string" && res.data) await supabase.storage.from("portal-submissions").remove([res.data]);
    toast.success("Sent for approval.");
    onDone();
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, background: "#F5F0E8", borderRadius: 12, padding: 12 }}>
      <div style={{ fontWeight: 700, color: INK }}>{post ? "Edit" : "Add"} {POST_KIND_LABEL[kind]}</div>
      {postFields(kind).map((k) => (
        <div key={k}>
          <label style={fieldLabel} htmlFor={`pp-${k}`}>{LABELS[k]}</label>
          {k === "description"
            ? <textarea id={`pp-${k}`} style={textareaStyle} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
            : <input id={`pp-${k}`} style={inputStyle} value={form[k]}
                type={k.endsWith("_date") ? "date" : k.endsWith("_time") ? "time" : k === "contact_email" ? "email" : "text"}
                onChange={(e) => setForm({ ...form, [k]: e.target.value })} />}
        </div>
      ))}
      <div>
        <label style={fieldLabel} htmlFor="pp-poster">{post?.poster_path ? "Replace Poster (optional)" : "Poster (optional, JPG or PNG, 10 MB)"}</label>
        <input id="pp-poster" type="file" accept="image/jpeg,image/png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </div>
      <div style={{ fontWeight: 600, color: INK, fontSize: 14 }}>{billingLabel(billing)}</div>
      {errors.map((e) => <div key={e} style={{ color: "#B42318", fontSize: 14 }}>{e}</div>)}
      <PrimaryButton type="button" fullWidth disabled={busy} onClick={submit}>{post ? "Resubmit" : "Send for Approval"}</PrimaryButton>
      <button type="button" onClick={onCancel} style={{ color: TAN, fontWeight: 600, background: "none", border: 0 }}>Cancel</button>
    </div>
  );
}
