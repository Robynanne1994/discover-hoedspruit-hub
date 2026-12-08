import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { APPROVAL_FIELD_LABELS } from "@/lib/managedListing";

const TABS = [
  { key: "waiting", label: "Waiting for Approval" },
  { key: "recent", label: "Recent Changes" },
] as const;

type Person = { id: string; display_name: string | null; email: string | null; username: string | null };
type EditRow = { id: string; listing_id: string; owner_id: string; field_set: string; payload: Record<string, unknown>; created_at: string };
type Action = "approve" | "reject" | "changes";

const personLabel = (p?: Person) =>
  p ? [p.display_name, p.username ? `@${p.username}` : null, p.email].filter(Boolean).join(" · ") : "Unknown user";
const show = (v: unknown) => {
  if (Array.isArray(v)) return v.length ? v.join(", ") : "None";
  if (v && typeof v === "object") return JSON.stringify(v);
  return v == null || v === "" ? "None" : String(v);
};

async function loadPeople(ids: string[]) {
  if (!ids.length) return new Map<string, Person>();
  const { data } = await supabase.from("profiles").select("id, display_name, email, username").in("id", ids);
  return new Map((data ?? []).map((p) => [p.id, p as Person]));
}
async function loadListings(ids: string[]) {
  if (!ids.length) return new Map<string, Record<string, unknown>>();
  const { data, error } = await supabase.from("listings").select("id, title, email, email_label, additional_emails, additional_email_labels, location, google_maps_link").in("id", ids);
  if (error) throw error;
  return new Map((data ?? []).map((l) => [l.id, l as Record<string, unknown>]));
}

const AdminListingEdits = () => {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "recent" ? "recent" : "waiting";
  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl lg:text-3xl font-[550] text-foreground">Listing Edits</h1>
      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <Button key={t.key} role="tab" aria-selected={tab === t.key} size="sm"
            variant={tab === t.key ? "default" : "outline"}
            className={tab === t.key ? "rounded-full" : "rounded-full bg-card text-foreground border-border hover:border-primary hover:bg-card"}
            onClick={() => setParams((p) => { const n = new URLSearchParams(p); n.set("tab", t.key); return n; })}>
            {t.label}
          </Button>
        ))}
      </div>
      {tab === "waiting" ? <Waiting /> : <Recent />}
    </div>
  );
};

function Waiting() {
  const q = useQuery({
    queryKey: ["admin-listing-edits", "pending"],
    queryFn: async () => {
      const { data, error } = await supabase.from("listing_edits_pending").select("id, listing_id, owner_id, field_set, payload, created_at").eq("status", "pending").order("created_at");
      if (error) throw error;
      const rows = (data ?? []) as unknown as EditRow[];
      const [people, listings] = await Promise.all([
        loadPeople([...new Set(rows.map((r) => r.owner_id))]),
        loadListings([...new Set(rows.map((r) => r.listing_id))]),
      ]);
      return { rows, people, listings };
    },
  });
  if (q.isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (q.isError) return <p className="text-sm text-muted-foreground">Something went wrong. Please try again.</p>;
  if (!q.data?.rows.length) return <p className="text-sm text-muted-foreground">Nothing is waiting for approval.</p>;
  return (
    <div className="space-y-3">
      {q.data.rows.map((r) => (
        <EditCard key={r.id} edit={r} person={q.data.people.get(r.owner_id)} listing={q.data.listings.get(r.listing_id)} />
      ))}
    </div>
  );
}

function EditCard({ edit, person, listing }: { edit: EditRow; person?: Person; listing?: Record<string, unknown> }) {
  const qc = useQueryClient();
  const [action, setAction] = useState<Action | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const act = async (kind: Action) => {
    setBusy(true);
    const adminNote = note.trim() || null;
    const { error } = kind === "approve"
      ? await supabase.rpc("approve_listing_edit", { _edit_id: edit.id, _admin_note: adminNote })
      : await supabase.from("listing_edits_pending")
          .update(kind === "reject"
            ? { status: "rejected", admin_note: adminNote, resolved_at: new Date().toISOString() }
            : { status: "changes_requested", admin_note: adminNote })
          .eq("id", edit.id);
    setBusy(false);
    if (error) return toast.error(error.message || "That did not save.");
    toast.success(kind === "approve" ? "Edit approved." : kind === "reject" ? "Edit rejected." : "Changes requested.");
    setAction(null);
    setNote("");
    qc.invalidateQueries({ queryKey: ["admin-listing-edits"] });
  };

  const title = action === "approve" ? "Approve this change?" : action === "reject" ? "Why is this change rejected?" : "What needs to change?";
  const button = action === "approve" ? "Approve Change" : action === "reject" ? "Reject Change" : "Send Request";

  return (
    <div className="rounded-xl border bg-card p-4 space-y-3">
      <div className="flex flex-wrap justify-between gap-2">
        <div>
          <div className="font-semibold text-foreground">{String(listing?.title ?? "Listing")}</div>
          <div className="text-sm text-muted-foreground">{personLabel(person)}</div>
        </div>
        <div className="text-xs text-muted-foreground">{new Date(edit.created_at).toLocaleDateString("en-GB")}</div>
      </div>
      {edit.field_set === "request" ? (
        <div className="text-sm"><span className="font-medium">Request: </span><span className="whitespace-pre-wrap">{String(edit.payload.message ?? "")}</span></div>
      ) : (
        <table className="w-full text-sm">
          <thead><tr className="text-left text-muted-foreground"><th className="py-1 pr-3 font-medium">Field</th><th className="py-1 pr-3 font-medium">Current</th><th className="py-1 font-medium">Requested</th></tr></thead>
          <tbody>
            {Object.entries(edit.payload).map(([k, v]) => (
              <tr key={k} className="border-t align-top">
                <td className="py-1 pr-3 font-medium">{APPROVAL_FIELD_LABELS[k] ?? k}</td>
                <td className="py-1 pr-3 text-muted-foreground break-all">{show(listing?.[k])}</td>
                <td className="py-1 text-foreground break-all">{show(v)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => { setNote(""); setAction("approve"); }}>{edit.field_set === "request" ? "Mark Done" : "Approve"}</Button>
        <Button size="sm" variant="outline" onClick={() => { setNote(""); setAction("changes"); }}>Ask for Changes</Button>
        <Button size="sm" variant="outline" onClick={() => { setNote(""); setAction("reject"); }}>Reject</Button>
      </div>
      {action && (
        <Dialog open onOpenChange={(open) => { if (!open && !busy) setAction(null); }}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>
                {action === "approve"
                  ? edit.field_set === "request" ? "Make this change by hand in Listings, then mark it done." : "This updates the live listing straight away."
                  : "The business will see this message."}
              </DialogDescription>
            </DialogHeader>
            <Textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)}
              placeholder={action === "approve" ? "Note (optional)" : "Message to the business"}
              aria-label={action === "approve" ? "Approval note (optional)" : "Message to the business"} />
            <DialogFooter>
              <Button variant="outline" disabled={busy} onClick={() => setAction(null)}>Cancel</Button>
              <Button disabled={busy || (action !== "approve" && !note.trim())} onClick={() => act(action)}>{button}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function Recent() {
  const q = useQuery({
    queryKey: ["admin-listing-edits", "log"],
    queryFn: async () => {
      const { data, error } = await supabase.from("listing_edit_log").select("id, listing_id, user_id, field, old_value, new_value, source, created_at").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      const rows = data ?? [];
      const [people, listings] = await Promise.all([
        loadPeople([...new Set(rows.map((r) => r.user_id))]),
        loadListings([...new Set(rows.map((r) => r.listing_id))]),
      ]);
      return { rows, people, listings };
    },
  });
  if (q.isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (q.isError) return <p className="text-sm text-muted-foreground">Something went wrong. Please try again.</p>;
  if (!q.data?.rows.length) return <p className="text-sm text-muted-foreground">No changes yet.</p>;
  return (
    <div className="rounded-xl border bg-card overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="text-left text-muted-foreground">
          {["When", "Listing", "Person", "Field", "Old Value", "New Value"].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}
        </tr></thead>
        <tbody>
          {q.data.rows.map((r) => (
            <tr key={r.id} className="border-t align-top">
              <td className="p-3 whitespace-nowrap">{new Date(r.created_at).toLocaleString("en-GB")}{r.source === "approved" ? " (approved)" : ""}</td>
              <td className="p-3">{String(q.data.listings.get(r.listing_id)?.title ?? "Listing")}</td>
              <td className="p-3">{personLabel(q.data.people.get(r.user_id))}</td>
              <td className="p-3">{r.field}</td>
              <td className="p-3 text-muted-foreground break-all max-w-xs">{show(r.old_value)}</td>
              <td className="p-3 break-all max-w-xs">{show(r.new_value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AdminListingEdits;
