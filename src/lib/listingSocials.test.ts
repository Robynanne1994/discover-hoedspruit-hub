import { describe, it, expect } from "vitest";
import { listingSocialRows, listingWebsiteRows } from "./listingSocials";

describe("listingSocialRows", () => {
  it("lists Instagram first, then Facebook, then the other socials in order", () => {
    const rows = listingSocialRows({
      other_socials: ["https://tiktok.com/@farm", "https://wa.me/27821234567"],
      other_socials_labels: ["TikTok", "-"],
      facebook: "https://facebook.com/farm",
      instagram: "https://instagram.com/farm",
    });
    expect(rows.map((r) => r.label)).toEqual(["Instagram", "Facebook", "TikTok", "Social"]);
    expect(rows.map((r) => r.kind)).toEqual(["instagram", "facebook", "website", "website"]);
    expect(rows[0].href).toBe("https://instagram.com/farm");
    expect(rows[3].href).toBe("https://wa.me/27821234567");
  });

  it("ignores placeholders and notes that are not real links", () => {
    const rows = listingSocialRows({
      instagram: "-",
      facebook: "coming soon",
      other_socials: ["N/A", "", "https://youtube.com/@farm"],
      other_socials_labels: ["-", "-", "YouTube"],
    });
    expect(rows.map((r) => r.label)).toEqual(["YouTube"]);
    expect(rows[0].kind).toBe("website");
  });

  it("counts a social page saved in the website column as that social", () => {
    const rows = listingSocialRows({ website: "https://www.facebook.com/farm", website_label: "" });
    expect(rows.map((r) => r.label)).toEqual(["Facebook"]);
    expect(rows[0].kind).toBe("facebook");
    expect(listingWebsiteRows({ website: "https://www.facebook.com/farm" })).toEqual([]);
  });

  it("keeps the saved label when the website column names the page", () => {
    const rows = listingSocialRows({ website: "https://instagram.com/farm", website_label: "Our Instagram" });
    expect(rows.map((r) => r.label)).toEqual(["Our Instagram"]);
  });

  it("shows a page saved in two columns only once", () => {
    const rows = listingSocialRows({
      facebook: "https://facebook.com/farm",
      website: "https://facebook.com/farm",
      other_socials: ["https://facebook.com/farm"],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].kind).toBe("facebook");
  });

  it("gives a social page in the other list its own glyph kind", () => {
    const rows = listingSocialRows({ other_socials: ["https://instagram.com/farm"], other_socials_labels: ["-"] });
    expect(rows[0].kind).toBe("instagram");
    expect(rows[0].label).toBe("Social");
  });
});

describe("listingWebsiteRows", () => {
  it("keeps plain websites and drops social pages", () => {
    const rows = listingWebsiteRows({
      website: "https://hoedspruit.co.za",
      website_label: "",
      additional_websites: ["https://instagram.com/farm", "https://menu.co.za"],
      additional_website_labels: ["", "Menu"],
    });
    expect(rows).toEqual([
      { label: "Website", href: "https://hoedspruit.co.za" },
      { label: "Menu", href: "https://menu.co.za" },
    ]);
  });

  it("returns nothing when there is no usable website", () => {
    expect(listingWebsiteRows({ website: "-" })).toEqual([]);
    expect(listingWebsiteRows({})).toEqual([]);
  });
});
