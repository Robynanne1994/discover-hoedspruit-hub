import { useState, type ReactNode } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { PORTAL_DAYS, type HoursSetForm } from "@/lib/managedListing";
import { joinDayHours, splitDayHours } from "@/lib/dayHours";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fieldLabel, INK, linkButton, MUTED, removeButton, smallInputStyle } from "./portalStyles";

const dayName = (d: string) => d[0].toUpperCase() + d.slice(1);
const emptyWeek = () => Object.fromEntries(PORTAL_DAYS.map((d) => [d, ""])) as Record<string, string>;

const DAY_COLS = "1fr 1fr";
const colHead = { fontSize: 10, fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color: MUTED } as const;

const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0"));
const MINUTES = Array.from({ length: 12 }, (_, m) => String(m * 5).padStart(2, "0"));
const EMPTY_TIME = "__empty__";
const ALL_DAY = ["Closed", "Always Open"];

/** Reads "8", "08:30" or "8.30" as hour and minute; anything else is kept whole. */
const parseTime = (v: string) => {
  const m = v.trim().match(/^(\d{1,2})(?:[:.](\d{1,2}))?$/);
  return m && Number(m[1]) < 24 ? { h: m[1].padStart(2, "0"), m: (m[2] ?? "00").padStart(2, "0") } : null;
};

const SmallSelect = ({ value, onChange, label, options, disabled }: {
  value: string; onChange: (v: string) => void; label: string; options: string[]; disabled?: boolean;
}) => (
  <Select value={value || EMPTY_TIME} onValueChange={(next) => onChange(next === EMPTY_TIME ? "" : next)} disabled={disabled}>
    <SelectTrigger aria-label={label} style={smallInputStyle} className="min-w-0 bg-card text-foreground border-input px-2">
      <SelectValue />
    </SelectTrigger>
    <SelectContent className="max-h-64" position="popper">
      <SelectItem value={EMPTY_TIME}>—</SelectItem>
      {options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
    </SelectContent>
  </Select>
);

/** Separate hour and minute pickers so neither list is a long scroll. */
export const HoursTimeSelect = ({ value, onChange, label, opening = false, disabled = false }: {
  value: string; onChange: (value: string) => void; label: string; opening?: boolean; disabled?: boolean;
}) => {
  const t = parseTime(value);
  const special = !t && value ? value : "";
  const hourOptions = [...(opening ? ALL_DAY : []), ...(special && !ALL_DAY.includes(special) ? [special] : []), ...HOURS];
  const hourValue = t ? t.h : special;
  const minute = t ? (MINUTES.includes(t.m) ? MINUTES : [...MINUTES, t.m].sort()) : MINUTES;
  return (
    <div style={{ display: "flex", gap: 4, minWidth: 0 }}>
      <SmallSelect label={`${label} hour`} value={hourValue} options={hourOptions} disabled={disabled}
        onChange={(h) => onChange(!h ? "" : HOURS.includes(h) ? `${h}:${t?.m ?? "00"}` : h)} />
      {!special && (
        <SmallSelect label={`${label} minutes`} value={t?.m ?? ""} options={minute} disabled={disabled || !t}
          onChange={(m) => t && onChange(`${t.h}:${m || "00"}`)} />
      )}
    </div>
  );
};

/** A day's stored cell plus the two boxes it is shown as. */
type Row = { raw: string; open: string; close: string };
const toRow = (raw: string): Row => ({ raw, ...splitDayHours(raw) });
const toRows = (hours: Record<string, string>) =>
  Object.fromEntries(PORTAL_DAYS.map((d) => [d, toRow(hours[d] ?? "")])) as Record<string, Row>;

/**
 * One week of selectable times. Keep incomplete pairs locally and preserve
 * existing stored values until the manager selects a replacement.
 */
const Week = ({ hours, onChange, prefix, disabled = false }: { hours: Record<string, string>; onChange: (h: Record<string, string>) => void; prefix: string; disabled?: boolean }) => {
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
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {PORTAL_DAYS.map((d) => (
        <div key={d} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: INK }}>{dayName(d)}</span>
          <div style={{ display: "grid", gridTemplateColumns: DAY_COLS, gap: 8 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={colHead}>OPEN</span>
              <HoursTimeSelect value={rows[d].open} opening disabled={disabled} label={`${prefix} ${dayName(d)} Opens`}
                onChange={(open) => commit(d, ALL_DAY.includes(open) ? { open, close: "" } : { open })} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={colHead}>CLOSE</span>
              <HoursTimeSelect value={rows[d].close} label={`${prefix} ${dayName(d)} Closes`}
                disabled={disabled || ALL_DAY.includes(rows[d].open)} onChange={(close) => commit(d, { close })} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

type Props = {
  label: string;
  hours: Record<string, string>;
  extraSets: HoursSetForm[];
  renderHeader?: (control: ReactNode) => ReactNode;
  onChange: (next: { label: string; hours: Record<string, string>; extraSets: HoursSetForm[] }) => void;
};

/** Main opening hours plus extra named schedules (for example Kitchen, Bar). */
const HoursEditor = ({ label, hours, extraSets, onChange, renderHeader }: Props) => {
  const alwaysOpen = PORTAL_DAYS.every((day) => hours[day] === "Always Open");
  const [previous, setPrevious] = useState<{ hours: Record<string, string>; extraSets: HoursSetForm[] } | null>(null);
  const alwaysWeek = () => Object.fromEntries(PORTAL_DAYS.map((day) => [day, "Always Open"]));
  const toggleAlwaysOpen = (checked: boolean) => {
    if (checked) {
      setPrevious({ hours, extraSets });
      onChange({ label, hours: alwaysWeek(), extraSets: extraSets.map((set) => ({ ...set, hours: alwaysWeek() })) });
    } else {
      onChange({ label, hours: previous?.hours ?? emptyWeek(), extraSets: previous?.extraSets ?? extraSets.map((set) => ({ ...set, hours: emptyWeek() })) });
    }
  };
  const control = (
    <label className="flex shrink-0 items-center gap-2 text-sm font-semibold text-foreground">
      <Checkbox checked={alwaysOpen} onCheckedChange={(checked) => toggleAlwaysOpen(checked === true)} />
      Always Open
    </label>
  );
  return <>
  {renderHeader ? renderHeader(control) : <div className="flex justify-end">{control}</div>}
  <fieldset disabled={alwaysOpen} className="m-0 min-w-0 border-0 p-0 disabled:opacity-50">
  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
    <Week hours={hours} disabled={alwaysOpen} prefix="Hours" onChange={(h) => onChange({ label, hours: h, extraSets })} />
    {extraSets.map((set, i) => (
      <div key={i} style={{ display: "flex", flexDirection: "column", gap: 8, borderTop: "1px solid rgba(26,26,26,0.10)", paddingTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={fieldLabel}>Extra Hours {i + 1}</span>
          <button type="button" style={removeButton} onClick={() => onChange({ label, hours, extraSets: extraSets.filter((_, j) => j !== i) })}>Remove</button>
        </div>
        <input style={smallInputStyle} value={set.label} placeholder="For example Kitchen" aria-label={`Extra hours ${i + 1} title`}
          onChange={(e) => onChange({ label, hours, extraSets: extraSets.map((s, j) => (j === i ? { ...s, label: e.target.value } : s)) })} />
        <Week hours={alwaysOpen ? alwaysWeek() : set.hours} disabled={alwaysOpen} prefix={`Extra hours ${i + 1}`}
          onChange={(h) => onChange({ label, hours, extraSets: extraSets.map((s, j) => (j === i ? { ...s, hours: h } : s)) })} />
      </div>
    ))}
    <button type="button" style={linkButton} onClick={() => onChange({ label, hours, extraSets: [...extraSets, { label: "", hours: emptyWeek() }] })}>Add Another Set of Hours</button>
  </div>
  </fieldset>
  </>;
};

export default HoursEditor;
