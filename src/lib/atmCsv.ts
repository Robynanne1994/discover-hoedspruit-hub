import type { Tables } from "@/integrations/supabase/types";

export type Atm = Tables<"atms">;
export const ATM_FIELDS = ["bank", "atm_name", "host_listing", "address", "area", "google_place_id", "google_maps_link"] as const;
export const ATM_HEADERS = ["id", ...ATM_FIELDS, "is_active"] as const;
export type AtmPayload = Pick<Atm, "bank" | "atm_name"> & Partial<Omit<Atm, "id" | "created_at">>;
export type AtmImport = { id?: string; row: number; payload: AtmPayload };
const key = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();
export const escapeCell = (value: string) => /[,"\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

export function exportAtmCsv(atms: Atm[]) {
  return "\uFEFF" + [ATM_HEADERS.join(","), ...atms.map(atm => ATM_HEADERS.map(field => escapeCell(field === "is_active" ? (atm.is_active ? "TRUE" : "FALSE") : atm[field] ?? "")).join(","))].join("\r\n") + "\r\n";
}

export function readCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  const source = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === '"') {
      if (quoted && source[i + 1] === '"') { cell += '"'; i++; }
      else if (quoted) quoted = false;
      else if (!cell.length) quoted = true;
      else throw new Error("Invalid quote in CSV cell.");
    } else if (c === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && source[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some(value => value.trim())) rows.push(row);
      row = []; cell = "";
    } else cell += c;
  }
  if (quoted) throw new Error("An unfinished quoted cell was found in the CSV.");
  row.push(cell);
  if (row.some(value => value.trim())) rows.push(row);
  return rows;
}

export function validateAtm(payload: AtmPayload) {
  if (!payload.bank?.trim()) throw new Error("Bank is required.");
  if (!payload.atm_name?.trim()) throw new Error("ATM name is required.");
  if (payload.google_maps_link) {
    let url: URL;
    try { url = new URL(payload.google_maps_link); } catch { throw new Error("Google Maps link must be a full http or https URL."); }
    if (!["https:", "http:"].includes(url.protocol)) throw new Error("Google Maps link must be a full http or https URL.");
  }
}

export function planAtmImport(text: string, existing: Atm[]): AtmImport[] {
  const [header, ...rows] = readCsv(text);
  if (!header) throw new Error("CSV is empty.");
  const headers = header.map(value => value.trim().toLowerCase());
  if (!headers.includes("bank") || !headers.includes("atm_name")) throw new Error("CSV must include bank and atm_name columns.");
  if (new Set(headers).size !== headers.length) throw new Error("CSV has duplicate column headings.");
  const unknown = headers.filter(field => !ATM_HEADERS.some(allowed => allowed === field));
  if (unknown.length) throw new Error(`Unknown columns: ${unknown.join(", ")}. Use the ATM template.`);
  if (!rows.length) throw new Error("CSV has no ATMs to upload.");
  const seenNames = new Set<string>(), seenIds = new Set<string>();
  return rows.map((values, index) => {
    const row = index + 2;
    try {
      if (values.length !== headers.length) throw new Error("Column count does not match the headings.");
      const cells = Object.fromEntries(headers.map((field, i) => [field, values[i].trim()]));
      const name = key(cells.atm_name);
      if (seenNames.has(name)) throw new Error(`Duplicate ATM name "${cells.atm_name}".`);
      seenNames.add(name);
      const matches = cells.id ? existing.filter(atm => atm.id === cells.id) : existing.filter(atm => key(atm.atm_name) === name);
      if (cells.id && !matches.length) throw new Error("ATM ID was not found. Leave ID blank for a new ATM.");
      if (matches.length > 1) throw new Error("More than one ATM has this name. Use its exported ID.");
      const matched = matches[0];
      if (matched && seenIds.has(matched.id)) throw new Error("The same ATM appears more than once.");
      if (matched) seenIds.add(matched.id);
      if (existing.some(atm => atm.id !== matched?.id && key(atm.atm_name) === name)) throw new Error("Another ATM already has this name.");
      const payload: AtmPayload = { bank: cells.bank, atm_name: cells.atm_name };
      for (const field of ATM_FIELDS) if (headers.includes(field) && field !== "bank" && field !== "atm_name") payload[field] = cells[field] || null;
      if (headers.includes("is_active")) {
        if (!/^(true|false)$/i.test(cells.is_active)) throw new Error("is_active must be TRUE or FALSE.");
        payload.is_active = cells.is_active.toLowerCase() === "true";
      } else if (!matched) payload.is_active = false;
      validateAtm(payload);
      return { id: matched?.id, row, payload };
    } catch (error) { throw new Error(`Row ${row}: ${error instanceof Error ? error.message : "Invalid ATM."}`); }
  });
}

export function downloadAtmCsv(atms: Atm[], filename: string) {
  const url = URL.createObjectURL(new Blob([exportAtmCsv(atms)], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = filename;
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}