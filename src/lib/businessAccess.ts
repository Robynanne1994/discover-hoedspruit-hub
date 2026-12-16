import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { isNativeApp } from "@/lib/nativeBridge";

/**
 * Business pages are web-only and hidden behind the database's
 * business_access_allowed(): the switch, an admin, or a tester.
 * Returns undefined while still checking.
 */
export function useBusinessAccess(): boolean | undefined {
  const { user, loading } = useAuth();
  const native = isNativeApp();
  const { data } = useQuery({
    queryKey: ["business-access", user?.id ?? "guest"],
    enabled: !native && !loading,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("business_access_allowed");
      if (error) return false;
      return data === true;
    },
  });
  return businessPagesVisible(native, loading, data);
}

/**
 * Public entry points into business features follow the global switch itself,
 * not business_access_allowed(): admins and testers must not see them while
 * the switch is off. Returns undefined while the switch is still loading.
 */
export function useBusinessFeaturesEnabled(): boolean | undefined {
  const native = isNativeApp();
  const { data } = useQuery({
    queryKey: ["business-features-enabled"],
    enabled: !native,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("business_features_enabled");
      if (error) return false;
      return data === true;
    },
  });
  return businessFeaturesVisible(native, data);
}

/** Native always hides; otherwise wait for the switch, then follow its value. */
export function businessFeaturesVisible(
  native: boolean,
  enabled: boolean | undefined,
): boolean | undefined {
  if (native) return false;
  return enabled;
}

/** Native always hides; otherwise wait for sign-in, then follow the database. */
export function businessPagesVisible(
  native: boolean,
  authLoading: boolean,
  allowed: boolean | undefined,
): boolean | undefined {
  if (native) return false;
  if (authLoading) return undefined;
  return allowed;
}

export type ClaimStatus = "draft" | "pending" | "changes_requested" | "approved" | "rejected";

export const CLAIM_STATUS_LABELS: Record<ClaimStatus, string> = {
  draft: "Draft",
  pending: "Pending Review",
  changes_requested: "Changes Requested",
  approved: "Approved",
  rejected: "Rejected",
};

export function claimStatusLabel(status: string): string {
  return CLAIM_STATUS_LABELS[status as ClaimStatus] ?? status;
}

/** Proof can be added, and the claim (re)submitted, only on these statuses. */
export function claimEditable(status: string): boolean {
  return status === "draft" || status === "changes_requested";
}

/** True when the listing has at least one valid email (same test as submit_listing_claim). */
export function listingHasEmail(listing: { email?: string | null; additional_emails?: string[] | null } | null | undefined): boolean {
  if (!listing) return false;
  return [listing.email, ...(listing.additional_emails ?? [])]
    .some((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((e ?? "").trim().toLowerCase()));
}

/** Matches submit_listing_claim: a file is always needed, plus a verified email unless the listing has none. */
export function claimCanSubmit(
  claim: { status: string; email_verified: boolean; proof_files: string[] | null },
  hasEmail: boolean,
): boolean {
  return claimEditable(claim.status) && (claim.proof_files?.length ?? 0) > 0 && (claim.email_verified || !hasEmail);
}

export const CLAIM_PROOF_TYPES = ["application/pdf", "image/jpeg", "image/png"];
export const CLAIM_PROOF_MAX_BYTES = 10 * 1024 * 1024;

/** Null when the file is acceptable, otherwise a sentence to show. */
export function claimProofFileError(file: { type: string; size: number }): string | null {
  if (!CLAIM_PROOF_TYPES.includes(file.type)) return "Please choose a PDF, JPG or PNG file.";
  if (file.size > CLAIM_PROOF_MAX_BYTES) return "Files must be 10 MB or smaller.";
  return null;
}

/** Storage path inside the claimant's own folder, as add_claim_proof_file requires. */
export function claimProofPath(userId: string, claimId: string, fileName: string): string {
  const safe = fileName.replace(/[^A-Za-z0-9._-]+/g, "_").replace(/\.\.+/g, ".").slice(-80) || "file";
  return `${userId}/${claimId}/${Date.now()}-${safe}`;
}
