import { describe, expect, it } from "vitest";
import {
  cleanSchedulePairs,
  parseScheduleCells,
  readSchedulePairs,
  scheduleCsvPatch,
  schedulePayload,
  serializeScheduleCells,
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
