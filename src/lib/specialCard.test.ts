import { describe, expect, it } from "vitest";
import { specialCard, specialImage, specialSavedBar, SPECIAL_OFFER_INK } from "@/lib/specialCard";
import { MUTED } from "@/lib/type";
import { getSpecialBadge, getSpecialBadgeExcluding, specialBadgeTone } from "@/lib/specialBadge";

// Every specials surface renders the same three slots off this model, so these
// tests are what stops the homepage rail and the specials list drifting apart.
describe("specialCard", () => {
  it("keeps the badge off a claim the value bar already makes", () => {
    const card = specialCard({ discount_type: "percent_off", discount_value: 20 });
    expect(card.value).toEqual({ kind: "deal", text: "20% Off" });
    expect(card.badge.text).toBe("Special");
  });

  it("does the same for an amount-off deal", () => {
    const card = specialCard({ discount_type: "amount_off", discount_value: 50 });
    expect(card.value).toEqual({ kind: "deal", text: "Save R50" });
    expect(card.badge.text).toBe("Special");
  });

  it("keeps a badge that says something the value bar does not", () => {
    const card = specialCard({ day_of_week: "Tuesday", discount_type: "percent_off", discount_value: 20 });
    expect(card.badge.text).toBe("Tuesday Special");
    expect(card.value).toEqual({ kind: "deal", text: "20% Off" });
  });

  it("shortens the badge for a special that runs on two days", () => {
    // "Wednesday & Thursday Special" would outgrow the pill it sits in.
    expect(specialCard({ day_of_week: ["Wednesday", "Thursday"] }).badge.text).toBe("Wed & Thu Special");
  });

  it("steps the badge back when it would repeat the savings accent", () => {
    const card = specialCard({
      price: "R70",
      original_price: "R95",
      discount_type: "amount_off",
      discount_value: 25,
    });
    expect(card.saving).toBe("Save R25");
    expect(card.badge.text).toBe("Special");
  });

  it("always produces a badge so no card in a grid loses its pill", () => {
    expect(specialCard({}).badge.text).toBe("Special");
  });

  it("reads discount wording as the loud tone and everything else as quiet", () => {
    expect(specialCard({ badge_override: "30% Off" }).badge.tone).toBe("discount");
    expect(specialCard({ badge_override: "Buy 2 Get 1 Free" }).badge.tone).toBe("discount");
    expect(specialCard({ day_of_week: "Tuesday" }).badge.tone).toBe("neutral");
    expect(specialCard({ badge_override: "Winter Package" }).badge.tone).toBe("neutral");
  });

  it("carries the money and the time line together", () => {
    const card = specialCard({ price: "R85", price_label: "per plate", card_footer_text: "Every Sunday" });
    expect(card.value).toMatchObject({ kind: "price", price: "R85", note: "per plate" });
    expect(card.meta).toEqual({ text: "Every Sunday", urgent: false });
  });
});

describe("specialImage", () => {
  const row = {
    image_url: "list.jpg",
    homepage_image_url: "home.jpg",
    detail_image_url: "detail.jpg",
    saved_image_url: "saved.jpg",
  };

  it("prefers the crop made for the surface", () => {
    expect(specialImage(row, "home")).toBe("home.jpg");
    expect(specialImage(row, "list")).toBe("list.jpg");
    expect(specialImage(row, "saved")).toBe("saved.jpg");
    expect(specialImage(row, "detail")).toBe("detail.jpg");
  });

  it("falls back through the other images rather than showing nothing", () => {
    expect(specialImage({ detail_image_url: "detail.jpg" }, "home")).toBe("detail.jpg");
    expect(specialImage({ homepage_image_url: "home.jpg" }, "list")).toBe("home.jpg");
    expect(specialImage({ saved_image_url: "  " }, "saved")).toBeNull();
  });

  it("has no image to offer when every column is empty", () => {
    expect(specialImage({}, "list")).toBeNull();
  });
});

describe("getSpecialBadgeExcluding", () => {
  it("matches getSpecialBadge when there is nothing to avoid", () => {
    const s = { day_of_week: "Friday" };
    expect(getSpecialBadgeExcluding(s, null)).toBe(getSpecialBadge(s));
  });

  it("always honours a hand-set badge override, even when it repeats the value bar", () => {
    expect(getSpecialBadgeExcluding({ badge_override: "20% Off" }, "20% off")).toBe("20% Off");
  });

  it("steps auto-generated labels aside when they repeat the value bar", () => {
    expect(getSpecialBadgeExcluding({ discount_type: "percent_off", discount_value: 20 }, "20% off")).toBe("Special");
  });

  it("keeps the generic label rather than returning nothing", () => {
    expect(getSpecialBadgeExcluding({}, "Special")).toBe("Special");
  });
});

describe("specialBadgeTone", () => {
  it("treats an empty label as quiet", () => {
    expect(specialBadgeTone(null)).toBe("neutral");
  });
});

// The saved grid puts a strip at the foot of every card. A deal used to get one
// only when it had an end date, so these tests hold the rule that it always
// answers with something.
describe("specialSavedBar", () => {
  it("gives an ongoing deal with no dates a bar of its own", () => {
    expect(specialSavedBar({ card_deal_text: "2 for 1" })).toEqual({
      head: "2 for 1",
      state: "calm",
    });
  });

  it("leads with the price and nothing beside it", () => {
    expect(specialSavedBar({ price: "R150", day_of_week: "Wednesday" })).toEqual({
      head: "R150",
      state: "calm",
    });
  });

  it("marks a deal inside its final week urgent", () => {
    const soon = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    const bar = specialSavedBar({ price: "R150", valid_until: soon });
    expect(bar.state).toBe("urgent");
    expect(bar.head).toBe("R150");
  });

  it("says Ended once the last day has passed", () => {
    expect(specialSavedBar({ price: "R150", valid_until: "2020-01-02" })).toEqual({
      head: "Ended",
      state: "ended",
    });
  });

  it("carries the dates alone when the deal has no offer text", () => {
    expect(specialSavedBar({ valid_until: "2030-08-12" })).toEqual({
      head: "Until 12 Aug",
      state: "calm",
    });
  });
});

describe("special card footer colours", () => {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  it("keeps the offer line and the crossed-out price readable on the footer", () => {
    expect(SPECIAL_OFFER_INK).toBe("#A3472A");
    expect(contrast(SPECIAL_OFFER_INK, "#F7F2E6")).toBeGreaterThanOrEqual(4.5);
    expect(MUTED).toBe("#5F5E52");
    expect(contrast(MUTED, "#F7F2E6")).toBeGreaterThanOrEqual(4.5);
  });
});
