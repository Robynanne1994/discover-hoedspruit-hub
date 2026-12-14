import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { Lock } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { useListingPlan } from "@/hooks/useListingPlan";
import { planAllowsPortal } from "@/lib/payments";
import { cardStyle, INK, MUTED } from "@/components/listing-editor/portalStyles";

/** Portal pages for a listing open only while its plan is paid. */
const PlanGate = ({ children }: { children: ReactNode }) => {
  const { id } = useParams();
  const plan = useListingPlan(id);
  if (plan.isLoading) return <div style={{ minHeight: "100vh", background: "#E6E0CC" }} />;
  if (planAllowsPortal(plan.data)) return <>{children}</>;
  const locked = plan.data?.status === "locked" || plan.data?.status === "past_due";
  return (
    <div style={{ minHeight: "100vh", background: "#E6E0CC", paddingBottom: "var(--nav-clearance)" }}>
      <PageHeader title={locked ? "Payment Needed" : "Choose a Plan"} />
      <div style={{ padding: 20, maxWidth: 560, margin: "0 auto" }}>
        <div style={cardStyle}>
          <Lock size={22} color={INK} />
          <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: INK }}>{locked ? "Your portal is locked" : "Choose a plan to start"}</p>
          <p style={{ margin: 0, fontSize: 14, color: MUTED }}>
            {locked ? "Your listing stays live with its last approved details. Pay what is owed to unlock your portal." : "Once your plan is paid you can edit your listing, add posts and book featuring."}
          </p>
          <Link to={`/business/listing/${id}/plan`} style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 48, borderRadius: 999, background: "#423324", color: "#FFFFFF", fontWeight: 600, fontSize: 15, textDecoration: "none" }}>
            {locked ? "Pay Now" : "Choose a Plan"}
          </Link>
        </div>
      </div>
    </div>
  );
};
export default PlanGate;
