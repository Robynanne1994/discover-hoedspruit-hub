import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { normalizeHolidayValue } from "@/lib/publicHolidayHours";
import { HoursTimeSelect } from "./HoursEditor";
import { INK, linkButton, MUTED, removeButton, smallInputStyle } from "./portalStyles";

const MODES = [
  { id: "none", label: "Not Set" },
  { id: "Closed", label: "Closed" },
  { id: "Normal Hours", label: "Normal Hours" },
  { id: "set", label: "Set Hours" },
  { id: "Always Open", label: "Always Open" },
  { id: "By Appointment", label: "By Appointment" },
] as const;

type Session = { open: string; close: string };
type Draft = { mode: string; sessions: Session[] };

const toDraft = (value: string): Draft => {
  const clean = normalizeHolidayValue(value) ?? "";
  if (!clean) return { mode: "none", sessions: [] };
  if (MODES.some((m) => m.id === clean)) return { mode: clean, sessions: [] };
  return { mode: "set", sessions: clean.split(", ").map((s) => { const [open, close] = s.split(" - "); return { open, close }; }) };
};
/** The stored value a draft stands for; "" until every session has both times. */
const toValue = (d: Draft): string => {
  if (d.mode === "none") return "";
  if (d.mode !== "set") return d.mode;
  const rows = d.sessions.filter((s) => s.open || s.close);
  if (!rows.length || rows.some((s) => !s.open || !s.close)) return "";
  return normalizeHolidayValue(rows.map((s) => `${s.open} - ${s.close}`).join(", ")) ?? "";
};

type Props = {
  /** One value per set of hours, main hours first. */
  values: string[];
  /** One name per set of hours; names show only when there is more than one. */
  labels: string[];
  onChange: (values: string[]) => void;
};

/** Public Holiday Hours: one simple choice per set of hours. */
const PublicHolidayHoursEditor = ({ values, labels, onChange }: Props) => {
  const count = Math.max(1, labels.length);
  const [drafts, setDrafts] = useState<Draft[]>(() => Array.from({ length: count }, (_, i) => toDraft(values[i] ?? "")));
  // Values changed from outside (another listing loaded, a set removed): read them again.
  const current = Array.from({ length: count }, (_, i) => {
    const d = drafts[i];
    return d && toValue(d) === (normalizeHolidayValue(values[i] ?? "") ?? "") ? d : toDraft(values[i] ?? "");
  });
  const commit = (i: number, next: Draft) => {
    const all = current.map((d, j) => (j === i ? next : d));
    setDrafts(all);
    onChange(all.map(toValue));
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {current.map((draft, i) => {
        const name = (labels[i] || "").trim() || (i === 0 ? "Opening Hours" : `Hours ${i + 1}`);
        const prefix = count > 1 ? `${name} public holiday` : "Public holiday";
        return (
          <div key={i} data-testid={`public-holiday-hours-${i}`} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {count > 1 && <span style={{ fontSize: 14, fontWeight: 700, color: INK }}>{name}</span>}
            <Select value={draft.mode} onValueChange={(mode) => commit(i, { mode, sessions: mode === "set" ? (draft.sessions.length ? draft.sessions : [{ open: "", close: "" }]) : [] })}>
              <SelectTrigger aria-label={`${prefix} hours`} style={{ ...smallInputStyle, maxWidth: 280 }} className="bg-card text-foreground border-input px-3">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                {MODES.map((m) => <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>)}
              </SelectContent>
            </Select>
            {draft.mode === "set" && (
              <>
                {draft.sessions.map((s, si) => {
                  const patch = (p: Partial<Session>) => commit(i, { ...draft, sessions: draft.sessions.map((x, j) => (j === si ? { ...x, ...p } : x)) });
                  return (
                    <div key={si} style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 8, alignItems: "end", maxWidth: 520 }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color: MUTED }}>Open</span>
                        <HoursTimeSelect value={s.open} label={`${prefix} opens${si ? ` ${si + 1}` : ""}`} onChange={(open) => patch({ open })} />
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color: MUTED }}>Close</span>
                        <HoursTimeSelect value={s.close} label={`${prefix} closes${si ? ` ${si + 1}` : ""}`} onChange={(close) => patch({ close })} />
                      </div>
                      {draft.sessions.length > 1
                        ? <button type="button" style={{ ...removeButton, height: 44 }} onClick={() => commit(i, { ...draft, sessions: draft.sessions.filter((_, j) => j !== si) })}>Remove</button>
                        : <span />}
                    </div>
                  );
                })}
                <button type="button" style={linkButton} onClick={() => commit(i, { ...draft, sessions: [...draft.sessions, { open: "", close: "" }] })}>Add Another Session</button>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default PublicHolidayHoursEditor;
