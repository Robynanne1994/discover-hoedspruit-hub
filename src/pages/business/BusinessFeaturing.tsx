import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import PrimaryButton from "@/components/ui/PrimaryButton";
import NotFound from "@/pages/NotFound";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { callPortal, payWithPaystack } from "@/lib/payments";
import { usePaystackReturn } from "@/hooks/usePaystackReturn";
import { featureCancelRefund, formatRand } from "@/lib/billing";
import { type } from "@/lib/type";
import { cardStyle, fieldLabel, INK, inputStyle, LINE, MUTED, TAN } from "@/components/listing-editor/portalStyles";
import {
  MAX_WEEKS, PLACEMENTS_FOR, addDays, PLACEMENT_LABEL, featurePrice, featureStatus, johannesburgToday, nextFreeStart, nextMonday,
  paymentLine, placementLabel, runBookable, weekRangeLabel, type FeatureItemType, type FeaturePlacement, type FeatureWeek,
} from "@/lib/featuring";

type Item = { key: string; type: FeatureItemType; id: string; title: string };
type Request = {
  id: string; item_type: string; item_title: string | null; placement: string; category_name: string | null;
  feature_start: string; feature_end: string; weeks: number; price_cents: number; status: string; admin_note: string | null; payment_status: string | null;
};
const TYPE_WORD: Record<FeatureItemType, string> = { listing: "Your Listing", event: "Event", special: "Special", occasion: "Occasion" };
const heading = { ...type.sectionTitle, textTransform: "none" as const, margin: 0 };

const BusinessFeaturing = () => {
  const { id } = useParams();
  const [params] = useSearchParams();
  const qc = useQueryClient();

  const listing = useQuery({
    queryKey: ["managed-listing", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_managed_listing", { _listing_id: id! });
      if (error) throw error;
      return ((data ?? []) as unknown as { id: string; title: string; category_id: string | null }[])[0] ?? null;
    },
  });

  const items = useQuery({
    queryKey: ["feature-items", id],
    enabled: !!listing.data,
    queryFn: async () => {
      const l = listing.data!;
      const [ev, sp, oc] = await Promise.all([
        supabase.from("events").select("id, title").eq("is_active", true)
          .or(`business_id.eq.${id},hosted_by_listing_id.eq.${id},hosted_by_listing_id_2.eq.${id},hosted_by_listing_id_3.eq.${id}`),
        supabase.from("specials").select("id, title, is_done").eq("is_active", true).eq("business_id", id!),
        supabase.from("occasions").select("id, title").eq("is_active", true).eq("linked_listing_id", id!),
      ]);
      const out: Item[] = [{ key: `listing:${l.id}`, type: "listing", id: l.id, title: l.title }];
      (ev.data ?? []).forEach((r) => out.push({ key: `event:${r.id}`, type: "event", id: r.id, title: r.title }));
      (sp.data ?? []).filter((r) => !r.is_done).forEach((r) => out.push({ key: `special:${r.id}`, type: "special", id: r.id, title: r.title }));
      (oc.data ?? []).forEach((r) => out.push({ key: `occasion:${r.id}`, type: "occasion", id: r.id, title: r.title }));
      return out;
    },
  });

  const categories = useQuery({
    queryKey: ["feature-categories", id],
    enabled: !!listing.data,
    queryFn: async () => {
      const { data: links } = await supabase.from("listing_categories").select("category_id").eq("listing_id", id!);
      const ids = [...new Set([...(links ?? []).map((r) => r.category_id), listing.data!.category_id].filter(Boolean) as string[])];
      if (!ids.length) return [];
      const { data } = await supabase.from("categories").select("id, title").in("id", ids).order("title");
      return (data ?? []) as { id: string; title: string }[];
    },
  });

  const requests = useQuery({
    queryKey: ["my-feature-requests", id],
    enabled: !!listing.data,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_feature_requests", { _listing: id! });
      if (error) throw error;
      return (data ?? []) as unknown as Request[];
    },
  });

  const [itemKey, setItemKey] = useState<string>("");
  const [placement, setPlacement] = useState<FeaturePlacement | "">("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [weeks, setWeeks] = useState(1);
  const [start, setStart] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Preselect from a post card: ?type=event&title=...
  useEffect(() => {
    if (!items.data || itemKey) return;
    const t = params.get("type"), title = params.get("title")?.trim().toLowerCase();
    const hit = t && title ? items.data.find((i) => i.type === t && i.title.trim().toLowerCase() === title) : null;
    setItemKey((hit ?? items.data[0]).key);
  }, [items.data, params, itemKey]);

  const item = items.data?.find((i) => i.key === itemKey);
  const placements = item ? PLACEMENTS_FOR[item.type] : [];
  useEffect(() => { if (item && !placements.includes(placement as FeaturePlacement)) setPlacement(placements[0]); }, [item, placements, placement]);
  useEffect(() => { if (placement === "category" && !categoryId && categories.data?.[0]) setCategoryId(categories.data[0].id); }, [placement, categoryId, categories.data]);

  const ready = !!item && !!placement && (placement !== "category" || !!categoryId);
  const availability = useQuery({
    queryKey: ["feature-availability", id, itemKey, placement, placement === "category" ? categoryId : null],
    enabled: ready,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("feature_availability", {
        _listing: id!, _type: item!.type, _item: item!.id, _placement: placement as string,
        _category: (placement === "category" ? categoryId : null) as string, _weeks_ahead: 16,
      });
      if (error) throw error;
      return (data ?? []) as unknown as FeatureWeek[];
    },
  });

  const weeksList = availability.data ?? [];
  const firstMonday = nextMonday(johannesburgToday());
  useEffect(() => {
    if (!weeksList.length) return;
    if (!start || !weeksList.some((w) => w.week_start === start)) setStart(nextFreeStart(weeksList, firstMonday, 1) ?? weeksList[0].week_start);
  }, [weeksList, start, firstMonday]);

  const chosen = useMemo(() => new Set(start ? Array.from({ length: weeks }, (_, i) => addDays(start, i * 7)) : []), [start, weeks]);
  const runOk = !!start && runBookable(weeksList, start, weeks);
  const suggestion = !runOk && weeksList.length ? nextFreeStart(weeksList, start || firstMonday, weeks) : null;

  const refresh = useCallback(() => {
    qc.invalidateQueries({ queryKey: ["my-feature-requests", id] });
    qc.invalidateQueries({ queryKey: ["feature-availability", id] });
  }, [qc, id]);
  usePaystackReturn(refresh);

  const submit = async () => {
    if (!item || !placement || !runOk) return;
    setBusy(true); setError(null);
    const { data: newId, error } = await supabase.rpc("submit_feature_request", {
      _listing: id!, _type: item.type, _item: item.id, _placement: placement,
      _category: (placement === "category" ? categoryId : null) as string, _start: start, _weeks: weeks,
    });
    setBusy(false);
    if (error) { setError(error.message || "That did not send. Please try again."); refresh(); return; }
    try { await payWithPaystack({ action: "pay_feature", feature_id: newId as unknown as string }); }
    catch { toast.error("Booked. Pay from the booking card below to send it for approval."); refresh(); }
  };

  if (listing.isLoading) return <div style={{ minHeight: "100vh", background: "#E6E0CC" }} />;
  if (listing.isError) return <div style={{ minHeight: "100vh", background: "#E6E0CC", padding: 20, color: MUTED }}>Something went wrong. Please try again.</div>;
  if (!listing.data) return <NotFound />;

  const pill = (active: boolean) => ({
    fontSize: 13, fontWeight: 600, padding: "8px 14px", borderRadius: 999, whiteSpace: "nowrap" as const,
    background: active ? "#423324" : "#F5F0E8", color: active ? "#FFFFFF" : INK, border: 0,
  });

  return (
    <div style={{ minHeight: "100vh", background: "#E6E0CC", paddingBottom: "var(--nav-clearance)" }}>
      <PageHeader title="Featuring" />
      <div style={{ padding: 20, maxWidth: 560, margin: "0 auto" }} className="flex flex-col gap-6">
        <section className="flex flex-col gap-3.5">
          <h2 style={heading}>Get Featured</h2>
          <div style={cardStyle}>
            <p style={{ margin: 0, fontSize: 14, color: INK }}>Show at the top of a page for whole weeks, Monday to Sunday. R250 a week. Every booking is checked by us first.</p>
            <div>
              <label style={fieldLabel} htmlFor="ft-item">What to Feature</label>
              <select id="ft-item" style={inputStyle} value={itemKey} onChange={(e) => { setItemKey(e.target.value); setStart(""); }}>
                {(items.data ?? []).map((i) => <option key={i.key} value={i.key}>{TYPE_WORD[i.type]}: {i.title}</option>)}
              </select>
            </div>
            {placements.length > 1 && (
              <div>
                <span style={fieldLabel}>Where</span>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} role="radiogroup" aria-label="Where">
                  {placements.map((p) => (
                    <button key={p} type="button" role="radio" aria-checked={placement === p} style={pill(placement === p)} onClick={() => { setPlacement(p); setStart(""); }}>{PLACEMENT_LABEL[p]}</button>
                  ))}
                </div>
              </div>
            )}
            {placements.length === 1 && <p style={{ margin: 0, fontSize: 14, color: MUTED }}>Shows on the {PLACEMENT_LABEL[placements[0]]}.</p>}
            {placement === "category" && (
              <div>
                <label style={fieldLabel} htmlFor="ft-cat">Category</label>
                <select id="ft-cat" style={inputStyle} value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setStart(""); }}>
                  {(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </div>
            )}
            <div>
              <label style={fieldLabel} htmlFor="ft-weeks">Number of Weeks</label>
              <select id="ft-weeks" style={inputStyle} value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>
                {Array.from({ length: MAX_WEEKS }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} {n === 1 ? "week" : "weeks"} · {featurePrice(n)}</option>)}
              </select>
            </div>
            <div>
              <span style={fieldLabel}>Starting Week</span>
              {availability.isLoading && <p style={{ margin: 0, fontSize: 13, color: MUTED }}>Checking free weeks…</p>}
              {availability.isError && <p style={{ margin: 0, fontSize: 13, color: "#B42318" }}>{/live/i.test((availability.error as Error)?.message ?? "") ? "This needs to be live in the app before it can be featured." : "Free weeks could not be loaded."}</p>}
              {weeksList.length > 0 && <div style={{ display: "flex", flexDirection: "column", border: `1px solid ${LINE}`, borderRadius: 12, overflow: "hidden" }} role="listbox" aria-label="Starting Week">
                {weeksList.map((w, i) => {
                  const inRun = chosen.has(w.week_start);
                  const note = w.after_end ? "After it ends" : w.free === 0 ? "Full" : `${w.free} of 10 free`;
                  const disabled = w.after_end || w.free === 0;
                  return (
                    <button key={w.week_start} type="button" role="option" aria-selected={w.week_start === start} disabled={disabled}
                      onClick={() => setStart(w.week_start)}
                      style={{
                        display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "11px 14px", border: 0,
                        borderTop: i ? `1px solid ${LINE}` : 0, textAlign: "left", fontSize: 14,
                        background: inRun ? "#F5F0E8" : "#FFFFFF", color: disabled ? MUTED : INK, fontWeight: w.week_start === start ? 700 : 400,
                        opacity: disabled ? 0.6 : 1,
                      }}>
                      <span>{weekRangeLabel(w.week_start)}</span>
                      <span style={{ fontSize: 12, color: inRun && disabled ? "#B42318" : MUTED, whiteSpace: "nowrap" }}>{note}</span>
                    </button>
                  );
                })}
              </div>}
            </div>
            {start && !runOk && weeksList.length > 0 && (
              <div style={{ fontSize: 14, color: "#B42318" }}>
                {weeks > 1 ? "One of those weeks is full or after it ends." : "That week is full or after it ends."}{" "}
                {suggestion
                  ? <button type="button" onClick={() => setStart(suggestion)} style={{ color: TAN, fontWeight: 600, background: "none", border: 0, padding: 0 }}>Next free: {weekRangeLabel(suggestion)}</button>
                  : "Try fewer weeks."}
              </div>
            )}
            {runOk && (
              <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: INK }}>
                {weeks === 1 ? weekRangeLabel(start) : `${weeks} weeks from ${weekRangeLabel(start)}`} · {featurePrice(weeks)}
              </p>
            )}
            <p style={{ margin: 0, fontSize: 12, color: MUTED }}>You pay when you book. If we can't approve it, you get a full refund. Unpaid bookings hold their weeks for one hour.</p>
            {error && <div style={{ color: "#B42318", fontSize: 14 }}>{error}</div>}
            <PrimaryButton type="button" fullWidth disabled={busy || !runOk || !ready} onClick={submit}>Pay {featurePrice(weeks)} and Send</PrimaryButton>
          </div>
        </section>

        <section className="flex flex-col gap-3.5">
          <h2 style={heading}>My Featuring</h2>
          {requests.isError && <p style={{ margin: 0, color: MUTED, fontSize: 14 }}>Something went wrong. Please try again.</p>}
          {requests.data?.length === 0 && <p style={{ margin: 0, color: MUTED, fontSize: 14 }}>Nothing booked yet.</p>}
          {requests.data?.map((r) => <RequestCard key={r.id} r={r} onDone={refresh} />)}
        </section>
      </div>
    </div>
  );
};

function RequestCard({ r, onDone }: { r: Request; onDone: () => void }) {
  const st = featureStatus(r.status);
  const [confirm, setConfirm] = useState(false);
  const today = johannesburgToday();
  const started = r.status === "approved" && r.feature_start <= today;
  const preview = featureCancelRefund(r.feature_start, r.weeks, today);
  const paid = r.payment_status === "paid";
  const refundCents = r.status === "pending" || !started ? (paid ? r.price_cents : 0) : preview.refundCents;
  const canCancel = r.status === "pending" || (r.status === "approved" && (!started || preview.refundCents > 0));
  const unpaid = r.status === "pending" && r.payment_status === "awaiting_payment";
  const withdraw = async () => {
    try {
      const res = await callPortal<{ refund_cents: number }>({ action: "cancel_feature", feature_id: r.id });
      toast.success(res.refund_cents ? `Cancelled. ${formatRand(res.refund_cents)} is being refunded.` : "Cancelled.");
    } catch (e) { toast.error((e as Error).message); }
    onDone();
  };
  const pay = async () => { try { await payWithPaystack({ action: "pay_feature", feature_id: r.id }); } catch (e) { toast.error((e as Error).message); } };
  return (
    <div style={{ background: "#FFFFFF", borderRadius: 16, border: "1px solid rgba(26,26,26,0.08)", padding: "14px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: INK }}>{r.item_title ?? "Item"}</div>
          <div style={{ fontSize: 13, color: MUTED, display: "inline-flex", gap: 5, alignItems: "center", marginTop: 4 }}>
            <Sparkles size={14} strokeWidth={1.75} />{placementLabel(r.placement, r.category_name)}
          </div>
        </div>
        <span style={{ fontSize: 12, fontWeight: 600, padding: "3px 10px", borderRadius: 999, background: st.bg, color: st.fg, whiteSpace: "nowrap" }}>{st.label}</span>
      </div>
      <div style={{ fontSize: 14, color: INK }}>{r.weeks === 1 ? weekRangeLabel(r.feature_start) : `${r.weeks} weeks: ${weekRangeLabel(r.feature_start, r.feature_end)}`}</div>
      {r.admin_note && r.status === "rejected" && <div style={{ background: "#FCEBEB", color: "#791F1F", borderRadius: 12, padding: "10px 12px", fontSize: 13 }}>{r.admin_note}</div>}
      <div style={{ borderTop: "1px solid rgba(26,26,26,0.08)", paddingTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 13, color: MUTED }}>{unpaid ? `Not paid yet · ${formatRand(r.price_cents)}` : r.payment_status === "refunded" ? "Refunded" : paid ? `Paid · ${formatRand(r.price_cents)}` : paymentLine(r.status, r.price_cents)}</span>
        <span style={{ display: "flex", gap: 6 }}>
          {unpaid && <button type="button" onClick={pay} style={{ fontSize: 13, padding: "6px 14px", borderRadius: 999, fontWeight: 600, background: INK, border: 0, color: "#FFFFFF" }}>Pay</button>}
          {canCancel && (
            <button type="button" onClick={() => setConfirm(true)} style={{ fontSize: 13, padding: "6px 14px", borderRadius: 999, fontWeight: 600, background: "#FFFFFF", border: "1px solid rgba(26,26,26,0.18)", color: INK }}>{r.status === "pending" ? "Withdraw" : "Cancel"}</button>
          )}
        </span>
      </div>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{r.status === "pending" ? "Withdraw this booking?" : "Cancel this booking?"}</AlertDialogTitle>
            <AlertDialogDescription>{started
              ? `Weeks that have already started stay featured and aren't refunded. You'll get ${formatRand(refundCents)} back for the weeks that haven't started.`
              : refundCents ? `You'll get your ${formatRand(refundCents)} back in full.` : "The weeks will be free for others to book."}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={withdraw}>{r.status === "pending" ? "Withdraw" : "Cancel Booking"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default BusinessFeaturing;
