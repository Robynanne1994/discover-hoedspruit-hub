// Event prices are stored as three fields (From, currency, amount). The
// backend writes the events.price text from them on every save, so nothing
// here builds that text: this module only validates and maps the fields for
// the admin forms and the events sheet.

export const EVENT_PRICE_CURRENCIES = ["ZAR", "USD", "GBP", "EUR", "CHF"] as const;
export type EventPriceCurrency = (typeof EVENT_PRICE_CURRENCIES)[number];

export const EVENT_PRICE_PREFIX = "From";

/** The sheet columns, in the order they appear. */
export const EVENT_PRICE_CSV_COLUMNS = ["price_prefix", "price_currency", "price_amount"] as const;

export interface EventPriceFields {
  price_prefix: typeof EVENT_PRICE_PREFIX | null;
  price_currency: EventPriceCurrency | null;
  price_amount: number | null;
}

export const EMPTY_EVENT_PRICE: EventPriceFields = { price_prefix: null, price_currency: null, price_amount: null };

type Result = { fields: EventPriceFields; error?: undefined } | { error: string; fields?: undefined };

const clean = (v: unknown): string => (v == null ? "" : String(v).trim());

const CURRENCY_LIST = "ZAR, USD, GBP, EUR or CHF";

/** A plain number only: digits with up to two decimals. No symbols, spaces or commas. */
export function parseEventPriceAmount(raw: unknown): number | null | "invalid" {
  const s = clean(raw);
  if (!s) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return "invalid";
  return Number(s);
}

/** Validates the three values, whether typed in a form or read from a sheet. */
export function parseEventPriceFields(prefix: unknown, currency: unknown, amount: unknown): Result {
  const p = clean(prefix);
  const c = clean(currency).toUpperCase();
  const amountText = clean(amount);
  const a = parseEventPriceAmount(amount);

  if (p && p.toLowerCase() !== "from") return { error: `Price prefix "${p}" is not valid. Use From or leave it blank` };
  if (c && !(EVENT_PRICE_CURRENCIES as readonly string[]).includes(c)) {
    return { error: `Currency "${clean(currency)}" is not valid. Use ${CURRENCY_LIST}` };
  }
  if (a === "invalid") return { error: `Amount "${amountText}" is not valid. Use numbers only, for example 550` };
  if (a === null) {
    if (p || c) return { error: "A price prefix or currency needs an amount" };
    return { fields: EMPTY_EVENT_PRICE };
  }
  if (!c) return { error: `Amount ${amountText} needs a currency. Use ${CURRENCY_LIST}` };
  return { fields: { price_prefix: p ? EVENT_PRICE_PREFIX : null, price_currency: c as EventPriceCurrency, price_amount: a } };
}

export type LegacyPrice =
  | { kind: "blank" }
  | { kind: "fields"; fields: EventPriceFields }
  | { kind: "text"; text: string };

/** Reads an old sheet's single price cell: "Free", "R150" and "From R550" become fields; other wording stays typed text. */
export function parseLegacyEventPrice(raw: unknown): LegacyPrice {
  const s = clean(raw);
  if (!s) return { kind: "blank" };
  if (/^free$/i.test(s)) return { kind: "fields", fields: { price_prefix: null, price_currency: "ZAR", price_amount: 0 } };
  const m = s.match(/^(from\s+)?R?\s?(\d[\d, ]*(?:\.\d{1,2})?)$/i);
  if (m) {
    const amount = Number(m[2].replace(/[, ]/g, ""));
    if (Number.isFinite(amount)) {
      return { kind: "fields", fields: { price_prefix: m[1] ? EVENT_PRICE_PREFIX : null, price_currency: "ZAR", price_amount: amount } };
    }
  }
  return { kind: "text", text: s };
}

type CsvPatch = { patch: Record<string, unknown>; error?: undefined } | { error: string; patch?: undefined };

/**
 * What a sheet row changes about an event's price.
 * - New columns present: the three fields (blank cells clear an amount).
 * - Only the old price column: fields where it reads as a rand price or Free, otherwise the typed text.
 * - No price columns at all: nothing, so existing prices are never blanked.
 */
export function eventPriceCsvPatch(
  headers: string[],
  row: Record<string, string | undefined>,
  existingPrice?: string | null,
): CsvPatch {
  const hasNew = EVENT_PRICE_CSV_COLUMNS.some((h) => headers.includes(h));
  if (hasNew) {
    const parsed = parseEventPriceFields(row.price_prefix, row.price_currency, row.price_amount);
    return parsed.error !== undefined ? { error: parsed.error } : { patch: { ...parsed.fields } };
  }
  if (!headers.includes("price")) return { patch: {} };
  const legacy = parseLegacyEventPrice(row.price);
  if (legacy.kind === "fields") return { patch: { ...legacy.fields } };
  if (legacy.kind === "blank") return { patch: { ...EMPTY_EVENT_PRICE, price: null } };
  // Wording the event already shows is not a change.
  if (legacy.text === clean(existingPrice)) return { patch: {} };
  return { patch: { ...EMPTY_EVENT_PRICE, price: legacy.text } };
}

/** The three sheet cells for an event; blank when it has no amount yet. */
export function eventPriceCsvCells(e: { price_prefix?: string | null; price_currency?: string | null; price_amount?: number | string | null }) {
  const hasAmount = e.price_amount != null && clean(e.price_amount) !== "";
  return {
    price_prefix: hasAmount ? e.price_prefix ?? "" : "",
    price_currency: hasAmount ? e.price_currency ?? "" : "",
    price_amount: hasAmount ? String(e.price_amount) : "",
  };
}

/** The fields an admin form saves. Throws a readable message when the entry is not valid. */
export function eventPriceFormPayload(form: { price_prefix?: unknown; price_currency?: unknown; price_amount?: unknown }): EventPriceFields {
  // A form with no amount saves no prefix or currency either.
  if (parseEventPriceAmount(form.price_amount) === null) return EMPTY_EVENT_PRICE;
  const parsed = parseEventPriceFields(form.price_prefix, form.price_currency, form.price_amount);
  if (parsed.error !== undefined) throw new Error(parsed.error);
  return parsed.fields;
}
