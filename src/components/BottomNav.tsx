import { Link, useLocation } from "react-router-dom";
import { Home, Compass, Tag, Calendar, User } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { type } from "@/lib/type";

const BAR_BG = "#F5F0E8";
const ACTIVE_BG = "#423324";
const INACTIVE_FG = "#423324";
const INACTIVE_LABEL = "#5F5E52";

/**
 * Height of the tab row itself, above the home-indicator inset. The 30px
 * active pill, 4px gap and 11px label fit without changing page clearance.
 */
const NAV_ROW_H = 58;

const BottomNav = () => {
  const location = useLocation();
  const { user } = useAuth();

  const navItems = [
    { label: "Home", href: "/", icon: Home },
    { label: "Explore", href: "/categories", icon: Compass },
    { label: "Specials", href: "/specials", icon: Tag },
    { label: "Events", href: "/events", icon: Calendar },
    { label: "Profile", href: user ? "/my-profile" : "/my-profile-guest", icon: User },
  ];

  return (
    <nav
      className="fixed z-50"
      style={{
        bottom: 0,
        left: "50%",
        transform: "translateX(-50%)",
        width: "100%",
        maxWidth: 480,
        background: BAR_BG,
        borderRadius: "32px 32px 0 0",
        // The app draws edge-to-edge, so only the home-indicator inset sits
        // below the tab row and the labels never sit under the indicator.
        height: `calc(${NAV_ROW_H}px + var(--safe-bottom))`,
        padding: "0 10px var(--safe-bottom)",
        borderTop: "1px solid rgba(0,0,0,0.08)",
        boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-around", height: NAV_ROW_H, gap: 4 }}>
        {(() => {
          const path = location.pathname;
          const starts = (...prefixes: string[]) => prefixes.some((p) => path === p || path.startsWith(p + "/"));

          // Every route maps to exactly one tab. Anything unmatched falls back
          // to Profile, so the bar is never fully inactive.
          let activeHref: string;
          if (path === "/" || starts("/search", "/local-channels", "/tourists-corner", "/lowdown", "/lowveld-lowdown", "/directories", "/quiz", "/quizzes", "/about", "/advertise")) {
            activeHref = "/";
          } else if (starts("/categories", "/category", "/listing", "/explore", "/atms", "/fuel-stations")) {
            activeHref = "/categories";
          } else if (starts("/specials")) {
            activeHref = "/specials";
          } else if (starts("/events")) {
            activeHref = "/events";
          } else {
            activeHref = user ? "/my-profile" : "/my-profile-guest";
          }

          return navItems.map((item) => {
            const isActive = item.href === activeHref;
            const Icon = item.icon;


          return (
            <Link
              key={item.label}
              to={item.href}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              style={{
                flex: "1 1 0",
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textDecoration: "none",
                height: NAV_ROW_H,
                minHeight: 44,
                gap: 4,
                padding: 0,
              }}
            >
              <span
                className="transition-colors duration-200 motion-reduce:transition-none"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 56,
                  height: 30,
                  flexShrink: 0,
                  borderRadius: 999,
                  background: isActive ? ACTIVE_BG : "transparent",
                }}
              >
                <Icon
                  size={21}
                  color={isActive ? "#ffffff" : INACTIVE_FG}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </span>
              <span
                style={{
                  ...type.navLabel,
                  fontSize: 11,
                  lineHeight: 1.2,
                  fontWeight: isActive ? 700 : 500,
                  color: isActive ? ACTIVE_BG : INACTIVE_LABEL,
                  whiteSpace: "nowrap",
                  textAlign: "center",
                }}
              >
                {item.label}
              </span>
            </Link>
          );
          });
        })()}
      </div>
    </nav>
  );
};

export default BottomNav;
