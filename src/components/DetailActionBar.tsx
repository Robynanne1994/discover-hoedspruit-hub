import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { type } from "@/lib/type";

export type DetailAction = {
  key: string;
  label: string;
  href?: string;
  onClick?: () => void;
  Icon: React.ComponentType<any>;
  ext?: boolean;
  internal?: boolean;
  disabled?: boolean;
};

// Detail pages show their action bar instead of the bottom nav. The measured
// height keeps the last piece of content clear at any text size; the guess
// only covers the first paint.
export const NO_BAR_CLEARANCE = "calc(var(--safe-bottom) + 20px)";
export const BAR_CLEARANCE_GUESS = "calc(78px + var(--safe-bottom) + 20px)";

export const useDetailActionBarHeight = () => {
  const [barHeight, setBarHeight] = useState<number | null>(null);
  const barObserver = useRef<ResizeObserver | null>(null);
  const barRef = useCallback((node: HTMLElement | null) => {
    barObserver.current?.disconnect();
    barObserver.current = null;
    if (!node) { setBarHeight(null); return; }
    const measure = () => setBarHeight(node.offsetHeight);
    measure();
    if (typeof ResizeObserver !== "undefined") {
      barObserver.current = new ResizeObserver(measure);
      barObserver.current.observe(node);
    }
  }, []);

  useEffect(() => () => barObserver.current?.disconnect(), []);

  return { barHeight, barRef };
};

const pressScale = (s = "0.98") => ({
  onPointerDown: (e: React.PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = `scale(${s})`),
  onPointerUp: (e: React.PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = "scale(1)"),
  onPointerLeave: (e: React.PointerEvent) => ((e.currentTarget as HTMLElement).style.transform = "scale(1)"),
});

type DetailActionBarProps = {
  actions: DetailAction[];
  ariaLabel: string;
  testId: string;
  barRef: React.Ref<HTMLElement>;
  // Omit this to fill the first action, as on listing pages. Pass null when
  // the page's own rules say that none of its actions is the primary one.
  primaryKey?: string | null;
};

const DetailActionBar = ({ actions, ariaLabel, testId, barRef, primaryKey }: DetailActionBarProps) => {
  if (actions.length === 0) return null;

  return (
    <nav
      ref={barRef}
      aria-label={ariaLabel}
      data-testid={testId}
      style={{
        position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
        zIndex: 50, width: "100%", maxWidth: 480,
        padding: "10px 14px calc(10px + var(--safe-bottom))", boxSizing: "border-box",
        background: "#FFFFFF",
        borderTop: "1px solid rgba(26,26,26,0.08)",
        boxShadow: "0 -4px 16px rgba(26,20,14,0.06)",
        display: "flex", gap: 8,
      }}
    >
      {actions.map((a, i) => {
        const disabled = !!a.disabled;
        const filled = !disabled && (primaryKey === undefined ? i === 0 : a.key === primaryKey);
        const fg = disabled ? "#5F5E52" : filled ? "#FFFFFF" : "#1A1A1A";
        const style: React.CSSProperties = {
          flex: 1, minWidth: 0,
          display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 5,
          minHeight: 58, boxSizing: "border-box",
          padding: "6px", borderRadius: 16,
          background: disabled ? "#F5F0E8" : filled ? "#423324" : "#FFFFFF",
          border: disabled || !filled ? "1px solid rgba(26,26,26,0.10)" : "1px solid #423324",
          color: fg, textDecoration: "none",
          cursor: disabled ? "not-allowed" : "pointer",
          ...type.tabActive,
          transition: "transform 150ms ease-out",
        };
        const className = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#715A3D]";
        const content = (
          <>
            <a.Icon size={20} strokeWidth={1.75} color={fg} />
            <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>{a.label}</span>
          </>
        );

        if (disabled) {
          return <button key={a.key} type="button" disabled aria-label={a.label} style={style} className={className}>{content}</button>;
        }
        if (a.onClick) {
          return <button key={a.key} type="button" onClick={a.onClick} aria-label={a.label} style={style} className={className} {...pressScale()}>{content}</button>;
        }
        if (a.internal) {
          return <Link key={a.key} to={a.href || "/"} aria-label={a.label} style={style} className={className} {...pressScale()}>{content}</Link>;
        }
        return (
          <a
            key={a.key}
            href={a.href}
            aria-label={a.label}
            {...(a.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            style={style}
            className={className}
            {...pressScale()}
          >
            {content}
          </a>
        );
      })}
    </nav>
  );
};

export default DetailActionBar;
