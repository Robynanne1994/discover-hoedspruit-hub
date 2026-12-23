import { describe, expect, it } from "vitest";
import {
  eventPriceCsvCells,
  eventPriceCsvPatch,
  eventPriceFormPayload,
  parseEventPriceFields,
  parseLegacyEventPrice,
} from "./eventPriceFields";

const NONE = { price_prefix: null, price_currency: null, price_amount: null };

describe("event price fields", () => {
  it("accepts From, a listed currency and a plain number", () => {
    expect(parseEventPriceFields("from", "usd", "3595")).toEqual({
      fields: { price_prefix: "From", price_currency: "USD", price_amount: 3595 },
    });
    expect(parseEventPriceFields("", "ZAR", "0")).toEqual({
      fields: { price_prefix: null, price_currency: "ZAR", price_amount: 0 },
    });
    expect(parseEventPriceFields("", "", "")).toEqual({ fields: NONE });
  });

  it("refuses an amount without a currency", () => {
    expect(parseEventPriceFields("", "", "550").error).toMatch(/needs a currency/);
  });

  it("refuses a currency outside the five", () => {
    expect(parseEventPriceFields("", "AUD", "550").error).toMatch(/Currency "AUD" is not valid/);
  });

  it("refuses an amount that is not a plain number", () => {
    for (const bad of ["R550", "1,5k", "25,000", "-5", "abc"]) {
      expect(parseEventPriceFields("", "ZAR", bad).error).toMatch(/Amount ".*" is not valid/);
    }
  });

  it("refuses a prefix other than From, and a prefix or currency with no amount", () => {
    expect(parseEventPriceFields("About", "ZAR", "550").error).toMatch(/prefix/);
    expect(parseEventPriceFields("From", "", "").error).toMatch(/needs an amount/);
    expect(parseEventPriceFields("", "USD", "").error).toMatch(/needs an amount/);
  });
});

describe("old price cells", () => {
  it("reads rand and free prices into fields", () => {
    expect(parseLegacyEventPrice("Free")).toEqual({ kind: "fields", fields: { price_prefix: null, price_currency: "ZAR", price_amount: 0 } });
    expect(parseLegacyEventPrice("R150")).toEqual({ kind: "fields", fields: { price_prefix: null, price_currency: "ZAR", price_amount: 150 } });
    expect(parseLegacyEventPrice("From R25,000")).toEqual({ kind: "fields", fields: { price_prefix: "From", price_currency: "ZAR", price_amount: 25000 } });
  });

  it("keeps other wording as typed text", () => {
    expect(parseLegacyEventPrice("Enquire Pricing Through Host")).toEqual({ kind: "text", text: "Enquire Pricing Through Host" });
    expect(parseLegacyEventPrice("R50–R100")).toEqual({ kind: "text", text: "R50–R100" });
    expect(parseLegacyEventPrice("  ")).toEqual({ kind: "blank" });
  });
});

describe("events sheet price columns", () => {
  it("leaves prices alone when the sheet has no price columns", () => {
    expect(eventPriceCsvPatch(["title", "date"], { title: "A" }, "R150")).toEqual({ patch: {} });
  });

  it("uses the three new columns and never writes the price text itself", () => {
    const headers = ["title", "price_prefix", "price_currency", "price_amount"];
    expect(eventPriceCsvPatch(headers, { price_prefix: "From", price_currency: "ZAR", price_amount: "550" })).toEqual({
      patch: { price_prefix: "From", price_currency: "ZAR", price_amount: 550 },
    });
    expect(eventPriceCsvPatch(headers, { price_prefix: "", price_currency: "", price_amount: "" }, "Enquire")).toEqual({ patch: NONE });
    expect(eventPriceCsvPatch(headers, { price_currency: "XYZ", price_amount: "5" }).error).toMatch(/Currency/);
  });

  it("still accepts an old sheet with a price column", () => {
    const headers = ["title", "price"];
    expect(eventPriceCsvPatch(headers, { price: "From R550" })).toEqual({
      patch: { price_prefix: "From", price_currency: "ZAR", price_amount: 550 },
    });
    expect(eventPriceCsvPatch(headers, { price: "Enquire" }, "R150")).toEqual({ patch: { ...NONE, price: "Enquire" } });
    expect(eventPriceCsvPatch(headers, { price: "From ± R64,200" }, "From ± R64,200")).toEqual({ patch: {} });
    expect(eventPriceCsvPatch(headers, { price: "" }, "R150")).toEqual({ patch: { ...NONE, price: null } });
  });

  it("exports blank cells for an event with no amount", () => {
    expect(eventPriceCsvCells({ price_prefix: null, price_currency: null, price_amount: null })).toEqual({ price_prefix: "", price_currency: "", price_amount: "" });
    expect(eventPriceCsvCells({ price_prefix: "From", price_currency: "USD", price_amount: 3595 })).toEqual({ price_prefix: "From", price_currency: "USD", price_amount: "3595" });
  });
});

describe("admin form price", () => {
  it("saves nothing when the amount is blank and throws on a bad entry", () => {
    expect(eventPriceFormPayload({ price_prefix: "From", price_currency: "USD", price_amount: "" })).toEqual(NONE);
    expect(eventPriceFormPayload({ price_prefix: "From", price_currency: "USD", price_amount: 3595 })).toEqual({ price_prefix: "From", price_currency: "USD", price_amount: 3595 });
    expect(() => eventPriceFormPayload({ price_currency: "", price_amount: "12" })).toThrow(/currency/);
  });
});
