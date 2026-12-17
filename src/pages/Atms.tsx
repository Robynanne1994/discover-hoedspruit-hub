import { useSearchParams } from "react-router-dom";
import PageHeader from "@/components/PageHeader";
import Seo from "@/components/Seo";
import { AtmRowsCard, GuideLabelled } from "@/components/tourists/GuideBlocks";
import { useActiveAtms } from "@/hooks/useActiveAtms";
import { atmBanks, filterAtmsByBank, groupAtmsByArea } from "@/lib/atms";
import { type } from "@/lib/type";

const Atms = () => {
  const { data: atms = [], isLoading, isError } = useActiveAtms();
  const [params, setParams] = useSearchParams();
  const banks = atmBanks(atms);
  const bank = banks.includes(params.get("bank") ?? "") ? params.get("bank")! : "";
  const groups = groupAtmsByArea(filterAtmsByBank(atms, bank), "alphabetical");
  const selectBank = (value: string) => setParams((previous) => {
    const next = new URLSearchParams(previous);
    if (value) next.set("bank", value);
    else next.delete("bank");
    return next;
  }, { replace: true });
  return (
    <div style={{ minHeight: "100dvh", background: "#E6E0CC", paddingBottom: "var(--nav-clearance)" }}>
      <Seo title="ATMs" description="Find active ATMs in Hoedspruit and surrounds and open directions in Maps." path="/atms" />
      <PageHeader title="ATMs" />
      <div aria-label="Filter ATMs by bank" role="group" className="no-scrollbar" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "16px 20px" }}>
        {[{ label: "All", value: "" }, ...banks.map((name) => ({ label: name, value: name }))].map(({ label, value }) => (
          <button key={label} type="button" aria-pressed={bank === value} onClick={() => selectBank(value)} style={{
            flexShrink: 0, height: 32, padding: "0 14px", borderRadius: 999,
            background: bank === value ? "#423324" : "#FFFFFF", color: bank === value ? "#FFFFFF" : "#1A1A1A",
            border: "1px solid rgba(26,26,26,0.10)", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
            fontSize: 12, fontWeight: 700, cursor: "pointer",
          }}>{label}</button>
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {isLoading || isError || atms.length === 0 ? (
          <div style={{ margin: "0 20px", background: "#FFFFFF", borderRadius: 16, padding: 20 }}>
            <p role={isError ? "alert" : undefined} style={{ ...type.body, margin: 0 }}>
              {isLoading ? "Loading ATMs…" : isError ? "ATMs are unavailable right now. Please try again later." : "No ATMs listed yet."}
            </p>
          </div>
        ) : groups.map((group) => (
          <GuideLabelled key={group.area} label={group.area}><AtmRowsCard rows={group.rows} /></GuideLabelled>
        ))}
      </div>
    </div>
  );
};

export default Atms;