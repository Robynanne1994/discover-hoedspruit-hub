import type { SpecialHoursSet } from "@/lib/specialHours";
import { fieldLabel, linkButton, MUTED, removeButton, smallInputStyle } from "./portalStyles";

type Props = { sets: SpecialHoursSet[]; onChange: (sets: SpecialHoursSet[]) => void };

/** Up to two sets of one-off dates (or date ranges) with their own hours. */
const SpecialHoursEditor = ({ sets, onChange }: Props) => {
  const update = (i: number, s: SpecialHoursSet) => onChange(sets.map((x, j) => (j === i ? s : x)));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <p style={{ fontSize: 13, color: MUTED, margin: 0 }}>On these dates, these hours replace your normal hours.</p>
      {sets.map((set, i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", gap: 8, borderTop: i ? "1px solid rgba(26,26,26,0.10)" : "none", paddingTop: i ? 12 : 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={fieldLabel}>Special Hours {i + 1}</span>
            <button type="button" style={removeButton} onClick={() => onChange(sets.filter((_, j) => j !== i))}>Remove</button>
          </div>
          <input style={smallInputStyle} value={set.label} placeholder="Title, for example Festive Hours" aria-label={`Special hours ${i + 1} title`}
            onChange={(e) => update(i, { ...set, label: e.target.value })} />
          {set.entries.map((e, k) => (
            <div key={k} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.2fr auto", gap: 6, alignItems: "center" }}>
              <input type="date" style={smallInputStyle} value={e.date} aria-label="Date"
                onChange={(ev) => update(i, { ...set, entries: set.entries.map((x, m) => (m === k ? { ...x, date: ev.target.value } : x)) })} />
              <input type="date" style={smallInputStyle} value={e.endDate ?? ""} aria-label="End date (optional)" min={e.date || undefined}
                onChange={(ev) => update(i, { ...set, entries: set.entries.map((x, m) => (m === k ? { ...x, endDate: ev.target.value || undefined } : x)) })} />
              <input style={smallInputStyle} value={e.hours} placeholder="09:00 - 13:00 or Closed" aria-label="Hours"
                onChange={(ev) => update(i, { ...set, entries: set.entries.map((x, m) => (m === k ? { ...x, hours: ev.target.value } : x)) })} />
              <button type="button" style={removeButton} aria-label="Remove date"
                onClick={() => update(i, { ...set, entries: set.entries.filter((_, m) => m !== k) })}>Remove</button>
            </div>
          ))}
          <button type="button" style={linkButton} onClick={() => update(i, { ...set, entries: [...set.entries, { date: "", hours: "" }] })}>Add Date</button>
        </div>
      ))}
      {sets.length < 2 && (
        <button type="button" style={linkButton} onClick={() => onChange([...sets, { label: "", entries: [{ date: "", hours: "" }] }])}>Add Special Hours</button>
      )}
    </div>
  );
};

export default SpecialHoursEditor;
