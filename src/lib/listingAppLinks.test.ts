import { describe, it, expect } from "vitest";
import { listingAppLinks } from "./listingAppLinks";

describe("listingAppLinks", () => {
  it("labels each link by the store named in it", () => {
    const rows = listingAppLinks([
      "https://appgallery.huawei.com/app/C123",
      "https://play.google.com/store/apps/details?id=za.boot",
      "https://apps.apple.com/za/app/bootleggers/id1",
    ]);
    expect(rows.map((r) => r.label)).toEqual([
      "Download App on iOS / Apple",
      "Download App on Android / Google Play",
      "Download App on Huawei / AppGallery",
    ]);
  });
  it("skips blanks and links with no known store", () => {
    expect(listingAppLinks(["-", "", "https://example.com"])).toEqual([]);
    expect(listingAppLinks(null)).toEqual([]);
  });
});
