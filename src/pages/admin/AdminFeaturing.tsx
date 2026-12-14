import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PAID_CAPACITY, addDays, featureStatus, johannesburgToday, nextMonday, paymentLine, placementLabel, weekRangeLabel } from "@/lib/featuring";

type Row = {
  id: string; listing_id: string | null; item_type: string; item_id: string | null; placement: string | null; category_id: string | null;
  feature_start: string; feature_end: string; weeks: number | null; price_cents: number; status: string; admin_note: string | null; created_at: string;
};
type Names = { listings: Map<string, string>; items: Map<string, string>; categories: Map<string, string> };

const STATUS_TABS = [
  { key: "pending", label: "Waiting for Approval" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "closed", label: "Withdrawn & Expired" },
] as const;
const TYPE_LABEL: Record<string, string> = { listing: "Listing", event: "Event", special: "Special", occasion: "Occasion" };

async function loadNames(rows: Row[]): Promise<Names> {
  const ids = (t: string) => [...new Set(rows.filter((r) => r.item_type === t && r.item_id).map((r) => r.item_id!))];
  const listingIds = [...new Set([...rows.map((r) => r.listing_id).filter(Boolean) as string[], ...ids("listing")])];
  const catIds = [...new Set(rows.map((r) => r.category_id).filter(Boolean) as string[])];
  const pick = async (table: "listings" | "events" | "specials" | "occasions" | "categories", list: string[]) =>
    list.length ? ((await supabase.from(table).select("id, title").in("id", list)).data ?? []) as { id: string; title: string }[] : [];
  const [l, e, s, o, c] = await Promise.all([pick("listings", listingIds), pick("events", ids("event")), pick("specials", ids("special")), pick("occasions", ids("occasion")), pick("categories", catIds)]);
  return {
    listings: new Map(l.map((x) => [x.id, x.title])),
    items: new Map([...l, ...e, ...s, ...o].map((x) => [x.id, x.title])),
    categories: new Map(c.map((x) => [x.id, x.title])),
  };
}

const AdminFeaturing = () => {
  const [params, setParams] = useSearchParams();
  const view = params.get("view") === "calendar" ? "calendar" : "requests";
  const set = (k: string, v: string) => setParams((p) => { const n = new URLSearchParams(p); n.set(k, v); return n; });
  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl lg:text-3xl font-[550] text-foreground">Featuring</h1>
      <div className="flex flex-wrap gap-2" role="tablist">
        {[{ key: "requests", label: "Requests" }, { key: "calendar", label: "Weekly Bookings" }].map((t) => (
          <Button key={t.key} role="tab" aria-selected={view === t.key} size="sm" variant={view === t.key ? "default" : "outline"}
            className={view === t.key ? "rounded-full" : "rounded-full bg-card text-foreground border-border hover:border-primary hover:bg-card"}
            onClick={() => set("view", t.key)}>{t.label}</Button>
        ))}
      </div>
      {view === "requests" ? <Requests status={params.get("status") ?? "pending"} onStatus={(s) => set("status", s)} /> : <Calendar week={params.get("week")} onWeek={(w) => set("week", w)} />}
    </div>
  );
};

function Requests({ status, onStatus }: { status: string; onStatus: (s: string) => void }) {
  const [open, setOpen] = useState<Row | null>(null);
  const q = useQuery({
    queryKey: ["admin-featuring", status],
    queryFn: async () => {
      let query = supabase.from("feature_requests").select("*").not("placement", "is", null).neq("payment_status", "awaiting_payment");
      query = status === "closed" ? query.in("status", ["withdrawn", "expired"]) : query.eq("status", status);
      const { data, error } = await query.order(status === "pending" ? "feature_start" : "created_at", { ascending: status === "pending" });
      if (error) throw error;
      const today = johannesburgToday();
      // A waiting request whose first Monday has ended counts as expired even before the nightly run.
      const rows = ((data ?? []) as unknown as Row[]).filter((r) => status !== "pending" || r.feature_start >= today);
      return { rows, names: await loadNames(rows) };
    },
  });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist">
        {STATUS_TABS.map((t) => (
          <Button key={t.key} role="tab" aria-selected={status === t.key} size="sm" variant={status === t.key ? "default" : "outline"}
            className={status === t.key ? "rounded-full" : "rounded-full bg-card text-foreground border-border hover:border-primary hover:bg-card"}
            onClick={() => onStatus(t.key)}>{t.label}</Button>
        ))}
      </div>
      {q.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p>
        : q.isError ? <p className="text-sm text-muted-foreground">Something went wrong. Please try again.</p>
        : !q.data?.rows.length ? <p className="text-sm text-muted-foreground">Nothing here.</p>
        : (
          <div className="rounded-xl border bg-card overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-muted/50"><tr>
                {["Business", "Item", "Place", "Weeks", "Price"].map((h) => <th key={h} className="p-3 text-left font-bold align-middle">{h}</th>)}
              </tr></thead>
              <tbody>
                {q.data.rows.map((r) => (
                  <tr key={r.id} className="border-t cursor-pointer hover:bg-muted/50" onClick={() => setOpen(r)}>
                    <td className="p-3 align-middle">{q.data.names.listings.get(r.listing_id ?? "") ?? "Listing"}</td>
                    <td className="p-3 align-middle font-medium">{TYPE_LABEL[r.item_type] ?? r.item_type}: {q.data.names.items.get(r.item_id ?? "") ?? "No longer available"}</td>
                    <td className="p-3 align-middle">{placementLabel(r.placement ?? "", q.data.names.categories.get(r.category_id ?? ""))}</td>
                    <td className="p-3 align-middle">{weekRangeLabel(r.feature_start, r.feature_end)}</td>
                    <td className="p-3 align-middle">R{r.price_cents / 100}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      {open && q.data && <Detail row={open} names={q.data.names} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Detail({ row, names, onClose }: { row: Row; names: Names; onClose: () => void }) {
  const qc = useQueryClient();
  const [action, setAction] = useState<"approve" | "reject" | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const st = featureStatus(row.status);
  const act = async (approve: boolean) => {
    setBusy(true);
    const { error } = await supabase.rpc("admin_resolve_feature_request", { _id: row.id, _approve: approve, _note: note.trim() || (null as unknown as string) });
    setBusy(false);
    if (error) return toast.error(error.message || "That did not save.");
    if (!approve) await supabase.functions.invoke("paystack-portal", { body: { action: "process_refunds" } });
    toast.success(approve ? "Approved. It will show on the booked weeks." : "Rejected. Any payment is refunded in full.");
    qc.invalidateQueries({ queryKey: ["admin-featuring"] });
    qc.invalidateQueries({ queryKey: ["admin-featuring-week"] });
    onClose();
  };
  const lines: [string, string | undefined][] = [
    ["Business", names.listings.get(row.listing_id ?? "")],
    ["Item", `${TYPE_LABEL[row.item_type] ?? row.item_type}: ${names.items.get(row.item_id ?? "") ?? "No longer available"}`],
    ["Place", placementLabel(row.placement ?? "", names.categories.get(row.category_id ?? ""))],
    ["Weeks", `${row.weeks ?? 1} (${weekRangeLabel(row.feature_start, row.feature_end)})`],
    ["Price", paymentLine(row.status, row.price_cents)],
    ["Status", st.label],
    ["Message", row.admin_note ?? undefined],
  ];
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(); }}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Featuring Request</DialogTitle><DialogDescription>Sent {new Date(row.created_at).toLocaleDateString("en-GB")}</DialogDescription></DialogHeader>
        <dl className="space-y-2 text-sm">
          {lines.filter(([, v]) => v).map(([k, v]) => (<div key={k}><dt className="font-bold">{k}</dt><dd className="whitespace-pre-wrap break-words">{v}</dd></div>))}
        </dl>
        {action ? (
          <div className="space-y-2">
            <Textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder={action === "approve" ? "Note (optional)" : "Message to the business"} aria-label="Message to the business" />
            <DialogFooter>
              <Button variant="outline" disabled={busy} onClick={() => setAction(null)}>Cancel</Button>
              <Button disabled={busy || (action === "reject" && !note.trim())} onClick={() => act(action === "approve")}>{action === "approve" ? "Approve" : "Reject"}</Button>
            </DialogFooter>
          </div>
        ) : row.status === "pending" ? (
          <DialogFooter className="flex-wrap gap-2">
            <Button onClick={() => { setNote(""); setAction("approve"); }}>Approve</Button>
            <Button variant="outline" onClick={() => { setNote(""); setAction("reject"); }}>Reject</Button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function Calendar({ week, onWeek }: { week: string | null; onWeek: (w: string) => void }) {
  const thisMonday = addDays(nextMonday(johannesburgToday()), -7);
  const current = week && /^\d{4}-\d{2}-\d{2}$/.test(week) ? week : thisMonday;
  const q = useQuery({
    queryKey: ["admin-featuring-week", current],
    queryFn: async () => {
      const { data, error } = await supabase.from("feature_requests").select("*").not("placement", "is", null)
        .in("status", ["approved", "pending"]).lte("feature_start", current).gte("feature_end", current).order("created_at");
      if (error) throw error;
      const today = johannesburgToday();
      const rows = ((data ?? []) as unknown as Row[]).filter((r) => r.status === "approved" || r.feature_start >= today);
      return { rows, names: await loadNames(rows) };
    },
  });
  const groups = new Map<string, Row[]>();
  q.data?.rows.forEach((r) => { const k = `${r.placement}|${r.category_id ?? ""}`; groups.set(k, [...(groups.get(k) ?? []), r]); });
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" aria-label="Previous week" onClick={() => onWeek(addDays(current, -7))}><ChevronLeft className="h-4 w-4" /></Button>
        <span className="font-semibold">{weekRangeLabel(current)}</span>
        <Button variant="outline" size="icon" aria-label="Next week" onClick={() => onWeek(addDays(current, 7))}><ChevronRight className="h-4 w-4" /></Button>
      </div>
      {q.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p>
        : q.isError ? <p className="text-sm text-muted-foreground">Something went wrong. Please try again.</p>
        : !groups.size ? <p className="text-sm text-muted-foreground">Nothing booked this week.</p>
        : [...groups.entries()].map(([k, rows]) => (
          <div key={k} className="rounded-xl border bg-card">
            <div className="flex justify-between p-3 border-b">
              <span className="font-bold">{placementLabel(rows[0].placement ?? "", q.data!.names.categories.get(rows[0].category_id ?? ""))}</span>
              <span className="text-sm text-muted-foreground">{rows.length} of {PAID_CAPACITY} booked</span>
            </div>
            <ul>
              {rows.map((r) => (
                <li key={r.id} className="flex justify-between gap-3 p-3 border-t first:border-t-0 text-sm">
                  <span>{q.data!.names.items.get(r.item_id ?? "") ?? "No longer available"} <span className="text-muted-foreground">· {q.data!.names.listings.get(r.listing_id ?? "")}</span></span>
                  <span className="text-muted-foreground whitespace-nowrap">{featureStatus(r.status).label}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
    </div>
  );
}

export default AdminFeaturing;
