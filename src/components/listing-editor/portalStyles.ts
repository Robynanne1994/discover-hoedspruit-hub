import type { CSSProperties } from "react";

export const INK = "#1A1A1A";
export const MUTED = "#6B6A5E";
export const TAN = "#715A3D";
export const LINE = "rgba(26,26,26,0.10)";

export const inputStyle: CSSProperties = {
  width: "100%", height: 48, borderRadius: 12, border: `1px solid ${LINE}`, background: "#FFFFFF",
  padding: "0 14px", fontSize: 15, color: INK, boxSizing: "border-box",
};
export const smallInputStyle: CSSProperties = { ...inputStyle, height: 44, fontSize: 14 };
export const textareaStyle: CSSProperties = { ...inputStyle, height: "auto", minHeight: 96, padding: 12, lineHeight: 1.5, resize: "vertical" };
export const fieldLabel: CSSProperties = { display: "block", fontSize: 13, fontWeight: 600, color: INK, marginBottom: 6 };
export const cardStyle: CSSProperties = {
  background: "#FFFFFF", borderRadius: 16, border: `1px solid ${LINE}`, padding: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
  display: "flex", flexDirection: "column", gap: 14,
};
export const linkButton: CSSProperties = { color: TAN, fontWeight: 600, fontSize: 14, background: "none", border: "none", padding: 0, cursor: "pointer", alignSelf: "flex-start" };
export const removeButton: CSSProperties = { color: MUTED, fontSize: 13, background: "none", border: "none", padding: 0, cursor: "pointer" };
