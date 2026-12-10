import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import PageHeader from "@/components/PageHeader";
import NotFound from "@/pages/NotFound";
import PortalPostsSection from "@/components/business/PortalPostsSection";
import { supabase } from "@/integrations/supabase/client";
import { MUTED } from "@/components/listing-editor/portalStyles";

type ListingRow = Record<string, unknown> & { id: string; title: string; updated_at: string };

const BusinessListingPosts = () => {
  const { id } = useParams();
  const listing = useQuery({
    queryKey: ["managed-listing", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_managed_listing", { _listing_id: id! });
      if (error) throw error;
      return ((data ?? []) as unknown as ListingRow[])[0] ?? null;
    },
  });

  if (listing.isLoading) return <div style={{ minHeight: "100vh", background: "#E6E0CC" }} />;
  if (listing.isError) return <div style={{ minHeight: "100vh", background: "#E6E0CC", padding: 20, color: MUTED }}>Something went wrong. Please try again.</div>;
  if (!listing.data) return <NotFound />;

  return (
    <div style={{ minHeight: "100vh", background: "#E6E0CC", paddingBottom: "var(--nav-clearance)" }}>
      <PageHeader title="Events, Specials & Occasions" />
      <div style={{ padding: 20, maxWidth: 560, margin: "0 auto" }}>
        <div style={{ color: MUTED, fontSize: 14, marginBottom: 6 }}>{listing.data.title}</div>
        <Link to={`/business/listing/${listing.data.id}`} style={{ display: "inline-block", color: "#715A3D", fontWeight: 600, fontSize: 14, marginBottom: 12 }}>Edit Listing Details</Link>
        <PortalPostsSection listing={listing.data} />
      </div>
    </div>
  );
};

export default BusinessListingPosts;
