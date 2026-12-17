import PageHeader from "@/components/PageHeader";
import Seo from "@/components/Seo";
import { MUTED, type } from "@/lib/type";

// Holding page until the Getting Here guide is written.
const TouristsCornerGettingHere = () => (
  <div style={{ minHeight: "100vh", background: "#E6E0CC", paddingBottom: "var(--nav-clearance)" }}>
    <Seo title="Getting Here — Hello Hoedspruit" description="How to get to Hoedspruit." path="/tourists-corner/getting-here" />
    <PageHeader title="Getting Here" />
    <p style={{ ...type.body, color: MUTED, textAlign: "center", margin: 0, padding: "60px 20px 0" }}>Coming soon.</p>
  </div>
);

export default TouristsCornerGettingHere;
