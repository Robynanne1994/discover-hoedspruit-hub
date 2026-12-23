// An event's schedule is stored as two lists of the same length:
// schedule_label[i] belongs to schedule[i]. A missing label or text is an
// empty string in its place, so the pairs never shift. This module owns that
// pairing for the admin forms, the events sheet and the event page.
// (eventSchedule.ts is unrelated: it handles performances and recurrence.)

export interface SchedulePair {
  label: string;
  text: string;
}

export const PRICE_OPTIONS_CSV_COLUMNS = ["price_options_label", "price_options"] as const;

export const SCHEDULE_CSV_COLUMNS = ["schedule_label", "schedule"] as const;

const clean = (v: unknown): string => (v == null ? "" : String(v).trim());

/** One sheet part: trimmed, with a lone "-" meaning empty. */
const part = (v: string): string => {
  const t = v.trim();
  return t === "-" ? "" : t;
};

const splitCell = (cell: unknown): string[] => (cell == null ? "" : String(cell)).split("|").map(part);

/** Trims every pair and drops the ones where both sides are empty. */
export function cleanSchedulePairs(pairs: readonly Partial<SchedulePair>[] | null | undefined): SchedulePair[] {
  if (!Array.isArray(pairs)) return [];
  return pairs
    .map((p) => ({ label: clean(p?.label), text: clean(p?.text) }))
    .filter((p) => p.label || p.text);
}

/** The two columns to save: always arrays, always the same length, never null. */
export function schedulePayload(pairs: readonly Partial<SchedulePair>[] | null | undefined): {
  schedule_label: string[];
  schedule: string[];
} {
  const values = pairPayload(pairs, SCHEDULE_CSV_COLUMNS);
  return { schedule_label: values.schedule_label, schedule: values.schedule };
}

/** Reads the pairs from an event row; safe when the columns are missing or null. */
export function readSchedulePairs(row: { schedule_label?: unknown; schedule?: unknown } | null | undefined): SchedulePair[] {
  return readPairs(row?.schedule_label, row?.schedule);
}

function readPairs(labelValues: unknown, textValues: unknown): SchedulePair[] {
  const labels = Array.isArray(labelValues) ? labelValues : [];
  const texts = Array.isArray(textValues) ? textValues : [];
  const out: SchedulePair[] = [];
  for (let i = 0; i < Math.max(labels.length, texts.length); i++) {
    out.push({ label: clean(labels[i]), text: clean(texts[i]) });
  }
  return cleanSchedulePairs(out);
}

/**
 * Reads the two sheet cells. Both are split on "|" and paired by position.
 * A blank cell counts as one empty part, so a one-row schedule with no label
 * still pairs up. A different number of parts is a mismatch.
 */
export function parseScheduleCells(labelCell: unknown, scheduleCell: unknown): { pairs: SchedulePair[]; mismatch: boolean } {
  const labels = splitCell(labelCell);
  const texts = splitCell(scheduleCell);
  if (labels.length !== texts.length) return { pairs: [], mismatch: true };
  return { pairs: cleanSchedulePairs(labels.map((label, i) => ({ label, text: texts[i] }))), mismatch: false };
}

const cellValue = (v: string): string => v.replace(/\|/g, " ").trim() || "-";

/** The two sheet cells: "|" between parts, no spaces, "-" for an empty side, both blank with no schedule. */
export function serializeScheduleCells(pairs: readonly Partial<SchedulePair>[] | null | undefined): {
  schedule_label: string;
  schedule: string;
} {
  const cells = serializePairCells(pairs);
  return { schedule_label: cells.label, schedule: cells.text };
}

type CsvPatch = { patch: Record<string, string[]>; warning?: string };

/**
 * What a sheet row changes about an event's schedule.
 * - Neither column in the file: nothing, the existing schedule stays.
 * - Only one of the two columns, or a different number of parts: nothing, with a message.
 * - Otherwise both lists, the same length.
 */
function serializePairCells(pairs: readonly Partial<SchedulePair>[] | null | undefined) {
  const cleaned = cleanSchedulePairs(pairs);
  return {
    label: cleaned.map((p) => cellValue(p.label)).join("|"),
    text: cleaned.map((p) => cellValue(p.text)).join("|"),
  };
}

function pairPayload(pairs: readonly Partial<SchedulePair>[] | null | undefined, columns: readonly [string, string]) {
  const cleaned = cleanSchedulePairs(pairs);
  return { [columns[0]]: cleaned.map((p) => p.label), [columns[1]]: cleaned.map((p) => p.text) };
}

function pairedCsvPatch(headers: readonly string[], row: Record<string, string | undefined>, columns: readonly [string, string], name: string): CsvPatch {
  const [label, text] = columns;
  const hasLabel = headers.includes(label);
  const hasText = headers.includes(text);
  if (!hasLabel && !hasText) return { patch: {} };
  if (hasLabel !== hasText) return {
    patch: {},
    warning: `The file has ${hasLabel ? label : text} but not ${hasLabel ? text : label}. ${name} left unchanged`,
  };
  const parsed = parseScheduleCells(row[label], row[text]);
  if (parsed.mismatch) return {
    patch: {},
    warning: `${label} has ${splitCell(row[label]).length} part(s) and ${text} has ${splitCell(row[text]).length}. They are matched by order, so both need the same number. ${name} left unchanged`,
  };
  return { patch: pairPayload(parsed.pairs, columns) };
}

export function scheduleCsvPatch(headers: readonly string[], row: Record<string, string | undefined>): CsvPatch {
  return pairedCsvPatch(headers, row, SCHEDULE_CSV_COLUMNS, "Schedule");
}

/** Price options are typed information only. No price parsing or conversion. */
export function priceOptionsPayload(pairs: readonly Partial<SchedulePair>[] | null | undefined): { price_options_label: string[]; price_options: string[] } {
  const values = pairPayload(pairs, PRICE_OPTIONS_CSV_COLUMNS);
  return { price_options_label: values.price_options_label, price_options: values.price_options };
}

export function readPriceOptionPairs(row: { price_options_label?: unknown; price_options?: unknown } | null | undefined): SchedulePair[] {
  return readPairs(row?.price_options_label, row?.price_options);
}

export function serializePriceOptionCells(pairs: readonly Partial<SchedulePair>[] | null | undefined): { price_options_label: string; price_options: string } {
  const cells = serializePairCells(pairs);
  return { price_options_label: cells.label, price_options: cells.text };
}

export function priceOptionsCsvPatch(headers: readonly string[], row: Record<string, string | undefined>): CsvPatch {
  return pairedCsvPatch(headers, row, PRICE_OPTIONS_CSV_COLUMNS, "Price Options");
}
