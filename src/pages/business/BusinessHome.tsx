import { Link, Navigate, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import PageHeader from "@/components/PageHeader";
import PrimaryButton from "@/components/ui/PrimaryButton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { cardStyle, INK, MUTED, TAN } from "@/components/listing-editor/portalStyles";

const BusinessHome = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const listings = useQuery({
    queryKey: ["my-managed-listings", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_managed_listings");
      if (error) throw error;
      return data ?? [];
    },
  });

  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  return (
    <div style={{ minHeight: "100vh", background: "#E6E0CC", paddingBottom: "var(--nav-clearance)" }}>
      <PageHeader title="Your Business" />
      <div style={{ padding: 20, maxWidth: 560, margin: "0 auto", display: "flex", flexDirection: "column", gap: 4 }}>
        {listings.isError && <p style={{ color: MUTED, fontSize: 14 }}>Something went wrong. Please try again.</p>}
        {listings.data?.length === 0 && (
          <div style={cardStyle}>
            <p style={{ margin: 0, color: INK, fontSize: 15 }}>You don't manage any listings yet.</p>
            <Link to="/business/claim" style={{ color: TAN, fontWeight: 600, fontSize: 14 }}>Claim a Listing</Link>
          </div>
        )}
        {listings.data?.map((l) => (
          <div key={l.id} style={cardStyle}>
            <div>
              <div style={{ fontWeight: 700, color: INK, fontSize: 16 }}>{l.title}</div>
              {l.location && <div style={{ color: MUTED, fontSize: 13, marginTop: 2 }}>{l.location}</div>}
            </div>
            <PrimaryButton type="button" onClick={() => navigate(`/business/listing/${l.id}`)} fullWidth>Manage Business</PrimaryButton>
            <button type="button" onClick={() => navigate(`/business/listing/${l.id}/posts`)} className="w-full transition-transform active:scale-[0.97]" style={{ height: 48, borderRadius: 999, border: "1.5px solid #715A3D", background: "transparent", color: "#715A3D", fontSize: 15, fontWeight: 600 }}>Events, Specials & Occasions</button>
          </div>
        ))}
        {!!listings.data?.length && (
          <div style={{ display: "flex", gap: 20, marginTop: 16, justifyContent: "center" }}>
            <Link to="/business/claims" style={{ color: TAN, fontWeight: 600, fontSize: 14 }}>My Claims</Link>
            <Link to="/business/claim" style={{ color: TAN, fontWeight: 600, fontSize: 14 }}>Claim Another Listing</Link>
          </div>
        )}
        {listings.data?.length === 0 && (
          <Link to="/business/claims" style={{ color: TAN, fontWeight: 600, fontSize: 14, marginTop: 16, alignSelf: "center" }}>My Claims</Link>
        )}
      </div>
    </div>
  );
};

export default BusinessHome;
