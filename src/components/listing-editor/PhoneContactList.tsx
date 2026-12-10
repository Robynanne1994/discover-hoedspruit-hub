import { useState } from "react";
import { fieldLabel, linkButton, removeButton, smallInputStyle } from "./portalStyles";
import { joinPhone, splitPhone } from "@/lib/phoneCode";

type Props = {
  title: string;
  codePlaceholder: string;
  numberPlaceholder: string;
  /** Words shown in the label box before anything is typed. */
  labelPlaceholder?: string;
  primary: string;
  primaryLabel: string;
  onPrimary: (value: string, label: string) => void;
  extras: string[];
  extraLabels: string[];
  /** Values and labels always change together, so they stay the same length. */
  onExtras: (values: string[], labels: string[]) => void;
  addLabel: string;
};

/** One number: its dialling code and number boxes, plus the label under them. */
type Row = { raw: string; code: string; number: string; label: string };

const numberHead = { fontSize: 13, fontWeight: 600, color: "#2B2420", marginTop: 4 } as const;

const rowOf = (raw: string, label: string): Row => {
  const parts = splitPhone(raw);
  return { raw, code: parts.code, number: parts.number, label };
};

/** A half-typed box stays put; only the two boxes together are joined back into the stored value. */
const edit = (row: Row, patch: Partial<Row>): Row => {
  const next = { ...row, ...patch };
  if ("code" in patch || "number" in patch) next.raw = joinPhone(next.code, next.number);
  return next;
};

/** A main number with its label, plus any number of extra labelled numbers. */
const PhoneContactList = ({ title, codePlaceholder, numberPlaceholder, labelPlaceholder = "Label", primary, primaryLabel, onPrimary, extras, extraLabels, onExtras, addLabel }: Props) => {
  const [nudge, setNudge] = useState(false);
  const [head, setHead] = useState<Row>(() => rowOf(primary, primaryLabel));
  const [rows, setRows] = useState<Row[]>(() => extras.map((v, i) => rowOf(v, extraLabels[i] ?? "")));

  const fields = (row: Row, name: string, onPatch: (patch: Partial<Row>) => void) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "grid", gridTemplateColumns: "88px 1fr", gap: 8 }}>
        <input style={smallInputStyle} value={row.code} placeholder={codePlaceholder} inputMode="tel"
          aria-label={`${name} dialling code`} onChange={(e) => onPatch({ code: e.target.value })} />
        <input style={smallInputStyle} value={row.number} placeholder={numberPlaceholder} inputMode="tel"
          aria-label={`${name} number`} onChange={(e) => onPatch({ number: e.target.value })} />
      </div>
      <input style={smallInputStyle} value={row.label} placeholder={labelPlaceholder} aria-label={`${name} label`}
        onChange={(e) => onPatch({ label: e.target.value })} />
    </div>
  );

  const commitHead = (patch: Partial<Row>) => {
    const next = edit(head, patch);
    setHead(next);
    onPrimary(next.raw, next.label);
  };

  const commitRows = (next: Row[]) => {
    setRows(next);
    onExtras(next.map((r) => r.raw), next.map((r) => r.label));
  };

  return (
    <div>
      <span style={fieldLabel}>{title}</span>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {rows.length > 0 && <span style={numberHead}>{title} 1</span>}
        {fields(head, title, commitHead)}
        {rows.map((row, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={numberHead}>{title} {i + 2}</span>
            {fields(row, `${title} ${i + 2}`, (patch) => commitRows(rows.map((r, j) => (j === i ? edit(r, patch) : r))))}
            <button type="button" style={{ ...removeButton, alignSelf: "flex-end" }}
              onClick={() => commitRows(rows.filter((_, j) => j !== i))}>Remove</button>
          </div>
        ))}
        {(() => {
          const ready = [head, ...rows][rows.length].number.trim() !== "";
          return (
            <div>
              <button type="button" style={{ ...linkButton, opacity: ready ? 1 : 0.45 }}
                onClick={() => { if (ready) { commitRows([...rows, rowOf("", "")]); setNudge(false); } else setNudge(true); }}>{addLabel}</button>
              {nudge && !ready && <p style={{ fontSize: 12, color: "#6B6A5E", margin: "4px 0 0" }}>Fill in the one above first, then you can add another.</p>}
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default PhoneContactList;
