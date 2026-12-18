import { describe, expect, it } from "vitest";
import { formatClock, formatClockRange, formatHoursText, parseClock } from "./clockTime";

describe("24-hour time", () => {
  it("shows HH:MM with a leading zero and no AM or PM", () => {
    expect(formatClock("09:00")).toBe("09:00");
    expect(formatClock("16:00")).toBe("16:00");
    expect(formatClock("21:30")).toBe("21:30");
    expect(formatClock("7:30")).toBe("07:30");
    expect(formatClock("7.30")).toBe("07:30");
    expect(formatClock("9")).toBe("09:00");
    expect(formatClock("19:00:00")).toBe("19:00");
  });

  it("shows midnight as 00:00 and noon as 12:00", () => {
    expect(formatClock("00:00")).toBe("00:00");
    expect(formatClock("0:00")).toBe("00:00");
    expect(formatClock("12:00")).toBe("12:00");
  });

  it("returns words and unreadable text exactly as typed", () => {
    expect(formatClock("Late")).toBe("Late");
    expect(formatClock("17:000")).toBe("17:000");
    expect(formatClock("25:00")).toBe("25:00");
    expect(formatClock(null)).toBe("");
    expect(parseClock("Late")).toBeNull();
    expect(parseClock("")).toBeNull();
  });

  it("joins a range with a spaced hyphen", () => {
    expect(formatClockRange("9:00", "16:00")).toBe("09:00 - 16:00");
    expect(formatClockRange("19:00", "Late")).toBe("19:00 - Late");
    expect(formatClockRange("19:00", "19:00")).toBe("19:00");
    expect(formatClockRange("19:00", null)).toBe("19:00");
  });

  it("tidies a whole hours cell and leaves its words alone", () => {
    expect(formatHoursText("8:00–17:00")).toBe("08:00 - 17:00");
    expect(formatHoursText("08:00 – 17:00")).toBe("08:00 - 17:00");
    expect(formatHoursText("08:00 - 13:00, 14:00 - 17:00")).toBe("08:00 - 13:00, 14:00 - 17:00");
    expect(formatHoursText("Closed")).toBe("Closed");
    expect(formatHoursText("08:00 - 17:000")).toBe("08:00 - 17:000");
  });
});
