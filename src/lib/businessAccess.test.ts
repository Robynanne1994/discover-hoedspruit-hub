import { describe, expect, it } from "vitest";
import { businessPagesVisible, claimCanSubmit, claimEditable, claimProofFileError, claimProofPath } from "./businessAccess";

describe("claim rules", () => {
  it("only drafts and changes-requested claims take proof", () => {
    expect(claimEditable("draft")).toBe(true);
    expect(claimEditable("changes_requested")).toBe(true);
    expect(claimEditable("pending")).toBe(false);
    expect(claimEditable("approved")).toBe(false);
  });
  it("needs a verified email or a file to submit", () => {
    expect(claimCanSubmit({ status: "draft", email_verified: false, proof_files: [] })).toBe(false);
    expect(claimCanSubmit({ status: "draft", email_verified: true, proof_files: [] })).toBe(true);
    expect(claimCanSubmit({ status: "changes_requested", email_verified: false, proof_files: ["a"] })).toBe(true);
    expect(claimCanSubmit({ status: "pending", email_verified: true, proof_files: ["a"] })).toBe(false);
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
