import { Link } from "react-router-dom";
import { UtensilsCrossed, ShoppingBag, BedDouble, Mountain, Siren, Banknote, Fuel, Luggage } from "lucide-react";
import { HN } from "@/lib/type";

export type HomeChip = "All" | "Eat" | "Stay" | "Do" | "Shop" | "Events" | "Specials";


const TILES = [
  { label: "Emergencies", icon: Siren, href: "/category/8d2d6a71-d5ee-4119-9fb4-dd24ff66a6d6" },
  { label: "Eat", icon: UtensilsCrossed, href: "/category/c867119f-8ca9-45a7-870e-6671f028748c" },
  { label: "Stay", icon: BedDouble, href: "/category/cef1c5ad-b199-41c9-bc8a-5834703a953a" },
  { label: "Do", icon: Mountain, href: "/category/4dc26115-569e-4af7-868a-9f783f8a38eb" },
  { label: "Shop", icon: ShoppingBag, href: "/category/7b335bd5-3ce9-4ecd-92bd-3735804402b8" },
  { label: "ATMs", icon: Banknote, href: "/atms" },
  { label: "Fuel", icon: Fuel, href: "/fuel-stations" },
  { label: "Tourists Corner", icon: Luggage, href: "/tourists-corner" },
];

interface Props {
  active?: HomeChip;
  onChange?: (chip: HomeChip) => void;
}

const HomeCategoryChips = (_props: Props) => {
  return (
    <div data-testid="home-shortcut-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8, padding: "0 20px" }}>
        {TILES.map(({ label, icon: Icon, href }) => (
          <Link
            key={label}
            to={href}
            aria-label={label}
            onPointerDown={(e) => (e.currentTarget.style.transform = "scale(0.97)")}
            onPointerUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
            onPointerLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
            style={{
              minWidth: 0,
              minHeight: 82,
              boxSizing: "border-box",
              background: "#ffffff",
              borderRadius: 16,
              padding: "6px 2px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 7,
              textDecoration: "none",
              transition: "transform 150ms ease-out",
            }}
          >
            <span aria-hidden="true" style={{ width: 36, height: 36, flexShrink: 0, borderRadius: "50%", background: label === "Emergencies" ? "#C0392B" : "#F5F0E8", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon size={19} color={label === "Emergencies" ? "#FFFFFF" : "#423324"} strokeWidth={1.7} />
            </span>
            <span style={{ fontFamily: HN, fontSize: 11, fontWeight: 600, lineHeight: 1.2, color: "#1A1A1A", textAlign: "center", maxWidth: "100%", overflowWrap: "anywhere" }}>
              {label}
            </span>
          </Link>
        ))}
    </div>
  );
};

export default HomeCategoryChips;
