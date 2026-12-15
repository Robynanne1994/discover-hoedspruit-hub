import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { adminEndRefund, formatRand } from "@/lib/billing";
import { longDate, PAYMENT_STATUS_LABEL, PLAN_STATUS_LABEL, type Payment, type Subscription } from "@/lib/payments";

const FILTERS = [
  { key: "all", label: "All" }, { key: "paid", label: "Paid" }, { key: "failed", label: "Failed" },
  { key: "refunded", label: "Refunded" }, { key: "partly_refunded", label: "Partly Refunded" }, { key: "pending", label: "Not Completed" },
] as const;
const KIND: Record<string, string> = { plan: "Plan", owed: "Plan (overdue)", renewal: "Plan renewal", post: "Extra post", feature: "Featuring", card: "Card check" };
const SUB_STATUSES = ["active", "past_due", "locked", "cancelling", "cancelled", "ended"] as const;

const AdminPayments = () => {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [open, setOpen] = useState<Payment | null>(null);
  const [ending, setEnding] = useState<Subscription | null>(null);
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["admin-payments", filter],
    queryFn: async () => {
      let query = supabase.from("payments").select("*").order("created_at", { ascending: false }).limit(500);
      if (filter !== "all") query = query.eq("status", filter);
      const { data, error } = await query;
      if (error) throw error;
      const rows = (data ?? []) as unknown as Payment[];
      const ids = [...new Set(rows.map((r) => r.listing_id).filter(Boolean))] as string[];
      const { data: ls } = ids.length ? await supabase.from("listings").select("id, title").in("id", ids) : { data: [] };
      return { rows, titles: new Map((ls ?? []).map((l) => [l.id, l.title as string])) };
    },
  });
  const subs = useQuery({
    queryKey: ["admin-subscriptions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("business_subscriptions").select("*").order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      const rows = (data ?? []) as unknown as Subscription[];
      const ids = [...new Set(rows.map((r) => r.listing_id))];
      const { data: ls } = ids.length ? await supabase.from("listings").select("id, title").in("id", ids) : { data: [] };
      return { rows, titles: new Map((ls ?? []).map((l) => [l.id, l.title as string])) };
    },
  });
  const setStatus = async (id: string, status: string) => {
    const { error } = await supabase.rpc("admin_set_subscription_status", { _id: id, _status: status });
    if (error) return toast.error(error.message);
    toast.success("Plan status updated.");
    qc.invalidateQueries({ queryKey: ["admin-subscriptions"] });
  };

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl lg:text-3xl font-[550] text-foreground">Payments</h1>
      <p className="text-sm text-muted-foreground">Test mode. Prices in rand, no VAT.</p>
      <div className="flex flex-wrap gap-2" role="tablist">
        {FILTERS.map((f) => (
          <Button key={f.key} role="tab" aria-selected={filter === f.key} size="sm" variant={filter === f.key ? "default" : "outline"}
            className={filter === f.key ? "rounded-full" : "rounded-full bg-card text-foreground border-border hover:border-primary hover:bg-card"}
            onClick={() => setFilter(f.key)}>{f.label}</Button>
        ))}
      </div>
      {q.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p>
        : q.isError ? <p className="text-sm text-muted-foreground">Something went wrong. Please try again.</p>
        : !q.data?.rows.length ? <p className="text-sm text-muted-foreground">No payments yet.</p>
        : (
          <div className="rounded-xl border bg-card overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-muted/50"><tr>
                {["Date", "Listing", "What For", "Amount", "Refunded", "Status"].map((h) => <th key={h} className="p-3 text-left font-bold align-middle">{h}</th>)}
              </tr></thead>
              <tbody>
                {q.data.rows.map((r) => (
                  <tr key={r.id} className="border-t cursor-pointer hover:bg-muted/50" onClick={() => setOpen(r)}>
                    <td className="p-3 align-middle">{longDate(r.paid_at ?? r.created_at)}</td>
                    <td className="p-3 align-middle">{(r.listing_id && q.data.titles.get(r.listing_id)) ?? "Listing"}</td>
                    <td className="p-3 align-middle">{KIND[r.kind] ?? r.kind}</td>
                    <td className="p-3 align-middle font-medium">{formatRand(r.amount_cents)}</td>
                    <td className="p-3 align-middle">{r.refunded_cents ? formatRand(r.refunded_cents) : r.refund_pending_cents ? "Waiting" : "None"}</td>
                    <td className="p-3 align-middle">{PAYMENT_STATUS_LABEL[r.status] ?? r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      <h2 className="font-heading text-xl font-[550] text-foreground">Plans</h2>
      {!subs.data?.rows.length ? <p className="text-sm text-muted-foreground">No plans yet.</p> : (
        <div className="rounded-xl border bg-card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-muted/50"><tr>
              {["Listing", "Plan", "Amount", "Next Renewal", "Paid Until", "Status", ""].map((h) => <th key={h} className="p-3 text-left font-bold align-middle">{h}</th>)}
            </tr></thead>
            <tbody>
              {subs.data.rows.map((s) => (
                <tr key={s.id} className="border-t">
                  <td className="p-3 align-middle">{subs.data.titles.get(s.listing_id) ?? "Listing"}</td>
                  <td className="p-3 align-middle">{s.plan_interval === "year" ? "Yearly" : "Monthly"}{s.tier === "extra" ? " (extra listing)" : ""}</td>
                  <td className="p-3 align-middle">{formatRand(s.amount_cents)}</td>
                  <td className="p-3 align-middle">{longDate(s.next_charge_on) || "None"}</td>
                  <td className="p-3 align-middle">{longDate(s.current_period_end) || "None"}</td>
                  <td className="p-3 align-middle">
                    {s.status === "awaiting_payment" ? PLAN_STATUS_LABEL[s.status] : (
                      <select aria-label="Plan status" className="h-9 rounded-lg border bg-card px-2" value={s.status} onChange={(e) => setStatus(s.id, e.target.value)}>
                        {SUB_STATUSES.map((st) => <option key={st} value={st}>{PLAN_STATUS_LABEL[st]}</option>)}
                      </select>
                    )}
                  </td>
                  <td className="p-3 align-middle">
                    {["active", "past_due", "locked", "cancelling"].includes(s.status) && <Button size="sm" variant="outline" className="rounded-full" onClick={() => setEnding(s)}>End Plan</Button>}
                    {s.end_reason && <span className="text-muted-foreground">{s.end_reason === "false_claim" ? "Ended: false claim" : "Ended: guidelines"}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {ending && <EndPlan s={ending} title={subs.data?.titles.get(ending.listing_id)} onClose={() => setEnding(null)} />}
      {open && <Detail p={open} title={open.listing_id ? q.data?.titles.get(open.listing_id) : undefined} onClose={() => setOpen(null)} />}
    </div>
  );
};

function EndPlan({ s, title, onClose }: { s: Subscription; title?: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [reason, setReason] = useState<"false_claim" | "guidelines" | "">("");
  const [busy, setBusy] = useState(false);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg" }).format(new Date());
  const est = s.current_period_start && s.status !== "cancelling"
    ? adminEndRefund(s.plan_interval, s.amount_cents, s.current_period_start, s.anchor_day ?? Number(s.current_period_start.slice(8, 10)), today)
    : { refundMonths: 0, refundCents: 0 };
  const end = async () => {
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("paystack-billing", { body: { action: "end_plan", subscription_id: s.id, reason } });
    setBusy(false);
    if (error) {
      let msg = "The plan could not be ended.";
      if (error instanceof FunctionsHttpError) { try { msg = (await error.context.json()).error ?? msg; } catch { /* default */ } }
      return toast.error(msg);
    }
    toast.success(data?.refund_cents ? `Plan ended. ${formatRand(data.refund_cents)} is being refunded.` : "Plan ended. No refund was due.");
    qc.invalidateQueries({ queryKey: ["admin-subscriptions"] });
    qc.invalidateQueries({ queryKey: ["admin-payments"] });
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>End Plan</DialogTitle>
          <DialogDescription>{title ?? "Listing"} · {s.plan_interval === "year" ? "Yearly" : "Monthly"} · {formatRand(s.amount_cents)}</DialogDescription>
        </DialogHeader>
        <div role="radiogroup" aria-label="Reason" className="space-y-2">
          {([["false_claim", "False claim"], ["guidelines", "Broken Community Guidelines"]] as const).map(([k, l]) => (
            <label key={k} className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="radio" name="end-reason" checked={reason === k} onChange={() => setReason(k)} className="accent-[#423324]" />{l}
            </label>
          ))}
        </div>
        <p className="text-sm">{s.plan_interval === "year"
          ? est.refundCents ? `Refund: ${formatRand(est.refundCents)} (${est.refundMonths} unused full month${est.refundMonths === 1 ? "" : "s"}, minus one month).` : "No refund is due."
          : "Monthly plan: no refund."} The listing stays live as a basic listing and the business is emailed.</p>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Keep Plan</Button>
          <Button disabled={!reason || busy} onClick={end}>End Plan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Detail({ p, title, onClose }: { p: Payment; title?: string; onClose: () => void }) {
  const qc = useQueryClient();
  const left = p.amount_cents - p.refunded_cents - p.refund_pending_cents;
  const [rand, setRand] = useState((left / 100).toString());
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const cents = Math.round(Number(rand) * 100);
  const valid = Number.isFinite(cents) && cents > 0 && cents <= left;
  const refund = async () => {
    setBusy(true);
    const { error } = await supabase.functions.invoke("paystack-billing", { body: { action: "refund", payment_id: p.id, cents } });
    setBusy(false);
    if (error) {
      let msg = "The refund did not go through.";
      if (error instanceof FunctionsHttpError) { try { msg = (await error.context.json()).error ?? msg; } catch { /* default */ } }
      return toast.error(msg);
    }
    toast.success(`${formatRand(cents)} refunded.`);
    qc.invalidateQueries({ queryKey: ["admin-payments"] });
    onClose();
  };
  const rows: [string, string][] = [
    ["Listing", title ?? "Listing"], ["What For", p.description], ["Amount", formatRand(p.amount_cents)],
    ["Status", PAYMENT_STATUS_LABEL[p.status] ?? p.status], ["Refunded", formatRand(p.refunded_cents)],
    ["Paid", p.paid_at ? new Date(p.paid_at).toLocaleString("en-GB", { timeZone: "Africa/Johannesburg" }) : "Not paid"],
    ["Paystack Reference", p.reference], ...(p.failure_reason ? [["Reason", p.failure_reason] as [string, string]] : []),
    ...(p.period_start ? [["Period", `${longDate(p.period_start)} to ${longDate(p.period_end)}`] as [string, string]] : []),
  ];
  const canRefund = ["paid", "partly_refunded"].includes(p.status) && left > 0;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Payment</DialogTitle><DialogDescription>{formatRand(p.amount_cents)} · {longDate(p.created_at)}</DialogDescription></DialogHeader>
        <dl className="grid grid-cols-[140px_1fr] gap-x-4 gap-y-2 text-sm">
          {rows.map(([k, v]) => <div key={k} className="contents"><dt className="font-bold">{k}</dt><dd className="break-all">{v}</dd></div>)}
        </dl>
        {canRefund && (
          <div className="space-y-2">
            <label htmlFor="refund-amount" className="text-sm font-bold">Refund Amount (R)</label>
            <Input id="refund-amount" inputMode="decimal" value={rand} onChange={(e) => setRand(e.target.value)} className="h-12 rounded-xl" />
            {!valid && <p className="text-sm text-[#B42318]">Enter up to {formatRand(left)}.</p>}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
          {canRefund && !confirm && <Button disabled={!valid} onClick={() => setConfirm(true)}>Refund</Button>}
          {canRefund && confirm && <Button disabled={busy || !valid} onClick={refund}>Confirm Refund of {formatRand(cents)}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AdminPayments;
