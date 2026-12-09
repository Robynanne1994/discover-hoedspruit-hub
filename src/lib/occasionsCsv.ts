/**
 * Occasions sheet <-> occasions table. CSV column names follow the
 * MASTER_OCCASIONS_SHEET; pipe-separated cells map to text[] columns.
 * "-" or blank means empty.
 */
type Kind = "text" | "list" | "date" | "bool";

export const OCCASION_COLUMNS: { csv: string; db: string; kind: Kind }[] = [
  { csv: "title", db: "title", kind: "text" },
  { csv: "description", db: "description", kind: "text" },
  { csv: "tag", db: "tags", kind: "list" },
  { csv: "occasion", db: "occasion", kind: "text" },
  { csv: "date", db: "date", kind: "text" },
  { csv: "start_date", db: "start_date", kind: "date" },
  { csv: "end_date", db: "end_date", kind: "date" },
  { csv: "start_time", db: "start_time", kind: "text" },
  { csv: "end_time", db: "end_time", kind: "text" },
  { csv: "time_slot_label", db: "time_slot_labels", kind: "list" },
  { csv: "time_slot", db: "time_slots", kind: "list" },
  { csv: "location", db: "location", kind: "text" },
  { csv: "google_maps_link", db: "google_maps_link", kind: "text" },
  { csv: "linked_listing", db: "linked_listing", kind: "text" },
  { csv: "price", db: "price", kind: "text" },
  { csv: "price_child", db: "price_child", kind: "text" },
  { csv: "included", db: "included", kind: "list" },
  { csv: "price_notes", db: "price_notes", kind: "list" },
  { csv: "dietary_options", db: "dietary_options", kind: "list" },
  { csv: "menu_link", db: "menu_link", kind: "text" },
  { csv: "menu_link_label", db: "menu_link_label", kind: "text" },
  { csv: "menu_text", db: "menu_text", kind: "text" },
  { csv: "booking_required", db: "booking_required", kind: "bool" },
  { csv: "booking_deadline", db: "booking_deadline", kind: "date" },
  { csv: "booking_link", db: "booking_links", kind: "list" },
  { csv: "booking_link_type", db: "booking_link_types", kind: "list" },
  { csv: "booking_link_label", db: "booking_link_labels", kind: "list" },
  { csv: "contact_email", db: "contact_email", kind: "text" },
  { csv: "email_label", db: "email_label", kind: "text" },
  { csv: "contact_phone", db: "contact_phone", kind: "text" },
  { csv: "phone_label", db: "phone_label", kind: "text" },
  { csv: "contact_whatsapp", db: "contact_whatsapp", kind: "text" },
  { csv: "whatsapp_label", db: "whatsapp_label", kind: "text" },
  { csv: "social_media_link", db: "social_media_link", kind: "text" },
  { csv: "social_media_label", db: "social_media_label", kind: "text" },
  { csv: "notes", db: "notes", kind: "list" },
  { csv: "business_names", db: "business_names", kind: "list" },
  { csv: "show_from", db: "show_from", kind: "date" },
  { csv: "show_until", db: "show_until", kind: "date" },
  { csv: "is_featured", db: "is_featured", kind: "bool" },
  { csv: "is_active", db: "is_active", kind: "bool" },
];

const MONTHS = ["january","february","march","april","may","june","july","august","september","october","november","december"];
const pad = (n: number) => String(n).padStart(2, "0");

/** Accepts 2026-12-25, 25/12/2026, 25 December 2026 (or Dec). Returns YYYY-MM-DD or null. */
export function parseOccasionDate(raw: string): string | null {
  const v = raw.trim();
  if (!v || v === "-") return null;
  let m = v.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  m = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  if (m) return `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
  m = v.match(/^(\d{1,2})\s+([a-z]+)\s+(\d{4})/i);
  if (m) {
    const idx = MONTHS.findIndex((x) => x.startsWith(m![2].toLowerCase().slice(0, 3)));
    if (idx >= 0) return `${m[3]}-${pad(idx + 1)}-${pad(+m[1])}`;
  }
  return null;
}

export const parseOccasionBool = (raw: string) => /^(true|yes|y|1)$/i.test(raw.trim());

export const splitPipes = (raw: string) =>
  raw.split("|").map((s) => s.trim()).filter((s) => s && s !== "-");

/** CSV row (lower-cased headers) -> occasions payload. Only columns present in the sheet are set. */
export function occasionFromCsvRow(row: Record<string, string>): { payload: Record<string, unknown>; errors: string[] } {
  const payload: Record<string, unknown> = {};
  const errors: string[] = [];
  for (const col of OCCASION_COLUMNS) {
    if (!(col.csv in row)) continue;
    const raw = (row[col.csv] ?? "").trim();
    const empty = !raw || raw === "-";
    if (col.kind === "text") payload[col.db] = empty ? null : raw;
    else if (col.kind === "list") payload[col.db] = empty ? [] : splitPipes(raw);
    else if (col.kind === "bool") payload[col.db] = empty ? false : parseOccasionBool(raw);
    else {
      const d = empty ? null : parseOccasionDate(raw);
      if (!empty && !d) errors.push(`${col.csv} "${raw}" is not a date`);
      payload[col.db] = d;
    }
  }
  return { payload, errors };
}

const esc = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function occasionToCsvCells(rec: Record<string, any>): string[] {
  return OCCASION_COLUMNS.map((col) => {
    const v = rec[col.db];
    if (col.kind === "list") return Array.isArray(v) && v.length ? v.join("|") : "-";
    if (col.kind === "bool") return v ? "TRUE" : "FALSE";
    return v == null || v === "" ? "-" : String(v);
  });
}

export function occasionsToCsv(records: Record<string, any>[]): string {
  const lines = [OCCASION_COLUMNS.map((c) => c.csv).join(",")];
  for (const r of records) lines.push(occasionToCsvCells(r).map(esc).join(","));
  return "\uFEFF" + lines.join("\n");
}

export function parseCsvText(text: string): Record<string, string>[] {
  const t = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [], cur = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i], n = t[i + 1];
    if (c === '"') { if (q && n === '"') { cur += '"'; i++; } else q = !q; continue; }
    if (c === "," && !q) { row.push(cur); cur = ""; continue; }
    if ((c === "\n" || c === "\r") && !q) {
      if (c === "\r" && n === "\n") i++;
      row.push(cur); if (row.some((v) => v.trim())) rows.push(row); row = []; cur = ""; continue;
    }
    cur += c;
  }
  row.push(cur); if (row.some((v) => v.trim())) rows.push(row);
  if (!rows.length) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  return rows.slice(1).map((vals) => Object.fromEntries(headers.map((h, i) => [h, vals[i] ?? ""])));
}
