import { useCallback, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CreditCard } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import PrimaryButton from "@/components/ui/PrimaryButton";
import NotFound from "@/pages/NotFound";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { type } from "@/lib/type";
import { cardStyle, INK, LINE, MUTED, TAN } from "@/components/listing-editor/portalStyles";
import { formatRand, planPrice, type PlanInterval } from "@/lib/billing";
import { callPortal, longDate, PAYMENT_STATUS_LABEL, payWithPaystack, PLAN_STATUS_LABEL, type Payment } from "@/lib/payments";
import { useListingPlan } from "@/hooks/useListingPlan";
import { usePaystackReturn } from "@/hooks/usePaystackReturn";

const heading = { ...type.sectionTitle, textTransform: "none" as const, margin: 0 };
const secondary = { height: 48, borderRadius: 999, border: `1.5px solid ${TAN}`, color: TAN, background: "transparent", fontWeight: 600, fontSize: 15, width: "100%" };

const BusinessPlan = () => {
  const { id } = useParams();
  const qc = useQueryClient();
  const [interval, setInterval] = useState<PlanInterval>("month");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const listing = useQuery({
    queryKey: ["managed-listing", id], enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_managed_listing", { _listing_id: id! });
      if (error) throw error;
      return ((data ?? []) as unknown as { id: string; title: string }[])[0] ?? null;
    },
  });
  const plan = useListingPlan(id);
  const tier = useQuery({
    queryKey: ["plan-tier", id], enabled: !!id,
    queryFn: async () => {
      const { data } = await supabase.from("business_subscriptions").select("listing_id, status").in("status", ["active", "past_due", "locked", "cancelling"]);
      return (data ?? []).some((s) => s.listing_id !== id) ? "extra" as const : "first" as const;
    },
  });
  const payments = useQuery({
    queryKey: ["listing-payments", id], enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("payments").select("*").eq("listing_id", id!).neq("status", "pending").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return (data ?? []) as unknown as Payment[];
    },
  });
  const refresh = useCallback(() => {
    ["listing-plan", "plan-tier", "listing-payments"].forEach((k) => qc.invalidateQueries({ queryKey: [k, id] }));
  }, [qc, id]);
  usePaystackReturn(refresh);

  const go = async (body: Record<string, unknown>) => {
    setBusy(true);
    try { await payWithPaystack(body); } catch (e) { toast.error((e as Error).message); setBusy(false); }
  };
  const cancel = async () => {
    setBusy(true);
    try {
      const r = await callPortal<{ refund_cents: number; access_ends: string | null }>({ action: "cancel_plan", subscription_id: s!.id });
      toast.success(r.refund_cents ? `Cancelled. ${formatRand(r.refund_cents)} is being refunded.` : "Your plan is cancelled.");
      refresh();
    } catch (e) { toast.error((e as Error).message); }
    setBusy(false);
  };

  if (listing.isLoading || plan.isLoading) return <div style={{ minHeight: "100vh", background: "#E6E0CC" }} />;
  if (!listing.data) return <NotFound />;
  const s = plan.data;
  const open = s && ["active", "past_due", "locked", "cancelling"].includes(s.status);
  const t = tier.data ?? "first";
  const yearlyCancelNote = s?.plan_interval === "year"
    ? "Your access runs to the end of this plan month, and the full months you haven't used are refunded."
    : `Your access runs until ${longDate(s?.current_period_end ?? null)}. After that your listing goes back to a basic listing. Nothing is deleted.`;

  return (
    <div style={{ minHeight: "100vh", background: "#E6E0CC", paddingBottom: "var(--nav-clearance)" }}>
      <PageHeader title="Plan & Billing" />
      <div style={{ padding: 20, maxWidth: 560, margin: "0 auto" }} className="flex flex-col gap-6">
        {!open && (
          <section className="flex flex-col gap-3.5">
            <h2 style={heading}>Choose a Plan</h2>
            <div style={cardStyle}>
              <p style={{ margin: 0, fontSize: 14, color: INK }}>{t === "extra" ? "Extra listing price for your business." : "Your plan for this listing."} Billing starts the day you pay. Prices in rand, no VAT.</p>
              <div role="radiogroup" aria-label="Plan" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {(["month", "year"] as PlanInterval[]).map((i) => (
                  <button key={i} type="button" role="radio" aria-checked={interval === i} onClick={() => setInterval(i)}
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px", borderRadius: 12, border: `1.5px solid ${interval === i ? "#423324" : LINE}`, background: interval === i ? "#F5F0E8" : "#FFFFFF", color: INK, fontSize: 15 }}>
                    <span style={{ fontWeight: 700 }}>{i === "month" ? "Monthly" : "Yearly"}</span>
                    <span>{formatRand(planPrice(t, i))} a {i}</span>
                  </button>
                ))}
              </div>
              <PrimaryButton type="button" fullWidth disabled={busy} onClick={() => go({ action: "start_plan", listing_id: id, interval })}>Pay Now</PrimaryButton>
            </div>
          </section>
        )}
        {open && s && (
          <section className="flex flex-col gap-3.5">
            <h2 style={heading}>Your Plan</h2>
            <div style={cardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span style={{ fontSize: 16, fontWeight: 700, color: INK }}>{s.plan_interval === "year" ? "Yearly" : "Monthly"} · {formatRand(s.amount_cents)}</span>
                <span style={{ fontSize: 12, fontWeight: 600, padding: "3px 10px", borderRadius: 999, background: s.status === "active" ? "#EAF3DE" : "#FAEEDA", color: s.status === "active" ? "#27500A" : "#854F0B", whiteSpace: "nowrap" }}>{PLAN_STATUS_LABEL[s.status]}</span>
              </div>
              {s.status === "active" && s.next_charge_on && <p style={{ margin: 0, fontSize: 14, color: INK }}>Renews on {longDate(s.next_charge_on)}.</p>}
              {s.status === "cancelling" && <p style={{ margin: 0, fontSize: 14, color: INK }}>Active until {longDate(s.current_period_end)}, then your listing goes back to a basic listing.</p>}
              {(s.status === "past_due" || s.status === "locked") && (
                <>
                  <p style={{ margin: 0, fontSize: 14, color: "#B42318" }}>{s.status === "locked" ? "Your portal is locked because your plan payment is overdue. Your listing stays live." : "Your last plan payment did not go through. We'll try again each day for 7 days."}</p>
                  <PrimaryButton type="button" fullWidth disabled={busy} onClick={() => go({ action: "pay_owed", subscription_id: s.id })}>Pay {formatRand(s.amount_cents)} Now</PrimaryButton>
                </>
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: MUTED }}>
                <CreditCard size={16} />{s.card_last4 ? `${s.card_brand ?? "Card"} ending ${s.card_last4}` : "No saved card"}
              </div>
              {s.status !== "cancelling" && <button type="button" style={secondary} disabled={busy} onClick={() => go({ action: "card", subscription_id: s.id })}>Update Card</button>}
              {s.status !== "cancelling" && <p style={{ margin: 0, fontSize: 12, color: MUTED }}>Updating your card takes a R1 check that is refunded straight away.</p>}
              {s.status !== "cancelling" && <button type="button" onClick={() => setConfirm(true)} style={{ color: TAN, fontWeight: 600, background: "none", border: 0, fontSize: 14 }}>Cancel Plan</button>}
            </div>
          </section>
        )}
        <section className="flex flex-col gap-3.5">
          <h2 style={heading}>Payments</h2>
          {payments.data?.length === 0 && <p style={{ margin: 0, color: MUTED, fontSize: 14 }}>No payments yet.</p>}
          {!!payments.data?.length && (
            <div style={{ ...cardStyle, gap: 0, padding: 0 }}>
              {payments.data.map((p, i) => (
                <div key={p.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "12px 16px", borderTop: i ? `1px solid ${LINE}` : 0 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: INK, textTransform: "capitalize" }}>{p.description.replace(/^(your|an|a) /, "")}</div>
                    <div style={{ fontSize: 12, color: MUTED }}>{longDate(p.paid_at ?? p.created_at)} · {PAYMENT_STATUS_LABEL[p.status] ?? p.status}{p.refunded_cents ? ` · ${formatRand(p.refunded_cents)} refunded` : ""}</div>
                  </div>
                  <span style={{ fontSize: 14, fontWeight: 700, color: INK, whiteSpace: "nowrap" }}>{formatRand(p.amount_cents)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel your plan?</AlertDialogTitle>
            <AlertDialogDescription>{s?.status === "active" ? yearlyCancelNote : "Your plan ends now. Your listing stays live as a basic listing."}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my Plan</AlertDialogCancel>
            <AlertDialogAction onClick={cancel}>Cancel Plan</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default BusinessPlan;
