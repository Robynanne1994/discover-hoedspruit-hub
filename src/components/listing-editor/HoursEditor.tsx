import { PORTAL_DAYS, type HoursSetForm } from "@/lib/managedListing";
import { fieldLabel, linkButton, MUTED, removeButton, smallInputStyle } from "./portalStyles";

const dayName = (d: string) => d[0].toUpperCase() + d.slice(1);
const emptyWeek = () => Object.fromEntries(PORTAL_DAYS.map((d) => [d, ""])) as Record<string, string>;

const Week = ({ hours, onChange, prefix }: { hours: Record<string, string>; onChange: (h: Record<string, string>) => void; prefix: string }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    {PORTAL_DAYS.map((d) => (
      <div key={d} style={{ display: "grid", gridTemplateColumns: "96px 1fr", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 14, color: "#2B2420" }}>{dayName(d)}</span>
        <input style={smallInputStyle} value={hours[d] ?? ""} placeholder="08:00 - 17:00, Closed or Always Open"
          aria-label={`${prefix} ${dayName(d)}`} onChange={(e) => onChange({ ...hours, [d]: e.target.value })} />
      </div>
    ))}
  </div>
);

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
    <p style={{ fontSize: 12, color: MUTED, margin: 0 }}>Leave a day blank if it does not apply.</p>
    <button type="button" style={linkButton} onClick={() => onChange({ label, hours, extraSets: [...extraSets, { label: "", hours: emptyWeek() }] })}>Add Extra Hours</button>
  </div>
);

export default HoursEditor;
