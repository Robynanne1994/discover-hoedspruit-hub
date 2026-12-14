import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import EventEditDialog from "@/components/admin/EventEditDialog";
import SpecialEditDialog from "@/components/admin/SpecialEditDialog";
import OccasionEditDialog from "@/components/admin/OccasionEditDialog";
import { POST_KIND_LABEL, type PostKind } from "@/lib/portalPosts";

const TABS = [
  { key: "pending", label: "Waiting for Approval" },
  { key: "changes_requested", label: "Changes Requested" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
] as const;
const TABLE: Record<PostKind, "events_pending" | "specials_pending" | "occasions_pending"> = { event: "events_pending", special: "specials_pending", occasion: "occasions_pending" };
const ITEM_TABLE: Record<PostKind, "events" | "specials" | "occasions"> = { event: "events", special: "specials", occasion: "occasions" };
type Row = { kind: PostKind; id: string; listing_id: string; owner_id: string; payload: Record<string, string>; status: string; billing: string | null; admin_note: string | null; poster_path: string | null; created_item_id: string | null; created_at: string };
type Action = "approve" | "reject" | "changes";
const COLS = "id, listing_id, owner_id, payload, status, billing, admin_note, poster_path, created_item_id, created_at";

const AdminSubmissions = () => {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.key === params.get("tab"))?.key ?? "pending";
  const [open, setOpen] = useState<Row | null>(null);
  const q = useQuery({
    queryKey: ["admin-submissions", tab],
    queryFn: async () => {
      const lists = await Promise.all((Object.keys(TABLE) as PostKind[]).map(async (kind) => {
        const { data, error } = await supabase.from(TABLE[kind]).select(COLS).eq("status", tab).not("billing", "is", null).or("payment_status.is.null,payment_status.neq.awaiting_payment").order("created_at", { ascending: false });
        if (error) throw error;
        return ((data ?? []) as unknown as Omit<Row, "kind">[]).map((r) => ({ ...r, kind }));
      }));
      const rows = lists.flat().sort((a, b) => b.created_at.localeCompare(a.created_at));
      const ids = [...new Set(rows.map((r) => r.listing_id))];
      const { data: ls } = ids.length ? await supabase.from("listings").select("id, title").in("id", ids) : { data: [] };
      return { rows, titles: new Map((ls ?? []).map((l) => [l.id, l.title as string])) };
    },
  });
  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl lg:text-3xl font-[550] text-foreground">Submissions</h1>
      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <Button key={t.key} role="tab" aria-selected={tab === t.key} size="sm" variant={tab === t.key ? "default" : "outline"}
            className={tab === t.key ? "rounded-full" : "rounded-full bg-card text-foreground border-border hover:border-primary hover:bg-card"}
            onClick={() => setParams((p) => { const n = new URLSearchParams(p); n.set("tab", t.key); return n; })}>{t.label}</Button>
        ))}
      </div>
      {q.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p>
        : q.isError ? <p className="text-sm text-muted-foreground">Something went wrong. Please try again.</p>
        : !q.data?.rows.length ? <p className="text-sm text-muted-foreground">Nothing here.</p>
        : (
          <div className="rounded-xl border bg-card overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-muted/50"><tr>
                {["Type", "Listing", "Title", "Dates", "Plan", "Poster"].map((h) => <th key={h} className="p-3 text-left font-bold align-middle">{h}</th>)}
              </tr></thead>
              <tbody>
                {q.data.rows.map((r) => (
                  <tr key={r.id} className="border-t cursor-pointer hover:bg-muted/50" onClick={() => setOpen(r)}>
                    <td className="p-3 align-middle">{POST_KIND_LABEL[r.kind]}</td>
                    <td className="p-3 align-middle">{q.data.titles.get(r.listing_id) ?? "Listing"}</td>
                    <td className="p-3 align-middle font-medium">{r.payload.title}</td>
                    <td className="p-3 align-middle">{[r.payload.start_date, r.payload.end_date].filter(Boolean).join(" to ") || "None"}</td>
                    <td className="p-3 align-middle">{r.billing === "included" ? "Included" : "Extra (R50)"}</td>
                    <td className="p-3 align-middle">{r.poster_path ? "Yes" : "No"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      {open && <Detail row={open} listingTitle={q.data?.titles.get(open.listing_id)} onClose={() => setOpen(null)} />}
    </div>
  );
};

function Detail({ row, listingTitle, onClose }: { row: Row; listingTitle?: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [action, setAction] = useState<Action | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [itemId, setItemId] = useState(row.created_item_id);
  const [poster, setPoster] = useState(row.poster_path);
  const [editorItem, setEditorItem] = useState<any>(null);
  const url = useQuery({
    queryKey: ["admin-submission-poster", poster],
    enabled: !!poster,
    queryFn: async () => (await supabase.storage.from("portal-submissions").createSignedUrl(poster!, 600)).data?.signedUrl ?? null,
  });
  const removePoster = async () => {
    if (!poster) return;
    const { error } = await supabase.storage.from("portal-submissions").remove([poster]);
    if (error) return toast.error("The poster was not deleted.");
    await supabase.from(TABLE[row.kind]).update({ poster_path: null }).eq("id", row.id);
    setPoster(null);
    qc.invalidateQueries({ queryKey: ["admin-submissions"] });
  };
  const act = async (a: Action) => {
    setBusy(true);
    const { data, error } = await supabase.rpc("admin_resolve_portal_post", { _kind: row.kind, _id: row.id, _action: a, _note: note.trim() || (null as unknown as string) });
    setBusy(false);
    if (error) return toast.error(error.message || "That did not save.");
    if (a === "reject") await removePoster();
    if (a === "approve") setItemId(data as string);
    if (a === "reject") await supabase.functions.invoke("paystack-portal", { body: { action: "process_refunds" } });
    toast.success(a === "approve" ? "Approved. A hidden draft was created." : a === "reject" ? "Rejected. Any payment is refunded in full." : "Changes requested.");
    setAction(null);
    qc.invalidateQueries({ queryKey: ["admin-submissions"] });
    if (a !== "approve") onClose();
  };
  const openEditor = async () => {
    const { data, error } = await supabase.from(ITEM_TABLE[row.kind]).select("*").eq("id", itemId!).maybeSingle();
    if (error || !data) return toast.error("The draft could not be found.");
    setEditorItem(data);
  };
  const p = row.payload;
  const lines: [string, string | undefined][] = [
    ["Listing", listingTitle], ["Title", p.title], ["Description", p.description], ["Start Date", p.start_date], ["End Date", p.end_date],
    ["Start Time", p.start_time], ["End Time", p.end_time], ["Price", p.price], ["Booking Link", p.booking_link],
    ["Contact Phone", p.contact_phone], ["Contact Email", p.contact_email], ["Location", p.location],
    ["Plan", row.billing === "included" ? "Included" : "Extra post (R50)"], ["Message", row.admin_note ?? undefined],
  ];
  return (
    <>
      <Dialog open={!editorItem} onOpenChange={(o) => { if (!o && !busy) onClose(); }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{POST_KIND_LABEL[row.kind]}: {p.title}</DialogTitle><DialogDescription>Submitted {new Date(row.created_at).toLocaleDateString("en-GB")}</DialogDescription></DialogHeader>
          <dl className="space-y-2 text-sm">
            {lines.filter(([, v]) => v).map(([k, v]) => (<div key={k}><dt className="font-bold">{k}</dt><dd className="whitespace-pre-wrap break-words">{v}</dd></div>))}
          </dl>
          {poster && url.data && <img src={url.data} alt="Submitted poster" className="rounded-xl border max-h-80 object-contain" />}
          {action ? (
            <div className="space-y-2">
              <Textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder={action === "approve" ? "Note (optional)" : "Message to the business"} aria-label="Message to the business" />
              <DialogFooter>
                <Button variant="outline" disabled={busy} onClick={() => setAction(null)}>Cancel</Button>
                <Button disabled={busy || (action !== "approve" && !note.trim())} onClick={() => act(action)}>
                  {action === "approve" ? "Approve" : action === "reject" ? "Reject" : "Send Request"}
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <DialogFooter className="flex-wrap gap-2">
              {row.status === "pending" && !itemId && <>
                <Button onClick={() => { setNote(""); setAction("approve"); }}>Approve</Button>
                <Button variant="outline" onClick={() => { setNote(""); setAction("changes"); }}>Ask for Changes</Button>
                <Button variant="outline" onClick={() => { setNote(""); setAction("reject"); }}>Reject</Button>
              </>}
              {itemId && <Button onClick={openEditor}>Open in Editor</Button>}
              {itemId && poster && <Button variant="outline" onClick={removePoster}>Delete Poster</Button>}
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
      {editorItem && row.kind === "event" && <EventEditDialog open event={editorItem} onOpenChange={(o) => !o && setEditorItem(null)} />}
      {editorItem && row.kind === "special" && <SpecialEditDialog open special={editorItem} onOpenChange={(o) => !o && setEditorItem(null)} />}
      {editorItem && row.kind === "occasion" && <OccasionEditDialog open occasion={editorItem} onOpenChange={(o) => !o && setEditorItem(null)} />}
    </>
  );
}

export default AdminSubmissions;
