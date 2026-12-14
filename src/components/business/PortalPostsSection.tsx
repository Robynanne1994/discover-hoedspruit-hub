import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, CalendarDays, Check, Clock, Pencil, Plus, Tag, Undo2, Wine, X } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import PrimaryButton from "@/components/ui/PrimaryButton";
import { Button } from "@/components/ui/button";
import { tab as tabStyle, type } from "@/lib/type";
import { supabase } from "@/integrations/supabase/client";
import { callPortal, payWithPaystack } from "@/lib/payments";
import { usePaystackReturn } from "@/hooks/usePaystackReturn";
import { cardStyle, fieldLabel, INK, inputStyle, LINE, MUTED, TAN, textareaStyle } from "@/components/listing-editor/portalStyles";
import {
  EMPTY_POST, POST_KIND_LABEL, POST_STATUS_LABEL, STATUS_STYLE, postBillingTag, postBillingMonth, postDateLabel, billingFor, formBillingLine, postFields, postPayload, quotaDetail, quotaHeadline, isQuota, validatePost,
  type PostForm, type PostKind, type Quota,
} from "@/lib/portalPosts";

type Post = { kind: PostKind; id: string; status: string; billing: string | null; billing_month: string | null; payload: Record<string, string>; admin_note: string | null; poster_path: string | null; created_at: string; payment_status: string | null };
const LABELS: Record<keyof PostForm, string> = {
  title: "Title", description: "Description", start_date: "Start Date", end_date: "End Date", start_time: "Start Time", end_time: "End Time",
  price: "Price", booking_link: "Booking Link", contact_phone: "Contact Phone", contact_email: "Contact Email", location: "Location",
};
const KIND_ROW: Record<PostKind, { icon: typeof Tag; hint: string }> = {
  event: { icon: CalendarDays, hint: "Markets, live music, quizzes" },
  special: { icon: Tag, hint: "Deals & discounts" },
  occasion: { icon: Wine, hint: "Set lunches, menus, bookings" },
};
const currentMonth = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit" }).format(new Date()) + "-01";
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
      const row = (data as unknown as Quota[] | null)?.[0];
      return isQuota(row) ? row : null;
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
  const refresh = useCallback(() => { qc.invalidateQueries({ queryKey: ["portal-quota", listing.id] }); qc.invalidateQueries({ queryKey: ["portal-posts", listing.id] }); }, [qc, listing.id]);
  usePaystackReturn(refresh);
  const withdraw = async (p: Post) => {
    const { error } = await supabase.rpc("withdraw_portal_post", { _kind: p.kind, _id: p.id });
    if (error) return toast.error("That did not work. Please try again.");
    if (p.poster_path) await supabase.storage.from("portal-submissions").remove([p.poster_path]);
    if (p.payment_status === "paid") await callPortal({ action: "process_refunds" }).catch(() => undefined);
    toast.success(p.payment_status === "paid" ? "Withdrawn. Your R50 is being refunded." : "Withdrawn.");
    refresh();
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3.5">
        <h2 style={{ ...type.sectionTitle, textTransform: "none", margin: 0 }}>Add Posts</h2>
      <div style={cardStyle}>
        {quota.data && (
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: INK }}>{quotaHeadline(quota.data)}</p>
            <p style={{ margin: 0, fontSize: 14, color: INK }}>{quotaDetail(quota.data)}</p>
            <p style={{ margin: 0, fontSize: 12, color: MUTED }}>Posts count in the month you send them, not the month they happen.</p>
          </div>
        )}
        <div>
          {(["event", "special", "occasion"] as PostKind[]).map((k) => {
            const KindIcon = KIND_ROW[k].icon;
            return (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: 12, borderTop: `1px solid ${LINE}`, padding: "12px 0" }}>
                <span style={{ width: 36, height: 36, borderRadius: 10, background: "#F5F0E8", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <KindIcon size={18} color={TAN} strokeWidth={1.75} />
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: INK }}>{POST_KIND_LABEL[k]}s</div>
                  <div style={{ fontSize: 13, color: MUTED }}>{KIND_ROW[k].hint}</div>
                </div>
                <button type="button" aria-label={`Add ${POST_KIND_LABEL[k]}`} onClick={() => setEditing({ kind: k })}
                  style={{ flexShrink: 0, fontSize: 13, fontWeight: 600, padding: "8px 14px", borderRadius: 999, background: "#423324", color: "#FFFFFF", border: 0, display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Plus size={14} strokeWidth={2} />Add
                </button>
              </div>
            );
          })}
        </div>
        {editing && quota.data && (
          <PostForm key={editing.post?.id ?? editing.kind} kind={editing.kind} post={editing.post} listing={listing}
            billing={editing.post ? editing.post.billing : billingFor(quota.data)}
            billingMonth={editing.post ? editing.post.billing_month : currentMonth()}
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
              <PostCard key={p.id} p={p} listingId={listing.id} onWithdraw={() => withdraw(p)} onEdit={() => setEditing({ kind: p.kind, post: p })} />
            ))}
        </div>
      </section>
    </div>
  );
}

function PostForm({ kind, post, listing, billing, billingMonth, onDone, onCancel }: {
  kind: PostKind; post?: Post; listing: Record<string, unknown>; billing: string | null; billingMonth: string | null; onDone: () => void; onCancel: () => void;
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
    if (!post && billing === "extra" && typeof res.data === "string") {
      try { await payWithPaystack({ action: "pay_post", post_kind: kind, post_id: res.data }); return; }
      catch { toast.error("Saved. Pay the R50 from the post card to send it for approval."); onDone(); return; }
    }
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
      <div style={{ fontWeight: 600, color: INK, fontSize: 14 }}>{formBillingLine(billing, billingMonth)}</div>
      {errors.map((e) => <div key={e} style={{ color: "#B42318", fontSize: 14 }}>{e}</div>)}
      <PrimaryButton type="button" fullWidth disabled={busy} onClick={submit}>{post ? "Resubmit" : billing === "extra" ? "Pay R50 and Send" : "Send for Approval"}</PrimaryButton>
      <button type="button" onClick={onCancel} style={{ color: TAN, fontWeight: 600, background: "none", border: 0 }}>Cancel</button>
    </div>
  );
}

const STATUS_ICON = { check: Check, clock: Clock, pencil: Pencil, x: X, undo: Undo2 };
const HAIR = "1px solid rgba(26,26,26,0.08)";
function PostCard({ p, listingId, onWithdraw, onEdit }: { p: Post; listingId: string; onWithdraw: () => void; onEdit: () => void }) {
  const st = STATUS_STYLE[p.status] ?? STATUS_STYLE.pending;
  const Icon = STATUS_ICON[st.icon];
  const tag = postBillingTag(p.status, p.billing, p.billing_month, p.created_at);
  const [confirm, setConfirm] = useState(false);
  const [paying, setPaying] = useState(false);
  const unpaid = p.status === "pending" && p.payment_status === "awaiting_payment";
  const pay = async () => { setPaying(true); try { await payWithPaystack({ action: "pay_post", post_kind: p.kind, post_id: p.id }); } catch (e) { toast.error((e as Error).message); setPaying(false); } };
  const note = p.admin_note && (p.status === "changes_requested" ? { bg: "#FAECE7", fg: "#712B13" } : p.status === "rejected" ? { bg: "#FCEBEB", fg: "#791F1F" } : null);
  const pill = { fontSize: 13, padding: "6px 14px", borderRadius: 999, fontWeight: 600, whiteSpace: "nowrap" as const };
  return (
    <div style={{ background: "#FFFFFF", borderRadius: 16, border: HAIR, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
        <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: p.status === "withdrawn" ? MUTED : INK }}>{p.payload.title}</div>
          <div style={{ fontSize: 13, color: MUTED, display: "flex", flexWrap: "wrap", gap: "4px 12px", alignItems: "center" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Calendar size={14} strokeWidth={1.75} />{postDateLabel(p.payload.start_date, p.payload.end_date)}</span>
            {p.kind !== "special" && p.payload.start_time && <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Clock size={14} strokeWidth={1.75} />{p.payload.start_time}</span>}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flexShrink: 0 }}>
          <span role="img" aria-label={POST_STATUS_LABEL[p.status] ?? p.status} style={{ width: 30, height: 30, borderRadius: 999, background: st.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon size={17} color={p.status === "approved" ? "#FFFFFF" : st.fg} strokeWidth={2} />
          </span>
          <span style={{ fontSize: 12, color: st.fg, whiteSpace: "nowrap" }}>{st.label}</span>
        </div>
      </div>
      {note && <div style={{ background: note.bg, color: note.fg, borderRadius: 12, padding: "10px 12px", fontSize: 13 }}>{p.admin_note}</div>}
      {p.status === "changes_requested" && <p style={{ margin: 0, fontSize: 12, color: MUTED }}>Resubmitting won't change the price.</p>}
      {unpaid && <p style={{ margin: 0, fontSize: 12, color: "#B42318" }}>Not paid yet. It goes to us for approval once the R50 is paid.</p>}
      <div style={{ borderTop: HAIR, paddingTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 12, padding: "3px 10px", borderRadius: 999, background: tag.bg, color: tag.fg, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}>{tag.text}</span>
        {unpaid && <button type="button" disabled={paying} onClick={pay} style={{ ...pill, background: INK, border: 0, color: "#FFFFFF" }}>Pay R50</button>}
        {p.status === "pending" && <button type="button" onClick={() => setConfirm(true)} style={{ ...pill, background: "#FFFFFF", border: "1px solid rgba(26,26,26,0.18)", color: INK }}>Withdraw</button>}
        {p.status === "approved" && <Link to={`/business/listing/${listingId}/featuring?type=${p.kind}&title=${encodeURIComponent(p.payload.title ?? "")}`} style={{ ...pill, background: INK, border: 0, color: "#FFFFFF", textDecoration: "none" }}>Feature</Link>}
        {p.status === "changes_requested" && <button type="button" onClick={onEdit} style={{ ...pill, background: INK, border: 0, color: "#FFFFFF" }}>Edit and resubmit</button>}
      </div>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Withdraw this post?</AlertDialogTitle>
            <AlertDialogDescription>{p.billing === "included" ? `Your ${postBillingMonth(p.billing_month, p.created_at)} included post will be free to use again.` : p.payment_status === "paid" ? "Your R50 will be refunded in full." : "You won't be charged the R50."}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={onWithdraw}>Withdraw</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
