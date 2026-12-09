import { useState } from "react";
import { PORTAL_DAYS, type HoursSetForm } from "@/lib/managedListing";
import { joinDayHours, splitDayHours } from "@/lib/dayHours";
import { fieldLabel, INK, linkButton, MUTED, removeButton, smallInputStyle } from "./portalStyles";

const dayName = (d: string) => d[0].toUpperCase() + d.slice(1);
const emptyWeek = () => Object.fromEntries(PORTAL_DAYS.map((d) => [d, ""])) as Record<string, string>;

const DAY_COLS = "96px 1fr 1fr";
const colHead = { fontSize: 10, fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color: MUTED } as const;

/** A day's stored cell plus the two boxes it is shown as. */
type Row = { raw: string; open: string; close: string };
const toRow = (raw: string): Row => ({ raw, ...splitDayHours(raw) });
const toRows = (hours: Record<string, string>) =>
  Object.fromEntries(PORTAL_DAYS.map((d) => [d, toRow(hours[d] ?? "")])) as Record<string, Row>;

/**
 * One week of hours. Each day keeps its own Opens and Closes boxes, so a half
 * typed pair stays exactly where the manager typed it; the pair is joined back
 * into the single stored cell only when it changes.
 */
const Week = ({ hours, onChange, prefix }: { hours: Record<string, string>; onChange: (h: Record<string, string>) => void; prefix: string }) => {
  const [rows, setRows] = useState<Record<string, Row>>(() => toRows(hours));
  const stale = PORTAL_DAYS.filter((d) => (hours[d] ?? "") !== rows[d].raw);
  if (stale.length) {
    setRows((prev) => ({ ...prev, ...Object.fromEntries(stale.map((d) => [d, toRow(hours[d] ?? "")])) }));
  }

  const commit = (d: string, patch: Partial<{ open: string; close: string }>) => {
    const next = { ...rows[d], ...patch };
    const joined = joinDayHours(next.open, next.close);
    setRows((prev) => ({ ...prev, [d]: { raw: joined, open: next.open, close: next.close } }));
    onChange({ ...hours, [d]: joined });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "grid", gridTemplateColumns: DAY_COLS, gap: 8 }}>
        <span />
        <span style={colHead}>Opens</span>
        <span style={colHead}>Closes</span>
      </div>
      {PORTAL_DAYS.map((d) => (
        <div key={d} style={{ display: "grid", gridTemplateColumns: DAY_COLS, alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: INK }}>{dayName(d)}</span>
          <input style={smallInputStyle} value={rows[d].open} placeholder="08:00"
            aria-label={`${prefix} ${dayName(d)} Opens`} onChange={(e) => commit(d, { open: e.target.value })} />
          <input style={smallInputStyle} value={rows[d].close} placeholder="17:00"
            aria-label={`${prefix} ${dayName(d)} Closes`} onChange={(e) => commit(d, { close: e.target.value })} />
        </div>
      ))}
    </div>
  );
};

type Props = {
  label: string;
  hours: Record<string, string>;
  extraSets: HoursSetForm[];
  onChange: (next: { label: string; hours: Record<string, string>; extraSets: HoursSetForm[] }) => void;
};

/** Main opening hours plus extra named schedules (for example Kitchen, Bar). */
const HoursEditor = ({ label, hours, extraSets, onChange }: Props) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
    <div>
      <label style={fieldLabel} htmlFor="hours-label">Hours Title</label>
      <input id="hours-label" style={smallInputStyle} value={label} placeholder="Opening Hours"
        onChange={(e) => onChange({ label: e.target.value, hours, extraSets })} />
    </div>
    <Week hours={hours} prefix="Hours" onChange={(h) => onChange({ label, hours: h, extraSets })} />
    {extraSets.map((set, i) => (
      <div key={i} style={{ display: "flex", flexDirection: "column", gap: 8, borderTop: "1px solid rgba(26,26,26,0.10)", paddingTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={fieldLabel}>Extra Hours {i + 1}</span>
          <button type="button" style={removeButton} onClick={() => onChange({ label, hours, extraSets: extraSets.filter((_, j) => j !== i) })}>Remove</button>
        </div>
        <input style={smallInputStyle} value={set.label} placeholder="For example Kitchen" aria-label={`Extra hours ${i + 1} title`}
          onChange={(e) => onChange({ label, hours, extraSets: extraSets.map((s, j) => (j === i ? { ...s, label: e.target.value } : s)) })} />
        <Week hours={set.hours} prefix={`Extra hours ${i + 1}`}
          onChange={(h) => onChange({ label, hours, extraSets: extraSets.map((s, j) => (j === i ? { ...s, hours: h } : s)) })} />
      </div>
    ))}
    <p style={{ fontSize: 12, color: MUTED, margin: 0 }}>Leave a day blank if it does not apply. Type Closed or Always Open in the Opens box.</p>
    <button type="button" style={linkButton} onClick={() => onChange({ label, hours, extraSets: [...extraSets, { label: "", hours: emptyWeek() }] })}>Add Extra Hours</button>
  </div>
);

export default HoursEditor;
