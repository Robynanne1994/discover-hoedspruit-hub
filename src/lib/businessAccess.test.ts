import { describe, expect, it } from "vitest";
import { businessFeaturesVisible, businessPagesVisible, claimCanSubmit, claimEditable, claimProofFileError, claimProofPath, listingHasEmail } from "./businessAccess";

describe("claim rules", () => {
  it("only drafts and changes-requested claims take proof", () => {
    expect(claimEditable("draft")).toBe(true);
    expect(claimEditable("changes_requested")).toBe(true);
    expect(claimEditable("pending")).toBe(false);
    expect(claimEditable("approved")).toBe(false);
  });
  it("always needs a file, and a verified email when the listing has one", () => {
    expect(claimCanSubmit({ status: "draft", email_verified: true, proof_files: [] }, true)).toBe(false);
    expect(claimCanSubmit({ status: "draft", email_verified: false, proof_files: ["a"] }, true)).toBe(false);
    expect(claimCanSubmit({ status: "draft", email_verified: true, proof_files: ["a"] }, true)).toBe(true);
    expect(claimCanSubmit({ status: "changes_requested", email_verified: false, proof_files: ["a"] }, false)).toBe(true);
    expect(claimCanSubmit({ status: "draft", email_verified: false, proof_files: [] }, false)).toBe(false);
    expect(claimCanSubmit({ status: "pending", email_verified: true, proof_files: ["a"] }, true)).toBe(false);
  });
  it("counts only valid listing emails", () => {
    expect(listingHasEmail({ email: null, additional_emails: [] })).toBe(false);
    expect(listingHasEmail({ email: "not-an-email", additional_emails: [" "] })).toBe(false);
    expect(listingHasEmail({ email: null, additional_emails: ["a@b.co"] })).toBe(true);
  });
  it("accepts only PDF, JPG or PNG up to 10 MB", () => {
    expect(claimProofFileError({ type: "application/pdf", size: 1000 })).toBeNull();
    expect(claimProofFileError({ type: "image/gif", size: 1000 })).not.toBeNull();
    expect(claimProofFileError({ type: "image/png", size: 10 * 1024 * 1024 + 1 })).not.toBeNull();
  });
  it("keeps proof inside the claimant's own claim folder", () => {
    const p = claimProofPath("u1", "c1", "../../evil file.pdf");
    expect(p.startsWith("u1/c1/")).toBe(true);
    expect(p.includes("..")).toBe(false);
  });
});

describe("business page visibility", () => {
  it("is always hidden in the native app, even when allowed", () => {
    expect(businessPagesVisible(true, false, true)).toBe(false);
  });
  it("follows the database answer on the web", () => {
    expect(businessPagesVisible(false, false, true)).toBe(true);
    expect(businessPagesVisible(false, false, false)).toBe(false);
  });
});

describe("business feature entry visibility", () => {
  it("shows only when the global switch is on", () => {
    expect(businessFeaturesVisible(false, true)).toBe(true);
    expect(businessFeaturesVisible(false, false)).toBe(false);
    expect(businessFeaturesVisible(false, undefined)).toBeUndefined();
  });
  it("stays hidden in the native app, even with the switch on", () => {
    expect(businessFeaturesVisible(true, true)).toBe(false);
  });
});
