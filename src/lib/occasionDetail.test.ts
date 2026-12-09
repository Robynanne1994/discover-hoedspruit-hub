import { describe, expect, it } from "vitest";
import {
  formatIsoDateLong,
  getOccasionBookingRows,
  getOccasionMenuLinks,
  getOccasionStatus,
  getOccasionTimeSlots,
  isOccasionBookingClosed,
  matchListingIdByTitle,
  occasionStatusLabel,
  parseMenuLines,
} from "./occasionDetail";

describe("occasionDetail", () => {
  it("pairs multiple menu links with their custom titles", () => {
    expect(getOccasionMenuLinks({ menu_link: "https://example.com/lunch|example.com/dinner", menu_link_label: "Lunch Menu|Dinner Menu" })).toEqual([
      { href: "https://example.com/lunch", label: "Lunch Menu" },
      { href: "https://example.com/dinner", label: "Dinner Menu" },
    ]);
  });
  it("keeps menu labels aligned around blank links and defaults unlabelled menus", () => {
    expect(getOccasionMenuLinks({ menu_link: "https://example.com/lunch||https://example.com/dinner", menu_link_label: "|Unused|Dinner Menu" })).toEqual([
      { href: "https://example.com/lunch", label: "View Full Menu" },
      { href: "https://example.com/dinner", label: "Dinner Menu" },
    ]);
    expect(getOccasionMenuLinks({ menu_link: "https://example.com/menu" })).toEqual([{ href: "https://example.com/menu", label: "View Full Menu" }]);
  });
  it("classifies upcoming, happening today, and past by Johannesburg date", () => {
    expect(getOccasionStatus({ start_date: "2026-12-25", end_date: "2026-12-25" }, "2026-12-24")).toBe("upcoming");
    expect(getOccasionStatus({ start_date: "2026-12-25", end_date: "2026-12-25" }, "2026-12-25")).toBe("today");
    expect(getOccasionStatus({ start_date: "2026-12-25", end_date: "2026-12-25" }, "2026-12-26")).toBe("past");
    expect(occasionStatusLabel("upcoming")).toBe("Upcoming");
    expect(occasionStatusLabel("today")).toBe("Happening Today");
    expect(occasionStatusLabel("past")).toBe("Occasion has Passed");
  });

  it("closes bookings after booking_deadline or once the occasion has passed", () => {
    const occasion = { start_date: "2026-12-25", end_date: "2026-12-25", booking_deadline: "2026-12-22" };
    expect(isOccasionBookingClosed(occasion, "2026-12-22")).toBe(false);
    expect(isOccasionBookingClosed(occasion, "2026-12-23")).toBe(true);
    expect(isOccasionBookingClosed({ start_date: "2026-12-25", end_date: "2026-12-25" }, "2026-12-26")).toBe(true);
  });

  it("formats time slots with label and time", () => {
    expect(
      getOccasionTimeSlots({
        time_slot_labels: ["Lunch", "Dinner"],
        time_slots: ["12:00 - 15:00", "17:00 - 20:00"],
      }),
    ).toEqual(["Lunch: 12:00 - 15:00", "Dinner: 17:00 - 20:00"]);
  });

  it("builds booking rows from parallel arrays", () => {
    const rows = getOccasionBookingRows({
      booking_links: ["27740142118", "082 907 5982"],
      booking_link_types: ["whatsapp", "phone"],
      booking_link_labels: ["Book via WhatsApp", "Phone to Book"],
    });
    expect(rows).toEqual([
      { link: "27740142118", label: "Book via WhatsApp", href: "https://wa.me/27740142118", type: "whatsapp", external: true },
      { link: "082 907 5982", label: "Phone to Book", href: "tel:0829075982", type: "phone", external: false },
    ]);
  });

  it("parses **bold** menu headings and keeps line breaks", () => {
    expect(parseMenuLines("**Starters:**\nTuna Ceviche\n\n**Mains:**\nLamb with **mint**")).toEqual([
      { kind: "heading", text: "Starters:" },
      { kind: "line", segments: [{ text: "Tuna Ceviche", bold: false }] },
      { kind: "blank" },
      { kind: "heading", text: "Mains:" },
      { kind: "line", segments: [{ text: "Lamb with ", bold: false }, { text: "mint", bold: true }] },
    ]);
  });

  it("formats ISO dates and matches linked listing titles case-insensitively", () => {
    expect(formatIsoDateLong("2026-12-22")).toBe("22 December 2026");
    const map = new Map([["blue mountain", "abc-123"]]);
    expect(matchListingIdByTitle("  Blue Mountain ", map)).toBe("abc-123");
    expect(matchListingIdByTitle("Unknown", map)).toBeNull();
  });
});