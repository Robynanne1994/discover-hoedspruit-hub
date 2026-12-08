import type { ReactNode } from "react";
import NotFound from "@/pages/NotFound";
import { useBusinessAccess } from "@/lib/businessAccess";

/** Business pages look like any unknown address unless access is allowed. */
const BusinessGate = ({ children }: { children: ReactNode }) => {
  const allowed = useBusinessAccess();
  if (allowed === undefined) return <div style={{ minHeight: "100vh", background: "#E6E0CC" }} />;
  if (!allowed) return <NotFound />;
  return <>{children}</>;
};

export default BusinessGate;
