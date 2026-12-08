import { fieldLabel, linkButton, removeButton, smallInputStyle } from "./portalStyles";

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
};

/** A main value with its label, plus any number of extra labelled values. */
const LabelledContactList = ({ title, placeholder, inputMode = "text", primary, primaryLabel, onPrimary, extras, extraLabels, onExtras, addLabel }: Props) => {
  const labels = extras.map((_, i) => extraLabels[i] ?? "");
  const row = (value: string, label: string, onValue: (v: string) => void, onLabel: (v: string) => void, name: string) => (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 8 }}>
      <input style={smallInputStyle} value={label} placeholder="Label" aria-label={`${name} label`} onChange={(e) => onLabel(e.target.value)} />
      <input style={smallInputStyle} value={value} placeholder={placeholder} inputMode={inputMode} aria-label={name} onChange={(e) => onValue(e.target.value)} />
    </div>
  );
  return (
    <div>
      <span style={fieldLabel}>{title}</span>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {row(primary, primaryLabel, (v) => onPrimary(v, primaryLabel), (l) => onPrimary(primary, l), title)}
        {extras.map((v, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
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
        <button type="button" style={linkButton} onClick={() => onExtras([...extras, ""], [...labels, ""])}>{addLabel}</button>
      </div>
    </div>
  );
};

export default LabelledContactList;
