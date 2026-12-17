import { describe, expect, it } from "vitest";
import { atmBankImageStoragePath, bankImageKey, findBankImage, uniqueBankNames } from "./atmBankImages";

const images = [
  { bank: "Standard Bank", image_url: "https://example.com/standard.png" },
  { bank: "Capitec", image_url: "https://example.com/capitec.png" },
];

describe("ATM bank images", () => {
  it("matches an ATM to its bank image regardless of casing and extra spaces", () => {
    expect(findBankImage("  standard   bank ", images)?.image_url).toBe("https://example.com/standard.png");
  });

  it("returns no image when the ATM's bank has not been given one", () => {
    expect(findBankImage("FNB", images)).toBeUndefined();
  });

  it("lists each bank once using its cleaned display name", () => {
    expect(uniqueBankNames([{ bank: " FNB" }, { bank: "fnb " }, { bank: "Absa" }, { bank: "  " }])).toEqual(["Absa", "FNB"]);
  });

  it("normalises bank keys without changing other image URLs", () => {
    expect(bankImageKey(" Standard  Bank ")).toBe("standard bank");
    expect(atmBankImageStoragePath("https://example.com/storage/v1/object/public/listing-images/atm-bank-images/fnb-1.png")).toBe("atm-bank-images/fnb-1.png");
    expect(atmBankImageStoragePath("https://example.com/storage/v1/object/public/listing-images/listings/1.png")).toBeNull();
  });
});
