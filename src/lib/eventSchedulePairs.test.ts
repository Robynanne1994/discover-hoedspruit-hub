import { describe, expect, it } from "vitest";
import {
  cleanSchedulePairs,
  parseScheduleCells,
  readSchedulePairs,
  scheduleCsvPatch,
  schedulePayload,
  serializeScheduleCells,
  priceOptionsCsvPatch,
  priceOptionsPayload,
  readPriceOptionPairs,
  serializePriceOptionCells,
} from "./eventSchedulePairs";

describe("parseScheduleCells", () => {
  it("pairs labels and text by position", () => {
    expect(parseScheduleCells("Day 1|Day 2", "Arrival & welcome dinner|Morning yoga & game drive")).toEqual({
      mismatch: false,
      pairs: [
        { label: "Day 1", text: "Arrival & welcome dinner" },
        { label: "Day 2", text: "Morning yoga & game drive" },
      ],
    });
  });

  it("trims, treats - as empty and keeps the pair in place", () => {
    expect(parseScheduleCells(" Day 1 | - |Day 3", "-| Free time |Departure").pairs).toEqual([
      { label: "Day 1", text: "" },
      { label: "", text: "Free time" },
      { label: "Day 3", text: "Departure" },
    ]);
  });

  it("drops a pair only when both sides are empty", () => {
    expect(parseScheduleCells("Day 1|-|Day 3", "One||Three").pairs).toEqual([
      { label: "Day 1", text: "One" },
      { label: "Day 3", text: "Three" },
    ]);
    expect(parseScheduleCells("", "")).toEqual({ pairs: [], mismatch: false });
    expect(parseScheduleCells(undefined, undefined)).toEqual({ pairs: [], mismatch: false });
  });

  it("accepts a single row with no label", () => {
    expect(parseScheduleCells("", "Gates open at 08:00")).toEqual({
      mismatch: false,
      pairs: [{ label: "", text: "Gates open at 08:00" }],
    });
  });

  it("reports a mismatch when the part counts differ", () => {
    expect(parseScheduleCells("Day 1|Day 2", "Arrival").mismatch).toBe(true);
    expect(parseScheduleCells("", "One|Two").mismatch).toBe(true);
    expect(parseScheduleCells("Day 1|Day 2|Day 3", "One|Two").pairs).toEqual([]);
  });
});

describe("Price Options share schedule pairing without interpreting prices", () => {
  const columns = ["price_options_label", "price_options"];
  it("saves trimmed pairs at equal length, preserving a missing side and dropping empty rows", () => {
    expect(priceOptionsPayload([{ label: " Adults ", text: " $250 " }, { label: "", text: "R120" }, { label: "Pensioners", text: "" }, { label: " ", text: "" }])).toEqual({ price_options_label: ["Adults", "", "Pensioners"], price_options: ["$250", "R120", ""] });
    expect(priceOptionsPayload(null)).toEqual({ price_options_label: [], price_options: [] });
  });
  it("reads missing, null and unequal arrays safely", () => {
    expect(readPriceOptionPairs(null)).toEqual([]);
    expect(readPriceOptionPairs({})).toEqual([]);
    expect(readPriceOptionPairs({ price_options_label: null, price_options: null })).toEqual([]);
    expect(readPriceOptionPairs({ price_options_label: ["Adults"], price_options: ["R250", "R120"] })).toEqual([{ label: "Adults", text: "R250" }, { label: "", text: "R120" }]);
  });
  it("exports empty sides as -, sanitises pipes and leaves empty cells blank", () => {
    expect(serializePriceOptionCells([{ label: "Adults|Rooms", text: "R250" }, { label: "", text: "R120" }, { label: "Pensioners", text: "" }])).toEqual({ price_options_label: "Adults Rooms|-|Pensioners", price_options: "R250|R120|-" });
    expect(serializePriceOptionCells([])).toEqual({ price_options_label: "", price_options: "" });
  });
  it("imports by position, trims, drops only fully empty pairs and never converts", () => {
    expect(priceOptionsCsvPatch(columns, { price_options_label: " Adults | - | - | Pensioners ", price_options: " $250 | R120 | - | - " })).toEqual({ patch: { price_options_label: ["Adults", "", "Pensioners"], price_options: ["$250", "R120", ""] } });
  });
  it("preserves existing options when neither column is supplied", () => {
    expect(priceOptionsCsvPatch(["title"], { title: "A" })).toEqual({ patch: {} });
  });
  it.each(columns)("preserves existing options and names both columns when only %s is supplied", (column) => {
    const result = priceOptionsCsvPatch([column], { [column]: "Adults" });
    expect(result.patch).toEqual({});
    expect(result.warning).toContain("price_options_label");
    expect(result.warning).toContain("price_options");
    expect(result.warning).toContain("Price Options left unchanged");
  });
  it("preserves existing options and names counts on mismatched cells", () => {
    const result = priceOptionsCsvPatch(columns, { price_options_label: "Adults|Children", price_options: "R250" });
    expect(result.patch).toEqual({});
    expect(result.warning).toContain("price_options_label has 2 part(s) and price_options has 1");
  });
  it("clears options when both supplied cells are blank", () => {
    expect(priceOptionsCsvPatch(columns, { price_options_label: "", price_options: "" })).toEqual({ patch: { price_options_label: [], price_options: [] } });
  });
});

describe("serializeScheduleCells", () => {
  it("joins with | and no spaces, with - for an empty side", () => {
    expect(
      serializeScheduleCells([
        { label: "Day 1", text: "Arrival" },
        { label: "", text: "Free time" },
        { label: "Day 3", text: "" },
      ]),
    ).toEqual({ schedule_label: "Day 1|-|Day 3", schedule: "Arrival|Free time|-" });
  });

  it("leaves both cells blank when there is no schedule", () => {
    expect(serializeScheduleCells([])).toEqual({ schedule_label: "", schedule: "" });
    expect(serializeScheduleCells([{ label: " ", text: "" }])).toEqual({ schedule_label: "", schedule: "" });
    expect(serializeScheduleCells(null)).toEqual({ schedule_label: "", schedule: "" });
  });

  it("replaces a | inside a value with a space", () => {
    expect(serializeScheduleCells([{ label: "AM|PM", text: "Yoga|Brunch" }])).toEqual({
      schedule_label: "AM PM",
      schedule: "Yoga Brunch",
    });
  });

  it("round-trips through the sheet", () => {
    const pairs = [
      { label: "Day 1", text: "Arrival\nWelcome dinner" },
      { label: "", text: "Free time" },
    ];
    const cells = serializeScheduleCells(pairs);
    expect(parseScheduleCells(cells.schedule_label, cells.schedule).pairs).toEqual(pairs);
  });
});

describe("saving and reading", () => {
  it("cleans pairs: trims and drops fully empty rows", () => {
    expect(cleanSchedulePairs([{ label: " Day 1 ", text: " Arrival " }, { label: "", text: "  " }, { label: "Day 2" }])).toEqual([
      { label: "Day 1", text: "Arrival" },
      { label: "Day 2", text: "" },
    ]);
    expect(cleanSchedulePairs(undefined)).toEqual([]);
  });

  it("saves both lists at the same length, never null", () => {
    expect(schedulePayload([{ label: "Day 1", text: "" }, { label: "", text: "Departure" }, { label: "", text: "" }])).toEqual({
      schedule_label: ["Day 1", ""],
      schedule: ["", "Departure"],
    });
    expect(schedulePayload(null)).toEqual({ schedule_label: [], schedule: [] });
  });

  it("reads pairs from an event row, safe when columns are missing or null", () => {
    expect(readSchedulePairs({ schedule_label: ["Day 1", ""], schedule: ["Arrival", "Free time"] })).toEqual([
      { label: "Day 1", text: "Arrival" },
      { label: "", text: "Free time" },
    ]);
    expect(readSchedulePairs({ schedule_label: ["Day 1"], schedule: ["Arrival", "Departure"] })).toEqual([
      { label: "Day 1", text: "Arrival" },
      { label: "", text: "Departure" },
    ]);
    expect(readSchedulePairs({})).toEqual([]);
    expect(readSchedulePairs({ schedule_label: null, schedule: null })).toEqual([]);
    expect(readSchedulePairs(null)).toEqual([]);
  });
});

describe("scheduleCsvPatch", () => {
  it("changes nothing when neither column is in the file", () => {
    expect(scheduleCsvPatch(["title", "notes"], { title: "A" })).toEqual({ patch: {} });
  });

  it("writes both lists when the cells match", () => {
    expect(scheduleCsvPatch(["schedule_label", "schedule"], { schedule_label: "Day 1|-", schedule: "Arrival|Departure" })).toEqual({
      patch: { schedule_label: ["Day 1", ""], schedule: ["Arrival", "Departure"] },
    });
  });

  it("clears the schedule when both cells are blank", () => {
    expect(scheduleCsvPatch(["schedule_label", "schedule"], { schedule_label: "", schedule: "" })).toEqual({
      patch: { schedule_label: [], schedule: [] },
    });
  });

  it("leaves the schedule alone with a message on a mismatch", () => {
    const r = scheduleCsvPatch(["schedule_label", "schedule"], { schedule_label: "Day 1|Day 2", schedule: "Arrival" });
    expect(r.patch).toEqual({});
    expect(r.warning).toContain("schedule_label has 2 part(s) and schedule has 1");
  });

  it("leaves the schedule alone with a message when only one column is in the file", () => {
    const r = scheduleCsvPatch(["schedule"], { schedule: "Arrival" });
    expect(r.patch).toEqual({});
    expect(r.warning).toContain("schedule but not schedule_label");
  });
});
