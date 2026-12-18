import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { HN } from "@/lib/type";
import { SEARCH_PLACEHOLDER } from "@/lib/searchResults";

/**
 * The Home search bar is a doorway, not an input: tapping it opens the Search
 * page, whose own input takes focus on arrival.
 */
const HomeSearchBar = () => (
  <div style={{ padding: "18px 20px 16px" }}>
    <Link
      to="/search"
      aria-label={SEARCH_PLACEHOLDER}
      data-testid="home-search-bar"
      className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#423324] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E6E0CC]"
      style={{
        height: 48,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "0 16px",
        background: "#FFFFFF",
        borderRadius: 24,
        boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
        textDecoration: "none",
      }}
    >
      <Search size={18} color="#423324" strokeWidth={1.8} style={{ flexShrink: 0 }} aria-hidden />
      <span
        style={{
          fontFamily: HN,
          fontSize: 16,
          fontWeight: 400,
          lineHeight: 1.2,
          color: "hsl(25 8% 42%)",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          minWidth: 0,
        }}
      >
        {SEARCH_PLACEHOLDER}
      </span>
    </Link>
  </div>
);

export default HomeSearchBar;
