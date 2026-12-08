import { Navigate, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import PageHeader from "@/components/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { claimEditable, claimStatusLabel } from "@/lib/businessAccess";

const INK = "#1A1A1A";
const MUTED = "#6B6A5E";
const TAN = "#715A3D";
const LINE = "rgba(26,26,26,0.10)";

const BusinessClaims = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const claims = useQuery({
    queryKey: ["my-claims", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("claim_requests")
        .select("id, status, admin_note, created_at, listings(title)")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  return (
    <div style={{ minHeight: "100vh", background: "#E6E0CC", paddingBottom: "var(--nav-clearance)" }}>
      <PageHeader title="My Claims" />
      <div style={{ padding: 20, maxWidth: 560, margin: "0 auto", display: "flex", flexDirection: "column", gap: 4 }}>
        {claims.isError && <p style={{ color: MUTED, fontSize: 14 }}>Something went wrong. Please try again.</p>}
        {claims.data?.length === 0 && <p style={{ color: MUTED, fontSize: 14 }}>You have no claims yet.</p>}
        {claims.data?.map((c) => (
          <div
            key={c.id}
            style={{ background: "#FFFFFF", borderRadius: 16, border: `1px solid ${LINE}`, padding: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <div style={{ fontWeight: 700, color: INK }}>{(c.listings as { title?: string } | null)?.title ?? "Listing"}</div>
              <div style={{ fontSize: 13, color: MUTED, whiteSpace: "nowrap" }}>{claimStatusLabel(c.status)}</div>
            </div>
            {c.admin_note && <p style={{ fontSize: 14, color: INK, marginTop: 8 }}>{c.admin_note}</p>}
            {claimEditable(c.status) && (
              <button
                type="button"
                onClick={() => navigate(`/business/claim?claim=${c.id}`)}
                style={{ marginTop: 10, color: TAN, fontWeight: 600, fontSize: 14 }}
              >
                {c.status === "draft" ? "Continue Claim" : "Add Proof and Resubmit"}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default BusinessClaims;
