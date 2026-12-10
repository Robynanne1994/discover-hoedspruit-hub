import { useState } from "react";
import { fieldLabel, linkButton, removeButton, smallInputStyle } from "./portalStyles";

const numberHead = { fontSize: 13, fontWeight: 600, color: "#2B2420", marginTop: 4 } as const;

type Props = {
  title: string;
  placeholder: string;
  inputMode?: "tel" | "url" | "email" | "text";
  primary: string;
  primaryLabel: string;
  onPrimary: (value: string, label: string) => void;
  extras: string[];
  extraLabels: string[];
  /** Values and labels always change together, so they stay the same length. */
  onExtras: (values: string[], labels: string[]) => void;
  addLabel: string;
  /** Put the value on its own row above the label instead of beside it. */
  stacked?: boolean;
  /** Words shown in the label box. */
  labelPlaceholder?: string;
};

/** A main value with its label, plus any number of extra labelled values. */
const LabelledContactList = ({
  title, placeholder, inputMode = "text", primary, primaryLabel, onPrimary, extras, extraLabels, onExtras, addLabel,
  stacked = false, labelPlaceholder = "Label",
}: Props) => {
  const [nudge, setNudge] = useState(false);
  const labels = extras.map((_, i) => extraLabels[i] ?? "");
  const valueBox = (value: string, onValue: (v: string) => void, name: string) => (
    <input style={smallInputStyle} value={value} placeholder={placeholder} inputMode={inputMode} aria-label={name} onChange={(e) => onValue(e.target.value)} />
  );
  const labelBox = (label: string, onLabel: (v: string) => void, name: string) => (
    <input style={smallInputStyle} value={label} placeholder={labelPlaceholder} aria-label={`${name} label`} onChange={(e) => onLabel(e.target.value)} />
  );
  const row = (value: string, label: string, onValue: (v: string) => void, onLabel: (v: string) => void, name: string) => (
    stacked ? (
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {valueBox(value, onValue, name)}
        {labelBox(label, onLabel, name)}
      </div>
    ) : (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 8 }}>
        {labelBox(label, onLabel, name)}
        {valueBox(value, onValue, name)}
      </div>
    )
  );
  return (
    <div>
      <span style={fieldLabel}>{title === "Other Socials" ? "Other Social Media Links" : title}</span>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {extras.length > 0 && <span style={numberHead}>{title} 1</span>}
        {row(primary, primaryLabel, (v) => onPrimary(v, primaryLabel), (l) => onPrimary(primary, l), title)}
        {extras.map((v, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={numberHead}>{title} {i + 2}</span>
            {row(
              v, labels[i],
              (nv) => onExtras(extras.map((x, j) => (j === i ? nv : x)), labels),
              (nl) => onExtras(extras, labels.map((x, j) => (j === i ? nl : x))),
              `${title} ${i + 2}`,
            )}
            <button type="button" style={{ ...removeButton, alignSelf: "flex-end" }}
              onClick={() => onExtras(extras.filter((_, j) => j !== i), labels.filter((_, j) => j !== i))}>Remove</button>
          </div>
        ))}
        {(() => {
          const ready = [primary, ...extras][extras.length].trim() !== "";
          return (
            <div>
              <button type="button" style={{ ...linkButton, opacity: ready ? 1 : 0.45 }}
                onClick={() => { if (ready) { onExtras([...extras, ""], [...labels, ""]); setNudge(false); } else setNudge(true); }}>{addLabel}</button>
              {nudge && !ready && <p style={{ fontSize: 12, color: "#6B6A5E", margin: "4px 0 0" }}>Fill in the one above first, then you can add another.</p>}
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default LabelledContactList;
