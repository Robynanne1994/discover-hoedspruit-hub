import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Check, ChevronRight, Clock, CreditCard, FileCheck, Plus, Sparkles, Store } from "lucide-react";
import { useListingPlan } from "@/hooks/useListingPlan";
import { PLAN_STATUS_LABEL } from "@/lib/payments";
import PageHeader from "@/components/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { cardStyle, INK, MUTED, TAN } from "@/components/listing-editor/portalStyles";
import { APPROVAL_FIELD_LABELS } from "@/lib/managedListing";

const LINE = "rgba(26,26,26,0.10)";
const card = { background: "#FFFFFF", borderRadius: 16, border: `1px solid ${LINE}`, overflow: "hidden" as const };
const label = { fontSize: 15, fontWeight: 600, color: INK, margin: "20px 0 8px" };
const PILLS = [
  { key: "approved", word: "live", bg: "#EAF3DE", fg: "#27500A" },
  { key: "pending", word: "waiting", bg: "#FAEEDA", fg: "#854F0B" },
  { key: "changes_requested", word: "need changes", bg: "#FAECE7", fg: "#993C1D" },
];

const initials = (t: string) => t.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

const Row = ({ to, icon, title, children, small }: { to: string; icon: React.ReactNode; title: string; children?: React.ReactNode; small?: boolean }) => (
  <Link to={to} style={{ display: "flex", alignItems: "center", gap: 12, padding: small ? "12px 16px" : "14px 16px", color: INK, textDecoration: "none" }}>
    {small ? icon : <span style={{ width: 40, height: 40, borderRadius: 12, background: "#F5F0E8", display: "grid", placeItems: "center", flexShrink: 0 }}>{icon}</span>}
    <span style={{ flex: 1, minWidth: 0 }}>
      <span style={{ display: "block", fontSize: small ? 14 : 15, fontWeight: small ? 500 : 700 }}>{title}</span>
      {children}
    </span>
    <ChevronRight size={18} color={MUTED} style={{ flexShrink: 0 }} />
  </Link>
);
const Divider = () => <div style={{ height: 1, background: LINE, margin: "0 16px" }} />;

const BusinessHome = () => {
  const { user, loading } = useAuth();
  const [picked, setPicked] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);
  const listings = useQuery({
    queryKey: ["my-managed-listings", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_managed_listings");
      if (error) throw error;
      return data ?? [];
    },
  });
  const current = listings.data?.find((l) => l.id === picked) ?? listings.data?.[0];
  const id = current?.id;
  const plan = useListingPlan(id);

  const detail = useQuery({
    queryKey: ["business-home-listing", id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await supabase.rpc("get_managed_listing", { _listing_id: id! });
      const row = ((data ?? []) as unknown as { card_image_url: string | null; detail_image_url: string | null; gallery_images: string[] | null; category_id: string | null }[])[0];
      if (!row) return null;
      let category: string | null = null;
      if (row.category_id) {
        const { data: c } = await supabase.from("categories").select("name").eq("id", row.category_id).maybeSingle();
        category = (c as { name?: string } | null)?.name ?? null;
      }
      return { image: row.card_image_url || row.detail_image_url || row.gallery_images?.[0] || null, category };
    },
  });
  const posts = useQuery({
    queryKey: ["portal-posts", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_portal_posts", { _listing_id: id! });
      if (error) throw error;
      return data ?? [];
    },
  });
  const requests = useQuery({
    queryKey: ["managed-listing-requests", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_listing_edit_requests", { _listing_id: id! });
      if (error) throw error;
      return (data ?? []) as unknown as { field_set: string; status: string; payload: Record<string, unknown> }[];
    },
  });

  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  const waiting = requests.data?.find((r) => r.status === "pending");
  const waitingField = waiting
    ? waiting.field_set === "request" ? "your listing" : Object.keys(waiting.payload ?? {}).map((k) => (APPROVAL_FIELD_LABELS[k] ?? k).toLowerCase()).join(", ") || "your listing"
    : null;
  const pills = PILLS.map((p) => ({ ...p, n: posts.data?.filter((x) => x.status === p.key).length ?? 0 })).filter((p) => p.n > 0);
  const multi = (listings.data?.length ?? 0) > 1;

  return (
    <div style={{ minHeight: "100vh", background: "#E6E0CC", paddingBottom: "var(--nav-clearance)" }}>
      <PageHeader title="Your Business" />
      <div style={{ padding: 20, maxWidth: 560, margin: "0 auto", display: "flex", flexDirection: "column" }}>
        {listings.isError && <p style={{ color: MUTED, fontSize: 14 }}>Something went wrong. Please try again.</p>}
        {listings.data?.length === 0 && (
          <>
            <div style={cardStyle}>
              <p style={{ margin: 0, color: INK, fontSize: 15 }}>You don't manage any listings yet.</p>
              <Link to="/business/claim" style={{ color: TAN, fontWeight: 600, fontSize: 14 }}>Claim a Listing</Link>
            </div>
            <Link to="/business/claims" style={{ color: TAN, fontWeight: 600, fontSize: 14, marginTop: 16, alignSelf: "center" }}>My Claims</Link>
          </>
        )}
        {current && (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 52, height: 52, borderRadius: 14, background: "#3D3226", color: "#FFFFFF", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 18, overflow: "hidden", flexShrink: 0 }}>
                {detail.data?.image ? <img src={detail.data.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initials(current.title)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: INK, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{current.title}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, minWidth: 0 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#EAF3DE", color: "#27500A", fontSize: 12, fontWeight: 600, borderRadius: 999, padding: "2px 8px", flexShrink: 0 }}><Check size={12} strokeWidth={2.5} />Claimed</span>
                  {detail.data?.category && <span style={{ fontSize: 13, color: MUTED, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{detail.data.category}</span>}
                </div>
              </div>
              {multi && <button type="button" onClick={() => setSwitching((s) => !s)} style={{ color: TAN, fontSize: 14, fontWeight: 600, background: "none", border: 0, padding: 4, flexShrink: 0 }}>Switch</button>}
            </div>
            {multi && switching && (
              <div style={{ ...card, marginTop: 12 }}>
                {listings.data!.map((l, i) => (
                  <div key={l.id}>
                    {i > 0 && <Divider />}
                    <button type="button" onClick={() => { setPicked(l.id); setSwitching(false); }} style={{ width: "100%", textAlign: "left", padding: "12px 16px", background: "none", border: 0, fontSize: 14, fontWeight: l.id === id ? 700 : 500, color: INK, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      {l.title}{l.id === id && <Check size={16} color={TAN} />}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <h2 style={label}>Manage</h2>
            <div style={card}>
              <Row to={`/business/listing/${id}/plan`} icon={<CreditCard size={20} color={TAN} />} title="Plan & Billing">
                <span style={{ display: "block", fontSize: 13, color: plan.data && ["past_due", "locked"].includes(plan.data.status) ? "#B42318" : MUTED, marginTop: 2 }}>
                  {plan.data && !["cancelled", "ended"].includes(plan.data.status) ? PLAN_STATUS_LABEL[plan.data.status] : "Choose a plan to start"}
                </span>
              </Row>
              <Divider />
              <Row to={`/business/listing/${id}`} icon={<Store size={20} color={TAN} />} title="Business Details">
                <span style={{ display: "block", fontSize: 13, color: MUTED, marginTop: 2 }}>Hours, contact, description, links</span>
              </Row>
              <Divider />
              <Row to={`/business/listing/${id}/posts`} icon={<CalendarDays size={20} color={TAN} />} title="Events, Specials & Occasions">
                {pills.length ? (
                  <span style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                    {pills.map((p) => <span key={p.key} style={{ background: p.bg, color: p.fg, fontSize: 12, fontWeight: 600, borderRadius: 999, padding: "2px 8px" }}>{p.n}{"\u00a0"}{p.word}</span>)}
                  </span>
                ) : <span style={{ display: "block", fontSize: 13, color: MUTED, marginTop: 2 }}>Add events, specials and occasions</span>}
              </Row>
              <Divider />
              <Row to={`/business/listing/${id}/featuring`} icon={<Sparkles size={20} color={TAN} />} title="Feature">
                <span style={{ display: "block", fontSize: 13, color: MUTED, marginTop: 2 }}>Show at the top of a page from R250 a week</span>
              </Row>
            </div>

            {waitingField && (
              <div role="status" style={{ marginTop: 12, background: "#FAEEDA", border: "1px solid #FAC775", borderRadius: 16, padding: "12px 16px", display: "flex", gap: 10, alignItems: "flex-start", color: "#633806", fontSize: 13 }}>
                <Clock size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>Your change to {waitingField} is waiting for approval. We'll let you know once it's done.</span>
              </div>
            )}

            <h2 style={label}>Account</h2>
            <div style={card}>
              <Row small to="/business/claims" icon={<FileCheck size={18} color={TAN} />} title="My Claims" />
              <Divider />
              <Row small to="/business/claim" icon={<Plus size={18} color={TAN} />} title="Claim Another Listing" />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default BusinessHome;
