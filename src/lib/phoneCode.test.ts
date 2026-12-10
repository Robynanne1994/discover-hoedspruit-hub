import { describe, it, expect } from "vitest";
import { joinPhone, splitPhone } from "./phoneCode";

describe("a stored number as a dialling code and a number", () => {
  it("splits a plus-prefixed number into its code and the rest", () => {
    expect(splitPhone("+27 15 000 0000")).toEqual({ code: "+27", number: "15 000 0000" });
    expect(splitPhone("+27 82 123 4567")).toEqual({ code: "+27", number: "82 123 4567" });
    expect(splitPhone("+27 (15) 000 0000")).toEqual({ code: "+27", number: "(15) 000 0000" });
    expect(splitPhone("+44 20 7946 0958")).toEqual({ code: "+44", number: "20 7946 0958" });
  });

  it("leaves a number typed without a plus in the number box", () => {
    expect(splitPhone("015 000 0000")).toEqual({ code: "", number: "015 000 0000" });
    expect(splitPhone("082 123 4567")).toEqual({ code: "", number: "082 123 4567" });
    expect(splitPhone("0800 123 456")).toEqual({ code: "", number: "0800 123 456" });
    expect(splitPhone("")).toEqual({ code: "", number: "" });
  });

  it("keeps a code on its own when no number has been typed yet", () => {
    expect(splitPhone("+27")).toEqual({ code: "+27", number: "" });
  });

  it("writes the two boxes back into the one stored value", () => {
    expect(joinPhone("+27", "15 000 0000")).toBe("+27 15 000 0000");
    expect(joinPhone("", "015 000 0000")).toBe("015 000 0000");
    expect(joinPhone("+27", "")).toBe("+27");
    expect(joinPhone("", "")).toBe("");
  });

  it("round-trips the numbers the app already stores", () => {
    for (const raw of ["+27 15 000 0000", "+27 82 123 4567", "015 000 0000", "082 123 4567", "+27", ""]) {
      const parts = splitPhone(raw);
      expect(joinPhone(parts.code, parts.number)).toBe(raw.trim());
    }
  });
});
